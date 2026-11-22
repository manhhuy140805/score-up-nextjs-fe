import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  userService,
  fetchUserLearningStats,
  normalizeUserLearningStats,
} from "../services/user.service";
import { api, AppException } from "../lib/api-client";
import { UserLearningStats } from "../types";

describe("userService - Learning Stats & Dashboard (FE-08)", () => {
  let originalGet: typeof api.get;

  beforeEach(() => {
    originalGet = api.get;
  });

  afterEach(() => {
    api.get = originalGet;
  });

  describe("fetchUserLearningStats", () => {
    test("should fetch learning stats via GET /users/stats", async () => {
      let calledUrl = "";

      const mockStats: UserLearningStats = {
        completedExamsCount: 8,
        totalQuestionsPracticed: 320,
        totalVocabCount: 150,
        totalQuestionsStudied: 470,
        averageAccuracy: 78,
        totalModulesCount: 6,
        totalFoldersCount: 2,
        recentResults: [
          {
            id: "result-1",
            testId: "test-toeic-01",
            testTitle: "TOEIC Full Practice Test 01",
            score: 75,
            totalQuestions: 100,
            accuracyPct: 75,
            completedAt: "2026-11-20T14:30:00Z",
            userAnswers: {},
          },
          {
            id: "result-2",
            testId: "test-toeic-02",
            testTitle: "TOEIC Reading Mini Test 02",
            score: 42,
            totalQuestions: 50,
            accuracyPct: 84,
            completedAt: "2026-11-21T09:15:00Z",
            userAnswers: {},
          },
        ],
      };

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockStats;
      }) as unknown as typeof api.get;

      const result = await userService.getLearningStats();

      assert.strictEqual(calledUrl, "/users/stats");
      assert.strictEqual(result.completedExamsCount, 8);
      assert.strictEqual(result.totalQuestionsPracticed, 320);
      assert.strictEqual(result.totalVocabCount, 150);
      assert.strictEqual(result.totalQuestionsStudied, 470);
      assert.strictEqual(result.averageAccuracy, 78);
      assert.strictEqual(result.totalModulesCount, 6);
      assert.strictEqual(result.totalFoldersCount, 2);
      assert.strictEqual(result.recentResults.length, 2);
    });

    test("should query GET /users/:id/stats when explicit userId is provided", async () => {
      let calledUrl = "";

      api.get = (async (url: string) => {
        calledUrl = url;
        return {
          completedExamsCount: 3,
          averageAccuracy: 85,
        };
      }) as unknown as typeof api.get;

      const result = await fetchUserLearningStats("user-999");

      assert.strictEqual(calledUrl, "/users/user-999/stats");
      assert.strictEqual(result.completedExamsCount, 3);
      assert.strictEqual(result.averageAccuracy, 85);
    });

    test("should normalize missing or partial response fields with safe defaults", () => {
      const normalized = normalizeUserLearningStats(null);

      assert.strictEqual(normalized.completedExamsCount, 0);
      assert.strictEqual(normalized.totalQuestionsPracticed, 0);
      assert.strictEqual(normalized.totalVocabCount, 0);
      assert.strictEqual(normalized.totalQuestionsStudied, 0);
      assert.strictEqual(normalized.averageAccuracy, 0);
      assert.strictEqual(normalized.totalModulesCount, 0);
      assert.strictEqual(normalized.totalFoldersCount, 0);
      assert.deepStrictEqual(normalized.recentResults, []);
    });

    test("should compute totalQuestionsStudied if omitted in response", () => {
      const normalized = normalizeUserLearningStats({
        completedExamsCount: 5,
        totalQuestionsPracticed: 200,
        totalVocabCount: 100,
      });

      assert.strictEqual(normalized.totalQuestionsStudied, 300);
    });

    test("should propagate AppException when API call fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load user stats", {
          status: 500,
          code: "STATS_ERROR",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await userService.getLearningStats();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 500);
          assert.strictEqual(err.message, "Failed to load user stats");
          return true;
        }
      );
    });
  });
});
