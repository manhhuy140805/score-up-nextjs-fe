import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  handleAuthFailure,
  isAuthRoute,
  AUTH_ROUTES,
  api,
} from "../lib/api-client";
import {
  getMascotStats,
  fetchMascotStats,
} from "../services/mascot.service";
import * as authTokens from "../lib/auth-tokens";

describe("Fix: Login Redirect Loop & Guest Mascot 401 Spam", () => {
  let originalWindow: any;
  let originalGet: typeof api.get;

  beforeEach(() => {
    authTokens.clearTokens();
    originalWindow = (globalThis as any).window;
    originalGet = api.get;
  });

  afterEach(() => {
    authTokens.clearTokens();
    (globalThis as any).window = originalWindow;
    api.get = originalGet;
  });

  describe("1. lib/api-client.ts - handleAuthFailure & isAuthRoute", () => {
    test("isAuthRoute should correctly identify authentication pages and subpaths", () => {
      assert.strictEqual(isAuthRoute("/login"), true);
      assert.strictEqual(isAuthRoute("/login?redirect=/community"), true);
      assert.strictEqual(isAuthRoute("/register"), true);
      assert.strictEqual(isAuthRoute("/register/step-2"), true);
      assert.strictEqual(isAuthRoute("/forgot-password"), true);
      assert.strictEqual(isAuthRoute("/verify-otp"), true);
      assert.strictEqual(isAuthRoute("/setup-profile"), true);

      assert.strictEqual(isAuthRoute("/community"), false);
      assert.strictEqual(isAuthRoute("/profile"), false);
      assert.strictEqual(isAuthRoute("/exam/123"), false);
      assert.strictEqual(isAuthRoute("/"), false);
      assert.strictEqual(isAuthRoute(""), false);
      assert.strictEqual(isAuthRoute(undefined), false);
    });

    test("handleAuthFailure should NOT redirect to /login if already on an auth route", () => {
      for (const route of AUTH_ROUTES) {
        let redirectTarget = "";
        (globalThis as any).window = {
          location: {
            pathname: route,
            set href(val: string) {
              redirectTarget = val;
            },
            get href() {
              return redirectTarget;
            },
          },
        };

        handleAuthFailure();
        assert.strictEqual(
          redirectTarget,
          "",
          `Should not redirect to /login when already on ${route}`
        );
      }
    });

    test("handleAuthFailure should redirect to /login when on protected/normal routes", () => {
      let redirectTarget = "";
      (globalThis as any).window = {
        location: {
          pathname: "/community",
          set href(val: string) {
            redirectTarget = val;
          },
          get href() {
            return redirectTarget;
          },
        },
      };

      handleAuthFailure();
      assert.strictEqual(redirectTarget, "/login");
    });
  });

  describe("2. services/mascot.service.ts - getMascotStats guest handling", () => {
    test("getMascotStats should return default/cached stats without calling API when unauthenticated in browser", async () => {
      let apiCalled = false;
      api.get = async () => {
        apiCalled = true;
        return { success: true, data: {} } as any;
      };

      // Mock browser environment without access token
      (globalThis as any).window = {
        localStorage: {
          getItem: () => null,
          setItem: () => {},
        },
      };
      authTokens.clearTokens();

      const stats = await getMascotStats();

      assert.strictEqual(
        apiCalled,
        false,
        "Must NOT call /users/me/mascot-stats when unauthenticated guest in browser"
      );
      assert.strictEqual(stats.companionLevel, 1);
      assert.strictEqual(stats.companionMood, "happy");
    });

    test("fetchMascotStats should return null without calling API when unauthenticated in browser", async () => {
      let apiCalled = false;
      api.get = async () => {
        apiCalled = true;
        return { success: true, data: {} } as any;
      };

      (globalThis as any).window = {
        localStorage: {
          getItem: () => null,
          setItem: () => {},
        },
      };
      authTokens.clearTokens();

      const stats = await fetchMascotStats();

      assert.strictEqual(apiCalled, false);
      assert.strictEqual(stats, null);
    });

    test("getMascotStats should call backend API when user is authenticated with token", async () => {
      let capturedUrl = "";
      api.get = async (url: string) => {
        capturedUrl = url;
        return {
          companionLevel: 4,
          currentStreak: 10,
          currentXp: 350,
          nextLevelXp: 400,
          companionMood: "excited",
        } as any;
      };

      (globalThis as any).window = {
        localStorage: {
          getItem: () => null,
          setItem: () => {},
        },
      };
      authTokens.setAccessToken("valid_mock_jwt_token");

      const stats = await getMascotStats();

      assert.strictEqual(capturedUrl, "/users/me/mascot-stats");
      assert.strictEqual(stats.companionLevel, 4);
      assert.strictEqual(stats.currentStreak, 10);
    });
  });
});
