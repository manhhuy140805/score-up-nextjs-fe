import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  uploadService,
  fileService,
  uploadFile,
  uploadAvatar,
  uploadMedia,
  getFileUrl,
} from "../services/upload.service";

describe("uploadService - FE-49 Media & Avatar Upload", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  describe("uploadFile - POST /api/v1/files/upload", () => {
    test("should upload file with FormData and return normalized response", async () => {
      let capturedUrl = "";
      let capturedFormData: unknown = null;
      let capturedConfig: { headers?: Record<string, string> } | undefined;

      api.post = (async (url: string, data?: unknown, config?: { headers?: Record<string, string> }) => {
        capturedUrl = url;
        capturedFormData = data;
        capturedConfig = config;
        return {
          url: "http://localhost:3000/api/v1/files/uploads/test.png",
          path: "uploads/test.png",
          filename: "test.png",
          size: 1024,
          mimetype: "image/png",
        };
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["image-content"], { type: "image/png" });
      const result = await uploadFile(mockFile, { filename: "test.png", folder: "avatars" });

      assert.equal(capturedUrl, "/files/upload");
      assert.ok(capturedFormData instanceof FormData);
      assert.equal(capturedConfig?.headers?.["Content-Type"], "multipart/form-data");
      assert.equal(result.url, "http://localhost:3000/api/v1/files/uploads/test.png");
      assert.equal(result.path, "uploads/test.png");
      assert.equal(result.filename, "test.png");
      assert.equal(result.size, 1024);
      assert.equal(result.mimetype, "image/png");
    });

    test("should handle envelope format { data: { url, path } }", async () => {
      api.post = (async () => {
        return {
          data: {
            url: "/api/v1/files/media/audio.mp3",
            path: "media/audio.mp3",
            filename: "audio.mp3",
            size: 20480,
            mimetype: "audio/mpeg",
          },
        };
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["audio-content"], { type: "audio/mpeg" });
      const result = await uploadFile(mockFile, { filename: "audio.mp3" });

      assert.equal(result.url, "/api/v1/files/media/audio.mp3");
      assert.equal(result.path, "media/audio.mp3");
      assert.equal(result.filename, "audio.mp3");
    });

    test("should handle response with only path and resolve full URL", async () => {
      api.post = (async () => {
        return {
          path: "avatars/user-123.jpg",
        };
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["avatar-bytes"], { type: "image/jpeg" });
      const result = await uploadFile(mockFile, { filename: "avatar.jpg" });

      assert.ok(result.url.includes("/files/avatars/user-123.jpg"));
      assert.equal(result.path, "avatars/user-123.jpg");
    });

    test("should handle string URL response directly", async () => {
      api.post = (async () => {
        return "https://cdn.scoreup.local/files/image.webp";
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["image-bytes"], { type: "image/webp" });
      const result = await uploadFile(mockFile, { filename: "image.webp" });

      assert.equal(result.url, "https://cdn.scoreup.local/files/image.webp");
    });

    test("should throw AppException when file is null or undefined", async () => {
      await assert.rejects(
        async () => {
          await uploadFile(null as unknown as Blob);
        },
        (err: AppException) => {
          assert.equal(err.name, "AppException");
          assert.equal(err.status, 400);
          return true;
        }
      );
    });

    test("should propagate AppException when API fails with 413 Payload Too Large", async () => {
      api.post = (async () => {
        throw new AppException("File too large. Maximum size is 5MB.", { status: 413 });
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["large-content"], { type: "image/png" });

      await assert.rejects(
        async () => {
          await uploadFile(mockFile);
        },
        (err: AppException) => {
          assert.equal(err.status, 413);
          assert.match(err.message, /File too large/);
          return true;
        }
      );
    });
  });

  describe("uploadAvatar - Avatar specific helper", () => {
    test("should upload avatar to folder 'avatars' and return url string", async () => {
      let capturedFormData: unknown = null;

      api.post = (async (_url: string, data?: unknown) => {
        capturedFormData = data;
        return {
          url: "http://localhost:3000/api/v1/files/avatars/avatar-456.png",
          path: "avatars/avatar-456.png",
        };
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["avatar-content"], { type: "image/png" });
      const avatarUrl = await uploadAvatar(mockFile);

      assert.equal(avatarUrl, "http://localhost:3000/api/v1/files/avatars/avatar-456.png");
      assert.ok(capturedFormData instanceof FormData);
      assert.equal(capturedFormData.get("folder"), "avatars");
    });
  });

  describe("uploadMedia - Media specific helper", () => {
    test("should upload audio media with folder 'audio'", async () => {
      let capturedFormData: unknown = null;

      api.post = (async (_url: string, data?: unknown) => {
        capturedFormData = data;
        return {
          url: "/api/v1/files/audio/listening-part1.mp3",
          path: "audio/listening-part1.mp3",
        };
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["mp3-bytes"], { type: "audio/mpeg" });
      const result = await uploadMedia(mockFile, "audio");

      assert.equal(result.url, "/api/v1/files/audio/listening-part1.mp3");
      assert.ok(capturedFormData instanceof FormData);
      assert.equal(capturedFormData.get("folder"), "audio");
    });

    test("should default to folder 'image' when type is omitted", async () => {
      let capturedFormData: unknown = null;

      api.post = (async (_url: string, data?: unknown) => {
        capturedFormData = data;
        return {
          url: "/api/v1/files/image/diagram.png",
          path: "image/diagram.png",
        };
      }) as unknown as typeof api.post;

      const mockFile = new Blob(["png-bytes"], { type: "image/png" });
      const result = await uploadMedia(mockFile);

      assert.equal(result.url, "/api/v1/files/image/diagram.png");
      assert.ok(capturedFormData instanceof FormData);
      assert.equal(capturedFormData.get("folder"), "image");
    });
  });

  describe("getFileUrl - GET /api/v1/files/:path static URL resolver", () => {
    test("should return empty string for falsy input", () => {
      assert.equal(getFileUrl(""), "");
      assert.equal(getFileUrl(null as unknown as string), "");
      assert.equal(getFileUrl(undefined as unknown as string), "");
    });

    test("should keep absolute HTTP/HTTPS URLs unchanged", () => {
      assert.equal(getFileUrl("https://example.com/avatar.jpg"), "https://example.com/avatar.jpg");
      assert.equal(getFileUrl("http://localhost:3000/uploads/file.png"), "http://localhost:3000/uploads/file.png");
    });

    test("should keep blob: and data: URLs unchanged", () => {
      assert.equal(getFileUrl("blob:http://localhost:3000/abc"), "blob:http://localhost:3000/abc");
      assert.equal(getFileUrl("data:image/png;base64,iVBORw0KGgo="), "data:image/png;base64,iVBORw0KGgo=");
    });

    test("should resolve relative file path to backend static files endpoint", () => {
      const resolved = getFileUrl("avatars/user-99.png");
      assert.ok(resolved.endsWith("/files/avatars/user-99.png"));
    });

    test("should handle leading slashes in relative paths gracefully", () => {
      const resolved = getFileUrl("/avatars/user-99.png");
      assert.ok(resolved.endsWith("/files/avatars/user-99.png"));
      assert.ok(!resolved.includes("//avatars"));
    });
  });

  describe("Service export aliases", () => {
    test("fileService should be an identical alias to uploadService", () => {
      assert.equal(fileService, uploadService);
      assert.equal(fileService.uploadFile, uploadService.uploadFile);
      assert.equal(fileService.uploadAvatar, uploadService.uploadAvatar);
      assert.equal(fileService.uploadMedia, uploadService.uploadMedia);
      assert.equal(fileService.getFileUrl, uploadService.getFileUrl);
    });
  });
});
