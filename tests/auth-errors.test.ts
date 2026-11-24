import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { mapAuthErrorMessage } from "../lib/auth-errors";
import { AppException } from "../lib/api-client";

describe("mapAuthErrorMessage - FE-51 Chuẩn hóa Thông báo Lỗi Xác thực", () => {
  test("should map INVALID_CREDENTIALS to Vietnamese error message", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ code: "INVALID_CREDENTIALS" }),
      "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."
    );

    assert.strictEqual(
      mapAuthErrorMessage(new AppException("Unprocessable Entity", { code: "INVALID_CREDENTIALS", status: 401 })),
      "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ response: { data: { code: "INVALID_CREDENTIALS" } } }),
      "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ code: "auth/invalid-credential" }),
      "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ message: "incorrectPassword" }),
      "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."
    );
  });

  test("should map ACCOUNT_LOCKED without reason", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ code: "ACCOUNT_LOCKED" }),
      "Tài khoản của bạn đã bị khóa bởi Quản trị viên."
    );

    assert.strictEqual(
      mapAuthErrorMessage(new AppException("User account is locked", { code: "ACCOUNT_LOCKED", status: 403 })),
      "Tài khoản của bạn đã bị khóa bởi Quản trị viên."
    );
  });

  test("should map ACCOUNT_LOCKED with specific reason in details", () => {
    assert.strictEqual(
      mapAuthErrorMessage({
        code: "ACCOUNT_LOCKED",
        response: {
          data: {
            details: [{ reason: "Vi phạm điều khoản cộng đồng" }],
          },
        },
      }),
      "Tài khoản của bạn đã bị khóa. Lý do: Vi phạm điều khoản cộng đồng"
    );

    assert.strictEqual(
      mapAuthErrorMessage(
        new AppException("Locked", {
          code: "ACCOUNT_LOCKED",
          errors: [{ reason: "Spam bình luận nhiều lần" }],
        })
      ),
      "Tài khoản của bạn đã bị khóa. Lý do: Spam bình luận nhiều lần"
    );
  });

  test("should map EMAIL_ALREADY_EXISTS error", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ code: "EMAIL_ALREADY_EXISTS" }),
      "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác."
    );

    assert.strictEqual(
      mapAuthErrorMessage(new AppException("Email already exists", { code: "EMAIL_ALREADY_EXISTS", status: 409 })),
      "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ response: { data: { code: "EMAIL_ALREADY_EXISTS" } } }),
      "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác."
    );
  });

  test("should map RATE_LIMIT_EXCEEDED / 429 error", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ code: "RATE_LIMIT_EXCEEDED" }),
      "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ status: 429 }),
      "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ code: "auth/too-many-requests" }),
      "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút."
    );
  });

  test("should map INVALID_OTP without and with issue", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ code: "INVALID_OTP" }),
      "Mã OTP không chính xác hoặc đã hết hạn."
    );

    assert.strictEqual(
      mapAuthErrorMessage({
        code: "INVALID_OTP",
        response: {
          data: {
            details: [{ issue: "Mã OTP gồm 6 chữ số không khớp." }],
          },
        },
      }),
      "Mã OTP gồm 6 chữ số không khớp."
    );
  });

  test("should map OTP_EXPIRED and OTP_MAX_ATTEMPTS_EXCEEDED", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ code: "OTP_EXPIRED" }),
      "Mã xác thực đã hết hạn. Vui lòng yêu cầu mã OTP mới."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ code: "OTP_MAX_ATTEMPTS_EXCEEDED" }),
      "Đã nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã mới."
    );
  });

  test("should filter out raw technical/network errors and provide safe fallback", () => {
    assert.strictEqual(
      mapAuthErrorMessage(new Error("AxiosError: Request failed with status code 500")),
      "Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng kiểm tra lại kết nối mạng."
    );

    assert.strictEqual(
      mapAuthErrorMessage(null),
      "Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng kiểm tra lại kết nối mạng."
    );

    assert.strictEqual(
      mapAuthErrorMessage({ message: "Network Error" }),
      "Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng kiểm tra lại kết nối mạng."
    );
  });

  test("should preserve friendly custom message if not technical", () => {
    assert.strictEqual(
      mapAuthErrorMessage({ message: "Vui lòng nhập họ tên từ 2 ký tự trở lên." }),
      "Vui lòng nhập họ tên từ 2 ký tự trở lên."
    );
  });
});
