import test, { describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  setRefreshToken,
  setTokens,
  clearTokens,
  hasToken,
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
} from "../lib/auth-tokens";

describe("auth-tokens module", () => {
  // In-memory localStorage mock for node environment
  const mockStorage: Record<string, string> = {};

  beforeEach(() => {
    for (const key of Object.keys(mockStorage)) {
      delete mockStorage[key];
    }

    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (key: string) => mockStorage[key] ?? null,
      setItem: (key: string, value: string) => {
        mockStorage[key] = String(value);
      },
      removeItem: (key: string) => {
        delete mockStorage[key];
      },
      clear: () => {
        for (const key of Object.keys(mockStorage)) {
          delete mockStorage[key];
        }
      },
      key: (index: number) => Object.keys(mockStorage)[index] ?? null,
      length: Object.keys(mockStorage).length,
    } as Storage;

    (globalThis as unknown as { window: unknown }).window = globalThis;
    clearTokens();
  });

  test("should set and get access token correctly", () => {
    setAccessToken("test_access_token_123");
    assert.strictEqual(getAccessToken(), "test_access_token_123");
    assert.strictEqual(mockStorage[ACCESS_TOKEN_KEY], "test_access_token_123");
  });

  test("should set and get refresh token correctly", () => {
    setRefreshToken("test_refresh_token_456");
    assert.strictEqual(getRefreshToken(), "test_refresh_token_456");
    assert.strictEqual(mockStorage[REFRESH_TOKEN_KEY], "test_refresh_token_456");
  });

  test("should set both access and refresh tokens via setTokens", () => {
    setTokens({
      accessToken: "acc_token_abc",
      refreshToken: "ref_token_xyz",
    });
    assert.strictEqual(getAccessToken(), "acc_token_abc");
    assert.strictEqual(getRefreshToken(), "ref_token_xyz");
  });

  test("should report hasToken accurately", () => {
    assert.strictEqual(hasToken(), false);
    setAccessToken("token_present");
    assert.strictEqual(hasToken(), true);
  });

  test("should clear both tokens via clearTokens", () => {
    setTokens({
      accessToken: "acc_1",
      refreshToken: "ref_1",
    });
    assert.strictEqual(hasToken(), true);

    clearTokens();
    assert.strictEqual(getAccessToken(), null);
    assert.strictEqual(getRefreshToken(), null);
    assert.strictEqual(hasToken(), false);
  });

  test("should handle SSR / missing window gracefully without crashing", () => {
    const originalWindow = (globalThis as unknown as { window: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;

    try {
      assert.strictEqual(getAccessToken(), null);
      assert.strictEqual(getRefreshToken(), null);
      assert.strictEqual(hasToken(), false);
      assert.doesNotThrow(() => setAccessToken("ssr_token"));
      assert.doesNotThrow(() => clearTokens());
    } finally {
      (globalThis as unknown as { window: unknown }).window = originalWindow;
    }
  });
});
