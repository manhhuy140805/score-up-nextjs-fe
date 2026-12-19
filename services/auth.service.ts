import { api, AppException } from "@/lib/api-client";
import { setTokens, clearTokens } from "@/lib/auth-tokens";
import { UserProfile, UserRole } from "@/types";

export interface SendRegisterOtpPayload {
  email: string;
  fullName?: string;
}

export interface VerifyRegisterOtpPayload {
  email: string;
  otp: string;
}

/** Kết quả verify OTP: BE trả về registrationToken dùng cho bước /auth/register */
export interface VerifyRegisterOtpResponse {
  success?: boolean;
  message?: string;
  registrationToken?: string;
}

export interface RegisterPayload {
  /** Token nhận từ /auth/verify-register-otp sau khi OTP hợp lệ */
  registrationToken: string;
  /** Tên đăng nhập: ^[a-zA-Z0-9_]{3,30}$ sau khi lowercase, phải chưa tồn tại */
  username: string;
  email: string;
  password: string;
  fullName?: string;
  nickname?: string;
}

export interface LoginPayload {
  email?: string;
  username?: string;
  identifier?: string;
  password?: string;
  pass?: string;
}

export interface SendResetOtpPayload {
  email?: string;
  identifier?: string;
}

export interface SendResetOtpResponse {
  success?: boolean;
  message?: string;
  uid?: string;
  maskedEmail?: string;
}

export interface VerifyResetOtpPayload {
  email?: string;
  identifier?: string;
  uid?: string;
  otp: string;
}

export interface VerifyResetOtpResponse {
  success?: boolean;
  message?: string;
  resetToken?: string;
}

export interface ResetPasswordPayload {
  email?: string;
  identifier?: string;
  uid?: string;
  otp?: string;
  resetToken?: string;
  newPassword?: string;
  password?: string;
}

export interface ResetPasswordResponse {
  success?: boolean;
  message?: string;
  authUpdated?: boolean;
}

export interface SocialLoginPayload {
  idToken?: string;
  token?: string;
  accessToken?: string;
  code?: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  [key: string]: unknown;
}

export interface AuthResponseData {
  token: string;
  refreshToken?: string;
  user: UserProfile;
}


export function normalizeUserRole(rawRole: unknown): UserRole {
  if (rawRole === "admin" || rawRole === "teacher" || rawRole === "user") {
    return rawRole;
  }
  const roleVal =
    typeof rawRole === "object" && rawRole !== null && "id" in rawRole
      ? String((rawRole as { id?: unknown }).id)
      : String(rawRole ?? "");
  if (roleVal === "1" || roleVal.toLowerCase() === "admin") return "admin";
  if (roleVal === "3" || roleVal.toLowerCase() === "teacher") return "teacher";
  return "user";
}

export function normalizeUserProfile(raw: any): UserProfile {
  if (!raw || typeof raw !== "object") return raw;
  const uid = String(raw.uid || raw.id || raw._id || "");
  // BE có thể trả displayName/username = null (user seed, social login) —
  // đảm bảo luôn có chuỗi hiển thị để tránh crash .toLowerCase() và ô trống trên UI
  const displayName =
    raw.displayName || raw.username || raw.fullName || raw.email || uid || "Người dùng";
  const username = raw.username || displayName;
  return {
    ...raw,
    uid,
    displayName,
    username,
    role: normalizeUserRole(raw.role),
  } as UserProfile;
}

