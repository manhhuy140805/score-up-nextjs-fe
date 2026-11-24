import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  addVocabularyToModuleApi,
  updateVocabularyInModuleApi,
  deleteVocabularyFromModuleApi,
  studyModuleService,
  CreateVocabularyPayload,
  UpdateVocabularyPayload,
} from "../services/study-module.service";
import {
  addVocabularyToModule,
  updateVocabularyInModule,
  deleteVocabularyFromModule,
  deleteMultipleVocabulariesFromModule,
  addMultipleVocabulariesToModule,
} from "../services/module.service";

describe("FE-41: ModuleItems - Quản lý Thẻ Từ vựng trong Học phần (Items CRUD)", () => {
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

  describe("1. POST /api/v1/study-modules/:id/vocabularies - addVocabularyToModuleApi", () => {
    const samplePayload: CreateVocabularyPayload = {
      word: "initiative",
      pos: "n.",
      meaning: "Sáng kiến, sự khởi xướng",
      example: "She took the initiative to propose the project.",
      exampleVi: "Cô ấy đã chủ động đề xuất dự án.",
      note: "Từ quan trọng Part 7",
      ipa: "/ɪˈnɪʃətɪv/",
      distractors: ["initiation", "initiate", "initiator"],
    };

    test("should send POST request to /study-modules/:id/vocabularies with trimmed payload", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.post = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return {
          success: true,
          data: {
            id: "vocab-new-1",
            ...body,
            createdAt: new Date().toISOString(),
          },
        };
      }) as any;

      const result = await addVocabularyToModuleApi("mod-123", samplePayload);

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-123/vocabularies");
      assert.strictEqual(capturedBody.word, "initiative");
      assert.strictEqual(capturedBody.pos, "n.");
      assert.strictEqual(capturedBody.meaning, "Sáng kiến, sự khởi xướng");
      assert.strictEqual(capturedBody.ipa, "/ɪˈnɪʃətɪv/");
      assert.deepStrictEqual(capturedBody.distractors, ["initiation", "initiate", "initiator"]);
    });

    test("should return false immediately when moduleId or word is blank", async () => {
      let called = false;
      api.post = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await addVocabularyToModuleApi("   ", samplePayload);
      const resBlankWord = await addVocabularyToModuleApi("mod-123", {
        ...samplePayload,
        word: "  ",
      });

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resBlankWord, false);
      assert.strictEqual(called, false);
    });

    test("should handle backend AppException gracefully and return false", async () => {
      api.post = (async () => {
        throw new AppException("Failed to add vocabulary", { status: 400 });
      }) as any;

      const result = await addVocabularyToModuleApi("mod-123", samplePayload);
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export addVocabularyToModuleApi", () => {
      assert.strictEqual(typeof studyModuleService.addVocabularyToModuleApi, "function");
    });
  });

  describe("2. PUT /api/v1/study-modules/:id/vocabularies/:vocabId - updateVocabularyInModuleApi", () => {
    const updatePayload: UpdateVocabularyPayload = {
      word: "renovate",
      pos: "v.",
      meaning: "Cải tạo, nâng cấp",
      example: "The company will renovate the old office.",
      ipa: "/ˈrenəveɪt/",
    };

    test("should send PUT request to /study-modules/:id/vocabularies/:vocabId with payload", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.put = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return { success: true };
      }) as any;

      const result = await updateVocabularyInModuleApi("mod-123", "vocab-999", updatePayload);

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-123/vocabularies/vocab-999");
      assert.strictEqual(capturedBody.word, "renovate");
      assert.strictEqual(capturedBody.meaning, "Cải tạo, nâng cấp");
    });

    test("should properly URL-encode moduleId and vocabId in path", async () => {
      let capturedPath = "";

      api.put = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      await updateVocabularyInModuleApi("module space 1", "vocab/with/slash", updatePayload);
      assert.strictEqual(
        capturedPath,
        "/study-modules/module%20space%201/vocabularies/vocab%2Fwith%2Fslash"
      );
    });

    test("should return false immediately when moduleId or vocabId is blank", async () => {
      let called = false;
      api.put = (async () => {
        called = true;
        return {};
      }) as any;

      const resNoModule = await updateVocabularyInModuleApi("", "vocab-1", updatePayload);
      const resNoVocab = await updateVocabularyInModuleApi("mod-1", "  ", updatePayload);

      assert.strictEqual(resNoModule, false);
      assert.strictEqual(resNoVocab, false);
      assert.strictEqual(called, false);
    });

    test("should handle backend 404/500 AppException and return false", async () => {
      api.put = (async () => {
        throw new AppException("Vocabulary not found", { status: 404 });
      }) as any;

      const result = await updateVocabularyInModuleApi("mod-123", "vocab-404", updatePayload);
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export updateVocabularyInModuleApi", () => {
      assert.strictEqual(typeof studyModuleService.updateVocabularyInModuleApi, "function");
    });
  });

  describe("3. DELETE /api/v1/study-modules/:id/vocabularies/:vocabId - deleteVocabularyFromModuleApi", () => {
    test("should send DELETE request to /study-modules/:id/vocabularies/:vocabId", async () => {
      let capturedPath = "";

      api.delete = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const result = await deleteVocabularyFromModuleApi("mod-123", "vocab-delete-1");

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-123/vocabularies/vocab-delete-1");
    });

    test("should return false immediately when moduleId or vocabId is blank", async () => {
      let called = false;
      api.delete = (async () => {
        called = true;
        return {};
      }) as any;

      const resBlankModule = await deleteVocabularyFromModuleApi(" ", "vocab-1");
      const resBlankVocab = await deleteVocabularyFromModuleApi("mod-1", "");

      assert.strictEqual(resBlankModule, false);
      assert.strictEqual(resBlankVocab, false);
      assert.strictEqual(called, false);
    });

    test("should handle backend error gracefully and return false", async () => {
      api.delete = (async () => {
        throw new AppException("Internal server error", { status: 500 });
      }) as any;

      const result = await deleteVocabularyFromModuleApi("mod-123", "vocab-err");
      assert.strictEqual(result, false);
    });

    test("studyModuleService should export deleteVocabularyFromModuleApi", () => {
      assert.strictEqual(typeof studyModuleService.deleteVocabularyFromModuleApi, "function");
    });
  });

  describe("4. Backward Compatibility & Zero Firebase Delegation in module.service.ts", () => {
    test("addVocabularyToModule should delegate to REST API without Firebase", async () => {
      let capturedPath = "";
      api.post = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const res = await addVocabularyToModule("mod-delegate", {
        word: "strategy",
        pos: "n.",
        meaning: "Chiến lược",
      });

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-delegate/vocabularies");
    });

    test("updateVocabularyInModule should delegate to REST API without Firebase", async () => {
      let capturedPath = "";
      api.put = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const res = await updateVocabularyInModule("mod-delegate", "vocab-555", {
        word: "strategic",
        pos: "adj.",
        meaning: "Có tính chiến lược",
      });

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-delegate/vocabularies/vocab-555");
    });

    test("deleteVocabularyFromModule should delegate to REST API without Firebase", async () => {
      let capturedPath = "";
      api.delete = (async (path: string) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const res = await deleteVocabularyFromModule("mod-delegate", "vocab-555");

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-delegate/vocabularies/vocab-555");
    });

    test("addMultipleVocabulariesToModule should delegate each item via REST API", async () => {
      const capturedPaths: string[] = [];
      api.post = (async (path: string) => {
        capturedPaths.push(path);
        return { success: true };
      }) as any;

      const res = await addMultipleVocabulariesToModule("mod-multi", [
        { word: "word1", pos: "n.", meaning: "nghĩa 1" },
        { word: "word2", pos: "v.", meaning: "nghĩa 2" },
      ]);

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPaths.length, 2);
      assert.strictEqual(capturedPaths[0], "/study-modules/mod-multi/vocabularies");
      assert.strictEqual(capturedPaths[1], "/study-modules/mod-multi/vocabularies");
    });

    test("deleteMultipleVocabulariesFromModule should delegate each item via REST API", async () => {
      const capturedPaths: string[] = [];
      api.delete = (async (path: string) => {
        capturedPaths.push(path);
        return { success: true };
      }) as any;

      const res = await deleteMultipleVocabulariesFromModule("mod-multi", ["v1", "v2", "v3"]);

      assert.strictEqual(res, true);
      assert.strictEqual(capturedPaths.length, 3);
      assert.strictEqual(capturedPaths[0], "/study-modules/mod-multi/vocabularies/v1");
      assert.strictEqual(capturedPaths[1], "/study-modules/mod-multi/vocabularies/v2");
      assert.strictEqual(capturedPaths[2], "/study-modules/mod-multi/vocabularies/v3");
    });
  });
});
