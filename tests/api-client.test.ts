import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import axios, { InternalAxiosRequestConfig, AxiosResponse } from "axios";
import {
  apiClient,
  AppException,
  ApiResponseEnvelope,
  api,
  DEFAULT_API_BASE_URL,
} from "../lib/api-client";
import * as authTokens from "../lib/auth-tokens";

describe("api-client module", () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_URL;

  beforeEach(() => {
    authTokens.clearTokens();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_API_URL = originalEnv;
  });

  describe("Configuration & Defaults", () => {
    test("should use default baseURL if NEXT_PUBLIC_API_URL is unset", () => {
      assert.strictEqual(DEFAULT_API_BASE_URL, "http://localhost:3000/api/v1");
      assert.ok(apiClient.defaults.baseURL);
    });

    test("should have JSON headers and timeout configured", () => {
      assert.strictEqual(apiClient.defaults.headers["Content-Type"], "application/json");
      assert.strictEqual(apiClient.defaults.headers["Accept"], "application/json");
      assert.ok(apiClient.defaults.timeout && apiClient.defaults.timeout > 0);
    });
  });

  describe("AppException", () => {
    test("should instantiate correctly with code, status, data and errors", () => {
      const err = new AppException("Something went wrong", {
        code: "VALIDATION_FAILED",
        status: 422,
        data: { field: "email" },
        errors: ["Invalid email address"],
      });

      assert.ok(err instanceof Error);
      assert.ok(err instanceof AppException);
      assert.strictEqual(err.name, "AppException");
      assert.strictEqual(err.message, "Something went wrong");
      assert.strictEqual(err.code, "VALIDATION_FAILED");
      assert.strictEqual(err.status, 422);
      assert.deepStrictEqual(err.data, { field: "email" });
      assert.deepStrictEqual(err.errors, ["Invalid email address"]);
    });
  });

  describe("Request Interceptor (Bearer Token)", () => {
    test("should attach Authorization header when access token is present", async () => {
      authTokens.setAccessToken("my_test_jwt_token");

      // Extract and execute the request interceptor
      // Axios stores interceptors in apiClient.interceptors.request.handlers
      const requestHandlers = (apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig }>;
      }).handlers;

      assert.ok(requestHandlers.length > 0, "Request interceptor must be registered");
      const interceptor = requestHandlers[0].fulfilled;

      const dummyConfig = {
        headers: axios.AxiosHeaders.from({}),
      } as InternalAxiosRequestConfig;

      const processedConfig = await interceptor(dummyConfig);
      const authHeader = processedConfig.headers.get("Authorization");
      assert.strictEqual(authHeader, "Bearer my_test_jwt_token");
    });

    test("should NOT attach Authorization header when no access token exists", async () => {
      authTokens.clearTokens();

      const requestHandlers = (apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig }>;
      }).handlers;

      const interceptor = requestHandlers[0].fulfilled;

      const dummyConfig = {
        headers: axios.AxiosHeaders.from({}),
      } as InternalAxiosRequestConfig;

      const processedConfig = await interceptor(dummyConfig);
      const authHeader = processedConfig.headers.get("Authorization");
      assert.ok(!authHeader);
    });

    test("should preserve existing Authorization header if already present in config", async () => {
      authTokens.setAccessToken("default_token");

      const requestHandlers = (apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig }>;
      }).handlers;

      const interceptor = requestHandlers[0].fulfilled;

      const dummyConfig = {
        headers: axios.AxiosHeaders.from({ Authorization: "Bearer custom_override_token" }),
      } as InternalAxiosRequestConfig;

      const processedConfig = await interceptor(dummyConfig);
      const authHeader = processedConfig.headers.get("Authorization");
      assert.strictEqual(authHeader, "Bearer custom_override_token");
    });
  });

  describe("Response Interceptor (Envelope unwrapping & error handling)", () => {
    test("should unwrap envelope data when success === true", async () => {
      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          fulfilled: (response: AxiosResponse) => unknown;
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      assert.ok(responseHandlers.length > 0, "Response interceptor must be registered");
      const onFulfilled = responseHandlers[0].fulfilled;

      const envelopeResponse: AxiosResponse<ApiResponseEnvelope<{ id: string; name: string }>> = {
        data: {
          success: true,
          data: { id: "user_1", name: "Huy" },
          message: "Fetched successfully",
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      };

      const result = await onFulfilled(envelopeResponse);
      assert.deepStrictEqual(result, { id: "user_1", name: "Huy" });
    });

    test("should throw AppException when success === false in 200 response envelope", async () => {
      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          fulfilled: (response: AxiosResponse) => unknown;
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      const onFulfilled = responseHandlers[0].fulfilled;

      const failedEnvelopeResponse: AxiosResponse<ApiResponseEnvelope> = {
        data: {
          success: false,
          message: "Operation rejected by business logic",
          code: "OPERATION_FAILED",
          errors: { reason: "Quota exceeded" },
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      };

      await assert.rejects(
        async () => {
          await onFulfilled(failedEnvelopeResponse);
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.message, "Operation rejected by business logic");
          assert.strictEqual(err.code, "OPERATION_FAILED");
          assert.strictEqual(err.status, 200);
          return true;
        }
      );
    });

    test("should throw AppException when HTTP error (e.g. 400) occurs with envelope body", async () => {
      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          fulfilled: (response: AxiosResponse) => unknown;
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      const onRejected = responseHandlers[0].rejected;

      const axiosError = {
        isAxiosError: true,
        message: "Request failed with status code 400",
        response: {
          status: 400,
          data: {
            success: false,
            message: "Email is already in use",
            code: "EMAIL_DUPLICATE",
            errors: ["Duplicate email"],
          },
        },
      };

      await assert.rejects(
        async () => {
          await onRejected(axiosError);
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.message, "Email is already in use");
          assert.strictEqual(err.code, "EMAIL_DUPLICATE");
          assert.strictEqual(err.status, 400);
          assert.deepStrictEqual(err.errors, ["Duplicate email"]);
          return true;
        }
      );
    });

    test("should throw AppException for network error without response", async () => {
      const responseHandlers = (apiClient.interceptors.response as unknown as {
        handlers: Array<{
          fulfilled: (response: AxiosResponse) => unknown;
          rejected: (error: unknown) => unknown;
        }>;
      }).handlers;

      const onRejected = responseHandlers[0].rejected;

      const networkError = {
        isAxiosError: true,
        message: "Network Error: Failed to connect",
      };

      await assert.rejects(
        async () => {
          await onRejected(networkError);
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.message, "Network Error: Failed to connect");
          return true;
        }
      );
    });
  });

  describe("API helper methods", () => {
    test("should export api convenience wrapper methods", () => {
      assert.strictEqual(typeof api.get, "function");
      assert.strictEqual(typeof api.post, "function");
      assert.strictEqual(typeof api.put, "function");
      assert.strictEqual(typeof api.patch, "function");
      assert.strictEqual(typeof api.delete, "function");
    });
  });
});
