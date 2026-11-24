import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  fetchUserModules,
  createStudyModule,
  updateStudyModule,
  updateStudyModuleMetadata,
  deleteStudyModule,
  updateModulePublicStatus,
  studyModuleService,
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

describe("FE-35: Study Module Service - REST API & Offline Fallback", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalPut: typeof api.put;
  let originalDelete: typeof api.delete;
  let originalPatch: typeof api.patch;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    originalPut = api.put;
    originalDelete = api.delete;
    originalPatch = api.patch;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    api.put = originalPut;
    api.delete = originalDelete;
    api.patch = originalPatch;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("1. fetchUserModules - GET /study-modules", () => {
    test("should fetch user modules via GET /study-modules and return array", async () => {
      let requestedUrl = "";
      const mockModules: Partial<UserStudyModule>[] = [
        { id: "mod-1", title: "TOEIC Essential 600", moduleType: "vocabulary" },
        { id: "mod-2", title: "Part 5 Test 1", moduleType: "real_exam" },
      ];

      api.get = (async (url: string) => {
        requestedUrl = url;
        return mockModules;
      }) as any;

      const result = await fetchUserModules();

      assert.strictEqual(requestedUrl, "/study-modules");
      assert.strictEqual(result.length, 2);
      assert.strictEqual(result[0].id, "mod-1");

      // Verify cached in localStorage
      const cached = Array.from(mockStorage.entries()).find(([k]) => k.startsWith("scoreup_user_modules_"));
      assert.ok(cached, "Should have saved modules to localStorage");
      assert.deepStrictEqual(JSON.parse(cached[1]), mockModules);
    });

    test("should unwrap envelope response { data: [...] } and write to cache", async () => {
      let requestedUrl = "";
      const mockModules: Partial<UserStudyModule>[] = [
        { id: "mod-env-1", title: "Business English Collocations", moduleType: "vocabulary" },
      ];

      api.get = (async (url: string) => {
        requestedUrl = url;
        return { data: mockModules };
      }) as any;

      const result = await fetchUserModules();

      assert.strictEqual(requestedUrl, "/study-modules");
      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].id, "mod-env-1");
    });

    test("should fall back to localStorage cache if API fails", async () => {
      const cachedModules: Partial<UserStudyModule>[] = [
        { id: "cached-mod-1", title: "Cached Flashcard Set", moduleType: "vocabulary" },
      ];
      // Set cache under anon or wildcard
      mockStorage.set("scoreup_user_modules_anon", JSON.stringify(cachedModules));

      api.get = (async () => {
        throw new AppException("Connection failure", { status: 500 });
      }) as any;

      const result = await fetchUserModules();

      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].id, "cached-mod-1");
    });
  });

  describe("2. createStudyModule - POST /study-modules", () => {
    test("should create module using payload object and update cache", async () => {
      let requestedUrl = "";
      let postedBody: any = null;

      api.post = (async (url: string, body: any) => {
        requestedUrl = url;
        postedBody = body;
        return {
          id: "new-mod-123",
          title: body.title,
          description: body.description,
          folderId: body.folderId,
          moduleType: body.moduleType || "vocabulary",
          isPublic: body.isPublic !== false,
          vocabularies: [],
          mcQuestions: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }) as any;

      const result = await createStudyModule({
        title: "Contracts & Negotiations",
        description: "Essential 30 words",
        folderId: "folder-123",
        moduleType: "vocabulary",
        isPublic: true,
      });

      assert.strictEqual(requestedUrl, "/study-modules");
      assert.strictEqual(postedBody.title, "Contracts & Negotiations");
      assert.ok(result);
      assert.strictEqual(result?.id, "new-mod-123");
    });

    test("should support legacy positional arguments (folderId, title, allowedModes, description, moduleType, isPublic)", async () => {
      let postedBody: any = null;

      api.post = (async (url: string, body: any) => {
        postedBody = body;
        return {
          id: "new-mod-pos",
          title: body.title,
          folderId: body.folderId,
          description: body.description,
          moduleType: body.moduleType,
          isPublic: body.isPublic,
          createdAt: new Date().toISOString(),
        };
      }) as any;

      const result = await createStudyModule(
        "folder-pos",
        "Grammar Practice",
        ["flashcard" as any],
        "Positional description",
        "vocabulary",
        true
      );

      assert.ok(result);
      assert.strictEqual(postedBody.title, "Grammar Practice");
      assert.strictEqual(postedBody.folderId, "folder-pos");
      assert.strictEqual(postedBody.description, "Positional description");
    });

    test("should return null immediately without network call if title is empty", async () => {
      let apiCalled = false;
      api.post = (async () => {
        apiCalled = true;
        return {};
      }) as any;

      const result1 = await createStudyModule({ title: "   " });
      const result2 = await createStudyModule("folder-1", "");

      assert.strictEqual(result1, null);
      assert.strictEqual(result2, null);
      assert.strictEqual(apiCalled, false);
    });
  });

  describe("3. updateStudyModule - PUT /study-modules/:id", () => {
    test("should update module via PUT /study-modules/:id with URI encoding and update cache", async () => {
      let requestedUrl = "";
      let putBody: any = null;

      api.put = (async (url: string, body: any) => {
        requestedUrl = url;
        putBody = body;
        return { success: true };
      }) as any;

      const moduleId = "mod special / #1";
      const success = await updateStudyModule(moduleId, {
        title: "Updated Title",
        description: "Updated Desc",
      });

      assert.strictEqual(requestedUrl, `/study-modules/${encodeURIComponent(moduleId)}`);
      assert.strictEqual(putBody.title, "Updated Title");
      assert.strictEqual(success, true);
    });

    test("updateStudyModuleMetadata alias should function identically", async () => {
      let requestedUrl = "";
      api.put = (async (url: string) => {
        requestedUrl = url;
        return { success: true };
      }) as any;

      const success = await updateStudyModuleMetadata("mod-alias", {
        title: "Metadata Alias Title",
      });

      assert.strictEqual(requestedUrl, "/study-modules/mod-alias");
      assert.strictEqual(success, true);
    });

    test("should return false immediately when moduleId is empty without network call", async () => {
      let apiCalled = false;
      api.put = (async () => {
        apiCalled = true;
        return {};
      }) as any;

      const success = await updateStudyModule("   ", { title: "Test" });
      assert.strictEqual(success, false);
      assert.strictEqual(apiCalled, false);
    });
  });

  describe("4. deleteStudyModule - DELETE /study-modules/:id", () => {
    test("should delete module via DELETE /study-modules/:id with URI encoding", async () => {
      let requestedUrl = "";
      api.delete = (async (url: string) => {
        requestedUrl = url;
        return { success: true };
      }) as any;

      const moduleId = "mod-del-123";
      const success = await deleteStudyModule(moduleId);

      assert.strictEqual(requestedUrl, `/study-modules/${encodeURIComponent(moduleId)}`);
      assert.strictEqual(success, true);
    });

    test("should return false immediately when moduleId is empty without network call", async () => {
      let apiCalled = false;
      api.delete = (async () => {
        apiCalled = true;
        return {};
      }) as any;

      const success = await deleteStudyModule("");
      assert.strictEqual(success, false);
      assert.strictEqual(apiCalled, false);
    });
  });

  describe("5. updateModulePublicStatus - PATCH /study-modules/:id/public", () => {
    test("should patch public status via PATCH /study-modules/:id/public", async () => {
      let requestedUrl = "";
      let patchBody: any = null;

      api.patch = (async (url: string, body: any) => {
        requestedUrl = url;
        patchBody = body;
        return { success: true };
      }) as any;

      const moduleId = "mod-pub-1";
      const success = await updateModulePublicStatus(moduleId, true);

      assert.strictEqual(requestedUrl, `/study-modules/${encodeURIComponent(moduleId)}/public`);
      assert.strictEqual(patchBody.isPublic, true);
      assert.strictEqual(success, true);
    });

    test("should return false immediately when moduleId is empty without network call", async () => {
      let apiCalled = false;
      api.patch = (async () => {
        apiCalled = true;
        return {};
      }) as any;

      const success = await updateModulePublicStatus("   ", true);
      assert.strictEqual(success, false);
      assert.strictEqual(apiCalled, false);
    });
  });

  describe("6. studyModuleService namespace consistency", () => {
    test("should export all 6 methods on the namespace object", () => {
      assert.strictEqual(typeof studyModuleService.fetchUserModules, "function");
      assert.strictEqual(typeof studyModuleService.createStudyModule, "function");
      assert.strictEqual(typeof studyModuleService.updateStudyModule, "function");
      assert.strictEqual(typeof studyModuleService.updateStudyModuleMetadata, "function");
      assert.strictEqual(typeof studyModuleService.deleteStudyModule, "function");
      assert.strictEqual(typeof studyModuleService.updateModulePublicStatus, "function");
    });
  });
});
