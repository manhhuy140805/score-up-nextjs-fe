import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, getDoc, deleteDoc } from "firebase/firestore";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, otp } = body;

    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanOtp = (otp || "").trim();

    if (!cleanEmail || !cleanOtp) {
      return NextResponse.json({ error: "Thiếu thông tin email hoặc mã OTP." }, { status: 400 });
    }

    const otpDocRef = doc(db, "auth_otps", `reg_${cleanEmail}`);
    const otpSnap = await getDoc(otpDocRef);

    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "Mã OTP không tồn tại hoặc đã hết hạn. Vui lòng bấm gửi lại mã mới." },
        { status: 400 }
      );
    }

    const data = otpSnap.data();

    if (Date.now() > data.expiresAt) {
      await deleteDoc(otpDocRef);
      return NextResponse.json(
        { error: "Mã OTP đã hết hạn (chỉ có hiệu lực trong 10 phút). Vui lòng bấm gửi lại mã." },
        { status: 400 }
      );
    }

    if (data.otp !== cleanOtp) {
      return NextResponse.json(
        { error: "Mã OTP không chính xác. Vui lòng kiểm tra kỹ email và nhập lại." },
        { status: 400 }
      );
    }

    // Xác thực thành công: xóa OTP để không tái sử dụng
    await deleteDoc(otpDocRef);

    return NextResponse.json({
      success: true,
      message: "Xác thực email thành công!"
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("verify-register-otp error:", errorMsg);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi xác thực mã OTP. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
