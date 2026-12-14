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
      username: "nguyenvana",
      registrationToken: "reg_token_xyz",
    });

    assert.strictEqual(calledUrl, "/auth/register");
    assert.deepStrictEqual(calledPayload, {
      email: "test@scoreup.local",
      password: "password123",
      fullName: "Nguyễn Văn A",
      username: "nguyenvana",
      registrationToken: "reg_token_xyz",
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
          username: "nguyenvana",
          registrationToken: "reg_token_xyz",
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

describe("authService - Login, Session & Logout (FE-04)", () => {
  let originalPost: typeof api.post;
  let originalGet: typeof api.get;

  beforeEach(() => {
    authTokens.clearTokens();
    originalPost = api.post;
    originalGet = api.get;
  });

  afterEach(() => {
    api.post = originalPost;
    api.get = originalGet;
  });

  test("should login successfully and save access and refresh tokens", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        token: "login_token_123",
        refreshToken: "login_refresh_456",
        user: {
          uid: "user_login_1",
          displayName: "Huy Nguyen",
          email: "huy@scoreup.local",
          role: "user",
        },
      };
    }) as unknown as typeof api.post;

    const res = await authService.login({
      email: "huy@scoreup.local",
      password: "mypassword123",
    });

    assert.ok(calledUrl.includes("/auth/"));
    assert.deepStrictEqual((calledPayload as { email: string }).email, "huy@scoreup.local");
    assert.strictEqual(res.token, "login_token_123");
    assert.strictEqual(authTokens.getAccessToken(), "login_token_123");
    assert.strictEqual(authTokens.getRefreshToken(), "login_refresh_456");
  });

  test("should get current session user profile via getMe", async () => {
    let calledUrl = "";

    api.get = (async (url: string) => {
      calledUrl = url;
      return {
        uid: "user_me_999",
        displayName: "Huy Admin",
        username: "huyadmin",
        email: "huyadmin@scoreup.local",
        role: "admin",
      };
    }) as unknown as typeof api.get;

    const profile = await authService.getMe();

    assert.ok(calledUrl === "/users/me" || calledUrl === "/auth/me");
    assert.strictEqual(profile.uid, "user_me_999");
    assert.strictEqual(profile.role, "admin");
  });


  test("should query /auth/me first and normalize Backend id and nested role object", async () => {
    let calledUrl = "";

    api.get = (async (url: string) => {
      calledUrl = url;
      return {
        id: "6ae841f025a67bdcf9577eda",
        email: "admin@example.com",
        displayName: "admin",
        role: { id: "1" },
      };
    }) as unknown as typeof api.get;

    const profile = await authService.getMe();

    assert.strictEqual(calledUrl, "/auth/me");
    assert.strictEqual(profile.uid, "6ae841f025a67bdcf9577eda");
    assert.strictEqual(profile.role, "admin");
  });

  test("should logout and clear tokens", async () => {
    authTokens.setAccessToken("active_token");
    authTokens.setRefreshToken("active_refresh");

    let logoutCalled = false;
    api.post = (async (url: string) => {
      if (url.includes("/logout")) {
        logoutCalled = true;
      }
      return { success: true };
    }) as unknown as typeof api.post;

    await authService.logout();

    assert.strictEqual(logoutCalled, true);
    assert.strictEqual(authTokens.getAccessToken(), null);
    assert.strictEqual(authTokens.getRefreshToken(), null);
  });
});

describe("authService - Forgot & Reset Password via OTP (FE-05)", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  test("should send reset password OTP successfully", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        success: true,
        uid: "user_reset_123",
        message: "Mã OTP xác thực đã được gửi tới email của bạn.",
      };
    }) as unknown as typeof api.post;

    const res = await authService.sendResetOtp({
      identifier: "user@scoreup.local",
      email: "user@scoreup.local",
    });

    assert.strictEqual(calledUrl, "/auth/send-reset-otp");
    assert.deepStrictEqual(calledPayload, {
      identifier: "user@scoreup.local",
      email: "user@scoreup.local",
    });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.uid, "user_reset_123");
  });

  test("should verify reset password OTP successfully and return resetToken", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        success: true,
        resetToken: "reset_token_secret_xyz",
        message: "Xác thực mã OTP thành công!",
      };
    }) as unknown as typeof api.post;

    const res = await authService.verifyResetOtp({
      uid: "user_reset_123",
      otp: "654321",
    });

    assert.strictEqual(calledUrl, "/auth/verify-reset-otp");
    assert.deepStrictEqual(calledPayload, {
      uid: "user_reset_123",
      otp: "654321",
    });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.resetToken, "reset_token_secret_xyz");
  });

  test("should reset password successfully with resetToken or OTP", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        success: true,
        message: "Mật khẩu của bạn đã được cập nhật thành công!",
      };
    }) as unknown as typeof api.post;

    const res = await authService.resetPassword({
      uid: "user_reset_123",
      resetToken: "reset_token_secret_xyz",
      newPassword: "newSecurePassword123",
    });

    assert.strictEqual(calledUrl, "/auth/reset-password");
    assert.deepStrictEqual(calledPayload, {
      uid: "user_reset_123",
      resetToken: "reset_token_secret_xyz",
      newPassword: "newSecurePassword123",
    });
    assert.strictEqual(res.success, true);
  });

  test("should propagate AppException when sendResetOtp or verifyResetOtp fails", async () => {
    api.post = (async () => {
      throw new AppException("Mã OTP không chính xác hoặc đã hết hạn.", {
        status: 400,
        code: "INVALID_OTP",
      });
    }) as unknown as typeof api.post;

    await assert.rejects(
      async () => {
        await authService.verifyResetOtp({
          uid: "user_reset_123",
          otp: "000000",
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof AppException);
        assert.strictEqual(err.message, "Mã OTP không chính xác hoặc đã hết hạn.");
        assert.strictEqual(err.status, 400);
        assert.strictEqual(err.code, "INVALID_OTP");
        return true;
      }
    );
  });
});