export const authService = {
  /**
   * Gửi mã OTP xác thực đăng ký đến email người dùng
   * POST /api/v1/auth/send-register-otp
   */
  sendRegisterOtp: async (
    payload: SendRegisterOtpPayload
  ): Promise<{ success: boolean; message: string }> => {
    return api.post<{ success: boolean; message: string }>(
      "/auth/send-register-otp",
      payload
    );
  },

  /**
   * Xác thực mã OTP đăng ký người dùng
   * POST /api/v1/auth/verify-register-otp
   */
  verifyRegisterOtp: async (
    payload: VerifyRegisterOtpPayload
  ): Promise<VerifyRegisterOtpResponse> => {
    return api.post<VerifyRegisterOtpResponse>(
      "/auth/verify-register-otp",
      payload
    );
  },

  /**
   * Hoàn tất tạo tài khoản người dùng
   * POST /api/v1/auth/register
   */
  register: async (payload: RegisterPayload): Promise<AuthResponseData> => {
    const data = await api.post<AuthResponseData>("/auth/register", payload);
    // BE trả { data: { accessToken, refreshToken, user } }, interceptor đã unwrap
    const accessToken =
      data?.token || (data as unknown as { accessToken?: string })?.accessToken;
    if (accessToken) {
      setTokens({
        accessToken,
        refreshToken: data.refreshToken,
      });
    }
    return data?.user ? { ...data, user: normalizeUserProfile(data.user) } : data;
  },

  /**
   * Đăng nhập người dùng bằng email / username và mật khẩu
   * POST /api/v1/auth/email/login hoặc POST /api/v1/auth/login
   */
  login: async (payload: LoginPayload): Promise<AuthResponseData> => {
    try {
      const data = await api.post<AuthResponseData>("/auth/email/login", payload);
      if (data?.token) {
        setTokens({
          accessToken: data.token,
          refreshToken: data.refreshToken,
        });
      }
      return data?.user ? { ...data, user: normalizeUserProfile(data.user) } : data;
    } catch (err: unknown) {
      if (err instanceof AppException && (err.status === 404 || err.status === 405)) {
        const data = await api.post<AuthResponseData>("/auth/login", payload);
        if (data?.token) {
          setTokens({
            accessToken: data.token,
            refreshToken: data.refreshToken,
          });
        }
        return data?.user ? { ...data, user: normalizeUserProfile(data.user) } : data;
      }
      throw err;
    }
  },

  /**
   * Lấy thông tin tài khoản phiên đăng nhập hiện tại
   * GET /api/v1/users/me hoặc GET /api/v1/auth/me
   */
  getMe: async (): Promise<UserProfile> => {
    try {
      const profile = await api.get<UserProfile>("/auth/me");
      return normalizeUserProfile(profile);
    } catch (err: unknown) {
      if (err instanceof AppException && (err.status === 404 || err.status === 405)) {
        const profile = await api.get<UserProfile>("/users/me");
        return normalizeUserProfile(profile);
      }
      throw err;
    }
  },

  /**
   * Đăng xuất và hủy phiên làm việc
   * POST /api/v1/auth/logout
   */
  logout: async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Graceful error ignore on logout API
    } finally {
      clearTokens();
    }
  },

  /**
   * Gửi mã OTP khôi phục mật khẩu đến email người dùng
   * POST /api/v1/auth/send-reset-otp
   */
  sendResetOtp: async (
    payload: SendResetOtpPayload
  ): Promise<SendResetOtpResponse> => {
    return api.post<SendResetOtpResponse>("/auth/send-reset-otp", payload);
  },

  /**
   * Xác thực mã OTP khôi phục mật khẩu
   * POST /api/v1/auth/verify-reset-otp
   */
  verifyResetOtp: async (
    payload: VerifyResetOtpPayload
  ): Promise<VerifyResetOtpResponse> => {
    return api.post<VerifyResetOtpResponse>("/auth/verify-reset-otp", payload);
  },

  /**
   * Thiết lập mật khẩu mới sau khi xác thực OTP thành công
   * POST /api/v1/auth/reset-password
   */
  resetPassword: async (
    payload: ResetPasswordPayload
  ): Promise<ResetPasswordResponse> => {
    return api.post<ResetPasswordResponse>("/auth/reset-password", payload);
  },

  /**
   * Đổi mật khẩu tài khoản
   * POST /api/v1/auth/change-password
   */
  changePassword: async (
    payload: { currentPassword: string; newPassword: string }
  ): Promise<{ success: boolean; message?: string }> => {
    return api.post<{ success: boolean; message?: string }>("/auth/change-password", payload);
  },

  /**
   * Đăng nhập qua tài khoản Google
   * POST /api/v1/auth/google/login
   */
  loginWithGoogle: async (payload: SocialLoginPayload): Promise<AuthResponseData> => {
    const data = await api.post<AuthResponseData>("/auth/google/login", payload);
    if (data?.token) setTokens({ accessToken: data.token, refreshToken: data.refreshToken });
    return data?.user ? { ...data, user: normalizeUserProfile(data.user) } : data;
  },

  loginWithFacebook: async (payload: SocialLoginPayload): Promise<AuthResponseData> => {
    const data = await api.post<AuthResponseData>("/auth/facebook/login", payload);
    if (data?.token) setTokens({ accessToken: data.token, refreshToken: data.refreshToken });
    return data?.user ? { ...data, user: normalizeUserProfile(data.user) } : data;
  },

  loginWithApple: async (payload: SocialLoginPayload): Promise<AuthResponseData> => {
    const data = await api.post<AuthResponseData>("/auth/apple/login", payload);
    if (data?.token) setTokens({ accessToken: data.token, refreshToken: data.refreshToken });
    return data?.user ? { ...data, user: normalizeUserProfile(data.user) } : data;
  },
};

export default authService;
