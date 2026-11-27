import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import { fetchCommunityFolders, getDefaultCommunitySeedFolders, CommunityFolderItem } from "../services/folder.service";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-34: fetchCommunityFolders - GET /community/folders & Resilience Fallback", () => {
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

  test("1. Calls GET /community/folders and returns direct array of CommunityFolderItem[]", async () => {
    let requestedUrl = "";
    const mockFolders: Partial<CommunityFolderItem>[] = [
      {
        id: "cf-1",
        name: "TOEIC Part 5 Grammar Master",
        authorName: "Coach David",
        modulesCount: 5,
        questionsCount: 150,
      },
      {
        id: "cf-2",
        name: "Essential 600 Vocab",
        authorName: "Sarah Tran",
        modulesCount: 10,
        questionsCount: 300,
      },
    ];

    api.get = (async (url: string) => {
      requestedUrl = url;
      return mockFolders;
    }) as any;

    const result = await fetchCommunityFolders();

    assert.strictEqual(requestedUrl, "/community/folders");
    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0].id, "cf-1");
    assert.strictEqual(result[1].name, "Essential 600 Vocab");

    // Verify cached in localStorage
    const cached = mockStorage.get("scoreup_community_folders");
    assert.ok(cached, "Should save community folders to localStorage");
    assert.deepStrictEqual(JSON.parse(cached), mockFolders);
  });

  test("2. Unwraps envelope response { data: [...] } and writes to localStorage", async () => {
    let requestedUrl = "";
    const mockFolders: Partial<CommunityFolderItem>[] = [
      {
        id: "cf-env-1",
        name: "Listening Part 3 Audio Modules",
        authorName: "Listening Expert",
        modulesCount: 4,
        questionsCount: 120,
      },
    ];

    api.get = (async (url: string) => {
      requestedUrl = url;
      return { data: mockFolders };
    }) as any;

    const result = await fetchCommunityFolders();

    assert.strictEqual(requestedUrl, "/community/folders");
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, "cf-env-1");

    const cached = mockStorage.get("scoreup_community_folders");
    assert.ok(cached);
    assert.deepStrictEqual(JSON.parse(cached), mockFolders);
  });

  test("3. Falls back to localStorage cache if API fails", async () => {
    const cachedFolders: Partial<CommunityFolderItem>[] = [
      {
        id: "cached-cf-1",
        name: "Cached Community Folder",
        authorName: "Offline Hero",
        modulesCount: 2,
        questionsCount: 60,
      },
    ];
    mockStorage.set("scoreup_community_folders", JSON.stringify(cachedFolders));

    api.get = (async () => {
      throw new AppException("Service Unavailable", { status: 503 });
    }) as any;

    const result = await fetchCommunityFolders();

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, "cached-cf-1");
    assert.strictEqual(result[0].name, "Cached Community Folder");
  });

  test("4. Falls back to empty array when API fails, cache is empty, and seed folders are cleared", async () => {
    api.get = (async () => {
      throw new AppException("Connection Refused", { status: 500 });
    }) as any;

    const result = await fetchCommunityFolders();
    assert.deepStrictEqual(result, []);
  });

  test("5. getDefaultCommunitySeedFolders returns empty array when seed data is cleared", () => {
    const seeds = getDefaultCommunitySeedFolders();
    assert.deepStrictEqual(seeds, []);
  });
});
