import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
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
    originalGet = api.get;
    originalPost = api.post;
    mockStorage.clear();
    originalLocalStorage = (globalThis as unknown as { localStorage?: unknown }).localStorage;
    (globalThis as unknown as { localStorage: unknown }).localStorage = localStorageMock;
  });

  afterEach(() => {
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

  describe("4. Pure Helper Functions", () => {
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

  describe("5. Service export consistency", () => {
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
