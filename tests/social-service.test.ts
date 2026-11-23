import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { socialService } from "../services/social.service";
import { api, AppException } from "../lib/api-client";
import { FriendRequest, FriendSuggestionItem } from "../types";

describe("socialService - Friend Requests & Suggestions (FE-13)", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
  });

  describe("getFriendRequests", () => {
    test("should fetch friend requests list with params", async () => {
      let calledUrl = "";
      let calledConfig: Record<string, unknown> | undefined;

      api.get = (async (url: string, config?: Record<string, unknown>) => {
        calledUrl = url;
        calledConfig = config;
        return [
          {
            id: "req_1",
            senderId: "user_a",
            senderName: "Nguyen Van A",
            receiverId: "user_me",
            status: "pending",
          },
        ] as FriendRequest[];
      }) as unknown as typeof api.get;

      const requests = await socialService.getFriendRequests({
        type: "incoming",
        status: "pending",
      });

      assert.strictEqual(calledUrl, "/social/friend-requests");
      assert.deepStrictEqual(
        (calledConfig as { params: { type: string; status: string } }).params,
        { type: "incoming", status: "pending" }
      );
      assert.strictEqual(requests.length, 1);
      assert.strictEqual(requests[0].id, "req_1");
    });

    test("should handle response envelope with requests field", async () => {
      api.get = (async () => {
        return {
          requests: [
            {
              id: "req_2",
              senderId: "user_b",
              senderName: "Tran Van B",
              receiverId: "user_me",
              status: "pending",
            },
          ],
        };
      }) as unknown as typeof api.get;

      const requests = await socialService.getFriendRequests();
      assert.strictEqual(requests.length, 1);
      assert.strictEqual(requests[0].id, "req_2");
    });

    test("should propagate AppException when getFriendRequests fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load friend requests", { status: 500 });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await socialService.getFriendRequests();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.message, "Failed to load friend requests");
          return true;
        }
      );
    });
  });

  describe("sendFriendRequest", () => {
    test("should send friend request with recipientId", async () => {
      let calledUrl = "";
      let calledPayload: Record<string, unknown> | undefined;

      api.post = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledPayload = data as Record<string, unknown>;
        return {
          id: "req_new_1",
          senderId: "user_me",
          receiverId: "user_c",
          status: "pending",
        };
      }) as unknown as typeof api.post;

      const res = await socialService.sendFriendRequest({
        recipientId: "user_c",
      });

      assert.strictEqual(calledUrl, "/social/friend-requests");
      assert.strictEqual(calledPayload?.recipientId, "user_c");
      assert.strictEqual(calledPayload?.targetUserId, "user_c");
      assert.strictEqual(res.id, "req_new_1");
    });
  });

  describe("respondFriendRequest", () => {
    test("should respond to friend request with ACCEPT action", async () => {
      let calledUrl = "";
      let calledPayload: Record<string, unknown> | undefined;

      api.post = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledPayload = data as Record<string, unknown>;
        return { success: true, message: "Accepted friend request" };
      }) as unknown as typeof api.post;

      const res = await socialService.respondFriendRequest("req_100", {
        action: "ACCEPT",
        accept: true,
      });

      assert.strictEqual(calledUrl, "/social/friend-requests/req_100/respond");
      assert.strictEqual(calledPayload?.action, "ACCEPT");
      assert.strictEqual(calledPayload?.accept, true);
      assert.strictEqual(res.success, true);
    });

    test("should respond to friend request with REJECT action", async () => {
      let calledUrl = "";
      let calledPayload: Record<string, unknown> | undefined;

      api.post = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledPayload = data as Record<string, unknown>;
        return { success: true, message: "Rejected friend request" };
      }) as unknown as typeof api.post;

      const res = await socialService.respondFriendRequest("req_200", {
        accept: false,
      });

      assert.strictEqual(calledUrl, "/social/friend-requests/req_200/respond");
      assert.strictEqual(calledPayload?.action, "REJECT");
      assert.strictEqual(calledPayload?.accept, false);
      assert.strictEqual(res.success, true);
    });
  });

  describe("getFriendSuggestions", () => {
    test("should fetch friend suggestions with limit", async () => {
      let calledUrl = "";
      let calledConfig: Record<string, unknown> | undefined;

      api.get = (async (url: string, config?: Record<string, unknown>) => {
        calledUrl = url;
        calledConfig = config;
        return [
          {
            uid: "sug_1",
            displayName: "Hoang Nam",
            mutualFriendsCount: 3,
            reason: "Cùng mục tiêu 750+",
          },
        ] as FriendSuggestionItem[];
      }) as unknown as typeof api.get;

      const suggestions = await socialService.getFriendSuggestions(5);

      assert.strictEqual(calledUrl, "/social/friend-suggestions");
      assert.deepStrictEqual(
        (calledConfig as { params: { limit: number } }).params,
        { limit: 5 }
      );
      assert.strictEqual(suggestions.length, 1);
      assert.strictEqual(suggestions[0].uid, "sug_1");
    });
  });
});
