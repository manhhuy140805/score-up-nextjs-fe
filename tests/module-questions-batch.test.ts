import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  addBatchQuestionsToModuleApi,
  studyModuleService,
  CreateMcQuestionPayload,
} from "../services/study-module.service";
import { addParsedQuestionsToModule } from "../services/module.service";

describe("FE-44: ModuleItems - Import Hàng loạt Câu hỏi Trắc nghiệm (Batch API)", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  describe("1. POST /api/v1/study-modules/:id/questions/batch - addBatchQuestionsToModuleApi", () => {
    const sampleQuestions: CreateMcQuestionPayload[] = [
      {
        question: "   The executive committee will review the quarterly report ------- Thursday.   ",
        options: ["on", "at", "in", "by"],
        answer: 0,
        explanation: "Dùng giới từ 'on' trước ngày trong tuần.",
      },
      {
        question: "All passengers must display their boarding passes ------- entering the gate.",
        options: ["before", "prior", "ahead", "earlier"],
        answer: 0,
        explanation: "'Before' là giới từ đi kèm với V-ing.",
      },
      {
        question: "The newly hired accountant demonstrated ------- analytical skills.",
        options: ["exceptional", "exception", "exceptionally", "excepting"],
        answer: 0,
        explanation: "Cần một tính từ đứng trước cụm danh từ 'analytical skills'.",
      },
    ];

    test("should send POST request to /study-modules/:id/questions/batch with trimmed payload", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.post = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return {
          success: true,
          count: body.questions.length,
          data: body.questions,
        };
      }) as any;

      const result = await addBatchQuestionsToModuleApi("mod-mc-batch-1", sampleQuestions);

      assert.strictEqual(result, true);
      assert.strictEqual(
        capturedPath,
        "/study-modules/mod-mc-batch-1/questions/batch"
      );
      assert.ok(Array.isArray(capturedBody.questions));
      assert.strictEqual(capturedBody.questions.length, 3);
      assert.strictEqual(
        capturedBody.questions[0].question,
        "The executive committee will review the quarterly report ------- Thursday."
      );
      assert.deepStrictEqual(capturedBody.questions[0].options, ["on", "at", "in", "by"]);
      assert.strictEqual(capturedBody.questions[0].answer, 0);
    });

    test("should filter out invalid questions with blank text or fewer than 2 options", async () => {
      let capturedBody: any = null;

      api.post = (async (_path: string, body: any) => {
        capturedBody = body;
        return { success: true };
      }) as any;

      const mixedQuestions: CreateMcQuestionPayload[] = [
        {
          question: "Valid question here?",
          options: ["Opt A", "Opt B", "Opt C", "Opt D"],
          answer: 1,
        },
        {
          question: "   ",
          options: ["A", "B", "C", "D"],
          answer: 0,
        },
        {
          question: "Question with only 1 option",
          options: ["Single option"],
          answer: 0,
        },
      ];

      const result = await addBatchQuestionsToModuleApi("mod-1", mixedQuestions);
      assert.strictEqual(result, true);
      assert.strictEqual(capturedBody.questions.length, 1);
      assert.strictEqual(capturedBody.questions[0].question, "Valid question here?");
    });

    test("should normalize invalid answer index to 0", async () => {
      let capturedBody: any = null;

      api.post = (async (_path: string, body: any) => {
        capturedBody = body;
        return { success: true };
      }) as any;

      const outOfBoundsQuestion: CreateMcQuestionPayload[] = [
        {
          question: "Question with out of bounds answer?",
          options: ["A", "B", "C", "D"],
          answer: 99, // out of bounds
        },
      ];

      const result = await addBatchQuestionsToModuleApi("mod-1", outOfBoundsQuestion);
      assert.strictEqual(result, true);
      assert.strictEqual(capturedBody.questions[0].answer, 0);
    });

    test("should return false immediately when moduleId is blank or list has no valid questions", async () => {
      let called = false;
      api.post = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await addBatchQuestionsToModuleApi("   ", sampleQuestions);
      const resEmptyList = await addBatchQuestionsToModuleApi("mod-1", []);
      const resAllInvalid = await addBatchQuestionsToModuleApi("mod-1", [
        { question: "   ", options: [], answer: 0 },
      ]);

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resEmptyList, false);
      assert.strictEqual(resAllInvalid, false);
      assert.strictEqual(called, false);
    });

    test("should URL-encode special characters in moduleId", async () => {
      let capturedPath = "";
      api.post = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      await addBatchQuestionsToModuleApi("module space 123", sampleQuestions);
      assert.strictEqual(
        capturedPath,
        "/study-modules/module%20space%20123/questions/batch"
      );
    });

    test("should handle backend AppException gracefully and return false", async () => {
      api.post = (async () => {
        throw new AppException("Internal server error", { status: 500 });
      }) as any;

      const result = await addBatchQuestionsToModuleApi("mod-1", sampleQuestions);
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export addBatchQuestionsToModuleApi", () => {
      assert.strictEqual(
        typeof studyModuleService.addBatchQuestionsToModuleApi,
        "function"
      );
    });
  });

  describe("2. addParsedQuestionsToModule delegation to Batch REST API", () => {
    test("should call /questions/batch in a single request instead of looping single endpoints", async () => {
      let callCount = 0;
      let capturedPath = "";
      let capturedBody: any = null;

      api.post = (async (path: string, body: any) => {
        callCount += 1;
        capturedPath = path;
        capturedBody = body;
        return { success: true };
      }) as any;

      const res = await addParsedQuestionsToModule("mod-batch-parsed", [
        { question: "Q1?", options: ["A", "B", "C", "D"], answer: 0 },
        { question: "Q2?", options: ["A", "B", "C", "D"], answer: 1 },
        { question: "Q3?", options: ["A", "B", "C", "D"], answer: 2 },
      ]);

      assert.strictEqual(res, true);
      assert.strictEqual(callCount, 1);
      assert.strictEqual(
        capturedPath,
        "/study-modules/mod-batch-parsed/questions/batch"
      );
      assert.strictEqual(capturedBody.questions.length, 3);
    });
  });
});
