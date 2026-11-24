import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api } from "../lib/api-client";
import {
  getModuleMastery,
  fetchModuleMastery,
  updateModuleMastery,
  updateMastery,
  studyModuleService,
} from "../services/study-module.service";
import { calculateMasteryTransitions } from "../features/learn/utils/learnRoundHelper";
import { ModuleMasteryResponseDto, UpdateMasteryItemDto } from "../types";

describe("FE-55: Learn - Đồng bộ Trạng thái Độ thuộc Từ vựng trong Học phần (Study Module Mastery)", () => {
  let originalGet: typeof api.get;
  let originalPut: typeof api.put;

  beforeEach(() => {
    originalGet = api.get;
    originalPut = api.put;
  });

  afterEach(() => {
    api.get = originalGet;
    api.put = originalPut;
  });

  describe("GET /api/v1/study-modules/:id/mastery - getModuleMastery", () => {
    test("should fetch module mastery with clean module ID", async () => {
      let capturedUrl = "";

      const mockResponse: ModuleMasteryResponseDto = {
        statusCode: 200,
        message: "Lấy tiến độ làm chủ từ vựng thành công",
        data: {
          moduleId: "module-toeic-1",
          userId: "user-123",
          totalItems: 5,
          notLearnedCount: 2,
          learningCount: 2,
          masteredCount: 1,
          progressPercentage: 40,
          items: {
            "1": "learning",
            "contract": "learning",
            "2": "mastered",
            "abide": "mastered",
            "3": "not_learned",
          },
          not_studiedCount: 2,
          familiarCount: 2,
        },
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockResponse;
      }) as any;

      const res = await getModuleMastery("module-toeic-1");
      assert.equal(capturedUrl, "/study-modules/module-toeic-1/mastery");
      assert.ok(res);
      assert.equal(res?.data.totalItems, 5);
      assert.equal(res?.data.masteredCount, 1);
      assert.equal(res?.data.learningCount, 2);
      assert.equal(res?.data.items["contract"], "learning");
      assert.equal(res?.data.items["abide"], "mastered");
    });

    test("should strip custom_module_test_ prefix when calling getModuleMastery", async () => {
      let capturedUrl = "";

      api.get = (async (url: string) => {
        capturedUrl = url;
        return {
          statusCode: 200,
          message: "Success",
          data: {
            moduleId: "module-xyz",
            userId: "u-1",
            totalItems: 0,
            notLearnedCount: 0,
            learningCount: 0,
            masteredCount: 0,
            progressPercentage: 0,
            items: {},
          },
        };
      }) as any;

      await getModuleMastery("custom_module_test_module-xyz");
      assert.equal(capturedUrl, "/study-modules/module-xyz/mastery");
    });

    test("should return null on empty moduleId", async () => {
      const res1 = await getModuleMastery("");
      assert.equal(res1, null);

      const res2 = await getModuleMastery("   ");
      assert.equal(res2, null);
    });

    test("should handle API errors gracefully and return null", async () => {
      api.get = (async () => {
        throw new Error("Network error or 404");
      }) as any;

      const res = await getModuleMastery("module-nonexistent");
      assert.equal(res, null);
    });

    test("fetchModuleMastery should be an alias of getModuleMastery", async () => {
      assert.equal(fetchModuleMastery, getModuleMastery);
    });
  });

  describe("PUT /api/v1/study-modules/:id/mastery - updateModuleMastery", () => {
    test("should update module mastery with items array payload", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      const mockResponse: ModuleMasteryResponseDto = {
        statusCode: 200,
        message: "Cập nhật tiến độ làm chủ từ vựng thành công",
        data: {
          moduleId: "module-toeic-1",
          userId: "user-123",
          totalItems: 2,
          notLearnedCount: 0,
          learningCount: 1,
          masteredCount: 1,
          progressPercentage: 75,
          items: {
            contract: "learning",
            abide: "mastered",
          },
        },
      };

      api.put = (async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return mockResponse;
      }) as any;

      const items: UpdateMasteryItemDto[] = [
        {
          itemId: "1",
          word: "contract",
          stage: "familiar",
          status: "learning",
          correctCount: 1,
          incorrectCount: 0,
        },
        {
          itemId: "2",
          word: "abide",
          stage: "mastered",
          status: "mastered",
          correctCount: 2,
          incorrectCount: 0,
        },
      ];

      const res = await updateModuleMastery("module-toeic-1", { items });
      assert.equal(capturedUrl, "/study-modules/module-toeic-1/mastery");
      assert.deepEqual(capturedBody, { items });
      assert.ok(res);
      assert.equal(res?.data.progressPercentage, 75);
      assert.equal(res?.data.items.abide, "mastered");
    });

    test("should wrap array directly into { items } payload", async () => {
      let capturedBody: any = null;

      api.put = (async (_url: string, body?: any) => {
        capturedBody = body;
        return { statusCode: 200, message: "OK", data: {} };
      }) as any;

      const items: UpdateMasteryItemDto[] = [
        { word: "agreement", stage: "familiar", status: "learning" },
      ];

      await updateModuleMastery("custom_module_test_mod-1", items);
      assert.deepEqual(capturedBody, { items });
    });

    test("should return null for empty moduleId on update", async () => {
      const res = await updateModuleMastery("", []);
      assert.equal(res, null);
    });

    test("should catch errors and return null on update failure", async () => {
      api.put = (async () => {
        throw new Error("Internal Server Error 500");
      }) as any;

      const res = await updateModuleMastery("mod-err", []);
      assert.equal(res, null);
    });

    test("updateMastery should be an alias of updateModuleMastery", () => {
      assert.equal(updateMastery, updateModuleMastery);
    });
  });

  describe("studyModuleService namespace export", () => {
    test("should expose mastery methods via studyModuleService", () => {
      assert.equal(typeof studyModuleService.getModuleMastery, "function");
      assert.equal(typeof studyModuleService.fetchModuleMastery, "function");
      assert.equal(typeof studyModuleService.updateModuleMastery, "function");
      assert.equal(typeof studyModuleService.updateMastery, "function");
    });
  });

  describe("Learn mastery transition logic (calculateMasteryTransitions)", () => {
    test("should advance not_studied to familiar on correct answer", () => {
      const next = calculateMasteryTransitions("not_studied", true);
      assert.equal(next, "familiar");
    });

    test("should advance familiar to mastered on correct answer", () => {
      const next = calculateMasteryTransitions("familiar", true);
      assert.equal(next, "mastered");
    });

    test("should keep mastered at mastered on correct answer", () => {
      const next = calculateMasteryTransitions("mastered", true);
      assert.equal(next, "mastered");
    });

    test("should demote mastered to familiar on incorrect answer", () => {
      const next = calculateMasteryTransitions("mastered", false);
      assert.equal(next, "familiar");
    });

    test("should keep familiar at familiar on incorrect answer", () => {
      const next = calculateMasteryTransitions("familiar", false);
      assert.equal(next, "familiar");
    });

    test("should keep not_studied at not_studied on incorrect answer", () => {
      const next = calculateMasteryTransitions("not_studied", false);
      assert.equal(next, "not_studied");
    });
  });
});
