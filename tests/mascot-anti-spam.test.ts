import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { api, AppException } from "../lib/api-client";
import * as authTokens from "../lib/auth-tokens";
import {
  MASCOT_STATS_DEFAULT_TTL_MS,
  MASCOT_UPDATED_EVENT,
  addMascotXp,
  applyMascotUpdateToStats,
  clearMascotStatsMemoryCache,
  fetchMascotStats,
  getMascotStats,
  subscribeMascotUpdates,
  type MascotStatsResponse,
} from "../services/mascot.service";

describe("Mascot Stats Anti-Spam, In-Flight Dedupe, Event Loop Prevention & Auth Guard", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalWindow: unknown;
  let originalLocalStorage: unknown;

  const storage = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, val: string) => storage.set(key, String(val)),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  };

  function setupBrowserWindow() {
    const listeners = new Map<string, Set<(e: Event) => void>>();
    const mockWindow = {
      localStorage: mockLocalStorage,
      addEventListener: (name: string, fn: (e: Event) => void) => {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name)!.add(fn);
      },
      removeEventListener: (name: string, fn: (e: Event) => void) => {
        listeners.get(name)?.delete(fn);
      },
      dispatchEvent: (event: Event) => {
        listeners.get(event.type)?.forEach((fn) => fn(event));
        return true;
      },
    };
    (globalThis as { window?: unknown }).window = mockWindow;
    (globalThis as { localStorage?: unknown }).localStorage = mockLocalStorage;
  }

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    originalWindow = (globalThis as { window?: unknown }).window;
    originalLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
    storage.clear();
    clearMascotStatsMemoryCache();
    setupBrowserWindow();
    authTokens.setAccessToken("valid_mascot_jwt_token");
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    authTokens.clearTokens();
    clearMascotStatsMemoryCache();
    storage.clear();
    (globalThis as { window?: unknown }).window = originalWindow;
    (globalThis as { localStorage?: unknown }).localStorage = originalLocalStorage;
  });

  test("getMascotStats does NOT emit MASCOT_UPDATED_EVENT so subscriber widgets never self-trigger a fetch loop", async () => {
    let getCalls = 0;
    let eventFiredOnRead = 0;

    api.get = (async () => {
      getCalls += 1;
      return {
        currentStreak: 5,
        maxStreak: 8,
        companionLevel: 2,
        currentXp: 40,
        nextLevelXp: 200,
        companionMood: "happy",
      };
    }) as typeof api.get;

    const unsub = subscribeMascotUpdates(() => {
      eventFiredOnRead += 1;
    });

    const stats = await getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS });
    unsub();

    assert.strictEqual(getCalls, 1);
    assert.strictEqual(eventFiredOnRead, 0, "Read operation must never emit MASCOT_UPDATED_EVENT");
    assert.strictEqual(stats.companionLevel, 2);
  });

  test("multiple concurrent & repeated calls within TTL trigger at most 1 GET /users/me/mascot-stats", async () => {
    let getCalls = 0;
    api.get = (async () => {
      getCalls += 1;
      await new Promise((r) => setTimeout(r, 10));
      return {
        currentStreak: 3,
        maxStreak: 3,
        companionLevel: 1,
        currentXp: 70,
        nextLevelXp: 100,
        companionMood: "happy",
      };
    }) as typeof api.get;

    // Concurrent calls on mount (widget + showcase + setup)
    const [a, b, c] = await Promise.all([
      getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }),
      getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }),
      getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }),
    ]);

    assert.strictEqual(getCalls, 1, "Concurrent callers must share 1 in-flight request");
    assert.strictEqual(a.currentXp, 70);
    assert.strictEqual(b.currentXp, 70);
    assert.strictEqual(c.currentXp, 70);

    // Subsequent remounts / re-renders within TTL
    for (let i = 0; i < 20; i += 1) {
      await getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS });
    }
    assert.strictEqual(getCalls, 1, "Repeated calls within 60s TTL must hit memory cache");

    // Same for fetchMascotStats concurrent + TTL
    let dtoGetCalls = 0;
    api.get = (async () => {
      dtoGetCalls += 1;
      return { success: true, data: { companionLevel: 2, currentXp: 10 } };
    }) as typeof api.get;

    await Promise.all([
      fetchMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }),
      fetchMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }),
    ]);
    await fetchMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS });
    assert.strictEqual(dtoGetCalls, 1);
  });

  test("unauthenticated or HTTP 401 token does not spam /users/me/mascot-stats", async () => {
    let getCalls = 0;
    api.get = (async () => {
      getCalls += 1;
      throw new AppException("Unauthorized", { status: 401, code: "UNAUTHORIZED" });
    }) as typeof api.get;

    // Guest: 0 requests
    authTokens.clearTokens();
    await getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS });
    await fetchMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS });
    assert.strictEqual(getCalls, 0);

    // Expired/rejected token: 1 initial attempt -> 401 -> subsequent mounts blocked by cooldown
    authTokens.setAccessToken("expired_token_123");
    await getMascotStats();
    await getMascotStats();
    await fetchMascotStats();
    assert.strictEqual(getCalls, 1, "Same 401 token must not keep hammering mascot-stats");
  });

  test("addMascotXp broadcasts update that applyMascotUpdateToStats handles locally with 0 GETs", async () => {
    let getCalls = 0;
    api.get = (async () => {
      getCalls += 1;
      return { companionLevel: 1, currentXp: 20, nextLevelXp: 100 };
    }) as typeof api.get;
    api.post = (async () => ({
      data: {
        currentXp: 50,
        nextLevelXp: 100,
        companionLevel: 1,
        leveledUp: false,
        addedXp: 30,
      },
    })) as typeof api.post;

    let widgetStats: MascotStatsResponse | null = await getMascotStats({
      maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS,
    });
    const unsub = subscribeMascotUpdates((payload) => {
      widgetStats = applyMascotUpdateToStats(widgetStats, payload);
    });

    await addMascotXp(30, "reading_sentence");
    unsub();

    assert.strictEqual(getCalls, 1, "XP event must update widget state locally without extra GET");
    assert.strictEqual(widgetStats?.currentXp, 50);
    assert.ok(MASCOT_UPDATED_EVENT);
  });

  test("ScoryCompanionWidget and ScoryShowcase do not re-fetch mascot-stats inside subscribeMascotUpdates or depend on unstable state", () => {
    const widgetSrc = fs.readFileSync(
      path.resolve(process.cwd(), "features/mascot/components/ScoryCompanionWidget.tsx"),
      "utf8"
    );
    const showcaseSrc = fs.readFileSync(
      path.resolve(process.cwd(), "features/mascot/components/ScoryShowcase.tsx"),
      "utf8"
    );

    // Extract subscribeMascotUpdates blocks and confirm neither calls getMascotStats inside listener
    const widgetListener = widgetSrc.split("subscribeMascotUpdates(")[1]?.split("return () =>")[0] || "";
    const showcaseListener = showcaseSrc.split("subscribeMascotUpdates(")[1]?.split("return () =>")[0] || "";

    assert.doesNotMatch(widgetListener, /getMascotStats\s*\(/);
    assert.doesNotMatch(showcaseListener, /getMascotStats\s*\(/);
    assert.match(widgetSrc, /\},\s*\[userId,\s*isExcludedRoute\]\)/);
    assert.match(showcaseSrc, /\},\s*\[\]\)/);
  });
});
