import { api } from "@/lib/api-client";
import { setTokens } from "@/lib/auth-tokens";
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
};

export default authService;
