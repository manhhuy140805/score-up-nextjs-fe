import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  socialService,
  fetchFriends,
  unfriend,
  normalizeFriendUser,
} from "../services/social.service";
import { api, AppException } from "../lib/api-client";
import { FriendUser } from "../types";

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
