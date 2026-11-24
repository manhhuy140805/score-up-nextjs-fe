import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  fetchUserFolders,
  fetchFolderById,
  createUserFolder,
  updateUserFolder,
  deleteUserFolder,
  updateFolderPublicStatus,
  folderService,
} from "../services/folder.service";
import { UserFolder } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-32: Folder Service - REST API & Offline Fallback", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalPut: typeof api.put;
  let originalDelete: typeof api.delete;
  let originalPatch: typeof api.patch;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    originalPut = api.put;
    originalDelete = api.delete;
    originalPatch = api.patch;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    api.put = originalPut;
    api.delete = originalDelete;
    api.patch = originalPatch;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("fetchUserFolders - GET /folders", () => {
    test("should fetch user folders via GET /folders and return array", async () => {
      let requestedUrl = "";
      const mockFolders: UserFolder[] = [
        {
          id: "folder-1",
          userId: "user-1",
          name: "ETS TOEIC 2024",
          description: "Các đề thi chuẩn ETS",
          isPublic: true,
          createdAt: "2026-03-01T00:00:00.000Z",
          updatedAt: "2026-03-01T00:00:00.000Z",
        },
      ];

      api.get = (async (url: string) => {
        requestedUrl = url;
        return mockFolders;
      }) as any;

      const result = await fetchUserFolders();
      assert.equal(requestedUrl, "/folders");
      assert.equal(result.length, 1);
      assert.equal(result[0].name, "ETS TOEIC 2024");
    });

    test("should handle envelope format { data: UserFolder[] }", async () => {
      api.get = (async () => {
        return {
          data: [
            {
              id: "folder-env",
              userId: "user-1",
              name: "Envelope Folder",
              isPublic: false,
              createdAt: "2026-03-01T00:00:00.000Z",
              updatedAt: "2026-03-01T00:00:00.000Z",
            },
          ],
        };
      }) as any;

      const result = await fetchUserFolders();
      assert.equal(result.length, 1);
      assert.equal(result[0].id, "folder-env");
    });

    test("should fallback to localStorage when GET /folders fails", async () => {
      api.get = (async () => {
        throw new AppException("Service Unavailable", { status: 503 });
      }) as any;

      mockStorage.set(
        "scoreup_user_folders_anon",
        JSON.stringify([
          {
            id: "folder-local",
            userId: "anon",
            name: "Local Offline Folder",
            isPublic: true,
            createdAt: "2026-03-01T00:00:00.000Z",
            updatedAt: "2026-03-01T00:00:00.000Z",
          },
        ])
      );

      const result = await fetchUserFolders();
      assert.equal(result.length, 1);
      assert.equal(result[0].id, "folder-local");
    });
  });

  describe("fetchFolderById - GET /folders/:id", () => {
    test("should fetch folder detail via GET /folders/:id with URI encoding", async () => {
      let requestedUrl = "";
      api.get = (async (url: string) => {
        requestedUrl = url;
        return {
          id: "folder/special-id",
          userId: "user-1",
          name: "Special Folder",
          isPublic: true,
          createdAt: "2026-03-01T00:00:00.000Z",
          updatedAt: "2026-03-01T00:00:00.000Z",
        };
      }) as any;

      const result = await fetchFolderById("folder/special-id");
      assert.equal(requestedUrl, "/folders/folder%2Fspecial-id");
      assert.ok(result);
      assert.equal(result?.name, "Special Folder");
    });

    test("should return null for empty id without API call", async () => {
      let called = false;
      api.get = (async () => {
        called = true;
        return {};
      }) as any;

      const result = await fetchFolderById("");
      assert.equal(called, false);
      assert.equal(result, null);
    });
  });

  describe("createUserFolder - POST /folders", () => {
    test("should send POST /folders with payload and return created folder", async () => {
      let requestedUrl = "";
      let capturedBody: any = null;

      api.post = (async (url: string, body?: any) => {
        requestedUrl = url;
        capturedBody = body;
        return {
          id: "folder-created-1",
          ...body,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }) as any;

      const result = await createUserFolder({
        name: "New Vocab Folder",
        description: "Từ vựng Unit 1",
        isPublic: true,
      });

      assert.equal(requestedUrl, "/folders");
      assert.equal(capturedBody?.name, "New Vocab Folder");
      assert.equal(capturedBody?.description, "Từ vựng Unit 1");
      assert.equal(capturedBody?.isPublic, true);
      assert.ok(result);
      assert.equal(result?.id, "folder-created-1");
    });

    test("should support legacy parameter signature createUserFolder(name, desc, isPublic)", async () => {
      let capturedBody: any = null;
      api.post = (async (_url: string, body?: any) => {
        capturedBody = body;
        return { id: "legacy-folder", ...body };
      }) as any;

      const result = await createUserFolder("Legacy Name", "Legacy Desc", false);
      assert.equal(capturedBody?.name, "Legacy Name");
      assert.equal(capturedBody?.description, "Legacy Desc");
      assert.equal(capturedBody?.isPublic, false);
      assert.ok(result);
    });

    test("should fallback to saving locally when POST /folders fails", async () => {
      api.post = (async () => {
        throw new AppException("Failed to connect", { status: 500 });
      }) as any;

      const result = await createUserFolder({
        name: "Offline Created Folder",
        isPublic: true,
      });

      assert.ok(result);
      assert.equal(result?.name, "Offline Created Folder");
      const savedRaw = mockStorage.get("scoreup_user_folders_anon");
      assert.ok(savedRaw);
      assert.ok(savedRaw.includes("Offline Created Folder"));
    });
  });

  describe("updateUserFolder - PUT /folders/:id", () => {
    test("should send PUT /folders/:id and return true on success", async () => {
      let requestedUrl = "";
      let capturedBody: any = null;

      api.put = (async (url: string, body?: any) => {
        requestedUrl = url;
        capturedBody = body;
        return { success: true };
      }) as any;

      const success = await updateUserFolder("f-123", {
        name: "Updated Title",
        description: "Updated Desc",
      });

      assert.equal(requestedUrl, "/folders/f-123");
      assert.equal(capturedBody?.name, "Updated Title");
      assert.equal(success, true);
    });

    test("should return false when id is empty without network call", async () => {
      let called = false;
      api.put = (async () => {
        called = true;
        return {};
      }) as any;

      const success = await updateUserFolder("", { name: "Test" });
      assert.equal(called, false);
      assert.equal(success, false);
    });
  });

  describe("deleteUserFolder - DELETE /folders/:id", () => {
    test("should send DELETE /folders/:id and return true on success", async () => {
      let requestedUrl = "";
      api.delete = (async (url: string) => {
        requestedUrl = url;
        return { success: true };
      }) as any;

      const success = await deleteUserFolder("f-to-delete");
      assert.equal(requestedUrl, "/folders/f-to-delete");
      assert.equal(success, true);
    });

    test("should return false when id is empty without network call", async () => {
      let called = false;
      api.delete = (async () => {
        called = true;
        return {};
      }) as any;

      const success = await deleteUserFolder("");
      assert.equal(called, false);
      assert.equal(success, false);
    });
  });

  describe("updateFolderPublicStatus - PATCH /folders/:id/public", () => {
    test("should send PATCH /folders/:id/public with isPublic boolean", async () => {
      let requestedUrl = "";
      let capturedBody: any = null;

      api.patch = (async (url: string, body?: any) => {
        requestedUrl = url;
        capturedBody = body;
        return { success: true, isPublic: false };
      }) as any;

      const success = await updateFolderPublicStatus("f-public-1", false);
      assert.equal(requestedUrl, "/folders/f-public-1/public");
      assert.equal(capturedBody?.isPublic, false);
      assert.equal(success, true);
    });

    test("should return false when id is empty without network call", async () => {
      let called = false;
      api.patch = (async () => {
        called = true;
        return {};
      }) as any;

      const success = await updateFolderPublicStatus("", true);
      assert.equal(called, false);
      assert.equal(success, false);
    });
  });

  describe("Service Object Consistency", () => {
    test("folderService namespace exports all methods", () => {
      assert.equal(typeof folderService.fetchUserFolders, "function");
      assert.equal(typeof folderService.fetchFolderById, "function");
      assert.equal(typeof folderService.createUserFolder, "function");
      assert.equal(typeof folderService.updateUserFolder, "function");
      assert.equal(typeof folderService.deleteUserFolder, "function");
      assert.equal(typeof folderService.updateFolderPublicStatus, "function");
    });
  });
});
