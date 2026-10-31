import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, setDoc } from "firebase/firestore";
import { sendPasswordResetOtpEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { identifier } = body;

    const cleanInput = (identifier || "").trim().toLowerCase();
    if (!cleanInput) {
      return NextResponse.json({ error: "Vui lòng nhập Tên đăng nhập hoặc Email." }, { status: 400 });
    }

    const usersRef = collection(db, "users");
    let userDoc: { uid: string; username: string; realEmail?: string; fullName?: string } | null = null;

    if (cleanInput.includes("@")) {
      // Tìm theo realEmail
      const q = query(usersRef, where("realEmail", "==", cleanInput));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0].data();
        userDoc = {
          uid: snap.docs[0].id,
          username: d.username,
          realEmail: d.realEmail,
          fullName: d.fullName || d.displayName
        };
      }
    } else {
      // Tìm theo username
      const q = query(usersRef, where("username", "==", cleanInput));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0].data();
        userDoc = {
          uid: snap.docs[0].id,
          username: d.username,
          realEmail: d.realEmail,
          fullName: d.fullName || d.displayName
        };
      }
    }

    if (!userDoc || !userDoc.realEmail) {
      // Vì lý do bảo mật và trải nghiệm, trả về phản hồi chuẩn mà không để lộ sự tồn tại của tài khoản
      return NextResponse.json({
        success: true,
        uid: "not_found",
        maskedEmail: cleanInput.includes("@") ? maskEmail(cleanInput) : cleanInput,
        devMode: false,
        message:
          "Nếu email của bạn đã được đăng ký tài khoản trên hệ thống, bạn sẽ nhận được mã OTP xác nhận. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác/Spam)."
      });
    }

    // Sinh mã OTP 6 số
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 phút

    // Lưu mã OTP vào Firestore
    const otpDocRef = doc(db, "auth_otps", `reset_${userDoc.uid}`);
    await setDoc(otpDocRef, {
      uid: userDoc.uid,
      username: userDoc.username,
      email: userDoc.realEmail,
      otp,
      type: "reset_password",
      expiresAt,
      createdAt: new Date().toISOString()
    });

    // Gửi email khôi phục mật khẩu qua Resend (kèm họ tên đầy đủ)
    const sendResult = await sendPasswordResetOtpEmail(
      userDoc.realEmail,
      otp,
      userDoc.fullName || userDoc.username
    );

    if (!sendResult.success) {
      return NextResponse.json(
        { error: sendResult.error || "Không thể gửi email lúc này. Vui lòng thử lại sau." },
        { status: 500 }
      );
    }

    const masked = maskEmail(userDoc.realEmail);

    return NextResponse.json({
      success: true,
      uid: userDoc.uid,
      maskedEmail: masked,
      message:
        "Nếu email của bạn đã được đăng ký tài khoản trên hệ thống, bạn sẽ nhận được mã OTP xác nhận. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác/Spam)."
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("send-reset-otp error:", errorMsg);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi tạo mã khôi phục mật khẩu. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
