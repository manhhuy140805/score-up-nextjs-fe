import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  userService,
  fetchUserLearningStats,
  normalizeUserLearningStats,
  fetchUserProfile,
  updateUserProfile,
  patchUserProfile,
  searchUsers,
  fetchPublicProfile,
} from "../services/user.service";
import { api, AppException } from "../lib/api-client";
import { UserLearningStats, UserProfile } from "../types";

describe("userService - Learning Stats & Dashboard (FE-08)", () => {
  let originalGet: typeof api.get;

  beforeEach(() => {
    originalGet = api.get;
  });

  afterEach(() => {
    api.get = originalGet;
  });

  describe("fetchUserLearningStats", () => {
    test("should fetch learning stats via GET /users/stats", async () => {
      let calledUrl = "";

      const mockStats: UserLearningStats = {
        completedExamsCount: 8,
        totalQuestionsPracticed: 320,
        totalVocabCount: 150,
        totalQuestionsStudied: 470,
        averageAccuracy: 78,
        totalModulesCount: 6,
        totalFoldersCount: 2,
        recentResults: [
          {
            id: "result-1",
            testId: "test-toeic-01",
            testTitle: "TOEIC Full Practice Test 01",
            score: 75,
            totalQuestions: 100,
            accuracyPct: 75,
            completedAt: "2026-11-20T14:30:00Z",
            userAnswers: {},
          },
          {
            id: "result-2",
            testId: "test-toeic-02",
            testTitle: "TOEIC Reading Mini Test 02",
            score: 42,
            totalQuestions: 50,
            accuracyPct: 84,
            completedAt: "2026-11-21T09:15:00Z",
            userAnswers: {},
          },
        ],
      };

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockStats;
      }) as unknown as typeof api.get;

      const result = await userService.getLearningStats();

      assert.strictEqual(calledUrl, "/users/stats");
      assert.strictEqual(result.completedExamsCount, 8);
      assert.strictEqual(result.totalQuestionsPracticed, 320);
      assert.strictEqual(result.totalVocabCount, 150);
      assert.strictEqual(result.totalQuestionsStudied, 470);
      assert.strictEqual(result.averageAccuracy, 78);
      assert.strictEqual(result.totalModulesCount, 6);
      assert.strictEqual(result.totalFoldersCount, 2);
      assert.strictEqual(result.recentResults.length, 2);
    });

    test("should query GET /users/:id/stats when explicit userId is provided", async () => {
      let calledUrl = "";

      api.get = (async (url: string) => {
        calledUrl = url;
        return {
          completedExamsCount: 3,
          averageAccuracy: 85,
        };
      }) as unknown as typeof api.get;

      const result = await fetchUserLearningStats("user-999");

      assert.strictEqual(calledUrl, "/users/user-999/stats");
      assert.strictEqual(result.completedExamsCount, 3);
      assert.strictEqual(result.averageAccuracy, 85);
    });

    test("should normalize missing or partial response fields with safe defaults", () => {
      const normalized = normalizeUserLearningStats(null);

      assert.strictEqual(normalized.completedExamsCount, 0);
      assert.strictEqual(normalized.totalQuestionsPracticed, 0);
      assert.strictEqual(normalized.totalVocabCount, 0);
      assert.strictEqual(normalized.totalQuestionsStudied, 0);
      assert.strictEqual(normalized.averageAccuracy, 0);
      assert.strictEqual(normalized.totalModulesCount, 0);
      assert.strictEqual(normalized.totalFoldersCount, 0);
      assert.deepStrictEqual(normalized.recentResults, []);
    });

    test("should compute totalQuestionsStudied if omitted in response", () => {
      const normalized = normalizeUserLearningStats({
        completedExamsCount: 5,
        totalQuestionsPracticed: 200,
        totalVocabCount: 100,
      });

      assert.strictEqual(normalized.totalQuestionsStudied, 300);
    });

    test("should propagate AppException when API call fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load user stats", {
          status: 500,
          code: "STATS_ERROR",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await userService.getLearningStats();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 500);
          assert.strictEqual(err.message, "Failed to load user stats");
          return true;
        }
      );
    });
  });
});

