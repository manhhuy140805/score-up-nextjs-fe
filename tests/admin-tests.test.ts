import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  testService,
  createTest,
  updateTest,
  deleteTest,
  updateTestQuestions,
  updateTestReading,
} from "../services/test.service";
import { adminService } from "../services/admin.service";
import { api, AppException } from "../lib/api-client";
import { ToeicTest, Question, ReadingArticle } from "../types";
import { invalidateMemoryCache } from "../services/cache.service";

describe("testService & adminService - Tests Management, Questions & Reading (FE-20)", () => {
  let originalPost: typeof api.post;
  let originalPut: typeof api.put;
  let originalDelete: typeof api.delete;

  beforeEach(() => {
    originalPost = api.post;
    originalPut = api.put;
    originalDelete = api.delete;
    invalidateMemoryCache();
  });

  afterEach(() => {
    api.post = originalPost;
    api.put = originalPut;
    api.delete = originalDelete;
    invalidateMemoryCache();
  });

  describe("POST /api/v1/tests - createTest", () => {
    test("should successfully create a new TOEIC test via POST /tests", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      const mockCreatedTest: ToeicTest = {
        id: "test_new_101",
        title: "ETS TOEIC 2026 Test 01",
        description: "Bộ đề chuẩn format ETS 2026",
        category: "ETS TOEIC",
        moduleType: "real_exam",
        questions: [],
      };

      api.post = (async (url: string, body?: unknown) => {
        calledUrl = url;
        calledBody = body;
        return mockCreatedTest;
      }) as unknown as typeof api.post;

      const payload: Omit<ToeicTest, "id"> = {
        title: "ETS TOEIC 2026 Test 01",
        description: "Bộ đề chuẩn format ETS 2026",
        category: "ETS TOEIC",
        moduleType: "real_exam",
        questions: [],
      };

      const result = await createTest(payload);

      assert.strictEqual(calledUrl, "/tests");
      assert.deepStrictEqual(calledBody, payload);
      assert.strictEqual(result?.id, "test_new_101");
      assert.strictEqual(result?.title, "ETS TOEIC 2026 Test 01");
    });

    test("should reject with AppException when test title is empty or missing", async () => {
      await assert.rejects(
        async () => {
          await createTest({ title: "   " });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_TEST_PAYLOAD");
          return true;
        }
      );
    });

    test("should propagate AppException when backend fails to create test", async () => {
      api.post = (async () => {
        throw new AppException("Failed to create test", {
          status: 500,
          code: "TEST_CREATION_FAILED",
        });
      }) as unknown as typeof api.post;

      await assert.rejects(
        async () => {
          await createTest({ title: "Valid Title" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 500);
          assert.strictEqual(err.code, "TEST_CREATION_FAILED");
          return true;
        }
      );
    });
  });

  describe("PUT /api/v1/tests/:id - updateTest", () => {
    test("should update test metadata via PUT /tests/:id", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.put = (async (url: string, body?: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as unknown as typeof api.put;

      const ok = await updateTest("test_toeic_99", {
        title: "ETS TOEIC 2026 Updated",
        category: "Luyện thi cấp tốc",
      });

      assert.strictEqual(calledUrl, "/tests/test_toeic_99");
      assert.deepStrictEqual(calledBody, {
        title: "ETS TOEIC 2026 Updated",
        category: "Luyện thi cấp tốc",
      });
      assert.strictEqual(ok, true);
    });

    test("should reject with AppException when testId is empty", async () => {
      await assert.rejects(
        async () => {
          await updateTest("   ", { title: "Title" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_TEST_ID");
          return true;
        }
      );
    });

    test("should propagate AppException when backend update fails", async () => {
      api.put = (async () => {
        throw new AppException("Test not found", {
          status: 404,
          code: "TEST_NOT_FOUND",
        });
      }) as unknown as typeof api.put;

      await assert.rejects(
        async () => {
          await updateTest("non_existent_id", { title: "New Title" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 404);
          assert.strictEqual(err.code, "TEST_NOT_FOUND");
          return true;
        }
      );
    });
  });

  describe("DELETE /api/v1/tests/:id - deleteTest", () => {
    test("should delete test via DELETE /tests/:id", async () => {
      let calledUrl = "";

      api.delete = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as unknown as typeof api.delete;

      const ok = await deleteTest("test_obsolete_88");

      assert.strictEqual(calledUrl, "/tests/test_obsolete_88");
      assert.strictEqual(ok, true);
    });

    test("should reject with AppException when testId is blank", async () => {
      await assert.rejects(
        async () => {
          await deleteTest("   ");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_TEST_ID");
          return true;
        }
      );
    });

    test("should propagate AppException when delete fails", async () => {
      api.delete = (async () => {
        throw new AppException("Cannot delete test with results", {
          status: 400,
          code: "DELETE_CONFLICT",
        });
      }) as unknown as typeof api.delete;

      await assert.rejects(
        async () => {
          await deleteTest("locked_test");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "DELETE_CONFLICT");
          return true;
        }
      );
    });
  });

  describe("PUT /api/v1/tests/:id/questions - updateTestQuestions", () => {
    test("should update test questions via PUT /tests/:id/questions", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      const mockQuestions: Question[] = [
        {
          id: 101,
          part: 5,
          partName: "Incomplete Sentences",
          question: "The newly hired accountant has shown exceptional ______.",
          options: ["competence", "competently", "compete", "competitor"],
          answer: 0,
          explanation: "Cần một danh từ sau tính từ exceptional.",
        },
      ];

      api.put = (async (url: string, body?: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as unknown as typeof api.put;

      const ok = await updateTestQuestions("test_toeic_101", mockQuestions);

      assert.strictEqual(calledUrl, "/tests/test_toeic_101/questions");
      assert.deepStrictEqual(calledBody, { questions: mockQuestions });
      assert.strictEqual(ok, true);
    });

    test("should reject with AppException when testId is blank in updateTestQuestions", async () => {
      await assert.rejects(
        async () => {
          await updateTestQuestions("  ", []);
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_TEST_ID");
          return true;
        }
      );
    });

    test("should propagate AppException when updateTestQuestions fails on backend", async () => {
      api.put = (async () => {
        throw new AppException("Invalid question format", {
          status: 422,
          code: "VALIDATION_FAILED",
        });
      }) as unknown as typeof api.put;

      await assert.rejects(
        async () => {
          await updateTestQuestions("test_id", []);
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 422);
          assert.strictEqual(err.code, "VALIDATION_FAILED");
          return true;
        }
      );
    });
  });

  describe("PUT /api/v1/tests/:id/reading - updateTestReading", () => {
    test("should update reading passage via PUT /tests/:id/reading", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      const mockArticle: ReadingArticle = {
        title: "Modern Remote Work Trends",
        content: "Remote work continues to redefine organizational productivity...",
        targetWords: ["productivity", "organizational", "redefine"],
        createdAt: "2026-11-24T00:00:00Z",
        updatedAt: "2026-11-24T00:00:00Z",
      };

      api.put = (async (url: string, body?: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as unknown as typeof api.put;

      const ok = await updateTestReading("test_toeic_101", mockArticle, "B2-C1");

      assert.strictEqual(calledUrl, "/tests/test_toeic_101/reading");
      assert.strictEqual(ok, true);
      assert.ok(calledBody !== null && typeof calledBody === "object");
      assert.strictEqual((calledBody as Record<string, unknown>).level, "B2-C1");
    });

    test("should reject with AppException when testId is blank in updateTestReading", async () => {
      await assert.rejects(
        async () => {
          await updateTestReading("  ", { content: "Sample" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_TEST_ID");
          return true;
        }
      );
    });

    test("should propagate AppException when updateTestReading fails", async () => {
      api.put = (async () => {
        throw new AppException("Reading article payload too large", {
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
        });
      }) as unknown as typeof api.put;

      await assert.rejects(
        async () => {
          await updateTestReading("test_id", { content: "Too large" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 413);
          assert.strictEqual(err.code, "PAYLOAD_TOO_LARGE");
          return true;
        }
      );
    });
  });

  describe("adminService integration & aliases", () => {
    test("should export tests management methods on adminService", async () => {
      assert.strictEqual(typeof adminService.createTest, "function");
      assert.strictEqual(typeof adminService.updateTestMetadata, "function");
      assert.strictEqual(typeof adminService.deleteTest, "function");
      assert.strictEqual(typeof adminService.updateTestQuestions, "function");
      assert.strictEqual(typeof adminService.updateTestReading, "function");
      assert.strictEqual(typeof testService.createTest, "function");
      assert.strictEqual(typeof testService.updateTestQuestions, "function");
      assert.strictEqual(typeof testService.updateTestReading, "function");
    });
  });
});
