import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  fetchUserExamResults,
  FetchExamResultsOptions,
} from "../services/exam-result.service";
import { ExamResultHistory } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-31: Personal Exam Archive - fetchUserExamResults with Options & Fallback", () => {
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

  describe("API Query Parameters Construction", () => {
    test("should call GET /exam-results/my without query params when options are empty", async () => {
      let requestedUrl = "";
      api.get = (async (url: string) => {
        requestedUrl = url;
        return [];
      }) as any;

      await fetchUserExamResults();
      assert.equal(requestedUrl, "/exam-results/my");
    });

    test("should serialize sortBy, order, search, limit into query string for current user", async () => {
      let requestedUrl = "";
      api.get = (async (url: string) => {
        requestedUrl = url;
        return [];
      }) as any;

      const options: FetchExamResultsOptions = {
        sortBy: "score",
        order: "desc",
        search: "ETS 2024 Test 1",
        limit: 10,
      };

      await fetchUserExamResults(undefined, options);

      assert.ok(requestedUrl.startsWith("/exam-results/my?"));
      const urlObj = new URL(`http://localhost${requestedUrl}`);
      assert.equal(urlObj.searchParams.get("sortBy"), "score");
      assert.equal(urlObj.searchParams.get("order"), "desc");
      assert.equal(urlObj.searchParams.get("search"), "ETS 2024 Test 1");
      assert.equal(urlObj.searchParams.get("limit"), "10");
    });

    test("should serialize query string for specific userId", async () => {
      let requestedUrl = "";
      api.get = (async (url: string) => {
        requestedUrl = url;
        return [];
      }) as any;

      const options: FetchExamResultsOptions = {
        sortBy: "date",
        order: "asc",
      };

      await fetchUserExamResults("user-abc-123", options);

      assert.ok(requestedUrl.startsWith("/exam-results/user/user-abc-123?"));
      const urlObj = new URL(`http://localhost${requestedUrl}`);
      assert.equal(urlObj.searchParams.get("sortBy"), "date");
      assert.equal(urlObj.searchParams.get("order"), "asc");
    });
  });

  describe("Offline Fallback LocalStorage Sorting & Filtering", () => {
    const mockResults: ExamResultHistory[] = [
      {
        id: "res-1",
        testId: "test-1",
        testTitle: "ETS TOEIC 2024 Test 1",
        totalScore: 650,
        score: 130,
        totalQuestions: 200,
        accuracyPct: 65,
        userAnswers: {},
        completedAt: "2026-03-01T10:00:00.000Z",
      },
      {
        id: "res-2",
        testId: "test-2",
        testTitle: "Hacker TOEIC Practice 2",
        totalScore: 850,
        score: 170,
        totalQuestions: 200,
        accuracyPct: 85,
        userAnswers: {},
        completedAt: "2026-03-05T10:00:00.000Z",
      },
      {
        id: "res-3",
        testId: "test-3",
        testTitle: "ETS TOEIC 2024 Test 3",
        totalScore: 720,
        score: 144,
        totalQuestions: 200,
        accuracyPct: 72,
        userAnswers: {},
        completedAt: "2026-03-02T10:00:00.000Z",
      },
    ];

    beforeEach(() => {
      // Force API failure to trigger fallback
      api.get = (async () => {
        throw new AppException("Service Unavailable", { status: 503 });
      }) as any;

      // Seed local storage
      mockStorage.set("scoreup_user_results_anon", JSON.stringify(mockResults));
    });

    test("should sort results by date descending by default in offline fallback", async () => {
      const results = await fetchUserExamResults(undefined, { sortBy: "date", order: "desc" });

      assert.equal(results.length, 3);
      assert.equal(results[0].id, "res-2"); // 2026-03-05
      assert.equal(results[1].id, "res-3"); // 2026-03-02
      assert.equal(results[2].id, "res-1"); // 2026-03-01
    });

    test("should sort results by date ascending in offline fallback", async () => {
      const results = await fetchUserExamResults(undefined, { sortBy: "date", order: "asc" });

      assert.equal(results.length, 3);
      assert.equal(results[0].id, "res-1"); // 2026-03-01
      assert.equal(results[1].id, "res-3"); // 2026-03-02
      assert.equal(results[2].id, "res-2"); // 2026-03-05
    });

    test("should sort results by score descending in offline fallback", async () => {
      const results = await fetchUserExamResults(undefined, { sortBy: "score", order: "desc" });

      assert.equal(results.length, 3);
      assert.equal(results[0].id, "res-2"); // 850
      assert.equal(results[1].id, "res-3"); // 720
      assert.equal(results[2].id, "res-1"); // 650
    });

    test("should sort results by score ascending in offline fallback", async () => {
      const results = await fetchUserExamResults(undefined, { sortBy: "score", order: "asc" });

      assert.equal(results.length, 3);
      assert.equal(results[0].id, "res-1"); // 650
      assert.equal(results[1].id, "res-3"); // 720
      assert.equal(results[2].id, "res-2"); // 850
    });

    test("should filter results by search keyword in offline fallback", async () => {
      const results = await fetchUserExamResults(undefined, { search: "Hacker" });

      assert.equal(results.length, 1);
      assert.equal(results[0].id, "res-2");
      assert.equal(results[0].testTitle, "Hacker TOEIC Practice 2");
    });

    test("should respect limit option in offline fallback", async () => {
      const results = await fetchUserExamResults(undefined, { limit: 2 });

      assert.equal(results.length, 2);
    });
  });
});