describe("userService - User Profile Management (FE-07)", () => {
  let originalGet: typeof api.get;
  let originalPut: typeof api.put;
  let originalPatch: typeof api.patch;

  beforeEach(() => {
    originalGet = api.get;
    originalPut = api.put;
    originalPatch = api.patch;
  });

  afterEach(() => {
    api.get = originalGet;
    api.put = originalPut;
    api.patch = originalPatch;
  });

  describe("fetchUserProfile", () => {
    test("should fetch current user profile via GET /users/profile", async () => {
      let calledUrl = "";

      const mockProfile: UserProfile = {
        uid: "user_123",
        username: "huy_toeic",
        displayName: "Huy Nguyễn",
        fullName: "Nguyễn Mạnh Huy",
        nickname: "Huy Master",
        email: "huy@scoreup.local",
        photoURL: "https://scoreup.local/avatars/boy-1.png",
        bio: "Quyết tâm đạt 900+ TOEIC",
        role: "user",
      };

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockProfile;
      }) as unknown as typeof api.get;

      const profile = await fetchUserProfile();

      assert.strictEqual(calledUrl, "/users/profile");
      assert.strictEqual(profile.uid, "user_123");
      assert.strictEqual(profile.fullName, "Nguyễn Mạnh Huy");
      assert.strictEqual(profile.bio, "Quyết tâm đạt 900+ TOEIC");
    });

    test("should fetch specific profile via GET /users/:id", async () => {
      let calledUrl = "";

      const mockProfile: UserProfile = {
        uid: "user_456",
        username: "han_toeic",
        displayName: "Hân Lê",
        role: "user",
      };

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockProfile;
      }) as unknown as typeof api.get;

      const profile = await userService.getProfile("user_456");

      assert.strictEqual(calledUrl, "/users/user_456");
      assert.strictEqual(profile.uid, "user_456");
    });

    test("should propagate AppException when fetchUserProfile fails", async () => {
      api.get = (async () => {
        throw new AppException("User profile not found", {
          status: 404,
          code: "NOT_FOUND",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await fetchUserProfile("user_999");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 404);
          return true;
        }
      );
    });
  });

  describe("updateUserProfile", () => {
    test("should update user profile via PUT /users/profile", async () => {
      let calledUrl = "";
      let calledPayload: unknown = null;

      const updatedProfile: UserProfile = {
        uid: "user_123",
        username: "huy_toeic",
        displayName: "Huy Đẹp Trai",
        fullName: "Nguyễn Mạnh Huy",
        nickname: "Huy Đẹp Trai",
        bio: "Học TOEIC mỗi ngày",
        photoURL: "https://scoreup.local/avatars/boy-2.png",
      };

      api.put = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledPayload = data;
        return updatedProfile;
      }) as unknown as typeof api.put;

      const result = await updateUserProfile({
        fullName: "Nguyễn Mạnh Huy",
        nickname: "Huy Đẹp Trai",
        bio: "Học TOEIC mỗi ngày",
        avatarUrl: "https://scoreup.local/avatars/boy-2.png",
      });

      assert.strictEqual(calledUrl, "/users/profile");
      assert.deepStrictEqual(calledPayload, {
        fullName: "Nguyễn Mạnh Huy",
        nickname: "Huy Đẹp Trai",
        bio: "Học TOEIC mỗi ngày",
        avatarUrl: "https://scoreup.local/avatars/boy-2.png",
      });
      assert.strictEqual(result.fullName, "Nguyễn Mạnh Huy");
      assert.strictEqual(result.nickname, "Huy Đẹp Trai");
    });
  });

  describe("patchUserProfile", () => {
    test("should partially update user profile via PATCH /users/:id", async () => {
      let calledUrl = "";
      let calledPayload: unknown = null;

      const patchedProfile: UserProfile = {
        uid: "user_123",
        username: "huy_toeic",
        displayName: "Huy Nguyễn",
        bio: "Cập nhật bio mới",
      };

      api.patch = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledPayload = data;
        return patchedProfile;
      }) as unknown as typeof api.patch;

      const result = await patchUserProfile("user_123", {
        bio: "Cập nhật bio mới",
      });

      assert.strictEqual(calledUrl, "/users/user_123");
      assert.deepStrictEqual(calledPayload, {
        bio: "Cập nhật bio mới",
      });
      assert.strictEqual(result.bio, "Cập nhật bio mới");
    });

    test("should propagate AppException when patchUserProfile fails", async () => {
      api.patch = (async () => {
        throw new AppException("Invalid profile data", {
          status: 400,
          code: "VALIDATION_FAILED",
        });
      }) as unknown as typeof api.patch;

      await assert.rejects(
        async () => {
          await patchUserProfile("user_123", { bio: "" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          return true;
        }
      );
    });
  });
});

