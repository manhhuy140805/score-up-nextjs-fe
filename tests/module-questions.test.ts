import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  addMcQuestionToModuleApi,
  updateMcQuestionInModuleApi,
  deleteMcQuestionFromModuleApi,
  studyModuleService,
  CreateMcQuestionPayload,
  UpdateMcQuestionPayload,
} from "../services/study-module.service";
import {
  addMcQuestionToModule,
  updateMcQuestionInModule,
  deleteMcQuestionFromModule,
  deleteMultipleMcQuestionsFromModule,
} from "../services/module.service";

describe("FE-43: ModuleItems - Quản lý Câu hỏi Trắc nghiệm trong Học phần (Questions CRUD)", () => {
  let originalPost: typeof api.post;
  let originalPut: typeof api.put;
  let originalDelete: typeof api.delete;

  beforeEach(() => {
    originalPost = api.post;
    originalPut = api.put;
    originalDelete = api.delete;
  });

  afterEach(() => {
    api.post = originalPost;
    api.put = originalPut;
    api.delete = originalDelete;
  });

  describe("1. POST /api/v1/study-modules/:id/questions - addMcQuestionToModuleApi", () => {
    const samplePayload: CreateMcQuestionPayload = {
      question: "Ms. Tanaka will lead the discussion on corporate restructuring ------- next Tuesday.",
      options: ["scheduled", "scheduling", "schedule", "schedules"],
      answer: 0,
      explanation: "Chọn dạng quá khứ phân từ/tính từ bổ nghĩa cho danh từ discussion.",
    };

    test("should send POST request to /study-modules/:id/questions with trimmed payload", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.post = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return {
          success: true,
          data: {
            id: "mc-101",
            ...body,
            createdAt: new Date().toISOString(),
          },
        };
      }) as any;

      const result = await addMcQuestionToModuleApi("mod-mc-1", samplePayload);

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-mc-1/questions");
      assert.strictEqual(capturedBody.question, samplePayload.question);
      assert.deepStrictEqual(capturedBody.options, samplePayload.options);
      assert.strictEqual(capturedBody.answer, 0);
      assert.strictEqual(capturedBody.explanation, samplePayload.explanation);
    });

    test("should return false immediately when moduleId or question is blank", async () => {
      let called = false;
      api.post = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await addMcQuestionToModuleApi("   ", samplePayload);
      const resBlankQuestion = await addMcQuestionToModuleApi("mod-1", {
        ...samplePayload,
        question: "  ",
      });

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resBlankQuestion, false);
      assert.strictEqual(called, false);
    });

    test("should URL-encode special characters in moduleId", async () => {
      let capturedPath = "";
      api.post = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      await addMcQuestionToModuleApi("module with space", samplePayload);
      assert.strictEqual(capturedPath, "/study-modules/module%20with%20space/questions");
    });

    test("should handle backend AppException and return false", async () => {
      api.post = (async () => {
        throw new AppException("Invalid question data", { status: 400 });
      }) as any;

      const result = await addMcQuestionToModuleApi("mod-1", samplePayload);
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export addMcQuestionToModuleApi", () => {
      assert.strictEqual(typeof studyModuleService.addMcQuestionToModuleApi, "function");
    });
  });

  describe("2. PUT /api/v1/study-modules/:id/questions/:mcId - updateMcQuestionInModuleApi", () => {
    const updatePayload: UpdateMcQuestionPayload = {
      question: "Updated question content?",
      options: ["Option A", "Option B", "Option C", "Option D"],
      answer: 2,
      explanation: "Giải thích đã được cập nhật.",
    };

    test("should send PUT request to /study-modules/:id/questions/:mcId with payload", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.put = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return { success: true };
      }) as any;

      const result = await updateMcQuestionInModuleApi("mod-mc-1", "mc-question-99", updatePayload);

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-mc-1/questions/mc-question-99");
      assert.strictEqual(capturedBody.question, "Updated question content?");
      assert.strictEqual(capturedBody.answer, 2);
    });

    test("should URL-encode moduleId and mcId", async () => {
      let capturedPath = "";
      api.put = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      await updateMcQuestionInModuleApi("mod space 1", "mc#item/1", updatePayload);
      assert.strictEqual(capturedPath, "/study-modules/mod%20space%201/questions/mc%23item%2F1");
    });

    test("should return false immediately when moduleId or mcId is blank", async () => {
      let called = false;
      api.put = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await updateMcQuestionInModuleApi("", "mc-1", updatePayload);
      const resBlankMcId = await updateMcQuestionInModuleApi("mod-1", "   ", updatePayload);

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resBlankMcId, false);
      assert.strictEqual(called, false);
    });

    test("should handle backend 404/500 AppException gracefully and return false", async () => {
      api.put = (async () => {
        throw new AppException("Question not found", { status: 404 });
      }) as any;

      const result = await updateMcQuestionInModuleApi("mod-1", "mc-missing", updatePayload);
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export updateMcQuestionInModuleApi", () => {
      assert.strictEqual(typeof studyModuleService.updateMcQuestionInModuleApi, "function");
    });
  });

  describe("3. DELETE /api/v1/study-modules/:id/questions/:mcId - deleteMcQuestionFromModuleApi", () => {
    test("should send DELETE request to /study-modules/:id/questions/:mcId", async () => {
      let capturedPath = "";

      api.delete = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const result = await deleteMcQuestionFromModuleApi("mod-mc-1", "mc-del-45");

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-mc-1/questions/mc-del-45");
    });

    test("should return false immediately when moduleId or mcId is blank", async () => {
      let called = false;
      api.delete = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await deleteMcQuestionFromModuleApi("   ", "mc-1");
      const resBlankMcId = await deleteMcQuestionFromModuleApi("mod-1", "");

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resBlankMcId, false);
      assert.strictEqual(called, false);
    });

    test("should handle backend error gracefully and return false", async () => {
      api.delete = (async () => {
        throw new AppException("Internal server error", { status: 500 });
      }) as any;

      const result = await deleteMcQuestionFromModuleApi("mod-1", "mc-err");
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export deleteMcQuestionFromModuleApi", () => {
      assert.strictEqual(typeof studyModuleService.deleteMcQuestionFromModuleApi, "function");
    });
  });

  describe("4. Backward Compatibility & Zero Firebase Delegation in module.service.ts", () => {
    test("addMcQuestionToModule should delegate to REST API without Firebase", async () => {
      let capturedPath = "";
      api.post = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const res = await addMcQuestionToModule("mod-delegate-mc", {
        question: "Sample test question?",
        options: ["A", "B", "C", "D"],
        answer: 1,
        explanation: "Detail explanation",
      });

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-delegate-mc/questions");
    });

    test("updateMcQuestionInModule should delegate to REST API without Firebase", async () => {
      let capturedPath = "";
      api.put = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const res = await updateMcQuestionInModule("mod-delegate-mc", "mc-update-1", {
        question: "Updated question?",
        options: ["A", "B", "C", "D"],
        answer: 2,
        explanation: "Updated explanation",
      });

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-delegate-mc/questions/mc-update-1");
    });

    test("deleteMcQuestionFromModule should delegate to REST API without Firebase", async () => {
      let capturedPath = "";
      api.delete = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const res = await deleteMcQuestionFromModule("mod-delegate-mc", "mc-del-9");

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-delegate-mc/questions/mc-del-9");
    });

    test("deleteMultipleMcQuestionsFromModule should delegate each id via REST API", async () => {
      const capturedPaths: string[] = [];
      api.delete = (async (path: string) => {
        capturedPaths.push(path);
        return { success: true };
      }) as any;

      const res = await deleteMultipleMcQuestionsFromModule("mod-delegate-mc", ["mc-1", "mc-2", "mc-3"]);

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPaths.length, 3);
      assert.strictEqual(capturedPaths[0], "/study-modules/mod-delegate-mc/questions/mc-1");
      assert.strictEqual(capturedPaths[1], "/study-modules/mod-delegate-mc/questions/mc-2");
      assert.strictEqual(capturedPaths[2], "/study-modules/mod-delegate-mc/questions/mc-3");
    });
  });
});
