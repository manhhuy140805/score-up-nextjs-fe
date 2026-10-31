import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { sendRegistrationOtpEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, fullName } = body;

    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) {
      return NextResponse.json({ error: "Vui lòng nhập địa chỉ email." }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: "Định dạng email không hợp lệ." }, { status: 400 });
    }

    // Sinh mã ngẫu nhiên 6 chữ số
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 phút

    // Lưu mã OTP vào Firestore collection `auth_otps`
    const otpDocRef = doc(db, "auth_otps", `reg_${cleanEmail}`);
    await setDoc(otpDocRef, {
      email: cleanEmail,
      otp,
      type: "register",
      expiresAt,
      createdAt: new Date().toISOString()
    });

    // Gửi email qua Resend
    const sendResult = await sendRegistrationOtpEmail(cleanEmail, otp, fullName);

    if (!sendResult.success) {
      return NextResponse.json(
        { error: sendResult.error || "Không thể gửi email lúc này. Vui lòng thử lại sau." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mã xác thực (OTP) đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác/Spam)!"
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("send-register-otp error:", errorMsg);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi tạo mã xác thực. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
