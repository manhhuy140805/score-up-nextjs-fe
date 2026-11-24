import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  cloneTestToStudyModule,
  CloneTestToStudyModulePayload,
} from "../services/study-module.service";
import { saveTestToUserModule } from "../services/module.service";
import { UserStudyModule, ToeicTest } from "../types";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-36: Clone Test to Study Module - REST API & Storage Sync", () => {
  let originalPost: typeof api.post;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalPost = api.post;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.post = originalPost;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  test("1. should call POST /study-modules/clone-from-test with correct payload and unwrap envelope", async () => {
    let capturedUrl = "";
    let capturedBody: any = null;

    const mockClonedModule: UserStudyModule = {
      id: "cloned-mod-101",
      userId: "user-123",
      folderId: "folder-456",
      title: "TOEIC Practice Test 1 - Custom",
      description: "Cloned from test",
      moduleType: "real_exam",
      allowedModes: ["test", "flashcard"],
      vocabularies: [],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    api.post = async (url: string, body?: any) => {
      capturedUrl = url;
      capturedBody = body;
      return { data: mockClonedModule } as any;
    };

    const payload: CloneTestToStudyModulePayload = {
      testId: "test-toeic-01",
      targetFolderId: "folder-456",
      customTitle: "TOEIC Practice Test 1 - Custom",
    };

    const result = await cloneTestToStudyModule(payload);

    assert.equal(capturedUrl, "/study-modules/clone-from-test");
    assert.deepEqual(capturedBody, {
      testId: "test-toeic-01",
      targetFolderId: "folder-456",
      customTitle: "TOEIC Practice Test 1 - Custom",
    });
    assert.ok(result);
    assert.equal(result.id, "cloned-mod-101");
    assert.equal(result.title, "TOEIC Practice Test 1 - Custom");

    // Check localStorage cache sync
    const stored = mockStorage.get("scoreup_user_modules_anon");
    assert.ok(stored);
    const parsed = JSON.parse(stored);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].id, "cloned-mod-101");
  });

  test("2. should handle direct UserStudyModule response without data envelope", async () => {
    const mockClonedModule: UserStudyModule = {
      id: "cloned-mod-102",
      userId: "user-123",
      folderId: "folder-default",
      title: "Direct Response Test",
      description: "Direct response",
      moduleType: "vocabulary",
      allowedModes: ["flashcard"],
      vocabularies: [],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    api.post = async () => mockClonedModule as any;

    const result = await cloneTestToStudyModule({
      testId: "test-02",
    });

    assert.ok(result);
    assert.equal(result.id, "cloned-mod-102");
    assert.equal(result.title, "Direct Response Test");
  });

  test("3. should return null immediately if testId is missing or whitespace", async () => {
    let apiCalled = false;
    api.post = async () => {
      apiCalled = true;
      return {} as any;
    };

    const resultEmpty = await cloneTestToStudyModule({ testId: "" });
    const resultWhitespace = await cloneTestToStudyModule({ testId: "   " });
    const resultNull = await cloneTestToStudyModule(null as any);

    assert.equal(resultEmpty, null);
    assert.equal(resultWhitespace, null);
    assert.equal(resultNull, null);
    assert.equal(apiCalled, false);
  });

  test("4. should catch backend errors gracefully and return null", async () => {
    api.post = async () => {
      throw new AppException("Internal Server Error", { status: 500 });
    };

    const result = await cloneTestToStudyModule({ testId: "test-error-500" });
    assert.equal(result, null);
  });

  test("5. saveTestToUserModule should delegate to cloneTestToStudyModule", async () => {
    let capturedUrl = "";
    let capturedBody: any = null;

    const mockClonedModule: UserStudyModule = {
      id: "cloned-via-save-test",
      userId: "user-123",
      folderId: "target-folder-88",
      title: "Delegated Title",
      moduleType: "real_exam",
      allowedModes: ["test"],
      vocabularies: [],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    api.post = async (url: string, body?: any) => {
      capturedUrl = url;
      capturedBody = body;
      return { data: mockClonedModule } as any;
    };

    const fakeTest: ToeicTest = {
      id: "toeic-test-99",
      title: "ETS 2024 Test 1",
      description: "Test description",
      difficulty: "medium",
      category: "ETS",
      timeLimit: 120,
      questions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const result = await saveTestToUserModule("target-folder-88", fakeTest, "Delegated Title");

    assert.ok(result);
    assert.equal(result.id, "cloned-via-save-test");
    assert.equal(capturedUrl, "/study-modules/clone-from-test");
    assert.deepEqual(capturedBody, {
      testId: "toeic-test-99",
      targetFolderId: "target-folder-88",
      customTitle: "Delegated Title",
    });
  });
});
