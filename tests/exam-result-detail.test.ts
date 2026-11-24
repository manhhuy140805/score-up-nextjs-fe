import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  fetchExamResultById,
  examResultService,
} from "../services/exam-result.service";
import { ExamResultResponse } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("fetchExamResultById - FE-30 Detailed Exam Result & Explanation", () => {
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

  test("should call GET /api/v1/exam-results/:id and return ExamResultResponse", async () => {
    let capturedUrl = "";

    const mockResponse: ExamResultResponse = {
      id: "result-101",
      testId: "ets-2024-test-1",
      testTitle: "TOEIC Full Practice Test 1",
      listeningScore: 450,
      readingScore: 430,
      totalScore: 880,
      score: 185,
      totalQuestions: 200,
      accuracyPct: 92,
      timeSpentSeconds: 5200,
      completedAt: new Date().toISOString(),
      userAnswers: { 1: 0, 2: 1 },
      gradedQuestions: [
        {
          id: 1,
          isCorrect: true,
          userAnswer: 0,
          correctAnswer: 0,
          explanation: "Đáp án A chính xác theo cấu trúc ngữ pháp.",
        },
      ],
    };

    api.get = (async (url: string) => {
      capturedUrl = url;
      return mockResponse;
    }) as any;

    const result = await fetchExamResultById("result-101");

    assert.equal(capturedUrl, "/exam-results/result-101");
    assert.ok(result);
    assert.equal(result.id, "result-101");
    assert.equal(result.totalScore, 880);
    assert.equal(result.listeningScore, 450);
    assert.equal(result.readingScore, 430);
  });

  test("should properly URI-encode special characters in result id", async () => {
    let capturedUrl = "";

    api.get = (async (url: string) => {
      capturedUrl = url;
      return {
        id: "res/special#1",
        testId: "test-special",
        totalScore: 500,
        score: 100,
        totalQuestions: 200,
        accuracyPct: 50,
        timeSpentSeconds: 3000,
        completedAt: new Date().toISOString(),
      };
    }) as any;

    await fetchExamResultById("res/special#1");
    assert.equal(capturedUrl, "/exam-results/res%2Fspecial%231");
  });

  test("should correctly unwrap envelope response { data: ExamResultResponse }", async () => {
    const mockEnvelope = {
      data: {
        id: "envelope-result-999",
        testId: "test-envelope",
        totalScore: 900,
        listeningScore: 460,
        readingScore: 440,
        score: 190,
        totalQuestions: 200,
        accuracyPct: 95,
        timeSpentSeconds: 4800,
        completedAt: new Date().toISOString(),
      },
    };

    api.get = (async () => {
      return mockEnvelope;
    }) as any;

    const result = await fetchExamResultById("envelope-result-999");
    assert.ok(result);
    assert.equal(result.id, "envelope-result-999");
    assert.equal(result.totalScore, 900);
  });

  test("should fallback to localStorage when backend API throws error", async () => {
    api.get = (async () => {
      throw new AppException("Backend down", { status: 503 });
    }) as any;

    localStorageMock.setItem(
      "scoreup_user_results_anon",
      JSON.stringify([
        {
          id: "cached-res-555",
          testId: "ets-cached",
          totalScore: 780,
          listeningScore: 400,
          readingScore: 380,
          score: 155,
          totalQuestions: 200,
          accuracyPct: 77,
          timeSpentSeconds: 4500,
          completedAt: new Date().toISOString(),
        },
      ])
    );

    const result = await fetchExamResultById("cached-res-555");
    assert.ok(result);
    assert.equal(result.id, "cached-res-555");
    assert.equal(result.totalScore, 780);
  });

  test("should return null immediately when id is empty or whitespace without network call", async () => {
    let callCount = 0;
    api.get = (async () => {
      callCount++;
      return null;
    }) as any;

    const res1 = await fetchExamResultById("");
    const res2 = await fetchExamResultById("   ");

    assert.equal(res1, null);
    assert.equal(res2, null);
    assert.equal(callCount, 0);
  });

  test("should expose fetchExamResultById on examResultService namespace", () => {
    assert.equal(typeof examResultService.fetchExamResultById, "function");
  });
});
