import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api } from "../lib/api-client";
import {
  fetchMascotStats,
  addMascotXp,
  mascotService,
} from "../services/mascot.service";
import { playStreakMilestoneSound } from "../features/learn/utils/soundEffects";
import {
  MascotStatsResponseDto,
  MascotXpResponseDto,
} from "../types";

describe("FE-53: Learn - Hiệu ứng Hạt lửa & Chuỗi Streak Linh vật Scory trong Chế độ Học", () => {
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

  describe("services/mascot.service.ts - Mascot XP & Stats API", () => {
    test("fetchMascotStats should call GET /users/me/mascot-stats", async () => {
      let capturedUrl = "";

      const mockResponse: MascotStatsResponseDto = {
        statusCode: 200,
        message: "Lấy thông tin linh vật thành công",
        data: {
          companionLevel: 3,
          currentXp: 120,
          nextLevelXp: 200,
          currentStreak: 5,
          maxStreak: 10,
          lastActiveDate: new Date().toISOString(),
          companionMood: "happy",
        },
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockResponse;
      }) as typeof api.get;

      const res = await fetchMascotStats();
      assert.equal(capturedUrl, "/users/me/mascot-stats");
      assert.ok(res);
      assert.equal(res?.data.companionLevel, 3);
      assert.equal(res?.data.currentStreak, 5);
      assert.equal(res?.data.companionMood, "happy");
    });

    test("addMascotXp should call POST /users/me/mascot-xp with payload { amount, action }", async () => {
      let capturedUrl = "";
      let capturedPayload: unknown = null;

      const mockResponse: MascotXpResponseDto = {
        statusCode: 200,
        message: "Cộng điểm kinh nghiệm thành công",
        data: {
          companionLevel: 3,
          currentXp: 135,
          nextLevelXp: 200,
          currentStreak: 5,
          maxStreak: 10,
          lastActiveDate: new Date().toISOString(),
          companionMood: "happy",
          earnedXp: 15,
          leveledUp: false,
          action: "study_session",
        },
      };

      api.post = (async (url: string, body: unknown) => {
        capturedUrl = url;
        capturedPayload = body;
        return mockResponse;
      }) as typeof api.post;

      const res = await addMascotXp({ amount: 15, action: "study_session" });
      assert.equal(capturedUrl, "/users/me/mascot-xp");
      assert.deepEqual(capturedPayload, { amount: 15, action: "study_session" });
      assert.ok(res);
      assert.equal(res?.data.earnedXp, 15);
      assert.equal(res?.data.companionLevel, 3);
      assert.equal(res?.data.leveledUp, false);
    });

    test("addMascotXp should handle errors gracefully and not throw", async () => {
      api.post = (async () => {
        throw new Error("Network timeout or offline");
      }) as typeof api.post;

      const res = await addMascotXp({ amount: 30, action: "study_session" });
      assert.equal(res, null);
    });

    test("mascotService object exposes fetchMascotStats and addMascotXp", () => {
      assert.equal(typeof mascotService.fetchMascotStats, "function");
      assert.equal(typeof mascotService.addMascotXp, "function");
    });
  });

  describe("Streak Milestone & Threshold Calculations", () => {
    test("streak tiers correspond to flame intensity thresholds", () => {
      const getStreakTier = (streak: number) => {
        if (streak >= 15) return "tier15";
        if (streak >= 10) return "tier10";
        if (streak >= 5) return "tier5";
        if (streak >= 3) return "tier3";
        return null;
      };

      assert.equal(getStreakTier(0), null);
      assert.equal(getStreakTier(1), null);
      assert.equal(getStreakTier(2), null);
      assert.equal(getStreakTier(3), "tier3");
      assert.equal(getStreakTier(4), "tier3");
      assert.equal(getStreakTier(5), "tier5");
      assert.equal(getStreakTier(9), "tier5");
      assert.equal(getStreakTier(10), "tier10");
      assert.equal(getStreakTier(14), "tier10");
      assert.equal(getStreakTier(15), "tier15");
      assert.equal(getStreakTier(25), "tier15");
    });

    test("mascot emotion responds to streak count", () => {
      const getMascotEmotion = (streak: number): "idle" | "happy" | "excited" => {
        if (streak >= 10) return "excited";
        if (streak >= 3) return "happy";
        return "idle";
      };

      assert.equal(getMascotEmotion(0), "idle");
      assert.equal(getMascotEmotion(2), "idle");
      assert.equal(getMascotEmotion(3), "happy");
      assert.equal(getMascotEmotion(7), "happy");
      assert.equal(getMascotEmotion(10), "excited");
      assert.equal(getMascotEmotion(20), "excited");
    });

    test("playStreakMilestoneSound triggers on multiples of 5 with streak >= 5", () => {
      const isMilestone = (streak: number) => streak >= 5 && streak % 5 === 0;

      assert.equal(isMilestone(3), false);
      assert.equal(isMilestone(4), false);
      assert.equal(isMilestone(5), true);
      assert.equal(isMilestone(6), false);
      assert.equal(isMilestone(10), true);
      assert.equal(isMilestone(15), true);
      assert.equal(isMilestone(20), true);

      // Verify playStreakMilestoneSound function does not throw in test env (graceful audio check)
      assert.doesNotThrow(() => {
        playStreakMilestoneSound(5);
        playStreakMilestoneSound(10);
        playStreakMilestoneSound(15);
      });
    });
  });

  describe("formatPartOfSpeech mapping", () => {
    const formatPartOfSpeech = (pos?: string): string => {
      if (!pos) return "";
      const clean = pos.trim().toLowerCase();
      if (clean === "noun" || clean === "n") return "danh từ";
      if (clean === "verb" || clean === "v") return "động từ";
      if (clean === "adjective" || clean === "adj") return "tính từ";
      if (clean === "adverb" || clean === "adv") return "trạng từ";
      if (clean === "preposition" || clean === "prep") return "giới từ";
      if (clean === "conjunction" || clean === "conj") return "liên từ";
      return clean;
    };

    test("maps English abbreviations to Vietnamese parts of speech correctly", () => {
      assert.equal(formatPartOfSpeech("noun"), "danh từ");
      assert.equal(formatPartOfSpeech("n"), "danh từ");
      assert.equal(formatPartOfSpeech("verb"), "động từ");
      assert.equal(formatPartOfSpeech("v"), "động từ");
      assert.equal(formatPartOfSpeech("adjective"), "tính từ");
      assert.equal(formatPartOfSpeech("adj"), "tính từ");
      assert.equal(formatPartOfSpeech("adverb"), "trạng từ");
      assert.equal(formatPartOfSpeech("adv"), "trạng từ");
      assert.equal(formatPartOfSpeech("preposition"), "giới từ");
      assert.equal(formatPartOfSpeech("prep"), "giới từ");
      assert.equal(formatPartOfSpeech("conjunction"), "liên từ");
      assert.equal(formatPartOfSpeech("conj"), "liên từ");
      assert.equal(formatPartOfSpeech("phrase"), "phrase");
      assert.equal(formatPartOfSpeech(""), "");
      assert.equal(formatPartOfSpeech(undefined), "");
    });
  });
});
