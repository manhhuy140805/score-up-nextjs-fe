import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  submitExamResult,
  fetchUserExamResults,
  calculateToeicScoreFallback,
  examResultService,
} from "../services/exam-result.service";
import { SubmitExamPayload, ExamResultResponse } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("examResultService - FE-29 Exam Submission & Automated Scoring", () => {
  let originalPost: typeof api.post;
  let originalGet: typeof api.get;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalPost = api.post;
    originalGet = api.get;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.post = originalPost;
    api.get = originalGet;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("submitExamResult - POST /api/v1/exam-results", () => {
    test("should send POST /api/v1/exam-results with correct payload and return ETS score", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      const mockResponse: ExamResultResponse = {
        id: "res-123",
        testId: "ets-2024-test-1",
        listeningScore: 450,
        readingScore: 420,
        totalScore: 870,
        score: 180,
        totalQuestions: 200,
        accuracyPct: 90,
        timeSpentSeconds: 5400,
        completedAt: new Date().toISOString(),
      };

      api.post = (async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return mockResponse;
      }) as any;

      const payload: SubmitExamPayload = {
        testId: "ets-2024-test-1",
        answers: { 1: 0, 2: 1, 3: 2 },
        timeSpentSeconds: 5400,
        mode: "standard_mc",
      };

      const result = await submitExamResult(payload);

      assert.equal(capturedUrl, "/exam-results");
      assert.deepEqual(capturedBody?.answers, { 1: 0, 2: 1, 3: 2 });
      assert.equal(capturedBody?.timeSpentSeconds, 5400);
      assert.equal(result.totalScore, 870);
      assert.equal(result.listeningScore, 450);
      assert.equal(result.readingScore, 420);
    });

    test("should correctly unwrap envelope format { data: ExamResultResponse }", async () => {
      const mockResult: ExamResultResponse = {
        id: "res-999",
        testId: "ets-2024-test-2",
        listeningScore: 400,
        readingScore: 350,
        totalScore: 750,
        score: 150,
        totalQuestions: 200,
        accuracyPct: 75,
        timeSpentSeconds: 6000,
        completedAt: new Date().toISOString(),
      };

      api.post = (async () => {
        return { data: mockResult };
      }) as any;

      const result = await submitExamResult({
        testId: "ets-2024-test-2",
        answers: {},
        timeSpentSeconds: 6000,
        mode: "standard_mc",
      });

      assert.equal(result.id, "res-999");
      assert.equal(result.totalScore, 750);
    });

    test("should fallback gracefully to client ETS score estimation when backend throws AppException", async () => {
      api.post = (async () => {
        throw new AppException("Backend down", { status: 503 });
      }) as any;

      const payload: SubmitExamPayload = {
        testId: "ets-offline-test",
        testTitle: "ETS Test Offline",
        answers: { 1: 0, 2: 1 },
        timeSpentSeconds: 1200,
        mode: "standard_mc",
        totalQuestions: 200,
      };

      const result = await submitExamResult(payload);

      assert.ok(result);
      assert.equal(result.testId, "ets-offline-test");
      assert.ok(result.totalScore >= 10 && result.totalScore <= 990);
      assert.ok(result.listeningScore >= 5 && result.listeningScore <= 495);
      assert.ok(result.readingScore >= 5 && result.readingScore <= 495);

      // Verify cached in localStorage
      const cached = localStorageMock.getItem("scoreup_user_results_anon");
      assert.ok(cached);
      const parsed = JSON.parse(cached);
      assert.equal(parsed[0].testId, "ets-offline-test");
    });
  });

  describe("calculateToeicScoreFallback - ETS Standard Scale Calculation", () => {
    test("should return 10 total score (5 Listening, 5 Reading) for 0 correct answers", () => {
      const score = calculateToeicScoreFallback(0, 0, 200);
      assert.equal(score.listeningScore, 5);
      assert.equal(score.readingScore, 5);
      assert.equal(score.totalScore, 10);
    });

    test("should return 990 total score (495 Listening, 495 Reading) for 100% correct answers", () => {
      const score = calculateToeicScoreFallback(100, 100, 200);
      assert.equal(score.listeningScore, 495);
      assert.equal(score.readingScore, 495);
      assert.equal(score.totalScore, 990);
    });

    test("should scale scores reasonably for intermediate correct counts", () => {
      const score = calculateToeicScoreFallback(70, 60, 200);
      assert.ok(score.listeningScore >= 300 && score.listeningScore <= 400);
      assert.ok(score.readingScore >= 250 && score.readingScore <= 350);
      assert.equal(score.totalScore, score.listeningScore + score.readingScore);
    });
  });

  describe("fetchUserExamResults - GET /api/v1/exam-results/my", () => {
    test("should fetch user exam history from backend API", async () => {
      const mockList: ExamResultResponse[] = [
        {
          id: "res-1",
          testId: "test-1",
          listeningScore: 400,
          readingScore: 400,
          totalScore: 800,
          score: 160,
          totalQuestions: 200,
          accuracyPct: 80,
          timeSpentSeconds: 4000,
          completedAt: new Date().toISOString(),
        },
      ];

      api.get = (async (url: string) => {
        if (url.includes("/exam-results")) {
          return mockList;
        }
        return [];
      }) as any;

      const results = await fetchUserExamResults();
      assert.equal(results.length, 1);
      assert.equal(results[0].totalScore, 800);
    });

    test("should fallback to localStorage if backend API fails", async () => {
      api.get = (async () => {
        throw new AppException("Service Unavailable", { status: 503 });
      }) as any;

      localStorageMock.setItem(
        "scoreup_user_results_anon",
        JSON.stringify([
          {
            id: "local-1",
            testId: "local-test",
            score: 50,
            totalScore: 500,
          },
        ])
      );

      const results = await fetchUserExamResults();
      assert.equal(results.length, 1);
      assert.equal(results[0].testId, "local-test");
    });
  });

  describe("examResultService - Namespace export", () => {
    test("should export all service methods on examResultService", () => {
      assert.equal(typeof examResultService.submitExamResult, "function");
      assert.equal(typeof examResultService.fetchUserExamResults, "function");
      assert.equal(typeof examResultService.calculateToeicScoreFallback, "function");
    });
  });
});
