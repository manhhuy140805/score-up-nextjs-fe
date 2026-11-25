import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  fetchStudyModuleById,
  normalizeStudyModule,
} from "../services/study-module.service";
import { fetchStudyModuleById as fetchStudyModuleByIdFromModuleService } from "../services/module.service";

const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("StudyModule Detail REST API & Normalization", () => {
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

  test("1. should strip custom_module_test_ prefix and fetch via GET /study-modules/:id", async () => {
    let calledUrl = "";

    api.get = (async (url: string) => {
      calledUrl = url;
      return {
        id: "6b06f04f51aff1c4f202509a",
        title: "600 Từ vựng TOEIC - Chủ đề 01: Hợp đồng (Contracts)",
        description: "Mô tả",
        moduleType: "vocabulary",
        allowedModes: ["flashcard", "test"],
        isPublic: true,
        folderId: null,
        vocabularies: [
          {
            id: "c1_v1",
            word: "abide by",
            pos: "verb",
            meaning: "tuân thủ",
          },
        ],
        mcQuestions: [],
        readingArticles: {},
        author: {
          id: "6ae841f025a67bdcf9577eda",
          displayName: "Super Admin",
          photoURL: null,
        },
        createdAt: "2026-11-25T14:27:27.616Z",
        updatedAt: "2026-11-25T14:36:00.774Z",
      };
    }) as unknown as typeof api.get;

    const result = await fetchStudyModuleByIdFromModuleService(
      "custom_module_test_6b06f04f51aff1c4f202509a"
    );

    assert.strictEqual(calledUrl, "/study-modules/6b06f04f51aff1c4f202509a");
    assert.ok(result);
    assert.strictEqual(result.id, "6b06f04f51aff1c4f202509a");
    assert.strictEqual(result.userId, "6ae841f025a67bdcf9577eda");
    assert.strictEqual(result.authorName, "Super Admin");
    assert.strictEqual(result.folderId, "");
    assert.strictEqual(result.vocabularies.length, 1);
    assert.strictEqual(result.vocabularies[0].word, "abide by");
  });

  test("2. should normalize numeric mcQuestions IDs and readingArticles from Backend DTO", () => {
    const normalized = normalizeStudyModule({
      id: "mod_exam_1",
      title: "TOEIC Chuyên đề 10",
      moduleType: "real_exam",
      folderId: null,
      author: {
        id: "user_admin_1",
        displayName: "Super Admin",
      },
      vocabularies: [],
      mcQuestions: [
        {
          id: 1,
          part: 5,
          question: "Test question?",
          options: ["A", "B", "C", "D"],
          answer: 0,
          explanation: "Giải thích",
        },
      ],
      readingArticles: {
        article_1: {
          title: "Career Opportunity",
          content: "Nexus Systems is looking for...",
          targetWords: ["compensation"],
        },
      },
    });

    assert.strictEqual(normalized.userId, "user_admin_1");
    assert.strictEqual(normalized.authorName, "Super Admin");
    assert.strictEqual(normalized.mcQuestions?.[0].id, "1");
    assert.ok(normalized.readingArticle);
    assert.strictEqual(normalized.readingArticle?.title, "Career Opportunity");
  });

  test("3. should fall back to localStorage cache when backend returns 404", async () => {
    localStorageMock.setItem(
      "scoreup_community_study_modules",
      JSON.stringify([
        {
          id: "cached_mod_1",
          userId: "u_1",
          folderId: "",
          title: "Cached Community Module",
          allowedModes: ["flashcard"],
          vocabularies: [],
          createdAt: "2026-11-25T00:00:00.000Z",
          updatedAt: "2026-11-25T00:00:00.000Z",
        },
      ])
    );

    api.get = (async () => {
      throw new AppException("Not found", { status: 404 });
    }) as unknown as typeof api.get;

    const result = await fetchStudyModuleById("custom_module_test_cached_mod_1");
    assert.ok(result);
    assert.strictEqual(result.id, "cached_mod_1");
    assert.strictEqual(result.title, "Cached Community Module");
  });
});
