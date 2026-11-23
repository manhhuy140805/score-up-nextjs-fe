import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  socialService,
  fetchFriends,
  unfriend,
  normalizeFriendUser,
  getFriendRequests,
  sendFriendRequest,
  respondFriendRequest,
  getFriendSuggestions,
} from "../services/social.service";
import { api, AppException } from "../lib/api-client";
import { FriendUser, FriendRequest, FriendSuggestionItem } from "../types";

describe("socialService - Friends List & Unfriend (FE-12)", () => {
  let originalGet: typeof api.get;
  let originalDelete: typeof api.delete;

  beforeEach(() => {
    originalGet = api.get;
    originalDelete = api.delete;
  });

  afterEach(() => {
    api.get = originalGet;
    api.delete = originalDelete;
  });

  describe("normalizeFriendUser", () => {
    test("should normalize partial raw user data with safe defaults", () => {
      const normalized = normalizeFriendUser({
        uid: "user_123",
        username: "toeic_star",
      });

      assert.strictEqual(normalized.id, "user_123");
      assert.strictEqual(normalized.uid, "user_123");
      assert.strictEqual(normalized.friendId, "user_123");
      assert.strictEqual(normalized.username, "toeic_star");
      assert.strictEqual(normalized.displayName, "toeic_star");
      assert.strictEqual(normalized.status, "offline");
      assert.strictEqual(normalized.avatarUrl, "");
      assert.strictEqual(normalized.photoURL, "");
    });

    test("should prefer displayName and keep avatarUrl / photoURL in sync", () => {
      const normalized = normalizeFriendUser({
        friendId: "friend_456",
        displayName: "Minh Anh",
        username: "minhanh99",
        photoURL: "https://avatar.com/minh.png",
        status: "online",
      });

      assert.strictEqual(normalized.id, "friend_456");
      assert.strictEqual(normalized.displayName, "Minh Anh");
      assert.strictEqual(normalized.avatarUrl, "https://avatar.com/minh.png");
      assert.strictEqual(normalized.photoURL, "https://avatar.com/minh.png");
      assert.strictEqual(normalized.status, "online");
    });
  });

  describe("fetchFriends", () => {
    test("should fetch friends list via GET /social/friends", async () => {
      let calledUrl = "";

      const mockFriends: FriendUser[] = [
        {
          id: "friend_1",
          uid: "friend_1",
          username: "lan_toeic",
          displayName: "Ngọc Lan",
          status: "online",
          avatarUrl: "https://avatar.com/1.png",
        },
        {
          id: "friend_2",
          uid: "friend_2",
          username: "tuan_990",
          displayName: "Anh Tuấn",
          status: "offline",
        },
      ];

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockFriends;
      }) as unknown as typeof api.get;

      const friends = await fetchFriends();

      assert.strictEqual(calledUrl, "/social/friends");
      assert.strictEqual(friends.length, 2);
      assert.strictEqual(friends[0].displayName, "Ngọc Lan");
      assert.strictEqual(friends[0].status, "online");
      assert.strictEqual(friends[1].displayName, "Anh Tuấn");
      assert.strictEqual(friends[1].status, "offline");
    });

    test("should handle response wrapped in { friends: [...] }", async () => {
      const rawData = {
        friends: [
          {
            uid: "friend_wrapped",
            username: "wrapped_user",
            displayName: "Wrapped User",
          },
        ],
      };

      api.get = (async () => {
        return rawData;
      }) as unknown as typeof api.get;

      const friends = await socialService.getFriends();

      assert.strictEqual(friends.length, 1);
      assert.strictEqual(friends[0].uid, "friend_wrapped");
      assert.strictEqual(friends[0].username, "wrapped_user");
    });

    test("should return empty array if response is empty or null", async () => {
      api.get = (async () => {
        return null;
      }) as unknown as typeof api.get;

      const friends = await fetchFriends();
      assert.deepStrictEqual(friends, []);
    });

    test("should propagate AppException when fetchFriends fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to retrieve friends", {
          status: 500,
          code: "SERVER_ERROR",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await fetchFriends();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 500);
          assert.strictEqual(err.code, "SERVER_ERROR");
          return true;
        }
      );
    });
  });

  describe("unfriend", () => {
    test("should call DELETE /social/friends/:friendId with encoded ID", async () => {
      let calledUrl = "";

      api.delete = (async (url: string) => {
        calledUrl = url;
        return { success: true };
      }) as unknown as typeof api.delete;

      const result = await unfriend("friend_789");

      assert.strictEqual(calledUrl, "/social/friends/friend_789");
      assert.strictEqual(result, true);
    });

    test("should support unfriend via socialService object", async () => {
      let calledUrl = "";

      api.delete = (async (url: string) => {
        calledUrl = url;
        return true;
      }) as unknown as typeof api.delete;

      const result = await socialService.unfriend("target_abc");

      assert.strictEqual(calledUrl, "/social/friends/target_abc");
      assert.strictEqual(result, true);
    });

    test("should reject with AppException if friendId is empty", async () => {
      let deleteCalled = false;

      api.delete = (async () => {
        deleteCalled = true;
        return true;
      }) as unknown as typeof api.delete;

      await assert.rejects(
        async () => {
          await unfriend("   ");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_FRIEND_ID");
          return true;
        }
      );

      assert.strictEqual(deleteCalled, false);
    });

    test("should propagate AppException when unfriend fails on backend (e.g. 404 Not Found)", async () => {
      api.delete = (async () => {
        throw new AppException("Friend relationship not found", {
          status: 404,
          code: "FRIEND_NOT_FOUND",
        });
      }) as unknown as typeof api.delete;

      await assert.rejects(
        async () => {
          await unfriend("non_existent_friend");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 404);
          assert.strictEqual(err.code, "FRIEND_NOT_FOUND");
          return true;
        }
      );
    });
  });
});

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

      const requests = await getFriendRequests({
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

      const res = await sendFriendRequest({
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

      const res = await respondFriendRequest("req_100", {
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

      const suggestions = await getFriendSuggestions(5);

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
