import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  addBatchVocabulariesToModuleApi,
  studyModuleService,
  CreateVocabularyPayload,
} from "../services/study-module.service";
import { addMultipleVocabulariesToModule } from "../services/module.service";

describe("FE-42: ModuleItems - Import Hàng loạt Từ vựng từ Tệp Excel / CSV (Batch API)", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  describe("1. POST /api/v1/study-modules/:id/vocabularies/batch - addBatchVocabulariesToModuleApi", () => {
    const sampleBatch: CreateVocabularyPayload[] = [
      {
        word: "  collaborate  ",
        pos: "v",
        meaning: "cộng tác, hợp tác",
        example: "We need to collaborate with other teams.",
        exampleVi: "Chúng ta cần hợp tác với các nhóm khác.",
        ipa: "/kəˈlæb.ə.reɪt/",
      },
      {
        word: "efficient",
        pos: "adj",
        meaning: "hiệu quả, năng suất",
        example: "An efficient process saves time.",
        ipa: "/ɪˈfɪʃ.ənt/",
      },
      {
        word: "deadline",
        pos: "n",
        meaning: "hạn chót",
        distractors: ["deadlock", "deadly", "deaden"],
      },
    ];

    test("should send POST request to /study-modules/:id/vocabularies/batch with trimmed payload", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.post = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return {
          success: true,
          count: body.vocabularies.length,
          data: body.vocabularies,
        };
      }) as any;

      const result = await addBatchVocabulariesToModuleApi("mod-batch-101", sampleBatch);

      assert.strictEqual(result, true);
      assert.strictEqual(
        capturedPath,
        "/study-modules/mod-batch-101/vocabularies/batch"
      );
      assert.ok(Array.isArray(capturedBody.vocabularies));
      assert.strictEqual(capturedBody.vocabularies.length, 3);
      assert.strictEqual(capturedBody.vocabularies[0].word, "collaborate");
      assert.strictEqual(capturedBody.vocabularies[0].pos, "v");
      assert.strictEqual(capturedBody.vocabularies[0].ipa, "/kəˈlæb.ə.reɪt/");
      assert.deepStrictEqual(capturedBody.vocabularies[2].distractors, [
        "deadlock",
        "deadly",
        "deaden",
      ]);
    });

    test("should filter out items with empty words", async () => {
      let capturedBody: any = null;

      api.post = (async (_path: string, body: any) => {
        capturedBody = body;
        return { success: true };
      }) as any;

      const mixedBatch: CreateVocabularyPayload[] = [
        { word: "validWord", pos: "n", meaning: "có nghĩa" },
        { word: "   ", pos: "n", meaning: "từ trống" },
        { word: "", pos: "v", meaning: "rỗng hoàn toàn" },
      ];

      const result = await addBatchVocabulariesToModuleApi("mod-1", mixedBatch);
      assert.strictEqual(result, true);
      assert.strictEqual(capturedBody.vocabularies.length, 1);
      assert.strictEqual(capturedBody.vocabularies[0].word, "validWord");
    });

    test("should return false immediately when moduleId is blank or list has no valid words", async () => {
      let called = false;
      api.post = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await addBatchVocabulariesToModuleApi("   ", sampleBatch);
      const resEmptyList = await addBatchVocabulariesToModuleApi("mod-1", []);
      const resAllBlankWords = await addBatchVocabulariesToModuleApi("mod-1", [
        { word: "   ", pos: "n", meaning: "a" },
      ]);

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resEmptyList, false);
      assert.strictEqual(resAllBlankWords, false);
      assert.strictEqual(called, false);
    });

    test("should URL-encode special characters in moduleId", async () => {
      let capturedPath = "";
      api.post = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      await addBatchVocabulariesToModuleApi("module with space", sampleBatch);
      assert.strictEqual(
        capturedPath,
        "/study-modules/module%20with%20space/vocabularies/batch"
      );
    });

    test("should handle backend AppException and return false", async () => {
      api.post = (async () => {
        throw new AppException("Batch import payload too large", { status: 413 });
      }) as any;

      const result = await addBatchVocabulariesToModuleApi("mod-1", sampleBatch);
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export addBatchVocabulariesToModuleApi", () => {
      assert.strictEqual(
        typeof studyModuleService.addBatchVocabulariesToModuleApi,
        "function"
      );
    });
  });

  describe("2. addMultipleVocabulariesToModule delegation to Batch REST API", () => {
    test("should call /vocabularies/batch in a single request without looping single endpoints", async () => {
      let callCount = 0;
      let capturedPath = "";
      let capturedBody: any = null;

      api.post = (async (path: string, body: any) => {
        callCount += 1;
        capturedPath = path;
        capturedBody = body;
        return { success: true };
      }) as any;

      const res = await addMultipleVocabulariesToModule("mod-single-batch", [
        { word: "term1", pos: "n", meaning: "def1" },
        { word: "term2", pos: "v", meaning: "def2" },
        { word: "term3", pos: "adj", meaning: "def3" },
      ]);

      assert.strictEqual(res, true);
      assert.strictEqual(callCount, 1);
      assert.strictEqual(
        capturedPath,
        "/study-modules/mod-single-batch/vocabularies/batch"
      );
      assert.strictEqual(capturedBody.vocabularies.length, 3);
    });
  });
});
