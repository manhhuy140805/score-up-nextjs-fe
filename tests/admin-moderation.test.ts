import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  adminService,
  getAdminExamResults,
  getAdminStudyModules,
  deleteAdminStudyModule,
} from "../services/admin.service";
import { api, AppException } from "../lib/api-client";
import { ExamResultHistory, UserStudyModule } from "../types";

describe("adminService - Exam Results Monitoring & Study Modules Moderation (FE-18)", () => {
  let originalGet: typeof api.get;
  let originalDelete: typeof api.delete;

  beforeEach(() => {
    originalGet = api.get;
    originalDelete = api.delete;
  });

  afterEach(() => {
    api.get = originalGet;
    api.delete = originalDelete;
  });

  describe("getAdminExamResults", () => {
    test("should fetch exam results with default limit via GET /admin/exam-results", async () => {
      let calledUrl = "";
      let calledConfig: Record<string, unknown> | undefined;

      const mockResults: ExamResultHistory[] = [
        {
          id: "res_1",
          userId: "user_a",
          testId: "test_toeic_1",
          testTitle: "ETS 2024 Test 1",
          score: 850,
          accuracyPct: 88,
          totalQuestions: 200,
          completedAt: "2026-11-24T00:00:00Z",
          userAnswers: {},
        },
      ];

      api.get = (async (url: string, config?: Record<string, unknown>) => {
        calledUrl = url;
        calledConfig = config;
        return mockResults;
      }) as unknown as typeof api.get;

      const results = await getAdminExamResults();

      assert.strictEqual(calledUrl, "/admin/exam-results");
      assert.deepStrictEqual(
        (calledConfig as { params: { limit: number } }).params,
        { limit: 80 }
      );
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].id, "res_1");
      assert.strictEqual(results[0].score, 850);
    });

    test("should support custom number limit parameter", async () => {
      let calledConfig: Record<string, unknown> | undefined;

      api.get = (async (_url: string, config?: Record<string, unknown>) => {
        calledConfig = config;
        return [];
      }) as unknown as typeof api.get;

      await getAdminExamResults(35);

      assert.deepStrictEqual(
        (calledConfig as { params: { limit: number } }).params,
        { limit: 35 }
      );
    });

    test("should support query params object (limit, search, testId, userId)", async () => {
      let calledConfig: Record<string, unknown> | undefined;

      api.get = (async (_url: string, config?: Record<string, unknown>) => {
        calledConfig = config;
        return [];
      }) as unknown as typeof api.get;

      await adminService.getExamResults({
        limit: 20,
        search: "ETS 2024",
        testId: "toeic_ets_1",
        userId: "user_123",
      });

      assert.deepStrictEqual(
        (calledConfig as { params: Record<string, unknown> }).params,
        {
          limit: 20,
          search: "ETS 2024",
          testId: "toeic_ets_1",
          userId: "user_123",
        }
      );
    });

    test("should handle response envelope wrapped in { results: [...] } or { data: [...] }", async () => {
      api.get = (async () => {
        return {
          results: [
            {
              id: "res_envelope_1",
              userId: "user_b",
              testTitle: "Economy TOEIC Part 5",
            },
          ],
        };
      }) as unknown as typeof api.get;

      const results = await getAdminExamResults();
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].id, "res_envelope_1");

      api.get = (async () => {
        return {
          data: [
            {
              id: "res_data_1",
              userId: "user_c",
              testTitle: "Hacker TOEIC Part 7",
            },
          ],
        };
      }) as unknown as typeof api.get;

      const resultsData = await getAdminExamResults();
      assert.strictEqual(resultsData.length, 1);
      assert.strictEqual(resultsData[0].id, "res_data_1");
    });

    test("should return empty array if response is empty or null", async () => {
      api.get = (async () => null) as unknown as typeof api.get;
      const res = await getAdminExamResults();
      assert.deepStrictEqual(res, []);
    });

    test("should propagate AppException when getAdminExamResults fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load exam results", {
          status: 500,
          code: "SERVER_ERROR",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await getAdminExamResults();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 500);
          assert.strictEqual(err.code, "SERVER_ERROR");
          return true;
        }
      );
    });
  });

  describe("getAdminStudyModules", () => {
    test("should fetch public study modules via GET /admin/study-modules", async () => {
      let calledUrl = "";

      const mockModules: UserStudyModule[] = [
        {
          id: "mod_1",
          folderId: "folder_1",
          title: "600 Essential Words for the TOEIC",
          description: "Từ vựng trọng tâm theo chủ đề",
          userId: "user_teacher",
          authorName: "Thầy Hưng TOEIC",
          isPublic: true,
          allowedModes: ["flashcard"],
          createdAt: "2026-11-20T00:00:00Z",
          updatedAt: "2026-11-20T00:00:00Z",
          vocabularies: [],
        },
      ];

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockModules;
      }) as unknown as typeof api.get;

      const modules = await getAdminStudyModules();

      assert.strictEqual(calledUrl, "/admin/study-modules");
      assert.strictEqual(modules.length, 1);
      assert.strictEqual(modules[0].id, "mod_1");
      assert.strictEqual(modules[0].title, "600 Essential Words for the TOEIC");
    });

    test("should support filter params for study modules", async () => {
      let calledConfig: Record<string, unknown> | undefined;

      api.get = (async (_url: string, config?: Record<string, unknown>) => {
        calledConfig = config;
        return [];
      }) as unknown as typeof api.get;

      await adminService.getStudyModules({
        limit: 15,
        search: "Business English",
        isPublic: true,
      });

      assert.deepStrictEqual(
        (calledConfig as { params: Record<string, unknown> }).params,
        {
          limit: 15,
          search: "Business English",
          isPublic: true,
        }
      );
    });

    test("should handle response envelope wrapped in { modules: [...] } or { data: [...] }", async () => {
      api.get = (async () => {
        return {
          modules: [
            {
              id: "mod_envelope",
              title: "Financial Terminology",
              isPublic: true,
            },
          ],
        };
      }) as unknown as typeof api.get;

      const res = await getAdminStudyModules();
      assert.strictEqual(res.length, 1);
      assert.strictEqual(res[0].id, "mod_envelope");

      api.get = (async () => {
        return {
          data: [
            {
              id: "mod_data",
              title: "Marketing Collocations",
              isPublic: true,
            },
          ],
        };
      }) as unknown as typeof api.get;

      const resData = await getAdminStudyModules();
      assert.strictEqual(resData.length, 1);
      assert.strictEqual(resData[0].id, "mod_data");
    });

    test("should return empty array if response is empty or null", async () => {
      api.get = (async () => null) as unknown as typeof api.get;
      const res = await getAdminStudyModules();
      assert.deepStrictEqual(res, []);
    });

    test("should propagate AppException when getAdminStudyModules fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load study modules", {
          status: 500,
          code: "SERVER_ERROR",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await getAdminStudyModules();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 500);
          assert.strictEqual(err.code, "SERVER_ERROR");
          return true;
        }
      );
    });
  });

  describe("deleteAdminStudyModule", () => {
    test("should delete study module via DELETE /admin/study-modules/:id", async () => {
      let calledUrl = "";

      api.delete = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as unknown as typeof api.delete;

      const ok = await deleteAdminStudyModule("mod_spam_99");

      assert.strictEqual(calledUrl, "/admin/study-modules/mod_spam_99");
      assert.strictEqual(ok, true);
    });

    test("should reject with AppException when moduleId is blank", async () => {
      await assert.rejects(
        async () => {
          await deleteAdminStudyModule("   ");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_MODULE_ID");
          return true;
        }
      );
    });

    test("should propagate AppException when deletion fails on backend", async () => {
      api.delete = (async () => {
        throw new AppException("Module not found", {
          status: 404,
          code: "MODULE_NOT_FOUND",
        });
      }) as unknown as typeof api.delete;

      await assert.rejects(
        async () => {
          await adminService.deleteStudyModule("mod_not_exist");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 404);
          assert.strictEqual(err.code, "MODULE_NOT_FOUND");
          return true;
        }
      );
    });
  });
});
