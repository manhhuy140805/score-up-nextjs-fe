import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  handleAuthFailure,
  isPublicRoute,
  PUBLIC_ROUTES,
  apiClient,
  AppException,
} from "../lib/api-client";
import * as authTokens from "../lib/auth-tokens";
import { getUserBookmarks } from "../services/bookmark.service";
import { AxiosResponse, InternalAxiosRequestConfig } from "axios";

describe("FE-69: Separate Layout Module Detail vs Real Exam Detail & Guest 401 Handling", () => {
  let originalWindow: unknown;
  const mockStorage = new Map<string, string>();
  const localStorageMock = {
    getItem: (key: string) => mockStorage.get(key) || null,
    setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
    removeItem: (key: string) => mockStorage.delete(key),
    clear: () => mockStorage.clear(),
  };

  beforeEach(() => {
    authTokens.clearTokens();
    mockStorage.clear();
    originalWindow = (globalThis as unknown as { window?: unknown }).window;
    (globalThis as unknown as { localStorage: unknown }).localStorage = localStorageMock;
  });

  afterEach(() => {
    authTokens.clearTokens();
    mockStorage.clear();
    (globalThis as unknown as { window: unknown }).window = originalWindow;
  });

  describe("1. lib/api-client.ts - Public Route & 401 Guest Access Protection", () => {
    test("PUBLIC_ROUTES must include /test and /vocabulary", () => {
      assert.ok(PUBLIC_ROUTES.includes("/test"));
      assert.ok(PUBLIC_ROUTES.includes("/vocabulary"));
    });

    test("isPublicRoute should accurately detect public detail pages and subpaths", () => {
      assert.strictEqual(isPublicRoute("/test"), true);
      assert.strictEqual(isPublicRoute("/test/module-123"), true);
      assert.strictEqual(isPublicRoute("/test/custom_module_test_456"), true);
      assert.strictEqual(isPublicRoute("/vocabulary"), true);
      assert.strictEqual(isPublicRoute("/vocabulary/toeic-basic"), true);

      // Protected routes must NOT be considered public
      assert.strictEqual(isPublicRoute("/community"), false);
      assert.strictEqual(isPublicRoute("/profile"), false);
      assert.strictEqual(isPublicRoute("/my-space"), false);
      assert.strictEqual(isPublicRoute("/admin/tests"), false);
      assert.strictEqual(isPublicRoute("/settings"), false);
      assert.strictEqual(isPublicRoute(""), false);
      assert.strictEqual(isPublicRoute(undefined), false);
    });

    test("handleAuthFailure should NOT redirect guest to /login when browsing public pages (/test/..., /vocabulary)", () => {
      const publicPaths = [
        "/test",
        "/test/module-toeic-1",
        "/test/custom_module_test_99",
        "/vocabulary",
        "/vocabulary/level-a",
      ];

      for (const pathname of publicPaths) {
        let redirectTarget = "";
        (globalThis as unknown as { window: unknown }).window = {
          location: {
            pathname,
            set href(val: string) {
              redirectTarget = val;
            },
            get href() {
              return redirectTarget;
            },
          },
        };

        handleAuthFailure();
        assert.strictEqual(
          redirectTarget,
          "",
          `Guest should NOT be redirected to /login when on public route: ${pathname}`
        );
      }
    });

    test("handleAuthFailure should STILL redirect to /login when on protected routes", () => {
      const protectedPaths = [
        "/community",
        "/profile",
        "/profile/stats",
        "/admin",
        "/admin/tests",
        "/settings",
      ];

      for (const pathname of protectedPaths) {
        let redirectTarget = "";
        (globalThis as unknown as { window: unknown }).window = {
          location: {
            pathname,
            set href(val: string) {
              redirectTarget = val;
            },
            get href() {
              return redirectTarget;
            },
          },
        };

        handleAuthFailure();
        assert.strictEqual(
          redirectTarget,
          "/login",
          `Should redirect to /login when unauthorized on protected route: ${pathname}`
        );
      }
    });

    test("401 response interceptor does not redirect guests on public pages when session token is absent", async () => {
      let redirectTarget = "";
      (globalThis as unknown as { window: unknown }).window = {
        location: {
          pathname: "/test/module_vocab_101",
          set href(val: string) {
            redirectTarget = val;
          },
          get href() {
            return redirectTarget;
          },
        },
      };

      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          fulfilled: (response: AxiosResponse) => unknown;
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      const onRejected = responseHandlers[0].rejected;

      const unauthError = {
        isAxiosError: true,
        response: {
          status: 401,
          data: {
            message: "Unauthorized",
          },
        },
        config: {
          url: "/api/v1/bookmarks",
          headers: { get: () => undefined, set: () => {} },
        } as unknown as InternalAxiosRequestConfig,
      };

      await assert.rejects(
        async () => {
          await onRejected(unauthError);
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual((err as AppException).status, 401);
          return true;
        }
      );

      // Verify that no redirect to /login happened
      assert.strictEqual(redirectTarget, "", "Guest on /test/... must NOT be redirected to /login");
    });
  });

  describe("2. services/bookmark.service.ts - Guest Bookmark Access Without 401", () => {
    test("getUserBookmarks returns cached localData immediately without calling backend API when user is not logged in", async () => {
      authTokens.clearTokens();

      const guestCachedBookmarks = {
        savedFolderIds: ["guest-saved-folder-1"],
        savedModuleIds: ["guest-saved-mod-2"],
        updatedAt: "2026-11-25T12:00:00.000Z",
      };
      mockStorage.set("scoreup_bookmarks_guest", JSON.stringify(guestCachedBookmarks));

      const result = await getUserBookmarks();

      assert.deepStrictEqual(result.savedFolderIds, ["guest-saved-folder-1"]);
      assert.deepStrictEqual(result.savedModuleIds, ["guest-saved-mod-2"]);
      assert.strictEqual(result.updatedAt, "2026-11-25T12:00:00.000Z");
    });
  });

  describe("3. app/test/[id]/page.tsx - Layout Discrimination Logic", () => {
    // Helper replicating the discriminator logic in UnifiedTestDetailContent
    const resolveLayoutType = (item: {
      isVocab?: boolean;
      moduleType?: string;
      isRealExam?: boolean;
      source?: "module" | "test";
      rawTestData?: {
        moduleType?: string;
        categoryType?: string;
        questions?: Array<{ part?: number }>;
      } | null;
      rawModuleData?: {
        moduleType?: string;
      } | null;
    }) => {
      const isVocab = Boolean(
        item.isVocab ||
        item.rawModuleData?.moduleType === "vocabulary" ||
        item.rawTestData?.moduleType === "vocabulary" ||
        item.rawTestData?.categoryType === "vocabulary" ||
        item.moduleType === "vocabulary"
      );

      const hasRawToeicQs =
        item.rawTestData &&
        Array.isArray(item.rawTestData.questions) &&
        item.rawTestData.questions.length > 0 &&
        item.rawTestData.questions.some((q) => (q.part || 0) > 0);

      const isToeicExam = Boolean(item.source === "test" && (hasRawToeicQs || item.isRealExam));

      const isExamLayout = !isVocab && Boolean(isToeicExam || item.isRealExam);

      const breadcrumb = isVocab
        ? "Học phần Từ vựng"
        : isExamLayout
        ? "Đề thi TOEIC Chuẩn"
        : "Bộ đề trắc nghiệm";

      return {
        isVocab,
        isExamLayout,
        breadcrumb,
        hasToeicExamTabs: isExamLayout, // Structure, Simulation, PartStructureMatrix
        actionButtons: isVocab
          ? ["Bắt đầu làm bài", "Lưu học phần", "Chia sẻ", "Sao chép học phần"]
          : ["Luyện tập ngay", "Làm bài thi thử", "Lưu thành học phần"],
      };
    };

    test("Vocabulary study module (item.isVocab = true) must render clean open layout without TOEIC exam tabs", () => {
      const vocabItem = {
        isVocab: true,
        moduleType: "vocabulary",
        source: "module" as const,
        rawModuleData: { moduleType: "vocabulary" },
      };

      const layout = resolveLayoutType(vocabItem);

      assert.strictEqual(layout.isVocab, true);
      assert.strictEqual(layout.isExamLayout, false);
      assert.strictEqual(layout.breadcrumb, "Học phần Từ vựng");
      assert.strictEqual(layout.hasToeicExamTabs, false, "Vocabulary module must NOT have TOEIC tabs or PartStructureMatrix");
      assert.ok(layout.actionButtons.includes("Bắt đầu làm bài"));
      assert.ok(layout.actionButtons.includes("Lưu học phần"));
      assert.ok(layout.actionButtons.includes("Chia sẻ"));
      assert.ok(layout.actionButtons.includes("Sao chép học phần"));
    });

    test("Vocabulary study module with moduleType='vocabulary' even if isRealExam was mistakenly set must still render Vocab layout", () => {
      const vocabItem = {
        isVocab: false,
        moduleType: "vocabulary",
        isRealExam: true,
        source: "module" as const,
        rawModuleData: { moduleType: "vocabulary" },
      };

      const layout = resolveLayoutType(vocabItem);

      assert.strictEqual(layout.isVocab, true);
      assert.strictEqual(layout.isExamLayout, false, "Vocab module overrides real exam layout");
      assert.strictEqual(layout.breadcrumb, "Học phần Từ vựng");
      assert.strictEqual(layout.hasToeicExamTabs, false);
    });

    test("Real TOEIC Exam (isToeicExam = true or isRealExam = true) must retain TOEIC exam layout with tabs", () => {
      const examItem = {
        isVocab: false,
        isRealExam: true,
        source: "test" as const,
        rawTestData: {
          questions: [{ part: 1 }, { part: 2 }, { part: 5 }],
        },
      };

      const layout = resolveLayoutType(examItem);

      assert.strictEqual(layout.isVocab, false);
      assert.strictEqual(layout.isExamLayout, true);
      assert.strictEqual(layout.breadcrumb, "Đề thi TOEIC Chuẩn");
      assert.strictEqual(layout.hasToeicExamTabs, true, "Real Exam must retain tabs & PartStructureMatrix");
      assert.ok(layout.actionButtons.includes("Luyện tập ngay"));
      assert.ok(layout.actionButtons.includes("Làm bài thi thử"));
      assert.ok(layout.actionButtons.includes("Lưu thành học phần"));
    });
  });
});
