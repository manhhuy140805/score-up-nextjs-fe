import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  notificationService,
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  sendNotification,
} from "../services/notification.service";
import { api, AppException } from "../lib/api-client";
import { NotificationItem } from "../types";

describe("notificationService - REST API & Read State (FE-10)", () => {
  let originalGet: typeof api.get;
  let originalPatch: typeof api.patch;
  let originalDelete: typeof api.delete;
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalGet = api.get;
    originalPatch = api.patch;
    originalDelete = api.delete;
    originalPost = api.post;
  });

  afterEach(() => {
    api.get = originalGet;
    api.patch = originalPatch;
    api.delete = originalDelete;
    api.post = originalPost;
  });

  describe("getNotifications", () => {
    test("should fetch notifications list via GET /notifications", async () => {
      let calledUrl = "";

      const mockData: NotificationItem[] = [
        {
          id: "notif-1",
          type: "system",
          title: "Thông báo hệ thống",
          message: "Nội dung thông báo",
          read: false,
          createdAt: "2026-11-22T10:00:00Z",
        },
        {
          id: "notif-2",
          type: "study",
          title: "Nhắc nhở ôn thi",
          message: "Bạn có bài tập mới",
          read: true,
          createdAt: "2026-11-22T08:00:00Z",
        },
      ];

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockData;
      }) as unknown as typeof api.get;

      const result = await notificationService.getNotifications();

      assert.strictEqual(calledUrl, "/notifications");
      assert.deepStrictEqual(result, mockData);
      assert.strictEqual(result.length, 2);
    });

    test("should handle response envelope containing notifications field", async () => {
      const mockData: NotificationItem[] = [
        {
          id: "notif-envelope-1",
          type: "news",
          title: "Tin tức mới",
          message: "Cập nhật format đề thi",
          read: false,
        },
      ];

      api.get = (async () => {
        return { notifications: mockData };
      }) as unknown as typeof api.get;

      const result = await getNotifications();
      assert.deepStrictEqual(result, mockData);
    });

    test("should propagate AppException when getNotifications fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load notifications", {
          status: 500,
          code: "INTERNAL_SERVER_ERROR",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await notificationService.getNotifications();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.message, "Failed to load notifications");
          assert.strictEqual(err.status, 500);
          return true;
        }
      );
    });
  });

  describe("markAsRead", () => {
    test("should mark a single notification as read via PATCH /notifications/:id/read", async () => {
      let calledUrl = "";

      const updatedNotif: NotificationItem = {
        id: "notif-123",
        type: "system",
        title: "Test Notification",
        message: "Details",
        read: true,
      };

      api.patch = (async (url: string) => {
        calledUrl = url;
        return updatedNotif;
      }) as unknown as typeof api.patch;

      const result = await notificationService.markAsRead("notif-123");

      assert.strictEqual(calledUrl, "/notifications/notif-123/read");
      assert.strictEqual(result.id, "notif-123");
      assert.strictEqual(result.read, true);
    });

    test("should propagate error when markAsRead fails with 404", async () => {
      api.patch = (async () => {
        throw new AppException("Notification not found", {
          status: 404,
          code: "NOT_FOUND",
        });
      }) as unknown as typeof api.patch;

      await assert.rejects(
        async () => {
          await markAsRead("invalid-id");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 404);
          assert.strictEqual(err.message, "Notification not found");
          return true;
        }
      );
    });
  });

  describe("markAllAsRead", () => {
    test("should mark all notifications as read via PATCH /notifications/read-all", async () => {
      let calledUrl = "";

      api.patch = (async (url: string) => {
        calledUrl = url;
        return { success: true, count: 5 };
      }) as unknown as typeof api.patch;

      const result = await notificationService.markAllAsRead();

      assert.strictEqual(calledUrl, "/notifications/read-all");
      assert.strictEqual(result.success, true);
      assert.strictEqual(result.count, 5);
    });

    test("should propagate error when markAllAsRead fails", async () => {
      api.patch = (async () => {
        throw new AppException("Unauthorized", {
          status: 401,
          code: "UNAUTHORIZED",
        });
      }) as unknown as typeof api.patch;

      await assert.rejects(
        async () => {
          await markAllAsRead();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 401);
          return true;
        }
      );
    });
  });

  describe("deleteNotification", () => {
    test("should delete a notification via DELETE /notifications/:id", async () => {
      let calledUrl = "";

      api.delete = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as unknown as typeof api.delete;

      const result = await notificationService.deleteNotification("notif-456");

      assert.strictEqual(calledUrl, "/notifications/notif-456");
      assert.strictEqual(result.success, true);
    });

    test("should propagate error when deleteNotification fails", async () => {
      api.delete = (async () => {
        throw new AppException("Forbidden", {
          status: 403,
          code: "FORBIDDEN",
        });
      }) as unknown as typeof api.delete;

      await assert.rejects(
        async () => {
          await deleteNotification("notif-protected");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 403);
          return true;
        }
      );
    });
  });

  describe("sendNotification", () => {
    test("should send notification payload via POST /notifications", async () => {
      let calledUrl = "";
      let calledData: unknown = null;

      api.post = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledData = data;
        return { success: true };
      }) as unknown as typeof api.post;

      const payload = {
        userId: "all",
        type: "system" as const,
        title: "Bảo trì hệ thống",
        message: "Hệ thống bảo trì từ 23h đến 24h",
      };

      const result = await sendNotification(payload);

      assert.strictEqual(calledUrl, "/notifications");
      assert.deepStrictEqual(calledData, payload);
      assert.strictEqual(result, true);
    });
  });
});
