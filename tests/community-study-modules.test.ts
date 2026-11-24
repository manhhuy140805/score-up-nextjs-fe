import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  fetchCommunityModules,
  CommunityStudyModulesQueryParams,
} from "../services/study-module.service";
import { fetchCommunityModules as fetchCommunityModulesFromModuleService } from "../services/module.service";
import { UserStudyModule } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-37: Community Study Modules - REST API, Caching & Fallback", () => {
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

  test("1. should call GET /community/study-modules with query params and unwrap envelope", async () => {
    let capturedUrl = "";
    let capturedConfig: any = null;

    const mockModules: UserStudyModule[] = [
      {
        id: "comm-mod-1",
        userId: "user-author-1",
        folderId: "folder-comm-1",
        authorName: "ScoreUp Teacher",
        title: "TOEIC 900+ Master Vocab",
        description: "Essential words for 900+ target",
        moduleType: "vocabulary",
        allowedModes: ["flashcard"],
        vocabularies: [],
        mcQuestions: [],
        isPublic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    api.get = async (url: string, config?: any) => {
      capturedUrl = url;
      capturedConfig = config;
      return { data: mockModules } as any;
    };

    const params: CommunityStudyModulesQueryParams = {
      search: "Master Vocab",
      author: "ScoreUp",
      minVocab: 30,
    };

    const result = await fetchCommunityModules(params);

    assert.equal(capturedUrl, "/community/study-modules");
    assert.deepEqual(capturedConfig?.params, {
      search: "Master Vocab",
      author: "ScoreUp",
      minVocab: 30,
    });
    assert.equal(result.length, 1);
    assert.equal(result[0].id, "comm-mod-1");
    assert.equal(result[0].title, "TOEIC 900+ Master Vocab");

    // Verify localStorage cache
    const stored = mockStorage.get("scoreup_community_study_modules");
    assert.ok(stored);
    const parsed = JSON.parse(stored);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].id, "comm-mod-1");
  });

  test("2. should handle direct UserStudyModule[] response without data envelope", async () => {
    const mockModules: UserStudyModule[] = [
      {
        id: "comm-mod-2",
        userId: "user-author-2",
        folderId: "folder-comm-2",
        authorName: "Alex Nguyen",
        title: "Part 5 Grammar Hacks",
        moduleType: "real_exam",
        allowedModes: ["test"],
        vocabularies: [],
        mcQuestions: [],
        isPublic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    api.get = async () => mockModules as any;

    const result = await fetchCommunityModules();
    assert.equal(result.length, 1);
    assert.equal(result[0].id, "comm-mod-2");
  });

  test("3. should fallback to localStorage cache when API throws error", async () => {
    const cachedModules: UserStudyModule[] = [
      {
        id: "cached-comm-mod",
        userId: "user-cached",
        folderId: "folder-cached",
        authorName: "Offline Master",
        title: "Cached Community Vocab",
        moduleType: "vocabulary",
        allowedModes: ["flashcard"],
        vocabularies: [],
        mcQuestions: [],
        isPublic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    mockStorage.set("scoreup_community_study_modules", JSON.stringify(cachedModules));

    api.get = async () => {
      throw new AppException("Service Unavailable", { status: 503 });
    };

    const result = await fetchCommunityModules();
    assert.equal(result.length, 1);
    assert.equal(result[0].id, "cached-comm-mod");
    assert.equal(result[0].title, "Cached Community Vocab");
  });

  test("4. should fallback to default seed modules when API fails and cache is empty", async () => {
    api.get = async () => {
      throw new AppException("Network Error", { status: 500 });
    };

    const result = await fetchCommunityModules();
    assert.ok(result.length > 0);
    // Seed modules contain ScoreUp Teacher or Alex Nguyễn
    const authors = result.map((m) => m.authorName);
    assert.ok(authors.includes("ScoreUp Teacher") || authors.includes("Alex Nguyễn"));
    assert.ok(result.every((m) => m.isPublic === true));
  });

  test("5. module.service.ts should delegate fetchCommunityModules seamlessly", async () => {
    let capturedUrl = "";
    api.get = async (url: string) => {
      capturedUrl = url;
      return [
        {
          id: "delegated-mod-1",
          userId: "user-1",
          folderId: "folder-1",
          authorName: "Delegated Author",
          title: "Delegated Module",
          moduleType: "vocabulary",
          allowedModes: ["flashcard"],
          vocabularies: [],
          mcQuestions: [],
          isPublic: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ] as any;
    };

    const result = await fetchCommunityModulesFromModuleService({ search: "Delegated" });
    assert.equal(capturedUrl, "/community/study-modules");
    assert.equal(result.length, 1);
    assert.equal(result[0].id, "delegated-mod-1");
  });
});
