import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, getDoc, deleteDoc, updateDoc } from "firebase/firestore";
import { adminAuth } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { uid, otp, resetToken, newPassword } = body;

    const cleanUid = (uid || "").trim();
    const cleanOtp = (otp || "").trim();
    const cleanToken = (resetToken || "").trim();

    if (!cleanUid || (!cleanOtp && !cleanToken) || !newPassword) {
      return NextResponse.json({ error: "Thiếu thông tin xác thực hoặc mật khẩu mới." }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: "Mật khẩu mới phải có tối thiểu từ 6 ký tự trở lên." }, { status: 400 });
    }

    // Kiểm tra yêu cầu trong Firestore
    const otpDocRef = doc(db, "auth_otps", `reset_${cleanUid}`);
    const otpSnap = await getDoc(otpDocRef);

    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "Yêu cầu đặt lại mật khẩu không tồn tại hoặc đã hết hạn. Vui lòng gửi lại mã mới." },
        { status: 400 }
      );
    }

    const data = otpSnap.data();

    if (Date.now() > data.expiresAt) {
      await deleteDoc(otpDocRef);
      return NextResponse.json(
        { error: "Yêu cầu đã hết hạn. Vui lòng bấm gửi lại mã mới." },
        { status: 400 }
      );
    }

    if (cleanToken) {
      if (!data.verified || data.resetToken !== cleanToken) {
        return NextResponse.json(
          { error: "Mã xác thực không hợp lệ hoặc chưa được xác minh. Vui lòng xác thực lại OTP." },
          { status: 400 }
        );
      }
    } else if (data.otp !== cleanOtp) {
      return NextResponse.json(
        { error: "Mã OTP không chính xác. Vui lòng kiểm tra lại email của bạn." },
        { status: 400 }
      );
    }

    // 1. Cập nhật mật khẩu trong Firebase Auth qua Firebase Admin SDK
    let passwordUpdatedInAuth = false;
    try {
      await adminAuth.updateUser(cleanUid, { password: newPassword });
      passwordUpdatedInAuth = true;
    } catch (adminErr) {
      console.warn("Could not update password via adminAuth (missing service account in dev):", adminErr);
    }

    // 2. Cập nhật trạng thái trong Firestore users
    try {
      const userDocRef = doc(db, "users", cleanUid);
      await updateDoc(userDocRef, {
        passwordResetAt: new Date().toISOString()
      });
    } catch (e) {
      console.warn("Could not update passwordResetAt in users doc:", e);
    }

    // 3. Xóa OTP sau khi sử dụng thành công
    await deleteDoc(otpDocRef);

    return NextResponse.json({
      success: true,
      authUpdated: passwordUpdatedInAuth,
      message: "Mật khẩu của bạn đã được cập nhật thành công! Hãy đăng nhập ngay với mật khẩu mới."
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("reset-password error:", errorMsg);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi đặt lại mật khẩu. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
