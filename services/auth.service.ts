import { api, AppException } from "@/lib/api-client";
import { setTokens, clearTokens } from "@/lib/auth-tokens";
import { UserProfile } from "@/types";

export interface SendRegisterOtpPayload {
  email: string;
  fullName?: string;
}

export interface VerifyRegisterOtpPayload {
  email: string;
  otp: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName?: string;
  otp?: string;
}

export interface LoginPayload {
  email?: string;
  username?: string;
  identifier?: string;
  password?: string;
  pass?: string;
}

export interface AuthResponseData {
  token: string;
  refreshToken?: string;
  user: UserProfile;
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
  ): Promise<{ success: boolean; message: string }> => {
    return api.post<{ success: boolean; message: string }>(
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
    if (data?.token) {
      setTokens({
        accessToken: data.token,
        refreshToken: data.refreshToken,
      });
    }
    return data;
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
      return data;
    } catch (err: unknown) {
      if (err instanceof AppException && (err.status === 404 || err.status === 405)) {
        const data = await api.post<AuthResponseData>("/auth/login", payload);
        if (data?.token) {
          setTokens({
            accessToken: data.token,
            refreshToken: data.refreshToken,
          });
        }
        return data;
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
      return await api.get<UserProfile>("/users/me");
    } catch (err: unknown) {
      if (err instanceof AppException && (err.status === 404 || err.status === 405)) {
        return await api.get<UserProfile>("/auth/me");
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
};

export default authService;