describe("userService - Search Users & Public Profile (FE-09)", () => {
  let originalGet: typeof api.get;

  beforeEach(() => {
    originalGet = api.get;
  });

  afterEach(() => {
    api.get = originalGet;
  });

  describe("searchUsers", () => {
    test("should search users via GET /users/search?q=...", async () => {
      let calledUrl = "";

      const mockUsers: UserProfile[] = [
        {
          uid: "user_1",
          username: "huy_master",
          displayName: "Mạnh Huy",
          fullName: "Nguyễn Mạnh Huy",
          role: "user",
        },
        {
          uid: "user_2",
          username: "huy_toeic",
          displayName: "Huy TOEIC",
          role: "user",
        },
      ];

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockUsers;
      }) as unknown as typeof api.get;

      const result = await searchUsers("huy");

      assert.strictEqual(calledUrl, "/users/search?q=huy");
      assert.strictEqual(result.length, 2);
      assert.strictEqual(result[0].username, "huy_master");
    });

    test("should return empty array immediately without network call for blank query", async () => {
      let apiCalled = false;

      api.get = (async () => {
        apiCalled = true;
        return [];
      }) as unknown as typeof api.get;

      const result = await searchUsers("   ");

      assert.strictEqual(apiCalled, false);
      assert.deepStrictEqual(result, []);
    });

    test("should handle envelope containing users array", async () => {
      const mockUsers: UserProfile[] = [
        {
          uid: "user_envelope",
          username: "test_user",
          displayName: "Test User",
        },
      ];

      api.get = (async () => {
        return { users: mockUsers };
      }) as unknown as typeof api.get;

      const result = await userService.searchUsers("test");
      assert.deepStrictEqual(result, mockUsers);
    });

    test("should propagate AppException when search fails", async () => {
      api.get = (async () => {
        throw new AppException("Search service unavailable", {
          status: 503,
          code: "SERVICE_UNAVAILABLE",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await searchUsers("error");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 503);
          return true;
        }
      );
    });
  });

  describe("fetchPublicProfile", () => {
    test("should fetch public profile via GET /users/:id/profile", async () => {
      let calledUrl = "";

      const mockPublicProfile: UserProfile = {
        uid: "user_public_789",
        username: "learner_expert",
        displayName: "Expert Learner",
        fullName: "Lê Hoàng Nam",
        bio: "Chinh phục TOEIC 990",
        photoURL: "https://scoreup.local/avatars/boy-3.png",
        role: "user",
      };

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockPublicProfile;
      }) as unknown as typeof api.get;

      const result = await fetchPublicProfile("user_public_789");

      assert.strictEqual(calledUrl, "/users/user_public_789/profile");
      assert.strictEqual(result.uid, "user_public_789");
      assert.strictEqual(result.username, "learner_expert");
      assert.strictEqual(result.bio, "Chinh phục TOEIC 990");
    });

    test("should propagate AppException when user profile is not found (404)", async () => {
      api.get = (async () => {
        throw new AppException("User not found", {
          status: 404,
          code: "USER_NOT_FOUND",
        });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await userService.getPublicProfile("non_existent_id");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 404);
          return true;
        }
      );
    });
  });
});
