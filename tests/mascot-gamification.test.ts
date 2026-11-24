import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  getMascotStats,
  addMascotXp,
  normalizeMascotStats,
  subscribeMascotUpdates,
  MascotStatsResponse,
  MascotXpResponse,
  MASCOT_UPDATED_EVENT,
} from "../services/mascot.service";

// Mock localStorage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
  removeItem: (key: string) => mockStorage.delete(key),
  clear: () => mockStorage.clear(),
};

describe("FE-56: Mascot Gamification & Daily Streaks - REST API & Storage Sync", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalLocalStorage: any;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    mockStorage.clear();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = localStorageMock;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    mockStorage.clear();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("1. GET /api/v1/users/me/mascot-stats", () => {
    test("should fetch mascot stats from backend and unwrap data envelope", async () => {
      let capturedUrl = "";

      const mockData: MascotStatsResponse = {
        currentStreak: 7,
        maxStreak: 14,
        lastActiveDate: "2026-11-24T10:00:00Z",
        companionLevel: 3,
        currentXp: 180,
        nextLevelXp: 300,
        companionMood: "excited",
      };

      api.get = async (url: string) => {
        capturedUrl = url;
        return { success: true, data: mockData } as any;
      };

      const result = await getMascotStats();

      assert.equal(capturedUrl, "/users/me/mascot-stats");
      assert.equal(result.currentStreak, 7);
      assert.equal(result.maxStreak, 14);
      assert.equal(result.companionLevel, 3);
      assert.equal(result.currentXp, 180);
      assert.equal(result.nextLevelXp, 300);
      assert.equal(result.companionMood, "excited");

      // Verify cached into localStorage
      const cached = mockStorage.get("scoreup_mascot_stats");
      assert.ok(cached);
      const parsed = JSON.parse(cached);
      assert.equal(parsed.currentStreak, 7);
      assert.equal(parsed.companionLevel, 3);
    });

    test("should support direct response without data envelope", async () => {
      api.get = async () => {
        return {
          currentStreak: 3,
          maxStreak: 5,
          companionLevel: 2,
          currentXp: 60,
          nextLevelXp: 200,
          companionMood: "happy",
        } as any;
      };

      const result = await getMascotStats();
      assert.equal(result.currentStreak, 3);
      assert.equal(result.companionLevel, 2);
    });

    test("should fallback to localStorage cache when backend API fails", async () => {
      const cachedStats: MascotStatsResponse = {
        currentStreak: 5,
        maxStreak: 10,
        lastActiveDate: "2026-11-23T12:00:00Z",
        companionLevel: 4,
        currentXp: 250,
        nextLevelXp: 400,
        companionMood: "encouraging",
      };
      mockStorage.set("scoreup_mascot_stats", JSON.stringify(cachedStats));

      api.get = async () => {
        throw new AppException("Network connection failed", { status: 500 });
      };

      const result = await getMascotStats();
      assert.equal(result.currentStreak, 5);
      assert.equal(result.companionLevel, 4);
      assert.equal(result.companionMood, "encouraging");
    });

    test("should return default fallback stats when API fails and cache is empty", async () => {
      api.get = async () => {
        throw new Error("Server error");
      };

      const result = await getMascotStats();
      assert.equal(result.currentStreak, 1);
      assert.equal(result.companionLevel, 1);
      assert.equal(result.companionMood, "happy");
    });
  });

  describe("2. POST /api/v1/users/me/mascot-xp", () => {
    test("should throw AppException 400 when amount is 0 or negative", async () => {
      await assert.rejects(
        async () => {
          await addMascotXp(0, "study");
        },
        (err: any) => {
          assert.ok(err instanceof AppException);
          assert.equal(err.status, 400);
          return true;
        }
      );
    });

    test("should call POST /users/me/mascot-xp and update cache and broadcast update", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      const mockResponse: MascotXpResponse = {
        currentXp: 90,
        nextLevelXp: 100,
        companionLevel: 1,
        leveledUp: false,
        addedXp: 20,
      };

      api.post = async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return { data: mockResponse } as any;
      };

      const result = await addMascotXp(20, "practice_toeic");

      assert.equal(capturedUrl, "/users/me/mascot-xp");
      assert.deepEqual(capturedBody, {
        amount: 20,
        action: "practice_toeic",
      });
      assert.equal(result.currentXp, 90);
      assert.equal(result.leveledUp, false);

      const cached = mockStorage.get("scoreup_mascot_stats");
      assert.ok(cached);
      const parsed = JSON.parse(cached);
      assert.equal(parsed.currentXp, 90);
    });

    test("should fallback to local XP calculation and detect level-up when backend fails", async () => {
      const initialStats: MascotStatsResponse = {
        currentStreak: 4,
        maxStreak: 4,
        lastActiveDate: "2026-11-24T00:00:00Z",
        companionLevel: 1,
        currentXp: 80,
        nextLevelXp: 100,
        companionMood: "happy",
      };
      mockStorage.set("scoreup_mascot_stats", JSON.stringify(initialStats));

      api.post = async () => {
        throw new AppException("Backend down", { status: 503 });
      };

      // Adding 40 XP should exceed 100 XP -> trigger level up to Level 2!
      const result = await addMascotXp(40, "finish_exam");

      assert.equal(result.leveledUp, true);
      assert.equal(result.companionLevel, 2);
      assert.equal(result.currentXp, 20); // 120 - 100 = 20
      assert.equal(result.nextLevelXp, 200);

      // Verify cached stats updated
      const cached = mockStorage.get("scoreup_mascot_stats");
      assert.ok(cached);
      const parsed = JSON.parse(cached);
      assert.equal(parsed.companionLevel, 2);
      assert.equal(parsed.companionMood, "excited");
    });
  });

  describe("3. normalizeMascotStats helper", () => {
    test("should handle missing and partial values gracefully", () => {
      const normalized = normalizeMascotStats(null);
      assert.equal(normalized.currentStreak, 0);
      assert.equal(normalized.companionLevel, 1);
      assert.equal(normalized.companionMood, "happy");
      assert.equal(normalized.nextLevelXp, 100);
    });

    test("should clamp negative numbers to valid minimums", () => {
      const normalized = normalizeMascotStats({
        currentStreak: -5,
        companionLevel: -2,
        currentXp: -50,
      });
      assert.equal(normalized.currentStreak, 0);
      assert.equal(normalized.companionLevel, 1);
      assert.equal(normalized.currentXp, 0);
    });
  });
});
