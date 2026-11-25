import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { api } from "../lib/api-client";
import {
  parseBatchVocabText,
  VocabDelimiter,
} from "../features/module-detail/utils/parser";
import {
  patchStudyModule,
  patchVocabularyInModuleApi,
  studyModuleService,
} from "../services/study-module.service";
import { VocabModal } from "../features/module-detail/components/VocabModal";
import { BatchVocabModal } from "../features/module-detail/components/BatchVocabModal";
import SmartParserModal from "../features/test-detail/components/SmartParserModal";
import ModuleSettingsModal from "../features/test-detail/components/ModuleSettingsModal";
import { VocabularyItem, UserFolder } from "../types";
import { UnifiedStudyData } from "../features/test-detail/hooks/useUnifiedTestDetail";

// Mock localStorage for Node.js test environment
class MockLocalStorage {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) || null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get length(): number {
    return this.store.size;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] || null;
  }
}

describe("FE-73: Module Management Modals & CRUD Integration", () => {
  let originalPatch: typeof api.patch;
  let originalPut: typeof api.put;
  let originalPost: typeof api.post;
  let originalDelete: typeof api.delete;
  const mockStorage = new MockLocalStorage();

  beforeEach(() => {
    originalPatch = api.patch;
    originalPut = api.put;
    originalPost = api.post;
    originalDelete = api.delete;
    mockStorage.clear();
    (globalThis as any).localStorage = mockStorage;
  });

  afterEach(() => {
    api.patch = originalPatch;
    api.put = originalPut;
    api.post = originalPost;
    api.delete = originalDelete;
    mockStorage.clear();
  });

  describe("1. parseBatchVocabText Delimiter Support (Tab, Dash, Colon, Auto)", () => {
    test("should parse text separated by Tab (\\t) in auto mode", () => {
      const raw = [
        "collaborate\tv\tcộng tác, hợp tác\tWe collaborate on the project.",
        "efficient\tadj\thiệu quả\tAn efficient solution.",
      ].join("\n");

      const { items, error } = parseBatchVocabText(raw, "auto");
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 2);
      assert.strictEqual(items[0].word, "collaborate");
      assert.strictEqual(items[0].pos, "v");
      assert.strictEqual(items[0].meaning, "cộng tác, hợp tác");
      assert.strictEqual(items[0].example, "We collaborate on the project.");
      assert.strictEqual(items[1].word, "efficient");
      assert.strictEqual(items[1].pos, "adj");
      assert.strictEqual(items[1].meaning, "hiệu quả");
    });

    test("should parse text separated by Dash ( - ) in auto mode", () => {
      const raw = [
        "deadline - n - hạn chót - Please finish before the deadline.",
        "negotiate - v - đàm phán, thương lượng",
      ].join("\n");

      const { items, error } = parseBatchVocabText(raw, "auto");
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 2);
      assert.strictEqual(items[0].word, "deadline");
      assert.strictEqual(items[0].pos, "n");
      assert.strictEqual(items[0].meaning, "hạn chót");
      assert.strictEqual(items[0].example, "Please finish before the deadline.");
      assert.strictEqual(items[1].word, "negotiate");
      assert.strictEqual(items[1].pos, "v");
      assert.strictEqual(items[1].meaning, "đàm phán, thương lượng");
    });

    test("should parse text separated by Colon ( : ) in auto mode", () => {
      const raw = [
        "incentive : n : sự khích lệ, tiền thưởng : Financial incentives motivate staff.",
        "pioneer : n : người tiên phong",
      ].join("\n");

      const { items, error } = parseBatchVocabText(raw, "auto");
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 2);
      assert.strictEqual(items[0].word, "incentive");
      assert.strictEqual(items[0].pos, "n");
      assert.strictEqual(items[0].meaning, "sự khích lệ, tiền thưởng");
      assert.strictEqual(items[0].example, "Financial incentives motivate staff.");
      assert.strictEqual(items[1].word, "pioneer");
      assert.strictEqual(items[1].pos, "n");
      assert.strictEqual(items[1].meaning, "người tiên phong");
    });

    test("should parse text when delimiter is explicitly set to 'tab'", () => {
      const raw = "strategy\tn\tchiến lược\tMarketing strategy";
      const { items, error } = parseBatchVocabText(raw, "tab");
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 1);
      assert.strictEqual(items[0].word, "strategy");
      assert.strictEqual(items[0].pos, "n");
      assert.strictEqual(items[0].meaning, "chiến lược");
    });

    test("should parse text when delimiter is explicitly set to 'dash'", () => {
      const raw = "revenue - n - doanh thu - Annual revenue increased.";
      const { items, error } = parseBatchVocabText(raw, "dash");
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 1);
      assert.strictEqual(items[0].word, "revenue");
      assert.strictEqual(items[0].pos, "n");
      assert.strictEqual(items[0].meaning, "doanh thu");
    });

    test("should parse text when delimiter is explicitly set to 'colon'", () => {
      const raw = "delegate : v : giao phó, ủy quyền : Delegate tasks effectively.";
      const { items, error } = parseBatchVocabText(raw, "colon");
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 1);
      assert.strictEqual(items[0].word, "delegate");
      assert.strictEqual(items[0].pos, "v");
      assert.strictEqual(items[0].meaning, "giao phó, ủy quyền");
    });

    test("should skip metadata headers and comment markers", () => {
      const raw = [
        "# Danh sách từ vựng Part 5",
        "---",
        "Tên đề thi: 600 từ TOEIC thiết yếu",
        "Mô tả: Bộ từ vựng cơ bản",
        "[Section 1]",
        "expand - v - mở rộng - We expand the business.",
      ].join("\n");

      const { items, error } = parseBatchVocabText(raw);
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 1);
      assert.strictEqual(items[0].word, "expand");
    });

    test("should return empty result and error message when text is invalid or empty", () => {
      const emptyResult = parseBatchVocabText("   \n\n  ");
      assert.strictEqual(emptyResult.items.length, 0);
      assert.strictEqual(emptyResult.error, "");

      const invalidResult = parseBatchVocabText("Chỉ có một từ duy nhất không có dấu phân cách");
      assert.strictEqual(invalidResult.items.length, 0);
      assert.ok(invalidResult.error.includes("Không nhận diện được"));
    });
  });

  describe("2. patchStudyModule & patchVocabularyInModuleApi Services", () => {
    test("patchStudyModule sends PATCH to /study-modules/:id and caches update", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      // Seed mock cache
      mockStorage.setItem(
        "scoreup_user_modules_anon",
        JSON.stringify([{ id: "mod-123", title: "Old Title", description: "Old Desc", isPublic: false }])
      );

      api.patch = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return { success: true, data: { id: "mod-123", ...body } };
      }) as any;

      const success = await patchStudyModule("mod-123", {
        title: "New Title",
        description: "New Desc",
        isPublic: true,
        folderId: "folder-abc",
      });

      assert.strictEqual(success, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-123");
      assert.strictEqual(capturedBody.title, "New Title");
      assert.strictEqual(capturedBody.folderId, "folder-abc");
      assert.strictEqual(capturedBody.isPublic, true);

      // Verify cached item updated
      const cached = JSON.parse(mockStorage.getItem("scoreup_user_modules_anon") || "[]");
      assert.strictEqual(cached[0].title, "New Title");
      assert.strictEqual(cached[0].folderId, "folder-abc");
    });

    test("patchStudyModule returns false if moduleId is empty or whitespace", async () => {
      const resultEmpty = await patchStudyModule("", { title: "Test" });
      const resultWhitespace = await patchStudyModule("   ", { title: "Test" });
      assert.strictEqual(resultEmpty, false);
      assert.strictEqual(resultWhitespace, false);
    });

    test("patchVocabularyInModuleApi sends PATCH to /study-modules/:id/vocabularies/:vocabId", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.patch = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return { success: true };
      }) as any;

      const success = await patchVocabularyInModuleApi("mod-123", "vocab-456", {
        word: "initiative",
        meaning: "sáng kiến",
        ipa: "/ɪˈnɪʃətɪv/",
      });

      assert.strictEqual(success, true);
      assert.strictEqual(capturedPath, "/study-modules/mod-123/vocabularies/vocab-456");
      assert.strictEqual(capturedBody.word, "initiative");
      assert.strictEqual(capturedBody.ipa, "/ɪˈnɪʃətɪv/");
    });

    test("patchVocabularyInModuleApi returns false if moduleId or vocabId is empty", async () => {
      const res1 = await patchVocabularyInModuleApi("", "v-1", { word: "test" });
      const res2 = await patchVocabularyInModuleApi("m-1", "", { word: "test" });
      const res3 = await patchVocabularyInModuleApi("   ", "   ", { word: "test" });

      assert.strictEqual(res1, false);
      assert.strictEqual(res2, false);
      assert.strictEqual(res3, false);
    });
  });

  describe("3. React Component Contracts & Props Integrity", () => {
    test("VocabModal creates valid React element with props", () => {
      const sampleVocab: VocabularyItem = {
        id: "v-1",
        word: "priority",
        pos: "n",
        ipa: "/praɪˈɒrəti/",
        meaning: "sự ưu tiên",
        example: "Safety is our top priority.",
        distractors: ["prior", "prioritize", "prioritization"],
        createdAt: new Date().toISOString(),
      };

      const element = React.createElement(VocabModal, {
        isOpen: true,
        editingVocab: sampleVocab,
        onClose: () => {},
        onSave: () => {},
      });

      assert.ok(React.isValidElement(element));
      assert.strictEqual(element.props.isOpen, true);
      assert.strictEqual(element.props.editingVocab?.word, "priority");
      assert.strictEqual(element.props.editingVocab?.ipa, "/praɪˈɒrəti/");
    });

    test("BatchVocabModal creates valid React element with delimiter & batch callbacks", () => {
      let submitted = false;
      const element = React.createElement(BatchVocabModal, {
        isOpen: true,
        batchText: "word\tpos\tmeaning",
        batchError: "",
        copiedVocabPrompt: false,
        onClose: () => {},
        onChangeText: () => {},
        onCopyPrompt: () => {},
        onSubmit: () => {
          submitted = true;
        },
      });

      assert.ok(React.isValidElement(element));
      assert.strictEqual(element.props.isOpen, true);
      assert.strictEqual(element.props.batchText, "word\tpos\tmeaning");
      element.props.onSubmit({} as any);
      assert.strictEqual(submitted, true);
    });

    test("SmartParserModal creates valid React element with parser state", () => {
      let textUpdated = "";
      const element = React.createElement(SmartParserModal, {
        isOpen: true,
        onClose: () => {},
        onSubmit: () => {},
        isVocabTest: true,
        copiedPrompt: false,
        onCopyPrompt: () => {},
        parserError: "",
        rawParserText: "agenda - n - chương trình nghị sự",
        setRawParserText: (v: string) => {
          textUpdated = v;
        },
        clearError: () => {},
      });

      assert.ok(React.isValidElement(element));
      assert.strictEqual(element.props.isOpen, true);
      assert.strictEqual(element.props.isVocabTest, true);
      element.props.setRawParserText("new text");
      assert.strictEqual(textUpdated, "new text");
    });

    test("ModuleSettingsModal creates valid React element with folder and privacy controls", () => {
      const mockStudyData: UnifiedStudyData = {
        id: "module-test-1",
        source: "module",
        rawId: "mod-1",
        title: "TOEIC Basic 500",
        description: "Từ vựng trọng tâm",
        isPublic: false,
        isOwner: true,
        canManage: true,
        isRealExam: false,
        isVocab: true,
        totalItems: 10,
        vocabs: [],
        mcQuestions: [],
        allowedModes: ["flashcard", "quiz"],
      };

      const mockFolders: UserFolder[] = [
        {
          id: "folder-1",
          userId: "user-1",
          name: "TOEIC 2026",
          description: "Mục tiêu 800+",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];

      const element = React.createElement(ModuleSettingsModal, {
        isOpen: true,
        onClose: () => {},
        data: mockStudyData,
        folders: mockFolders,
        onSave: async () => {},
      });

      assert.ok(React.isValidElement(element));
      assert.strictEqual(element.props.isOpen, true);
      assert.strictEqual(element.props.data.title, "TOEIC Basic 500");
      assert.strictEqual(element.props.folders?.length, 1);
      assert.strictEqual(element.props.folders?.[0].name, "TOEIC 2026");
    });
  });
});
