import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  cloneStudyModule,
  CloneStudyModulePayload,
  fetchUserModules,
} from "../services/study-module.service";
import { UserStudyModule } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-60: Clone Community Study Module (Fork) - REST API & Local Sync", () => {
  let originalPost: typeof api.post;
  let originalGet: typeof api.get;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalPost = api.post;
    originalGet = api.get;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.post = originalPost;
    api.get = originalGet;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  test("1. should call POST /study-modules/:id/clone with correct payload and unwrap envelope", async () => {
    let capturedUrl = "";
    let capturedBody: any = null;

    const mockClonedModule: UserStudyModule = {
      id: "cloned-mod-888",
      userId: "user-buyer-1",
      folderId: "target-folder-123",
      authorName: "Tôi",
      title: "600 Từ Vựng TOEIC Căn Bản (Bản sao)",
      description: "Học phần được sao chép từ cộng đồng",
      moduleType: "vocabulary",
      isPublic: false,
      allowedModes: ["flashcard", "quiz", "match"],
      vocabularies: [
        {
          id: "v-1",
          word: "contract",
          meaning: "hợp đồng",
          pos: "n.",
          createdAt: new Date().toISOString(),
        },
      ],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    api.post = async (url: string, body?: any) => {
      capturedUrl = url;
      capturedBody = body;
      return { success: true, data: mockClonedModule } as any;
    };

    const payload: CloneStudyModulePayload = {
      folderId: "target-folder-123",
      title: "600 Từ Vựng TOEIC Căn Bản (Bản sao)",
    };

    const result = await cloneStudyModule("community-mod-001", payload);

    assert.equal(capturedUrl, "/study-modules/community-mod-001/clone");
    assert.deepEqual(capturedBody, {
      folderId: "target-folder-123",
      title: "600 Từ Vựng TOEIC Căn Bản (Bản sao)",
    });
    assert.ok(result);
    assert.equal(result.id, "cloned-mod-888");
    assert.equal(result.title, "600 Từ Vựng TOEIC Căn Bản (Bản sao)");
    assert.equal(result.vocabularies.length, 1);

    // Verify localStorage cache sync
    const stored = mockStorage.get("scoreup_user_modules_anon");
    assert.ok(stored);
    const parsed = JSON.parse(stored);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].id, "cloned-mod-888");
  });

  test("2. should clean custom_module_test_ prefix when cloning from test card identifier", async () => {
    let capturedUrl = "";

    const mockClonedModule: UserStudyModule = {
      id: "cloned-mod-999",
      userId: "user-buyer-1",
      folderId: "folder-default",
      title: "Part 5 Practice (Bản sao)",
      moduleType: "real_exam",
      isPublic: false,
      allowedModes: ["test"],
      vocabularies: [],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    api.post = async (url: string) => {
      capturedUrl = url;
      return mockClonedModule as any;
    };

    const result = await cloneStudyModule("custom_module_test_mod_part5_exam");

    assert.equal(capturedUrl, "/study-modules/mod_part5_exam/clone");
    assert.equal(result.id, "cloned-mod-999");
  });

  test("3. should throw AppException 400 when moduleId is empty or whitespace", async () => {
    await assert.rejects(
      async () => {
        await cloneStudyModule("   ");
      },
      (err: any) => {
        assert.ok(err instanceof AppException);
        assert.equal(err.status, 400);
        assert.match(err.message, /Module ID không hợp lệ/i);
        return true;
      }
    );
  });

  test("4. should fallback to creating duplicate module when POST clone fails or returns 404", async () => {
    // Setup community seed module in cache
    const sourceCommunityModule: UserStudyModule = {
      id: "source-community-mod",
      folderId: "folder-comm",
      userId: "author-alice",
      authorName: "Alice Teacher",
      title: "TOEIC Business Terms",
      description: "Essential business vocabulary",
      moduleType: "vocabulary",
      isPublic: true,
      allowedModes: ["flashcard", "quiz"],
      vocabularies: [
        {
          id: "src-v1",
          word: "negotiate",
          meaning: "đàm phán",
          pos: "v.",
          createdAt: new Date().toISOString(),
        },
        {
          id: "src-v2",
          word: "revenue",
          meaning: "doanh thu",
          pos: "n.",
          createdAt: new Date().toISOString(),
        },
      ],
      mcQuestions: [
        {
          id: "src-q1",
          question: "The company reported high ______ this quarter.",
          options: ["revenue", "negotiate", "expense", "delay"],
          answer: 0,
          explanation: "revenue means doanh thu",
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockStorage.set(
      "scoreup_community_study_modules",
      JSON.stringify([sourceCommunityModule])
    );

    // Backend POST /clone throws 404, but POST /study-modules (createStudyModule) succeeds
    let postCallCount = 0;
    api.post = async (url: string, body?: any) => {
      postCallCount++;
      if (url.includes("/clone")) {
        throw new AppException("Endpoint not found on backend", { status: 404 });
      }
      if (url === "/study-modules") {
        return {
          id: "new-fallback-cloned-id",
          folderId: body.folderId,
          title: body.title,
          description: body.description,
          moduleType: body.moduleType,
          isPublic: false,
          allowedModes: body.allowedModes,
          vocabularies: [],
          mcQuestions: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as any;
      }
      return {} as any;
    };

    const result = await cloneStudyModule("source-community-mod");

    assert.ok(result);
    assert.equal(result.id, "new-fallback-cloned-id");
    assert.equal(result.title, "TOEIC Business Terms (Bản sao)");
    assert.equal(result.isPublic, false);
    // Vocabularies and MC questions should be deeply cloned
    assert.equal(result.vocabularies.length, 2);
    assert.equal(result.vocabularies[0].word, "negotiate");
    assert.equal(result.vocabularies[1].word, "revenue");
    assert.ok(result.mcQuestions && result.mcQuestions.length === 1);
    assert.equal(result.mcQuestions[0].answer, 0);

    // Verify module appears in user cache
    const stored = mockStorage.get("scoreup_user_modules_anon");
    assert.ok(stored);
    const parsed = JSON.parse(stored);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].id, "new-fallback-cloned-id");
  });

  test("5. should support custom title and target folder in fallback mode", async () => {
    const sourceCommunityModule: UserStudyModule = {
      id: "source-mod-2",
      folderId: "folder-comm",
      userId: "alice",
      title: "Original Title",
      moduleType: "vocabulary",
      allowedModes: ["flashcard"],
      vocabularies: [],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockStorage.set(
      "scoreup_community_study_modules",
      JSON.stringify([sourceCommunityModule])
    );

    api.post = async (url: string, body?: any) => {
      if (url.includes("/clone")) {
        throw new Error("Network error");
      }
      if (url === "/study-modules") {
        return {
          id: "custom-created-id",
          folderId: body.folderId,
          title: body.title,
          moduleType: "vocabulary",
          vocabularies: [],
          mcQuestions: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as any;
      }
      return {} as any;
    };

    const result = await cloneStudyModule("source-mod-2", {
      folderId: "my-custom-folder-99",
      title: "My Custom Module Title",
    });

    assert.equal(result.id, "custom-created-id");
    assert.equal(result.title, "My Custom Module Title");
    assert.equal(result.folderId, "my-custom-folder-99");
  });
});
