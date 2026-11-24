import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { searchGlobalClassified, searchService } from "../services/search.service";
import { ToeicTest, UserStudyModule } from "../types";
import { CommunityFolderItem } from "../services/folder.service";

describe("searchService - FE-59 Global Search with Classified Suggestions", () => {
  let originalFetchTests: typeof searchService.fetchTests;
  let originalFetchModules: typeof searchService.fetchModules;
  let originalFetchFolders: typeof searchService.fetchFolders;

  beforeEach(() => {
    originalFetchTests = searchService.fetchTests;
    originalFetchModules = searchService.fetchModules;
    originalFetchFolders = searchService.fetchFolders;
  });

  afterEach(() => {
    searchService.fetchTests = originalFetchTests;
    searchService.fetchModules = originalFetchModules;
    searchService.fetchFolders = originalFetchFolders;
  });

  test("should return empty results when search query is empty or whitespace", async () => {
    const res1 = await searchGlobalClassified("");
    assert.equal(res1.totalCount, 0);
    assert.deepEqual(res1.tests, []);
    assert.deepEqual(res1.modules, []);
    assert.deepEqual(res1.folders, []);

    const res2 = await searchGlobalClassified("   ");
    assert.equal(res2.totalCount, 0);
  });

  test("should query tests, study-modules, and folders concurrently and group them into 3 distinct sections", async () => {
    const mockTests: Partial<ToeicTest>[] = [
      {
        id: "test-ets-2024-01",
        title: "ETS TOEIC 2024 Test 1",
        category: "Full Test",
        difficulty: "Khó",
        timeLimit: 120,
      },
      {
        id: "test-part-5-mc",
        title: "Luyện thi Part 5 Ngữ pháp",
        category: "Part 5",
        difficulty: "Trung bình",
      },
    ];

    const mockModules: Partial<UserStudyModule>[] = [
      {
        id: "mod-ets-vocab",
        title: "Từ vựng trọng tâm ETS 2024",
        authorName: "Cô Mai Phương",
        vocabularies: [
          { id: "v1", word: "accommodate", meaning: "cung cấp nơi ở", pos: "v", createdAt: "2026-11-20T00:00:00Z" },
        ],
      },
    ];

    const mockFolders: Partial<CommunityFolderItem>[] = [
      {
        id: "folder-ets-collection",
        name: "Tổng hợp bộ đề ETS 2024",
        authorName: "Admin ScoreUp",
        modulesCount: 4,
      },
    ];

    searchService.fetchTests = async () => mockTests as any;
    searchService.fetchModules = async () => mockModules as any;
    searchService.fetchFolders = async () => mockFolders as any;

    const results = await searchGlobalClassified("ETS");

    assert.equal(results.totalCount, 3);
    assert.equal(results.tests.length, 1);
    assert.equal(results.modules.length, 1);
    assert.equal(results.folders.length, 1);

    // Verify Tests section
    const testItem = results.tests[0];
    assert.equal(testItem.id, "test-ets-2024-01");
    assert.equal(testItem.type, "test");
    assert.equal(testItem.url, "/test/test-ets-2024-01");
    assert.equal(testItem.badge, "Khó");

    // Verify Modules section
    const moduleItem = results.modules[0];
    assert.equal(moduleItem.id, "mod-ets-vocab");
    assert.equal(moduleItem.type, "module");
    assert.equal(moduleItem.url, "/test/mod-ets-vocab");
    assert.ok(moduleItem.subtitle?.includes("Cô Mai Phương"));

    // Verify Folders section
    const folderItem = results.folders[0];
    assert.equal(folderItem.id, "folder-ets-collection");
    assert.equal(folderItem.type, "folder");
    assert.equal(folderItem.url, "/folder/folder-ets-collection");
    assert.ok(folderItem.subtitle?.includes("Admin ScoreUp"));
  });

  test("should handle individual REST service rejections gracefully without throwing", async () => {
    searchService.fetchTests = async () => {
      throw new Error("Test service 500");
    };
    searchService.fetchModules = async () => [
      { id: "mod-1", title: "Toeic Vocab 600" } as any,
    ];
    searchService.fetchFolders = async () => {
      throw new Error("Folder service timeout");
    };

    const results = await searchGlobalClassified("Vocab");

    assert.ok(results);
    assert.equal(results.tests.length, 0);
    assert.equal(results.modules.length, 1);
    assert.equal(results.folders.length, 0);
    assert.equal(results.totalCount, 1);
  });

  test("should cap results to at most 5 items per section", async () => {
    const manyTests: Partial<ToeicTest>[] = Array.from({ length: 10 }, (_, i) => ({
      id: `test-${i}`,
      title: `TOEIC Practice Test ${i}`,
    }));

    searchService.fetchTests = async () => manyTests as any;
    searchService.fetchModules = async () => [];
    searchService.fetchFolders = async () => [];

    const results = await searchGlobalClassified("Practice");
    assert.equal(results.tests.length, 5);
  });
});
