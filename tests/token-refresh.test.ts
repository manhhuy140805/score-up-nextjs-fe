import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import axios, { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import {
  apiClient,
  AppException,
  resetRefreshState,
} from "../lib/api-client";
import * as authTokens from "../lib/auth-tokens";

describe("Token Lifecycle & 401 Auto-Refresh", () => {
  let originalPost: typeof axios.post;
  let originalLocation: unknown;

  beforeEach(() => {
    authTokens.clearTokens();
    resetRefreshState();
    originalPost = axios.post;

    // Mock window.location for redirection tests
    originalLocation = (globalThis as unknown as { window?: { location: { href: string } } }).window?.location;
    (globalThis as unknown as { window: { location: { href: string } } }).window = {
      location: { href: "" },
    };
  });

  afterEach(() => {
    axios.post = originalPost;
    if (originalLocation) {
      (globalThis as unknown as { window: { location: unknown } }).window.location = originalLocation;
    }
  });

  test("should clear tokens and redirect to /login when 401 occurs without refresh token", async () => {
    authTokens.setAccessToken("expired_token");
    // No refresh token set

    const responseHandlers = (apiClient.interceptors.response as unknown as {
      handlers: Array<{
        rejected: (error: unknown) => unknown;
      }>;
    }).handlers;

    const onRejected = responseHandlers[0].rejected;

    const dummyConfig = {
      headers: axios.AxiosHeaders.from({ Authorization: "Bearer expired_token" }),
      url: "/users/profile",
    } as InternalAxiosRequestConfig;

    const err401 = {
      isAxiosError: true,
      config: dummyConfig,
      response: {
        status: 401,
        data: { success: false, message: "Unauthorized" },
      },
    };

    await assert.rejects(
      async () => {
        await onRejected(err401);
      },
      (err: unknown) => {
        assert.ok(err instanceof AppException);
        assert.strictEqual(err.status, 401);
        return true;
      }
    );

    assert.strictEqual(authTokens.getAccessToken(), null);
    assert.strictEqual(authTokens.getRefreshToken(), null);
    assert.strictEqual(
      (globalThis as unknown as { window: { location: { href: string } } }).window.location.href,
      "/login"
    );
  });

  test("should successfully refresh token and retry original request when 401 occurs", async () => {
    authTokens.setAccessToken("old_access_token");
    authTokens.setRefreshToken("valid_refresh_token");

    let refreshCalledWith: unknown = null;
    let retriedWithConfig: InternalAxiosRequestConfig | null = null;

    // Mock axios.post to simulate successful token refresh
    axios.post = (async (url: string, data?: unknown) => {
      refreshCalledWith = { url, data };
      return {
        status: 200,
        data: {
          success: true,
          data: {
            token: "new_refreshed_access_token",
            refreshToken: "new_refreshed_refresh_token",
          },
        },
      } as AxiosResponse;
    }) as unknown as typeof axios.post;

    // Mock apiClient call on retry
    const originalApiClientCall = apiClient.request;
    (apiClient as unknown as { request: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse> }).request =
      async (config: InternalAxiosRequestConfig) => {
        retriedWithConfig = config;
        return {
          status: 200,
          data: { success: true, data: { user: "Huy" } },
        } as AxiosResponse;
      };

    try {
      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      const onRejected = responseHandlers[0].rejected;

      const dummyConfig = {
        headers: axios.AxiosHeaders.from({ Authorization: "Bearer old_access_token" }),
        url: "/users/profile",
        method: "get",
      } as InternalAxiosRequestConfig & { _retry?: boolean };

      const err401 = {
        isAxiosError: true,
        config: dummyConfig,
        response: {
          status: 401,
          data: { success: false, message: "Token expired" },
        },
      };

      await onRejected(err401);

      // Verify refresh endpoint was invoked
      assert.ok(refreshCalledWith);
      assert.deepStrictEqual((refreshCalledWith as { data: unknown }).data, {
        refreshToken: "valid_refresh_token",
      });

      // Verify tokens were updated in storage
      assert.strictEqual(authTokens.getAccessToken(), "new_refreshed_access_token");
      assert.strictEqual(authTokens.getRefreshToken(), "new_refreshed_refresh_token");

      // Verify original request was retried with new Bearer token
      assert.ok(retriedWithConfig);
      assert.strictEqual(
        (retriedWithConfig as InternalAxiosRequestConfig).headers.get("Authorization"),
        "Bearer new_refreshed_access_token"
      );
      assert.strictEqual((dummyConfig as { _retry?: boolean })._retry, true);
    } finally {
      apiClient.request = originalApiClientCall;
    }
  });

  test("should queue concurrent 401 requests and only call refresh endpoint once", async () => {
    authTokens.setAccessToken("expired_token");
    authTokens.setRefreshToken("valid_refresh_token");

    let refreshCallCount = 0;

    axios.post = (async () => {
      refreshCallCount++;
      // Simulate minor async network delay
      await new Promise((res) => setTimeout(res, 20));
      return {
        status: 200,
        data: {
          success: true,
          data: {
            token: "single_refresh_token",
          },
        },
      } as AxiosResponse;
    }) as unknown as typeof axios.post;

    const originalApiClientCall = apiClient.request;
    const retriedConfigs: InternalAxiosRequestConfig[] = [];

    (apiClient as unknown as { request: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse> }).request =
      async (config: InternalAxiosRequestConfig) => {
        retriedConfigs.push(config);
        return {
          status: 200,
          data: { success: true, data: { ok: true } },
        } as AxiosResponse;
      };

    try {
      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      const onRejected = responseHandlers[0].rejected;

      const create401Err = (url: string) => ({
        isAxiosError: true,
        config: {
          headers: axios.AxiosHeaders.from({ Authorization: "Bearer expired_token" }),
          url,
          method: "get",
        } as InternalAxiosRequestConfig,
        response: {
          status: 401,
          data: { success: false, message: "Token expired" },
        },
      });

      // Fire 3 simultaneous 401 requests
      await Promise.all([
        onRejected(create401Err("/test-1")),
        onRejected(create401Err("/test-2")),
        onRejected(create401Err("/test-3")),
      ]);

      // Assert refresh was only called ONCE
      assert.strictEqual(refreshCallCount, 1);
      // Assert all 3 requests were retried with the new token
      assert.strictEqual(retriedConfigs.length, 3);
      for (const config of retriedConfigs) {
        assert.strictEqual(config.headers.get("Authorization"), "Bearer single_refresh_token");
      }
    } finally {
      apiClient.request = originalApiClientCall;
    }
  });

  test("should NOT retry and avoid infinite loop if the 401 error came from refresh-token endpoint itself", async () => {
    authTokens.setAccessToken("expired_token");
    authTokens.setRefreshToken("invalid_refresh_token");

    let refreshEndpointCalled = false;
    axios.post = (async () => {
      refreshEndpointCalled = true;
      return {} as AxiosResponse;
    }) as unknown as typeof axios.post;

    const responseHandlers = (apiClient.interceptors.response as unknown as {
      handlers: Array<{
        rejected: (error: unknown) => unknown;
      }>;
    }).handlers;

    const onRejected = responseHandlers[0].rejected;

    const refreshRequestConfig = {
      headers: axios.AxiosHeaders.from({}),
      url: "/auth/refresh-token",
      method: "post",
    } as InternalAxiosRequestConfig;

    const err401 = {
      isAxiosError: true,
      config: refreshRequestConfig,
      response: {
        status: 401,
        data: { success: false, message: "Refresh token is invalid or expired" },
      },
    };

    await assert.rejects(
      async () => {
        await onRejected(err401);
      },
      (err: unknown) => {
        assert.ok(err instanceof AppException);
        assert.strictEqual(err.status, 401);
        return true;
      }
    );

    // Refresh should NOT have been re-triggered
    assert.strictEqual(refreshEndpointCalled, false);
    assert.strictEqual(authTokens.getAccessToken(), null);
    assert.strictEqual(authTokens.getRefreshToken(), null);
    assert.strictEqual(
      (globalThis as unknown as { window: { location: { href: string } } }).window.location.href,
      "/login"
    );
  });
});
