/**
 * ============================================================
 * SCOREUP TOEIC - Chuẩn hóa Thông báo Lỗi Xác thực (FE-51)
 * ============================================================
 */

interface ApiErrorDetails {
  reason?: string;
  issue?: string;
  field?: string;
  message?: string;
}

interface StandardErrorPayload {
  code?: string;
  message?: string;
  status?: number;
  statusCode?: number;
  errors?: ApiErrorDetails[] | unknown;
  data?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetails[];
  };
  response?: {
    status?: number;
    data?: {
      code?: string;
      message?: string;
      details?: ApiErrorDetails[];
      errors?: ApiErrorDetails[];
    };
  };
}

/**
 * Ánh xạ mã lỗi xác thực từ Backend NestJS thành thông điệp tiếng Việt thân thiện chuẩn mẫu.
 */
export function mapAuthErrorMessage(err: unknown): string {
  if (!err) {
    return "Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng kiểm tra lại kết nối mạng.";
  }

  const errorObj = err as StandardErrorPayload;

  // Trích xuất mã lỗi (code)
  const code = (
    errorObj.code ||
    errorObj.response?.data?.code ||
    errorObj.data?.code ||
    ""
  ).trim();

  // Trích xuất mã HTTP status
  const status =
    errorObj.status ||
    errorObj.statusCode ||
    errorObj.response?.status;

  // Trích xuất thông điệp thô (message)
  const rawMsg = (
    errorObj.message ||
    errorObj.response?.data?.message ||
    errorObj.data?.message ||
    ""
  ).trim();

  // 1. Sai thông tin đăng nhập (INVALID_CREDENTIALS)
  if (
    code === "INVALID_CREDENTIALS" ||
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found" ||
    rawMsg.includes("notFound") ||
    rawMsg.includes("incorrectPassword") ||
    rawMsg.includes("Unprocessable Entity") ||
    rawMsg.toLowerCase().includes("invalid credentials") ||
    (status === 401 && !code && !rawMsg.includes("Session") && !rawMsg.includes("Unauthorized: No session token"))
  ) {
    return "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác.";
  }

  // 2. Tài khoản bị khóa (ACCOUNT_LOCKED)
  if (
    code === "ACCOUNT_LOCKED" ||
    code === "auth/user-disabled" ||
    rawMsg.includes("bị khóa")
  ) {
    const details =
      errorObj.response?.data?.details ||
      (Array.isArray(errorObj.errors) ? (errorObj.errors as ApiErrorDetails[]) : undefined) ||
      errorObj.data?.details;
    const reason = details?.[0]?.reason;
    return reason
      ? `Tài khoản của bạn đã bị khóa. Lý do: ${reason}`
      : "Tài khoản của bạn đã bị khóa bởi Quản trị viên.";
  }

  // 3. Giới hạn số lần thử (RATE_LIMIT_EXCEEDED / 429)
  if (
    code === "RATE_LIMIT_EXCEEDED" ||
    code === "auth/too-many-requests" ||
    status === 429 ||
    rawMsg.includes("quá nhiều lần")
  ) {
    return "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.";
  }

  // 4. Email đã tồn tại khi đăng ký (EMAIL_ALREADY_EXISTS / 409)
  if (
    code === "EMAIL_ALREADY_EXISTS" ||
    code === "auth/email-already-in-use" ||
    rawMsg.includes("đã được sử dụng") ||
    rawMsg.includes("Email already exists") ||
    (status === 409 && rawMsg.toLowerCase().includes("email"))
  ) {
    return "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.";
  }

  // 4b. Username đã tồn tại khi đăng ký (USERNAME_ALREADY_EXISTS / 409)
  if (
    code === "USERNAME_ALREADY_EXISTS" ||
    rawMsg.toLowerCase().includes("username already") ||
    (status === 409 && rawMsg.toLowerCase().includes("username"))
  ) {
    return "Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên đăng nhập khác.";
  }

  // 5. Mã OTP không chính xác hoặc đã hết hạn (INVALID_OTP)
  if (code === "INVALID_OTP") {
    const details =
      errorObj.response?.data?.details ||
      (Array.isArray(errorObj.errors) ? (errorObj.errors as ApiErrorDetails[]) : undefined) ||
      errorObj.data?.details;
    const issue = details?.[0]?.issue;
    return issue || "Mã OTP không chính xác hoặc đã hết hạn.";
  }

  // 6. Mã OTP hết hạn (OTP_EXPIRED)
  if (code === "OTP_EXPIRED") {
    return "Mã xác thực đã hết hạn. Vui lòng yêu cầu mã OTP mới.";
  }

  // 7. Nhập sai OTP quá số lần quy định (OTP_MAX_ATTEMPTS_EXCEEDED)
  if (code === "OTP_MAX_ATTEMPTS_EXCEEDED") {
    return "Đã nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã mới.";
  }

  // Fallback an toàn: Loại bỏ các chuỗi kỹ thuật hoặc HTTP raw
  const isTechnicalError =
    rawMsg.includes("Axios") ||
    rawMsg.includes("HTTP") ||
    rawMsg.includes("AppException") ||
    rawMsg.includes("status code") ||
    rawMsg.includes("Network Error") ||
    rawMsg.includes("JSON") ||
    rawMsg === "[object Object]";

  return rawMsg && !isTechnicalError
    ? rawMsg
    : "Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng kiểm tra lại kết nối mạng.";
}
