import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import * as authTokens from "../lib/auth-tokens";
import {
  getUserBookmarks,
  toggleSaveFolder,
  toggleSaveModule,
  isFolderSaved,
  isModuleSaved,
  bookmarkService,
} from "../services/bookmark.service";
import { UserBookmarks } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-45: Bookmarks Service - REST API & Offline Fallback", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalLocalStorage: unknown;

  beforeEach(() => {
    authTokens.setAccessToken("test_access_token_fe69");
    originalGet = api.get;
    originalPost = api.post;
    mockStorage.clear();
    originalLocalStorage = (globalThis as unknown as { localStorage?: unknown }).localStorage;
    (globalThis as unknown as { localStorage: unknown }).localStorage = localStorageMock;
  });

  afterEach(() => {
    authTokens.clearTokens();
    api.get = originalGet;
    api.post = originalPost;
    mockStorage.clear();
    (globalThis as unknown as { localStorage: unknown }).localStorage = originalLocalStorage;
  });

  describe("1. getUserBookmarks - GET /bookmarks", () => {
    test("should fetch user bookmarks via GET /bookmarks and return UserBookmarks", async () => {
      let requestedUrl = "";
      api.get = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return {
          savedFolderIds: ["folder-1", "folder-2"],
          savedModuleIds: ["module-10", "module-20"],
          updatedAt: "2026-11-24T12:00:00.000Z",
        } as T;
      };

      const result = await getUserBookmarks();

      assert.equal(requestedUrl, "/bookmarks");
      assert.deepEqual(result.savedFolderIds, ["folder-1", "folder-2"]);
      assert.deepEqual(result.savedModuleIds, ["module-10", "module-20"]);
      assert.equal(result.updatedAt, "2026-11-24T12:00:00.000Z");

      // Verify cached in localStorage
      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.deepEqual(cached.savedFolderIds, ["folder-1", "folder-2"]);
      assert.deepEqual(cached.savedModuleIds, ["module-10", "module-20"]);
    });

    test("should unwrap envelope data with alternative shapes (folders/studyModules)", async () => {
      api.get = async <T = unknown>(): Promise<T> => {
        return {
          data: {
            folders: [{ id: "f-a" }, { id: "f-b" }],
            studyModules: ["m-x", "m-y"],
          },
        } as T;
      };

      const result = await getUserBookmarks();

      assert.deepEqual(result.savedFolderIds, ["f-a", "f-b"]);
      assert.deepEqual(result.savedModuleIds, ["m-x", "m-y"]);
    });

    test("should fallback to localStorage when backend API fails", async () => {
      const initialCache: UserBookmarks = {
        savedFolderIds: ["cached-folder-1"],
        savedModuleIds: ["cached-module-1"],
        updatedAt: "2026-11-01T00:00:00.000Z",
      };
      mockStorage.set("scoreup_bookmarks_guest", JSON.stringify(initialCache));

      api.get = async (): Promise<never> => {
        throw new AppException("Network connection error", { status: 500 });
      };

      const result = await getUserBookmarks();

      assert.deepEqual(result.savedFolderIds, ["cached-folder-1"]);
      assert.deepEqual(result.savedModuleIds, ["cached-module-1"]);
    });

    test("FE-69: should return localData without calling backend API when user is not authenticated (guest)", async () => {
      // Simulate guest by clearing access token
      authTokens.clearTokens();

      let apiCalled = false;
      api.get = async <T = unknown>(): Promise<T> => {
        apiCalled = true;
        return { data: { savedFolderIds: ["should-not-reach"], savedModuleIds: [] } } as T;
      };

      const guestCache: UserBookmarks = {
        savedFolderIds: ["guest-folder-abc"],
        savedModuleIds: ["guest-module-xyz"],
        updatedAt: "2026-11-25T10:00:00.000Z",
      };
      mockStorage.set("scoreup_bookmarks_guest", JSON.stringify(guestCache));

      const result = await getUserBookmarks();

      assert.strictEqual(apiCalled, false, "Backend API /bookmarks must NOT be called for guests");
      assert.deepEqual(result.savedFolderIds, ["guest-folder-abc"]);
      assert.deepEqual(result.savedModuleIds, ["guest-module-xyz"]);
      assert.strictEqual(result.updatedAt, "2026-11-25T10:00:00.000Z");
    });
  });

  describe("2. toggleSaveFolder - POST /bookmarks/folders/:folderId/toggle", () => {
    test("should toggle folder bookmark via POST /bookmarks/folders/:folderId/toggle (add)", async () => {
      let requestedUrl = "";
      api.post = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return { isBookmarked: true } as T;
      };

      const isSaved = await toggleSaveFolder("folder-123");

      assert.equal(requestedUrl, "/bookmarks/folders/folder-123/toggle");
      assert.equal(isSaved, true);

      // Verify cached state updated
      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.ok(cached.savedFolderIds.includes("folder-123"));
    });

    test("should toggle folder bookmark (remove)", async () => {
      // Preload cache with folder-123
      mockStorage.set(
        "scoreup_bookmarks_guest",
        JSON.stringify({
          savedFolderIds: ["folder-123", "other-folder"],
          savedModuleIds: [],
        })
      );

      let requestedUrl = "";
      api.post = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return { isBookmarked: false } as T;
      };

      const isSaved = await toggleSaveFolder("folder-123");

      assert.equal(requestedUrl, "/bookmarks/folders/folder-123/toggle");
      assert.equal(isSaved, false);

      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.ok(!cached.savedFolderIds.includes("folder-123"));
      assert.ok(cached.savedFolderIds.includes("other-folder"));
    });

    test("should handle URI encoding for folderId with special characters", async () => {
      let requestedUrl = "";
      api.post = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return { isBookmarked: true } as T;
      };

      await toggleSaveFolder("folder with spaces/and#special");
      assert.equal(
        requestedUrl,
        "/bookmarks/folders/folder%20with%20spaces%2Fand%23special/toggle"
      );
    });

    test("should return false immediately when folderId is empty or whitespace without network call", async () => {
      let networkCalled = false;
      api.post = async <T = unknown>() => {
        networkCalled = true;
        return { isBookmarked: true } as T;
      };

      const result1 = await toggleSaveFolder("");
      const result2 = await toggleSaveFolder("   ");

      assert.equal(result1, false);
      assert.equal(result2, false);
      assert.equal(networkCalled, false);
    });

    test("should fallback to local toggle when API fails", async () => {
      api.post = async (): Promise<never> => {
        throw new AppException("Server down", { status: 503 });
      };

      const result = await toggleSaveFolder("offline-folder");

      assert.equal(result, true);
      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.ok(cached.savedFolderIds.includes("offline-folder"));
    });
  });

  describe("3. toggleSaveModule - POST /bookmarks/study-modules/:studyModuleId/toggle", () => {
    test("should toggle study module bookmark via POST /bookmarks/study-modules/:studyModuleId/toggle (add)", async () => {
      let requestedUrl = "";
      api.post = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return { isBookmarked: true } as T;
      };

      const isSaved = await toggleSaveModule("module-456");

      assert.equal(requestedUrl, "/bookmarks/study-modules/module-456/toggle");
      assert.equal(isSaved, true);

      // Verify cached state updated
      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.ok(cached.savedModuleIds.includes("module-456"));
    });

    test("should toggle study module bookmark (remove)", async () => {
      mockStorage.set(
        "scoreup_bookmarks_guest",
        JSON.stringify({
          savedFolderIds: [],
          savedModuleIds: ["module-456"],
        })
      );

      let requestedUrl = "";
      api.post = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return { isBookmarked: false } as T;
      };

      const isSaved = await toggleSaveModule("module-456");

      assert.equal(requestedUrl, "/bookmarks/study-modules/module-456/toggle");
      assert.equal(isSaved, false);

      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.ok(!cached.savedModuleIds.includes("module-456"));
    });

    test("should handle URI encoding for studyModuleId", async () => {
      let requestedUrl = "";
      api.post = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return { isBookmarked: true } as T;
      };

      await toggleSaveModule("module test/123");
      assert.equal(requestedUrl, "/bookmarks/study-modules/module%20test%2F123/toggle");
    });

    test("should return false immediately when studyModuleId is empty or whitespace without network call", async () => {
      let networkCalled = false;
      api.post = async <T = unknown>() => {
        networkCalled = true;
        return { isBookmarked: true } as T;
      };

      const result1 = await toggleSaveModule("");
      const result2 = await toggleSaveModule("   ");

      assert.equal(result1, false);
      assert.equal(result2, false);
      assert.equal(networkCalled, false);
    });

    test("should fallback to local toggle when API fails", async () => {
      api.post = async (): Promise<never> => {
        throw new AppException("Internal Server Error", { status: 500 });
      };

      const result = await toggleSaveModule("offline-module");

      assert.equal(result, true);
      const cached = JSON.parse(mockStorage.get("scoreup_bookmarks_guest") || "{}");
      assert.ok(cached.savedModuleIds.includes("offline-module"));
    });
  });

  describe("4. fetchSavedFolders - GET /bookmarks/folders (FE-46)", () => {
    test("should fetch saved folders via GET /bookmarks/folders and normalize stats", async () => {
      let requestedUrl = "";
      api.get = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return [
          {
            id: "saved-f1",
            userId: "author-1",
            name: "ETS 2024 Saved",
            description: "Saved description",
            modulesCount: 5,
            questionsCount: 50,
            authorName: "Thầy Toeic",
            isPublic: true,
            createdAt: "2026-11-20T00:00:00Z",
            updatedAt: "2026-11-20T00:00:00Z",
          },
          {
            id: "saved-f2",
            userId: "author-2",
            name: "Vocab 900",
            createdAt: "2026-11-20T00:00:00Z",
            updatedAt: "2026-11-20T00:00:00Z",
          },
        ] as T;
      };

      const results = await bookmarkService.fetchSavedFolders();

      assert.equal(requestedUrl, "/bookmarks/folders");
      assert.equal(results.length, 2);
      assert.equal(results[0].id, "saved-f1");
      assert.equal(results[0].modulesCount, 5);
      assert.equal(results[0].questionsCount, 50);
      assert.equal(results[0].authorName, "Thầy Toeic");

      // Verify safe defaults for missing optional stats
      assert.equal(results[1].id, "saved-f2");
      assert.equal(results[1].modulesCount, 0);
      assert.equal(results[1].questionsCount, 0);
      assert.equal(results[1].authorName, "Học viên TOEIC");
    });

    test("should unwrap envelope response { data: [...] } or { folders: [...] }", async () => {
      api.get = async <T = unknown>(): Promise<T> => {
        return {
          data: [
            {
              id: "saved-envelope-1",
              name: "Envelope Folder",
            },
          ],
        } as T;
      };

      const results = await bookmarkService.fetchSavedFolders();
      assert.equal(results.length, 1);
      assert.equal(results[0].id, "saved-envelope-1");
      assert.equal(results[0].name, "Envelope Folder");
    });

    test("should handle empty response or backend failure gracefully", async () => {
      api.get = async (): Promise<never> => {
        throw new AppException("API unavailable", { status: 500 });
      };

      const results = await bookmarkService.fetchSavedFolders();
      assert.deepEqual(results, []);
    });
  });

  describe("5. fetchSavedModules - GET /bookmarks/study-modules (FE-46)", () => {
    test("should fetch saved study modules via GET /bookmarks/study-modules", async () => {
      let requestedUrl = "";
      api.get = async <T = unknown>(url: string): Promise<T> => {
        requestedUrl = url;
        return [
          {
            id: "saved-mod-1",
            userId: "user-x",
            folderId: "f1",
            title: "600 Essential Words",
            moduleType: "vocabulary",
            vocabularies: [{ id: "v1", word: "accommodate", meaning: "đáp ứng" }],
            createdAt: "2026-11-20T00:00:00Z",
            updatedAt: "2026-11-20T00:00:00Z",
          },
          {
            id: "saved-mod-2",
            userId: "user-y",
            folderId: "f2",
            title: "Part 5 Actual Test",
            moduleType: "real_exam",
            mcQuestions: [],
            createdAt: "2026-11-20T00:00:00Z",
            updatedAt: "2026-11-20T00:00:00Z",
          },
        ] as T;
      };

      const results = await bookmarkService.fetchSavedModules();

      assert.equal(requestedUrl, "/bookmarks/study-modules");
      assert.equal(results.length, 2);
      assert.equal(results[0].id, "saved-mod-1");
      assert.equal(results[0].title, "600 Essential Words");
      assert.equal(results[1].id, "saved-mod-2");
      assert.equal(results[1].moduleType, "real_exam");
    });

    test("should unwrap envelope response { data: [...] } or { studyModules: [...] }", async () => {
      api.get = async <T = unknown>(): Promise<T> => {
        return {
          studyModules: [
            {
              id: "envelope-mod-1",
              title: "Wrapped Module",
            },
          ],
        } as T;
      };

      const results = await bookmarkService.fetchSavedModules();
      assert.equal(results.length, 1);
      assert.equal(results[0].id, "envelope-mod-1");
      assert.equal(results[0].title, "Wrapped Module");
    });

    test("should handle backend failure gracefully and return empty array", async () => {
      api.get = async (): Promise<never> => {
        throw new AppException("Network Error", { status: 503 });
      };

      const results = await bookmarkService.fetchSavedModules();
      assert.deepEqual(results, []);
    });
  });

  describe("6. Pure Helper Functions", () => {
    test("isFolderSaved correctly checks if folderId is in savedFolderIds", () => {
      const bookmarks: UserBookmarks = {
        savedFolderIds: ["f1", "f2"],
        savedModuleIds: [],
      };

      assert.equal(isFolderSaved("f1", bookmarks), true);
      assert.equal(isFolderSaved("f3", bookmarks), false);
      assert.equal(isFolderSaved("f1", null as unknown as UserBookmarks), false);
    });

    test("isModuleSaved correctly checks if moduleId is in savedModuleIds", () => {
      const bookmarks: UserBookmarks = {
        savedFolderIds: [],
        savedModuleIds: ["m1", "m2"],
      };

      assert.equal(isModuleSaved("m1", bookmarks), true);
      assert.equal(isModuleSaved("m3", bookmarks), false);
      assert.equal(isModuleSaved("m1", null as unknown as UserBookmarks), false);
    });
  });

  describe("7. Service export consistency", () => {
    test("bookmarkService export should contain all expected methods", () => {
      assert.equal(typeof bookmarkService.getUserBookmarks, "function");
      assert.equal(typeof bookmarkService.toggleSaveFolder, "function");
      assert.equal(typeof bookmarkService.toggleSaveModule, "function");
      assert.equal(typeof bookmarkService.isFolderSaved, "function");
      assert.equal(typeof bookmarkService.isModuleSaved, "function");
      assert.equal(typeof bookmarkService.fetchSavedFolders, "function");
      assert.equal(typeof bookmarkService.fetchSavedModules, "function");
    });
  });
});
