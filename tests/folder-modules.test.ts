import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import { fetchFolderModules } from "../services/folder.service";
import { UserStudyModule } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-33: fetchFolderModules - GET /folders/:id/study-modules & Resilience Fallback", () => {
  let originalGet: typeof api.get;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalGet = api.get;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.get = originalGet;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  test("1. Returns [] immediately if folderId is empty or whitespace without calling API", async () => {
    let apiCalled = false;
    api.get = (async () => {
      apiCalled = true;
      return [];
    }) as any;

    const result1 = await fetchFolderModules("");
    const result2 = await fetchFolderModules("   ");

    assert.deepStrictEqual(result1, []);
    assert.deepStrictEqual(result2, []);
    assert.strictEqual(apiCalled, false, "API should not be called for blank folderId");
  });

  test("2. Calls GET /folders/:id/study-modules with URI encoding and returns direct array response", async () => {
    let requestedUrl = "";
    const mockModules: Partial<UserStudyModule>[] = [
      { id: "mod-1", title: "Vocab Unit 1", moduleType: "vocabulary" },
      { id: "mod-2", title: "Mini Test 1", moduleType: "real_exam" },
    ];

    api.get = (async (url: string) => {
      requestedUrl = url;
      return mockModules;
    }) as any;

    const folderId = "folder special / #1";
    const result = await fetchFolderModules(folderId);

    assert.strictEqual(requestedUrl, `/folders/${encodeURIComponent(folderId)}/study-modules`);
    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0].id, "mod-1");

    // Verify written to localStorage
    const cached = mockStorage.get(`scoreup_folder_modules_${folderId}`);
    assert.ok(cached, "Should have saved modules to localStorage");
    assert.deepStrictEqual(JSON.parse(cached), mockModules);
  });

  test("3. Handles unwrapping response envelope { data: [...] } and caches to localStorage", async () => {
    let requestedUrl = "";
    const mockModules: Partial<UserStudyModule>[] = [
      { id: "mod-env-1", title: "Reading Article 1", moduleType: "vocabulary" },
    ];

    api.get = (async (url: string) => {
      requestedUrl = url;
      return { data: mockModules };
    }) as any;

    const result = await fetchFolderModules("folder-env-123");

    assert.strictEqual(requestedUrl, "/folders/folder-env-123/study-modules");
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, "mod-env-1");

    const cached = mockStorage.get("scoreup_folder_modules_folder-env-123");
    assert.ok(cached);
    assert.deepStrictEqual(JSON.parse(cached), mockModules);
  });

  test("4. Falls back to localStorage cache if API fails", async () => {
    const cachedModules: Partial<UserStudyModule>[] = [
      { id: "cached-mod-1", title: "Cached Vocab", moduleType: "vocabulary" },
    ];
    mockStorage.set("scoreup_folder_modules_folder-cached", JSON.stringify(cachedModules));

    api.get = (async () => {
      throw new AppException("Network connection failed", { status: 500 });
    }) as any;

    const result = await fetchFolderModules("folder-cached");

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, "cached-mod-1");
  });

  test("5. Falls back to seed modules for community_folder_* when API fails and cache is empty", async () => {
    api.get = (async () => {
      throw new AppException("Backend offline", { status: 503 });
    }) as any;

    const result = await fetchFolderModules("community_folder_part5");

    assert.ok(result.length > 0, "Should return seed modules for community_folder_part5");
    assert.strictEqual(result[0].folderId, "community_folder_part5");
  });

  test("6. Returns [] for regular folder when API fails and no cache exists", async () => {
    api.get = (async () => {
      throw new AppException("Not found", { status: 404 });
    }) as any;

    const result = await fetchFolderModules("non_existent_folder");
    assert.deepStrictEqual(result, []);
  });
});
