import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  adminService,
  getAdminUsers,
  getAdminUsersPaginated,
  updateAdminUserRole,
  lockAdminUser,
  unlockAdminUser,
  QueryAdminUsersParams,
  PaginatedAdminUsersResponse,
} from "../services/admin.service";
import { api, AppException } from "../lib/api-client";
import { UserProfile, UserRole } from "../types";

describe("adminService - Users Management, RBAC & Lock (FE-17)", () => {
  let originalGet: typeof api.get;
  let originalPatch: typeof api.patch;
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalGet = api.get;
    originalPatch = api.patch;
    originalPost = api.post;
  });

  afterEach(() => {
    api.get = originalGet;
    api.patch = originalPatch;
    api.post = originalPost;
  });

  describe("GET /api/v1/admin/users - getAdminUsers & getAdminUsersPaginated", () => {
    test("should fetch list of users without params via GET /admin/users", async () => {
      let calledUrl = "";
      let calledConfig: unknown = null;

      const mockUsers: UserProfile[] = [
        {
          uid: "user-1",
          displayName: "Nguyen Van A",
          username: "nguyenvana",
          email: "a@gmail.com",
          role: "user",
          isLocked: false,
        },
        {
          uid: "user-2",
          displayName: "Tran Thi B",
          username: "tranthib",
          email: "b@gmail.com",
          role: "admin",
          isLocked: false,
        },
      ];

      api.get = (async (url: string, config: unknown) => {
        calledUrl = url;
        calledConfig = config;
        return mockUsers;
      }) as typeof api.get;

      const users = await getAdminUsers();

      assert.equal(calledUrl, "/admin/users");
      assert.equal(calledConfig, undefined);
      assert.equal(users.length, 2);
      assert.equal(users[0].uid, "user-1");
      assert.equal(users[1].role, "admin");
    });

    test("should pass search, role, status and pagination query params", async () => {
      let calledUrl = "";
      let calledConfig: { params?: Record<string, unknown> } | undefined;

      const mockUsers: UserProfile[] = [
        {
          uid: "user-lock-1",
          displayName: "Spammer Account",
          username: "spammer",
          email: "spam@fake.com",
          role: "user",
          isLocked: true,
          lockReason: "Spam quảng cáo",
        },
      ];

      api.get = (async (url: string, config: { params?: Record<string, unknown> }) => {
        calledUrl = url;
        calledConfig = config;
        return mockUsers;
      }) as typeof api.get;

      const params: QueryAdminUsersParams = {
        search: "spammer",
        role: "user",
        status: "locked",
        isLocked: true,
        page: 2,
        limit: 10,
      };

      const users = await getAdminUsers(params);

      assert.equal(calledUrl, "/admin/users");
      assert.ok(calledConfig?.params);
      assert.equal(calledConfig.params.search, "spammer");
      assert.equal(calledConfig.params.role, "user");
      assert.equal(calledConfig.params.status, "locked");
      assert.equal(calledConfig.params.isLocked, true);
      assert.equal(calledConfig.params.page, 2);
      assert.equal(calledConfig.params.limit, 10);
      assert.equal(users.length, 1);
      assert.equal(users[0].isLocked, true);
    });

    test("should handle envelope/paginated response { data: [...], total, page, limit }", async () => {
      const mockEnvelope: PaginatedAdminUsersResponse = {
        data: [
          {
            uid: "user-3",
            displayName: "Le Van C",
            username: "levanc",
            email: "c@toeic.local",
            role: "teacher",
          },
        ],
        total: 25,
        page: 1,
        limit: 10,
        hasNextPage: true,
      };

      api.get = (async () => {
        return mockEnvelope;
      }) as typeof api.get;

      const users = await getAdminUsers({ page: 1, limit: 10 });
      assert.equal(users.length, 1);
      assert.equal(users[0].uid, "user-3");
      assert.equal(users[0].role, "teacher");

      const paginated = await getAdminUsersPaginated({ page: 1, limit: 10 });
      assert.equal(paginated.total, 25);
      assert.equal(paginated.page, 1);
      assert.equal(paginated.limit, 10);
      assert.equal(paginated.hasNextPage, true);
      assert.equal(paginated.data.length, 1);
    });

    test("should handle empty or null responses safely", async () => {
      api.get = (async () => {
        return null;
      }) as typeof api.get;

      const users = await getAdminUsers();
      assert.deepEqual(users, []);

      const paginated = await getAdminUsersPaginated();
      assert.deepEqual(paginated.data, []);
      assert.equal(paginated.total, 0);
      assert.equal(paginated.hasNextPage, false);
    });

    test("should propagate AppException when getAdminUsers fails", async () => {
      api.get = (async () => {
        throw new AppException("Không có quyền truy cập", {
          status: 403,
          code: "FORBIDDEN",
        });
      }) as typeof api.get;

      await assert.rejects(
        async () => {
          await getAdminUsers();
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

  describe("PATCH /api/v1/admin/users/:id/role - updateAdminUserRole", () => {
    test("should update role to 'admin' via PATCH /admin/users/:userId/role", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.patch = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as typeof api.patch;

      const ok = await updateAdminUserRole("user-target-1", "admin");

      assert.equal(calledUrl, "/admin/users/user-target-1/role");
      assert.deepEqual(calledBody, { role: "admin" });
      assert.equal(ok, true);
    });

    test("should update role to 'user' via PATCH /admin/users/:userId/role", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.patch = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as typeof api.patch;

      const ok = await updateAdminUserRole("admin-target-2", "user");

      assert.equal(calledUrl, "/admin/users/admin-target-2/role");
      assert.deepEqual(calledBody, { role: "user" });
      assert.equal(ok, true);
    });

    test("should properly URI-encode special characters in userId", async () => {
      let calledUrl = "";

      api.patch = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as typeof api.patch;

      await updateAdminUserRole("user@auth#1", "admin");
      assert.equal(calledUrl, "/admin/users/user%40auth%231/role");
    });

    test("should propagate AppException when updateAdminUserRole fails", async () => {
      api.patch = (async () => {
        throw new AppException("User not found", {
          status: 404,
          code: "NOT_FOUND",
        });
      }) as typeof api.patch;

      await assert.rejects(
        async () => {
          await updateAdminUserRole("unknown-user", "admin");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.equal(err.status, 404);
          return true;
        }
      );
    });
  });

  describe("POST /api/v1/admin/users/:id/lock - lockAdminUser", () => {
    test("should lock user account with specific reason via POST /admin/users/:userId/lock", async () => {
      let calledUrl = "";
      let calledBody: unknown = null;

      api.post = (async (url: string, body: unknown) => {
        calledUrl = url;
        calledBody = body;
        return { success: true };
      }) as typeof api.post;

      const ok = await lockAdminUser("user-bad-boy", "Gian lận thời gian làm bài");

      assert.equal(calledUrl, "/admin/users/user-bad-boy/lock");
      assert.deepEqual(calledBody, { reason: "Gian lận thời gian làm bài" });
      assert.equal(ok, true);
    });

    test("should use default reason if reason is omitted or empty", async () => {
      let calledBody: unknown = null;

      api.post = (async (_url: string, body: unknown) => {
        calledBody = body;
        return { success: true };
      }) as typeof api.post;

      await lockAdminUser("user-default");
      assert.deepEqual(calledBody, { reason: "Vi phạm tiêu chuẩn cộng đồng" });

      await lockAdminUser("user-empty", "   ");
      assert.deepEqual(calledBody, { reason: "Vi phạm tiêu chuẩn cộng đồng" });
    });

    test("should propagate AppException when lockAdminUser fails", async () => {
      api.post = (async () => {
        throw new AppException("Không thể khóa tài khoản chính mình", {
          status: 400,
          code: "CANNOT_LOCK_SELF",
        });
      }) as typeof api.post;

      await assert.rejects(
        async () => {
          await lockAdminUser("self-uid", "Test");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.equal(err.status, 400);
          assert.equal(err.code, "CANNOT_LOCK_SELF");
          return true;
        }
      );
    });
  });

  describe("POST /api/v1/admin/users/:id/unlock - unlockAdminUser", () => {
    test("should unlock user account via POST /admin/users/:userId/unlock", async () => {
      let calledUrl = "";

      api.post = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as typeof api.post;

      const ok = await unlockAdminUser("user-locked-before");

      assert.equal(calledUrl, "/admin/users/user-locked-before/unlock");
      assert.equal(ok, true);
    });

    test("should properly URI-encode userId in unlock request", async () => {
      let calledUrl = "";

      api.post = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as typeof api.post;

      await unlockAdminUser("user/test?uid=123");
      assert.equal(calledUrl, "/admin/users/user%2Ftest%3Fuid%3D123/unlock");
    });

    test("should propagate AppException when unlockAdminUser fails", async () => {
      api.post = (async () => {
        throw new AppException("Tài khoản chưa từng bị khóa", {
          status: 400,
          code: "NOT_LOCKED",
        });
      }) as typeof api.post;

      await assert.rejects(
        async () => {
          await unlockAdminUser("already-active");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.equal(err.status, 400);
          return true;
        }
      );
    });
  });

  describe("adminService object export consistency", () => {
    test("should export all user management functions on adminService", () => {
      assert.equal(typeof adminService.getUsers, "function");
      assert.equal(typeof adminService.updateUserRole, "function");
      assert.equal(typeof adminService.lockUser, "function");
      assert.equal(typeof adminService.unlockUser, "function");
      assert.equal(typeof adminService.getUsersPaginated, "function");
    });
  });
});
