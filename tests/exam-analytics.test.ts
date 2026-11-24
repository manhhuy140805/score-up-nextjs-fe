import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  getExamAnalyticsTrends,
  computeAnalyticsTrendsFallback,
  TOEIC_PARTS_INFO,
} from "../services/exam.service";
import { ExamAnalyticsTrendsResponse, ExamResultHistory } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("examAnalyticsService - FE-57 TOEIC Analytics & Part Recommendations", () => {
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

  describe("getExamAnalyticsTrends - GET /api/v1/exam-results/analytics/trends", () => {
    test("should call GET /api/v1/exam-results/analytics/trends with timeRange and limit parameters", async () => {
      let capturedUrl = "";
      let capturedConfig: any = null;

      const mockResponse: ExamAnalyticsTrendsResponse = {
        timeRange: "30d",
        trends: [
          {
            id: "trend-1",
            testId: "test-01",
            testTitle: "ETS 2024 Test 1",
            date: "2026-11-20",
            listeningScore: 400,
            readingScore: 350,
            totalScore: 750,
            accuracyPct: 78,
          },
        ],
        partBreakdown: [
          {
            part: 1,
            partName: "Part 1: Photographs",
            section: "listening",
            totalQuestions: 6,
            correctCount: 5,
            accuracyPct: 83,
          },
          {
            part: 5,
            partName: "Part 5: Incomplete Sentences",
            section: "reading",
            totalQuestions: 30,
            correctCount: 15,
            accuracyPct: 50,
          },
        ],
        weakParts: [
          {
            part: 5,
            partName: "Part 5: Incomplete Sentences",
            section: "reading",
            accuracyPct: 50,
            recommendationReason: "Ngữ pháp còn yếu",
            targetPracticeUrl: "/community-tests?part=5",
          },
        ],
        summary: {
          totalExams: 1,
          averageTotalScore: 750,
          highestTotalScore: 750,
          averageListeningScore: 400,
          averageReadingScore: 350,
        },
      };

      api.get = (async (url: string, config?: any) => {
        capturedUrl = url;
        capturedConfig = config;
        return { data: mockResponse };
      }) as any;

      const result = await getExamAnalyticsTrends("7d", 15);

      assert.equal(capturedUrl, "/exam-results/analytics/trends");
      assert.deepEqual(capturedConfig?.params, { timeRange: "7d", limit: 15 });
      assert.equal(result.trends.length, 1);
      assert.equal(result.trends[0].totalScore, 750);
      assert.equal(result.weakParts[0].part, 5);
    });

    test("should handle un-enveloped response format directly", async () => {
      const directResponse: ExamAnalyticsTrendsResponse = {
        timeRange: "all",
        trends: [],
        partBreakdown: [],
        weakParts: [],
        summary: {
          totalExams: 0,
          averageTotalScore: 0,
          highestTotalScore: 0,
          averageListeningScore: 0,
          averageReadingScore: 0,
        },
      };

      api.get = (async () => directResponse) as any;

      const result = await getExamAnalyticsTrends("all");
      assert.equal(result.timeRange, "all");
      assert.equal(result.summary.totalExams, 0);
    });

    test("should fall back gracefully to local calculation when backend API fails", async () => {
      // Mock failure
      api.get = (async () => {
        throw new AppException("API unavailable", { status: 503 });
      }) as any;

      // Seed local storage with past results
      const localResults: ExamResultHistory[] = [
        {
          id: "local-1",
          testId: "test-toeic-1",
          testTitle: "Mini Test 1",
          score: 16,
          totalQuestions: 20,
          accuracyPct: 80,
          userAnswers: {},
          listeningScore: 410,
          readingScore: 390,
          totalScore: 800,
          completedAt: new Date().toISOString(),
        },
      ];
      mockStorage.set("scoreup_user_results_anon", JSON.stringify(localResults));

      const result = await getExamAnalyticsTrends("30d");

      assert.ok(result);
      assert.equal(result.trends.length, 1);
      assert.equal(result.trends[0].totalScore, 800);
      assert.equal(result.partBreakdown.length, 7);
      assert.equal(result.weakParts.length, 2);
    });
  });

  describe("computeAnalyticsTrendsFallback", () => {
    test("should return empty state values when no exam results exist", async () => {
      mockStorage.clear();
      api.get = (async () => {
        throw new Error("No network");
      }) as any;

      const result = await computeAnalyticsTrendsFallback("30d");

      assert.equal(result.trends.length, 0);
      assert.equal(result.summary.totalExams, 0);
      assert.equal(result.summary.highestTotalScore, 0);
      assert.equal(result.partBreakdown.length, 7);
    });

    test("should correctly filter results within 7d time range", async () => {
      const now = Date.now();
      const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();
      const tenDaysAgo = new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString();

      const localResults: ExamResultHistory[] = [
        {
          id: "recent-test",
          testId: "test-recent",
          testTitle: "Recent Test",
          score: 17,
          totalQuestions: 20,
          accuracyPct: 85,
          userAnswers: {},
          totalScore: 850,
          completedAt: threeDaysAgo,
        },
        {
          id: "old-test",
          testId: "test-old",
          testTitle: "Old Test",
          score: 12,
          totalQuestions: 20,
          accuracyPct: 60,
          userAnswers: {},
          totalScore: 600,
          completedAt: tenDaysAgo,
        },
      ];
      mockStorage.set("scoreup_user_results_anon", JSON.stringify(localResults));
      api.get = (async () => {
        throw new Error("Offline");
      }) as any;

      const result7d = await computeAnalyticsTrendsFallback("7d");
      assert.equal(result7d.trends.length, 1);
      assert.equal(result7d.trends[0].testTitle, "Recent Test");

      const resultAll = await computeAnalyticsTrendsFallback("all");
      assert.equal(resultAll.trends.length, 2);
    });

    test("should identify the 2 weakest parts with practice CTA urls", async () => {
      const localResults: ExamResultHistory[] = [
        {
          id: "full-toeic",
          testId: "ets-full",
          testTitle: "ETS Full 2024",
          score: 130,
          totalQuestions: 200,
          accuracyPct: 65,
          userAnswers: {},
          totalScore: 650,
          completedAt: new Date().toISOString(),
        },
      ];
      mockStorage.set("scoreup_user_results_anon", JSON.stringify(localResults));
      api.get = (async () => {
        throw new Error("Offline");
      }) as any;

      const result = await computeAnalyticsTrendsFallback("all");
      assert.equal(result.weakParts.length, 2);
      assert.ok(result.weakParts[0].targetPracticeUrl.includes("/community-tests?part="));
      assert.ok(result.weakParts[1].targetPracticeUrl.includes("/community-tests?part="));
      assert.ok(result.weakParts[0].accuracyPct <= result.weakParts[1].accuracyPct);
    });
  });

  describe("TOEIC_PARTS_INFO metadata", () => {
    test("should contain accurate definitions for all 7 TOEIC Parts", () => {
      for (let p = 1; p <= 7; p++) {
        const info = TOEIC_PARTS_INFO[p];
        assert.ok(info, `Part ${p} must have metadata`);
        assert.ok(info.name.includes(`Part ${p}`));
        assert.ok(info.section === "listening" || info.section === "reading");
        assert.equal(info.practiceQuery, `part=${p}`);
      }
    });
  });
});
