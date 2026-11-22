import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { authService } from "../services/auth.service";
import { api, AppException } from "../lib/api-client";
import * as authTokens from "../lib/auth-tokens";

describe("authService - Register via Email OTP", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    authTokens.clearTokens();
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  test("should send register OTP successfully", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        success: true,
        message: "Mã OTP đã được gửi đến email của bạn.",
      };
    }) as unknown as typeof api.post;

    const res = await authService.sendRegisterOtp({
      email: "test@scoreup.local",
      fullName: "Nguyễn Văn A",
    });

    assert.strictEqual(calledUrl, "/auth/send-register-otp");
    assert.deepStrictEqual(calledPayload, {
      email: "test@scoreup.local",
      fullName: "Nguyễn Văn A",
    });
    assert.strictEqual(res.success, true);
  });

  test("should verify register OTP successfully", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        success: true,
        message: "Xác thực email thành công!",
      };
    }) as unknown as typeof api.post;

    const res = await authService.verifyRegisterOtp({
      email: "test@scoreup.local",
      otp: "123456",
    });

    assert.strictEqual(calledUrl, "/auth/verify-register-otp");
    assert.deepStrictEqual(calledPayload, {
      email: "test@scoreup.local",
      otp: "123456",
    });
    assert.strictEqual(res.success, true);
  });

  test("should complete registration and store tokens", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        token: "access_jwt_xyz",
        refreshToken: "refresh_jwt_xyz",
        user: {
          uid: "user_123",
          email: "test@scoreup.local",
          displayName: "Nguyễn Văn A",
          role: "user",
        },
      };
    }) as unknown as typeof api.post;

    const res = await authService.register({
      email: "test@scoreup.local",
      password: "password123",
      fullName: "Nguyễn Văn A",
      otp: "123456",
    });

    assert.strictEqual(calledUrl, "/auth/register");
    assert.deepStrictEqual(calledPayload, {
      email: "test@scoreup.local",
      password: "password123",
      fullName: "Nguyễn Văn A",
      otp: "123456",
    });

    assert.strictEqual(res.token, "access_jwt_xyz");
    assert.strictEqual(authTokens.getAccessToken(), "access_jwt_xyz");
    assert.strictEqual(authTokens.getRefreshToken(), "refresh_jwt_xyz");
  });

  test("should propagate AppException when registration fails", async () => {
    api.post = (async () => {
      throw new AppException("Email already registered", {
        status: 400,
        code: "EMAIL_DUPLICATE",
      });
    }) as unknown as typeof api.post;

    await assert.rejects(
      async () => {
        await authService.register({
          email: "test@scoreup.local",
          password: "password123",
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof AppException);
        assert.strictEqual(err.message, "Email already registered");
        assert.strictEqual(err.status, 400);
        return true;
      }
    );
  });
});
