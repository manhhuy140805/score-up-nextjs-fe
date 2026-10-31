import { Resend } from "resend";
import { renderEmailTemplate } from "./email-renderer";

export function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

export function getResendFromEmail(): string {
  const from = process.env.RESEND_FROM_EMAIL;
  if (!from || from.includes("onboarding@resend.dev")) {
    return "ScoreUp TOEIC <noreply@contact.manhhuy.io.vn>";
  }
  return from;
}

interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  devMode?: boolean;
}


/**
 * 1. Gửi Email Xác Nhận Đăng Ký Tài Khoản (Registration OTP)
 */
export async function sendRegistrationOtpEmail(
  toEmail: string,
  otp: string,
  fullName?: string
): Promise<SendEmailResult> {
  const cleanToEmail = toEmail.trim().toLowerCase();
  const displayName = fullName?.trim() || cleanToEmail;
  const resend = getResendClient();
  const fromEmail = getResendFromEmail();

  // Fallback khi chạy local mà chưa cấu hình RESEND_API_KEY
  if (!resend) {
    console.log("--------------------------------------------------");
    console.log("📨 [DEV FALLBACK - RESEND] Gửi mã xác nhận đăng ký:");
    console.log(`👉 Người nhận: ${cleanToEmail} (${displayName})`);
    console.log(`👉 Mã OTP: ${otp}`);
    console.log("--------------------------------------------------");
    return {
      success: true,
      devMode: true,
      messageId: `dev-${Date.now()}`
    };
  }

  try {
    const htmlContent = renderEmailTemplate("registration-otp", {
      title: "Xác thực đăng ký tài khoản",
      displayName,
      otp
    });

    const response = await resend.emails.send({
      from: fromEmail,
      to: [cleanToEmail],
      subject: `[ScoreUp TOEIC] Mã xác nhận đăng ký: ${otp}`,
      html: htmlContent
    });

    if (response.error) {
      console.error("Resend send error:", response.error);
      return { success: false, error: response.error.message };
    }

    console.log(`[Resend] Successfully sent registration email to ${cleanToEmail}, ID: ${response.data?.id}`);
    return { success: true, messageId: response.data?.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("sendRegistrationOtpEmail exception:", msg);
    return { success: false, error: msg };
  }
}

/**
 * 2. Gửi Email Khôi Phục / Quên Mật Khẩu (Password Reset OTP)
 */
export async function sendPasswordResetOtpEmail(
  toEmail: string,
  otp: string,
  fullName?: string
): Promise<SendEmailResult> {
  const cleanToEmail = toEmail.trim().toLowerCase();
  const displayName = fullName?.trim() || cleanToEmail;
  const resend = getResendClient();
  const fromEmail = getResendFromEmail();

  // Fallback khi chạy local mà chưa cấu hình RESEND_API_KEY
  if (!resend) {
    console.log("--------------------------------------------------");
    console.log("🔑 [DEV FALLBACK - RESEND] Gửi mã khôi phục mật khẩu:");
    console.log(`👉 Người nhận: ${cleanToEmail} (${displayName})`);
    console.log(`👉 Mã OTP: ${otp}`);
    console.log("--------------------------------------------------");
    return {
      success: true,
      devMode: true,
      messageId: `dev-${Date.now()}`
    };
  }

  try {
    const htmlContent = renderEmailTemplate("reset-password-otp", {
      title: "Khôi phục mật khẩu tài khoản",
      displayName,
      otp
    });

    const response = await resend.emails.send({
      from: fromEmail,
      to: [cleanToEmail],
      subject: `[ScoreUp TOEIC] Mã khôi phục mật khẩu: ${otp}`,
      html: htmlContent
    });

    if (response.error) {
      console.error("Resend send error:", response.error);
      return { success: false, error: response.error.message };
    }

    console.log(`[Resend] Successfully sent reset email to ${cleanToEmail}, ID: ${response.data?.id}`);
    return { success: true, messageId: response.data?.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("sendPasswordResetOtpEmail exception:", msg);
    return { success: false, error: msg };
  }
}
