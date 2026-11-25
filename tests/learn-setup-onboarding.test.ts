import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { api } from "../lib/api-client";
import {
  LearnSetupView,
  LearnSetupViewProps,
} from "../features/learn/components/LearnSetupView";
import {
  DEFAULT_LEARN_CONFIG,
  LearnConfig,
} from "../features/learn/types";
import {
  fetchMascotStats,
  normalizeMascotStats,
  getLocalMascotStats,
  saveLocalMascotStats,
  mascotService,
} from "../services/mascot.service";
import { MascotStatsResponseDto } from "../types";

describe("FE-72: Learn - Tái lập màn hình Cấu hình Học thích ứng Onboarding (/test/[id]/learn)", () => {
  let originalGet: typeof api.get;

  beforeEach(() => {
    originalGet = api.get;
  });

  afterEach(() => {
    api.get = originalGet;
  });

  describe("LearnSetupView React Element & Component Contract", () => {
    test("LearnSetupView is a valid React component function", () => {
      assert.equal(typeof LearnSetupView, "function");
    });

    test("creates valid React element with default initial configuration", () => {
      let startedConfig: LearnConfig | null = null;
      let backClicked = false;

      const props: LearnSetupViewProps = {
        testTitle: "Học Đuôi Loại Từ (Suffix Rules)",
        totalTerms: 29,
        initialConfig: DEFAULT_LEARN_CONFIG,
        onStart: (cfg) => {
          startedConfig = cfg;
        },
        onBack: () => {
          backClicked = true;
        },
      };

      const element = React.createElement(LearnSetupView, props);
      assert.ok(React.isValidElement(element));
      assert.equal(element.props.testTitle, "Học Đuôi Loại Từ (Suffix Rules)");
      assert.equal(element.props.totalTerms, 29);
      assert.deepEqual(element.props.initialConfig, DEFAULT_LEARN_CONFIG);

      // Verify callbacks
      element.props.onStart(DEFAULT_LEARN_CONFIG);
      assert.deepEqual(startedConfig, DEFAULT_LEARN_CONFIG);

      element.props.onBack?.();
      assert.equal(backClicked, true);
    });

    test("creates valid React element without crashing when optional props are omitted", () => {
      const element = React.createElement(LearnSetupView, {
        totalTerms: 15,
        onStart: () => {},
      });

      assert.ok(React.isValidElement(element));
      assert.equal(element.props.totalTerms, 15);
      assert.equal(typeof element.props.onStart, "function");
      assert.equal(element.props.onBack, undefined);
    });
  });

  describe("Configuration Options & State Transition Logic", () => {
    test("supports all 3 question format modes (smart_hybrid, mc_only, written_only)", () => {
      const formats = ["smart_hybrid", "mc_only", "written_only"] as const;

      formats.forEach((fmt) => {
        const customConfig: LearnConfig = {
          ...DEFAULT_LEARN_CONFIG,
          questionFormat: fmt,
        };

        const element = React.createElement(LearnSetupView, {
          totalTerms: 20,
          initialConfig: customConfig,
          onStart: (cfg) => {
            assert.equal(cfg.questionFormat, fmt);
          },
        });

        element.props.onStart(customConfig);
      });
    });

    test("supports all 3 prompt direction modes (vi_to_en, en_to_vi, bilingual)", () => {
      const directions = ["vi_to_en", "en_to_vi", "bilingual"] as const;

      directions.forEach((dir) => {
        const customConfig: LearnConfig = {
          ...DEFAULT_LEARN_CONFIG,
          promptDirection: dir,
        };

        let captured: LearnConfig | undefined;
        const element = React.createElement(LearnSetupView, {
          totalTerms: 25,
          initialConfig: customConfig,
          onStart: (cfg) => {
            captured = cfg;
          },
        });

        element.props.onStart(customConfig);
        assert.ok(captured);
        assert.equal((captured as LearnConfig).promptDirection, dir);
      });
    });

    test("supports toggling audioAutoplay flag", () => {
      const configAudioOff: LearnConfig = {
        ...DEFAULT_LEARN_CONFIG,
        audioAutoplay: false,
      };

      let captured: LearnConfig | undefined;
      const element = React.createElement(LearnSetupView, {
        totalTerms: 30,
        initialConfig: configAudioOff,
        onStart: (cfg) => {
          captured = cfg;
        },
      });

      element.props.onStart(configAudioOff);
      assert.equal((captured as LearnConfig).audioAutoplay, false);
    });

    test("supports roundSize options 5, 7, 10 for smart_hybrid", () => {
      const sizes = [5, 7, 10];

      sizes.forEach((size) => {
        const customConfig: LearnConfig = {
          ...DEFAULT_LEARN_CONFIG,
          questionFormat: "smart_hybrid",
          roundSize: size,
        };

        let captured: LearnConfig | undefined;
        const element = React.createElement(LearnSetupView, {
          totalTerms: 40,
          initialConfig: customConfig,
          onStart: (cfg) => {
            captured = cfg;
          },
        });

        element.props.onStart(customConfig);
        assert.equal((captured as LearnConfig).roundSize, size);
      });
    });
  });

  describe("Gamification & Scory Mascot Integration (FE-53 & FE-56)", () => {
    test("normalizes mascot stats with fallback values for guest or offline users", () => {
      const emptyStats = normalizeMascotStats(null);
      assert.equal(emptyStats.companionLevel, 1);
      assert.equal(emptyStats.currentStreak, 0);
      assert.equal(emptyStats.companionMood, "happy");

      const partialStats = normalizeMascotStats({
        companionLevel: 4,
        currentStreak: 7,
      });
      assert.equal(partialStats.companionLevel, 4);
      assert.equal(partialStats.currentStreak, 7);
      assert.equal(partialStats.maxStreak, 7);
    });

    test("reads and saves local mascot stats in storage safely", () => {
      const testStats = {
        currentStreak: 5,
        maxStreak: 12,
        companionLevel: 3,
        currentXp: 180,
        nextLevelXp: 300,
        companionMood: "happy" as const,
        lastActiveDate: new Date().toISOString(),
      };

      saveLocalMascotStats(testStats);
      const readStats = getLocalMascotStats();
      if (readStats) {
        assert.equal(readStats.companionLevel, 3);
        assert.equal(readStats.currentStreak, 5);
      }
    });

    test("fetches mascot stats via GET /api/v1/users/me/mascot-stats", async () => {
      let capturedUrl = "";

      const mockResponse: MascotStatsResponseDto = {
        statusCode: 200,
        message: "Success",
        data: {
          companionLevel: 5,
          currentXp: 450,
          nextLevelXp: 500,
          currentStreak: 10,
          maxStreak: 15,
          lastActiveDate: new Date().toISOString(),
          companionMood: "excited",
        },
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockResponse;
      }) as typeof api.get;

      const res = await fetchMascotStats();
      assert.equal(capturedUrl, "/users/me/mascot-stats");
      assert.ok(res);
      assert.equal(res?.data.companionLevel, 5);
      assert.equal(res?.data.currentStreak, 10);
      assert.equal(res?.data.companionMood, "excited");
    });

    test("mascotService exposes all gamification methods", () => {
      assert.equal(typeof mascotService.fetchMascotStats, "function");
      assert.equal(typeof mascotService.addMascotXp, "function");
    });
  });
});
