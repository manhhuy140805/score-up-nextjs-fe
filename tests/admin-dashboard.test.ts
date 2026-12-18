import fs from "node:fs";
import path from "node:path";
import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  adminService,
  getAdminDashboard,
  normalizeAdminDashboardData,
  getAdminUsers,
  updateAdminUserRole,
  lockAdminUser,
  unlockAdminUser,
  getAdminExamResults,
  getAdminStudyModules,
  createAdminTest,
  updateAdminTestMetadata,
  deleteAdminTest,
  syncAdminDefaultTests,
  syncAdminVocabularyIpa,
  RawAdminDashboardResponse,
} from "../services/admin.service";
import { checkAdminAccess } from "../components/admin/AdminRouteGuard";
import { api, AppException } from "../lib/api-client";
import { CategoryItem, ExamResultHistory, ToeicTest, UserProfile, UserStudyModule } from "../types";

describe("adminService & Admin Dashboard (FE-16)", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalPatch: typeof api.patch;
  let originalPut: typeof api.put;
  let originalDelete: typeof api.delete;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    originalPatch = api.patch;
    originalPut = api.put;
    originalDelete = api.delete;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    api.patch = originalPatch;
    api.put = originalPut;
    api.delete = originalDelete;
  });

  describe("getAdminDashboard & normalizeAdminDashboardData", () => {
    test("should fetch admin dashboard data via GET /admin/dashboard", async () => {
      let calledUrl = "";

      const mockUsers: UserProfile[] = [
        {
          uid: "user-1",
          email: "admin@toeic.local",
          displayName: "Admin User",
          username: "admin",
          role: "admin",
          lastActive: "2026-11-23T10:00:00Z",
        },
        {
          uid: "user-2",
          email: "student@toeic.local",
          displayName: "Hoc Vien A",
          username: "student_a",
          role: "user",
          lastActive: "2026-11-23T11:00:00Z",
        },
      ];

      const mockTests: ToeicTest[] = [
        {
          id: "test-01",
          title: "TOEIC Full Practice 01",
          description: "Full test 200 questions",
          category: "Full Test",
          moduleType: "real_exam",
          questions: [
            { id: 1, part: 5, partName: "Part 5", question: "Question 1", options: ["A", "B", "C", "D"], answer: 0, explanation: "" },
            { id: 2, part: 5, partName: "Part 5", question: "Question 2", options: ["A", "B", "C", "D"], answer: 1, explanation: "" },
          ],
        },
        {
          id: "test-vocab-01",
          title: "600 Essential Words",
          category: "Từ vựng TOEIC",
          moduleType: "vocabulary",
          questions: [
            { id: 3, part: 5, partName: "Part 5", question: "contract", options: ["hợp đồng", "liên hệ"], answer: 0, explanation: "", word: "contract", meaning: "hợp đồng" },
          ],
        },
      ];

      const mockResults: ExamResultHistory[] = [
        {
          id: "res-1",
          testId: "test-01",
          testTitle: "TOEIC Full Practice 01",
          score: 85,
          totalQuestions: 2,
          accuracyPct: 100,
          completedAt: "2026-11-23T12:00:00Z",
          userAnswers: {},
        },
        {
          id: "res-2",
          testId: "test-01",
          testTitle: "TOEIC Full Practice 01",
          score: 40,
          totalQuestions: 2,
          accuracyPct: 50,
          completedAt: "2026-11-23T13:00:00Z",
          userAnswers: {},
        },
      ];

      const mockCategories: CategoryItem[] = [
        { id: "grammar", name: "Ngữ pháp TOEIC", order: 1 },
        { id: "full-test", name: "Full Test", order: 2 },
      ];

      const mockResponse: RawAdminDashboardResponse = {
        stats: {
          totalUsersCount: 2,
          totalTestsCount: 2,
          totalVocabCount: 1,
          totalCategoriesCount: 2,
          totalQuestionsCount: 3,
          totalSubmissions: 2,
          avgAccuracy: 75,
        },
        users: mockUsers,
        tests: mockTests,
        results: mockResults,
        categories: mockCategories,
        charts: [
          { label: "T2 23/11", fullDateLabel: "T2, 23/11/2026", usageCount: 2, usersCount: 2, modulesCount: 0 },
        ],
      };

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockResponse;
      }) as typeof api.get;

      const dashboard = await getAdminDashboard();

      assert.equal(calledUrl, "/admin/dashboard");
      assert.equal(dashboard.stats.totalUsersCount, 2);
      assert.equal(dashboard.stats.totalTestsCount, 2);
      assert.equal(dashboard.stats.totalVocabCount, 1);
      assert.equal(dashboard.stats.totalCategoriesCount, 2);
      assert.equal(dashboard.stats.totalQuestionsCount, 3);
      assert.equal(dashboard.stats.totalSubmissions, 2);
      assert.equal(dashboard.stats.avgAccuracy, 75);
      assert.equal(dashboard.users.length, 2);
      assert.equal(dashboard.tests.length, 2);
      assert.equal(dashboard.results.length, 2);
      assert.equal(dashboard.categories.length, 2);
      assert.ok(Array.isArray(dashboard.charts));
    });

    test("should compute stats correctly when raw response has missing stats", () => {
      const mockRaw: RawAdminDashboardResponse = {
        users: [
          { uid: "u1", displayName: "User 1", username: "u1", role: "user" },
          { uid: "u2", displayName: "User 2", username: "u2", role: "admin" },
        ],
        tests: [
          {
            id: "t1",
            title: "Test 1",
            category: "Grammar",
            moduleType: "real_exam",
            questions: [{ id: 1, part: 5, partName: "Part 5", question: "Q1", options: [], answer: 0, explanation: "" }],
          },
          {
            id: "t2",
            title: "Test 2",
            category: "Vocabulary",
            moduleType: "vocabulary",
            questions: [
              { id: 2, part: 5, partName: "Part 5", question: "V1", options: [], answer: 0, explanation: "", word: "w1", meaning: "m1" },
              { id: 3, part: 5, partName: "Part 5", question: "V2", options: [], answer: 1, explanation: "", word: "w2", meaning: "m2" },
            ],
          },
        ],
        results: [
          { id: "r1", testId: "t1", testTitle: "Test 1", totalQuestions: 1, completedAt: "2026-11-23", score: 80, accuracyPct: 80, userAnswers: {} },
          { id: "r2", testId: "t1", testTitle: "Test 1", totalQuestions: 1, completedAt: "2026-11-23", score: 60, accuracyPct: 60, userAnswers: {} },
        ],
        categories: [{ id: "c1", name: "Grammar" }],
        modules: [
          {
            id: "m1",
            folderId: "f1",
            title: "Module 1",
            userId: "u1",
            allowedModes: [],
            vocabularies: [],
            createdAt: "2026-11-23",
            updatedAt: "2026-11-23",
          },
        ],
      };

      const normalized = normalizeAdminDashboardData(mockRaw);

      assert.equal(normalized.stats.totalUsersCount, 2);
      assert.equal(normalized.stats.totalTestsCount, 2);
      assert.equal(normalized.stats.totalVocabCount, 1);
      assert.equal(normalized.stats.totalQuestionsCount, 3);
      assert.equal(normalized.stats.totalCategoriesCount, 1);
      assert.equal(normalized.stats.totalModulesCount, 1);
      assert.equal(normalized.stats.totalSubmissions, 2);
      assert.equal(normalized.stats.avgAccuracy, 70); // (80 + 60) / 2
    });

    test("should handle empty or null raw dashboard safely", () => {
      const normalized = normalizeAdminDashboardData(null);

      assert.equal(normalized.stats.totalUsersCount, 0);
      assert.equal(normalized.stats.totalTestsCount, 0);
      assert.equal(normalized.stats.totalVocabCount, 0);
      assert.equal(normalized.stats.totalQuestionsCount, 0);
      assert.equal(normalized.stats.totalCategoriesCount, 0);
      assert.equal(normalized.stats.totalModulesCount, 0);
      assert.equal(normalized.stats.totalSubmissions, 0);
      assert.equal(normalized.stats.avgAccuracy, 0);
      assert.deepEqual(normalized.users, []);
      assert.deepEqual(normalized.tests, []);
      assert.deepEqual(normalized.results, []);
      assert.deepEqual(normalized.categories, []);
      assert.deepEqual(normalized.modules, []);
    });

    test("should propagate AppException when getAdminDashboard fails", async () => {
      api.get = (async () => {
        throw new AppException("Forbidden access", { status: 403, code: "FORBIDDEN" });
      }) as typeof api.get;

      await assert.rejects(
        async () => {
          await getAdminDashboard();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.equal(err.status, 403);
          assert.equal(err.code, "FORBIDDEN");
          return true;
        }
      );
    });
  });

  describe("Admin Users Management APIs", () => {
    test("should fetch admin users via GET /admin/users", async () => {
      let calledUrl = "";
      const mockUsers: UserProfile[] = [
        { uid: "u1", displayName: "User 1", username: "user1", role: "user" },
      ];

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockUsers;
      }) as typeof api.get;

      const users = await getAdminUsers();
      assert.equal(calledUrl, "/admin/users");
      assert.equal(users.length, 1);
      assert.equal(users[0].uid, "u1");
    });

    test("should update user role via PATCH /admin/users/:userId/role", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.patch = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as typeof api.patch;

      const ok = await updateAdminUserRole("user-123", "admin");
      assert.equal(calledUrl, "/admin/users/user-123/role");
      assert.deepEqual(calledBody, { role: "admin" });
      assert.equal(ok, true);
    });

    test("should lock user account via POST /admin/users/:userId/lock", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.post = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as typeof api.post;

      const ok = await lockAdminUser("user-bad", "Spamming content");
      assert.equal(calledUrl, "/admin/users/user-bad/lock");
      assert.deepEqual(calledBody, { reason: "Spamming content" });
      assert.equal(ok, true);
    });

    test("should unlock user account via POST /admin/users/:userId/unlock", async () => {
      let calledUrl = "";

      api.post = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as typeof api.post;

      const ok = await unlockAdminUser("user-bad");
      assert.equal(calledUrl, "/admin/users/user-bad/unlock");
      assert.equal(ok, true);
    });
  });

  describe("Admin Results & Tests Management APIs", () => {
    test("should fetch exam results via GET /admin/exam-results", async () => {
      let calledUrl = "";
      let calledConfig: unknown = null;

      api.get = (async (url: string, config: unknown) => {
        calledUrl = url;
        calledConfig = config;
        return [{ id: "res-1", testTitle: "Test 1" }];
      }) as typeof api.get;

      const results = await getAdminExamResults(50);
      assert.equal(calledUrl, "/admin/exam-results");
      assert.deepEqual(calledConfig, { params: { limit: 50 } });
      assert.equal(results.length, 1);
    });

    test("should fetch study modules via GET /admin/study-modules", async () => {
      let calledUrl = "";

      api.get = (async (url: string) => {
        calledUrl = url;
        return [{ id: "mod-1", title: "Module 1" }];
      }) as typeof api.get;

      const modules = await getAdminStudyModules();
      assert.equal(calledUrl, "/admin/study-modules");
      assert.equal(modules.length, 1);
    });

    test("should create admin test via POST /tests", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.post = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { id: "test-new", ...(body as object) };
      }) as typeof api.post;

      const payload = {
        title: "New Test",
        category: "Grammar",
        moduleType: "real_exam" as const,
        questions: [],
      };

      const created = await createAdminTest(payload);
      assert.equal(calledUrl, "/tests");
      assert.equal(created?.id, "test-new");
      assert.equal(created?.title, "New Test");
    });

    test("should update test metadata via PUT /tests/:id", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.put = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as typeof api.put;

      const ok = await updateAdminTestMetadata("test-1", { title: "Updated Title" });
      assert.equal(calledUrl, "/tests/test-1");
      assert.deepEqual(calledBody, { title: "Updated Title" });
      assert.equal(ok, true);
    });

    test("should delete test via DELETE /tests/:id", async () => {
      let calledUrl = "";

      api.delete = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as typeof api.delete;

      const ok = await deleteAdminTest("test-1");
      assert.equal(calledUrl, "/tests/test-1");
      assert.equal(ok, true);
    });

    test("should sync default tests via POST /tests/sync-defaults", async () => {
      let calledUrl = "";

      api.post = (async (url: string) => {
        calledUrl = url;
        return { success: 4, count: 4 };
      }) as typeof api.post;

      const res = await syncAdminDefaultTests();
      assert.equal(calledUrl, "/tests/sync-defaults");
      assert.equal(res.success, 4);
    });

    test("should sync vocabulary IPA batch via POST /tools/ipa/batch", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.post = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { updatedVocabsCount: 12, updatedModules: 2, updatedTests: 3 };
      }) as typeof api.post;

      const res = await syncAdminVocabularyIpa();
      assert.equal(calledUrl, "/tools/ipa/batch");
      assert.deepEqual(calledBody, { mode: "all" });
      assert.equal(res.updatedVocabsCount, 12);
    });
  });

  describe("Admin Route Guard Check (FE-16)", () => {
    test("should determine admin access based on role 'admin' and isAdmin flag using checkAdminAccess", () => {
      // 1. Loading
      assert.equal(checkAdminAccess(null, false, true), "loading");
      assert.equal(checkAdminAccess({ uid: "admin-1", role: "admin" }, true, true), "loading");

      // 2. Denied: unauthenticated
      assert.equal(checkAdminAccess(null, false, false), "denied");
      assert.equal(checkAdminAccess(undefined, false, false), "denied");

      // 3. Denied: authenticated but role user
      assert.equal(checkAdminAccess({ uid: "u1", role: "user" }, false, false), "denied");

      // 4. Denied: authenticated but role teacher
      assert.equal(checkAdminAccess({ uid: "t1", role: "teacher" }, false, false), "denied");

      // 5. Authorized: authenticated admin
      assert.equal(checkAdminAccess({ uid: "a1", role: "admin" }, true, false), "authorized");
    });
  });

  describe("Admin Data Hydration & Navbar Community Shortcuts", () => {
    test("useAdminDashboard hydrates tests, modules, results and exposes refreshTests", () => {
      const hookSrc = fs.readFileSync(
        path.resolve(process.cwd(), "features/admin/hooks/useAdminDashboard.tsx"),
        "utf8"
      );

      assert.match(hookSrc, /testService\.fetchAllTestsMetadata\(true\)/);
      assert.match(hookSrc, /adminService\.getStudyModules\(\{\s*limit:\s*100\s*\}\)/);
      assert.match(hookSrc, /adminService\.getExamResults\(100\)/);
      assert.match(hookSrc, /const refreshTests = useCallback/);
      assert.match(hookSrc, /loadAdminData,\s*refreshTests,\s*refreshExamResults,/);
      assert.match(hookSrc, /await refreshTests\(\);/);
    });

    test("Navbar provides /community MessageSquare shortcut on desktop header and avatar dropdown", () => {
      const navbarSrc = fs.readFileSync(
        path.resolve(process.cwd(), "components/Navbar.tsx"),
        "utf8"
      );

      assert.match(navbarSrc, /href="\/community"[\s\S]*title="Tin nhắn & Trò chuyện"[\s\S]*<MessageSquare size=\{18\}/);
      assert.match(navbarSrc, /href="\/community"[\s\S]*setIsUserMenuOpen\(false\)[\s\S]*<MessageSquare size=\{16\}[\s\S]*Tin nhắn & Bạn bè/);
    });
  });
});
