import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  saveExamProgress,
  getExamProgress,
  clearExamProgress,
  examProgressService,
  SaveExamProgressPayload,
} from "../services/exam-progress.service";
import { ExamProgress } from "../types";

// Polyfill or mock localStorage in Node.js environment
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("examProgressService - FE-28 Auto-Save & Recovery", () => {
  let originalPut: typeof api.put;
  let originalGet: typeof api.get;
  let originalDelete: typeof api.delete;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalPut = api.put;
    originalGet = api.get;
    originalDelete = api.delete;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.put = originalPut;
    api.get = originalGet;
    api.delete = originalDelete;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("saveExamProgress", () => {
    test("should call PUT /exam-progress/:testId with correct payload and update local cache", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      api.put = (async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return { success: true };
      }) as any;

      const payload: SaveExamProgressPayload = {
        userAnswers: { 1: 0, 2: 3 },
        flaggedQuestions: { 1: true },
        currentIndex: 2,
        timeLeft: 5400,
        timeSpentSeconds: 1800,
        studyMode: "standard_mc",
      };

      const result = await saveExamProgress("ets-2024-test-1", payload);

      assert.equal(result, true);
      assert.equal(capturedUrl, "/exam-progress/ets-2024-test-1");
      assert.deepEqual(capturedBody?.userAnswers, { 1: 0, 2: 3 });
      assert.equal(capturedBody?.timeLeft, 5400);

      // Verify local storage backup
      const localCached = JSON.parse(localStorageMock.getItem("exam_progress_ets-2024-test-1") || "{}");
      assert.deepEqual(localCached.userAnswers, { 1: 0, 2: 3 });
    });

    test("should properly URI-encode special characters in testId", async () => {
      let capturedUrl = "";
      api.put = (async (url: string) => {
        capturedUrl = url;
        return { success: true };
      }) as any;

      await saveExamProgress("custom test #1", { userAnswers: { 1: 2 } });
      assert.equal(capturedUrl, "/exam-progress/custom%20test%20%231");
    });

    test("should return false immediately when testId is empty without calling API", async () => {
      let apiCalled = false;
      api.put = (async () => {
        apiCalled = true;
        return {};
      }) as any;

      const result = await saveExamProgress("", { userAnswers: {} });
      assert.equal(result, false);
      assert.equal(apiCalled, false);
    });

    test("should fallback gracefully to localStorage when API fails with network error", async () => {
      api.put = (async () => {
        throw new AppException("Network offline", { status: 500 });
      }) as any;

      const payload: SaveExamProgressPayload = {
        userAnswers: { 5: 1 },
        timeLeft: 3600,
      };

      const result = await saveExamProgress("test-offline", payload);

      // Even if network fails, local cache was saved
      assert.equal(result, true);
      const localCached = JSON.parse(localStorageMock.getItem("exam_progress_test-offline") || "{}");
      assert.deepEqual(localCached.userAnswers, { 5: 1 });
    });
  });

  describe("getExamProgress", () => {
    test("should fetch progress from GET /exam-progress/:testId", async () => {
      let capturedUrl = "";
      const mockProgress: ExamProgress = {
        questions: [],
        userAnswers: { 1: 0, 2: 1 },
        flaggedQuestions: { 2: true },
        currentIndex: 1,
        studyMode: "standard_mc",
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockProgress;
      }) as any;

      const progress = await getExamProgress("test-001");

      assert.equal(capturedUrl, "/exam-progress/test-001");
      assert.ok(progress);
      assert.deepEqual(progress?.userAnswers, { 1: 0, 2: 1 });
      assert.equal(progress?.currentIndex, 1);
    });

    test("should fallback to localStorage cache when API throws error or offline", async () => {
      const offlineProgress = {
        userAnswers: { 10: 2 },
        currentIndex: 9,
        timeLeft: 4200,
      };
      localStorageMock.setItem("exam_progress_test-cached", JSON.stringify(offlineProgress));

      api.get = (async () => {
        throw new AppException("Backend down", { status: 503 });
      }) as any;

      const progress = await getExamProgress("test-cached");

      assert.ok(progress);
      assert.deepEqual(progress?.userAnswers, { 10: 2 });
    });

    test("should return null when no progress exists and testId is invalid", async () => {
      const p1 = await getExamProgress("");
      const p2 = await getExamProgress("   ");
      assert.equal(p1, null);
      assert.equal(p2, null);
    });
  });

  describe("clearExamProgress", () => {
    test("should call DELETE /exam-progress/:testId and remove from localStorage", async () => {
      let capturedUrl = "";
      localStorageMock.setItem("exam_progress_test-to-clear", JSON.stringify({ userAnswers: { 1: 0 } }));

      api.delete = (async (url: string) => {
        capturedUrl = url;
        return { success: true };
      }) as any;

      const result = await clearExamProgress("test-to-clear");

      assert.equal(result, true);
      assert.equal(capturedUrl, "/exam-progress/test-to-clear");
      assert.equal(localStorageMock.getItem("exam_progress_test-to-clear"), null);
    });
  });

  describe("examProgressService - Service Namespace Export", () => {
    test("should provide examProgressService with saveExamProgress, getExamProgress and clearExamProgress", () => {
      assert.equal(typeof examProgressService.saveExamProgress, "function");
      assert.equal(typeof examProgressService.getExamProgress, "function");
      assert.equal(typeof examProgressService.clearExamProgress, "function");
    });
  });
});
