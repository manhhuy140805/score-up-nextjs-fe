import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, deleteDoc } from "firebase/firestore";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { uid, otp } = body;

    const cleanUid = (uid || "").trim();
    const cleanOtp = (otp || "").trim();

    if (!cleanUid || !cleanOtp) {
      return NextResponse.json({ error: "Thiếu thông tin tài khoản hoặc mã OTP." }, { status: 400 });
    }

    const otpDocRef = doc(db, "auth_otps", `reset_${cleanUid}`);
    const otpSnap = await getDoc(otpDocRef);

    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "Mã OTP không tồn tại hoặc yêu cầu đã hết hạn. Vui lòng bấm gửi lại mã mới." },
        { status: 400 }
      );
    }

    const data = otpSnap.data();

    if (Date.now() > data.expiresAt) {
      await deleteDoc(otpDocRef);
      return NextResponse.json(
        { error: "Mã OTP đã hết hạn (chỉ có hiệu lực trong 10 phút). Vui lòng gửi lại mã mới." },
        { status: 400 }
      );
    }

    if (data.otp !== cleanOtp) {
      return NextResponse.json(
        { error: "Mã OTP không chính xác. Vui lòng kiểm tra lại email của bạn." },
        { status: 400 }
      );
    }

    // Tạo resetToken bảo mật cho bước đổi mật khẩu tiếp theo
    const resetToken = crypto.randomBytes(32).toString("hex");

    await updateDoc(otpDocRef, {
      verified: true,
      verifiedAt: Date.now(),
      resetToken,
      expiresAt: Date.now() + 10 * 60 * 1000 // Gia hạn 10 phút để người dùng nhập mật khẩu mới
    });

    return NextResponse.json({
      success: true,
      resetToken,
      message: "Xác thực mã OTP thành công! Vui lòng đặt mật khẩu mới cho tài khoản."
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("verify-reset-otp error:", errorMsg);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi xác thực mã OTP. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