describe("authService - Social Login (Google, Facebook, Apple) (FE-06)", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    authTokens.clearTokens();
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  test("should login with Google and store tokens", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        token: "google_jwt_access",
        refreshToken: "google_jwt_refresh",
        user: {
          uid: "user_google_123",
          email: "googleuser@gmail.com",
          displayName: "Google User",
          role: "user",
        },
      };
    }) as unknown as typeof api.post;

    const res = await authService.loginWithGoogle({
      idToken: "mock_google_id_token",
      email: "googleuser@gmail.com",
    });

    assert.strictEqual(calledUrl, "/auth/google/login");
    assert.deepStrictEqual(calledPayload, {
      idToken: "mock_google_id_token",
      email: "googleuser@gmail.com",
    });
    assert.strictEqual(res.token, "google_jwt_access");
    assert.strictEqual(authTokens.getAccessToken(), "google_jwt_access");
    assert.strictEqual(authTokens.getRefreshToken(), "google_jwt_refresh");
  });

  test("should login with Facebook and store tokens", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        token: "facebook_jwt_access",
        refreshToken: "facebook_jwt_refresh",
        user: {
          uid: "user_fb_123",
          email: "fbuser@facebook.com",
          displayName: "Facebook User",
          role: "user",
        },
      };
    }) as unknown as typeof api.post;

    const res = await authService.loginWithFacebook({
      accessToken: "mock_fb_access_token",
      email: "fbuser@facebook.com",
    });

    assert.strictEqual(calledUrl, "/auth/facebook/login");
    assert.deepStrictEqual(calledPayload, {
      accessToken: "mock_fb_access_token",
      email: "fbuser@facebook.com",
    });
    assert.strictEqual(res.token, "facebook_jwt_access");
    assert.strictEqual(authTokens.getAccessToken(), "facebook_jwt_access");
    assert.strictEqual(authTokens.getRefreshToken(), "facebook_jwt_refresh");
  });

  test("should login with Apple and store tokens", async () => {
    let calledUrl = "";
    let calledPayload: unknown = null;

    api.post = (async (url: string, data?: unknown) => {
      calledUrl = url;
      calledPayload = data;
      return {
        token: "apple_jwt_access",
        refreshToken: "apple_jwt_refresh",
        user: {
          uid: "user_apple_123",
          email: "appleuser@privaterelay.appleid.com",
          displayName: "Apple User",
          role: "user",
        },
      };
    }) as unknown as typeof api.post;

    const res = await authService.loginWithApple({
      idToken: "mock_apple_id_token",
      email: "appleuser@privaterelay.appleid.com",
    });

    assert.strictEqual(calledUrl, "/auth/apple/login");
    assert.deepStrictEqual(calledPayload, {
      idToken: "mock_apple_id_token",
      email: "appleuser@privaterelay.appleid.com",
    });
    assert.strictEqual(res.token, "apple_jwt_access");
    assert.strictEqual(authTokens.getAccessToken(), "apple_jwt_access");
    assert.strictEqual(authTokens.getRefreshToken(), "apple_jwt_refresh");
  });

  test("should propagate AppException when social login fails", async () => {
    api.post = (async () => {
      throw new AppException("Invalid social token", {
        status: 401,
        code: "INVALID_CREDENTIALS",
      });
    }) as unknown as typeof api.post;

    await assert.rejects(
      async () => {
        await authService.loginWithGoogle({
          idToken: "expired_token",
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof AppException);
        assert.strictEqual(err.message, "Invalid social token");
        assert.strictEqual(err.status, 401);
        assert.strictEqual(err.code, "INVALID_CREDENTIALS");
        return true;
      }
    );
  });
});
