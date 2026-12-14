"use client";

import { useState, useEffect, useRef } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  X,
  User,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  AtSign,
} from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "register" | "forgot";
  syncUrl?: boolean;
  onSuccess?: () => void;
  variant?: "modal" | "page";
}

import { BOY_AVATARS, GIRL_AVATARS, AVATAR_BG_COLORS, buildAvatarPhotoURL } from "@/lib/avatars";
import { ScoryAvatar, ScoryEmotion } from "@/features/mascot";
import { authService } from "@/services/auth.service";
import { mapAuthErrorMessage } from "@/lib/auth-errors";

function GoogleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="#1877F2" viewBox="0 0 24 24">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function AppleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.77 1.04-1.84.92-2.92-.9.04-1.99.6-2.63 1.35-.57.65-1.06 1.73-.93 2.78 1.01.08 2.02-.44 2.64-1.21z" />
    </svg>
  );
}

// Cấu hình lời chào và cảm xúc riêng của Scory cho từng phần
const SCORY_BANNER_CONFIG: Record<
  "login" | "register" | "forgot" | "setup-profile",
  { greeting: string; emotion: ScoryEmotion }
> = {
  login: {
    greeting: "Sẵn sàng bứt phá 900+ TOEIC! 🚀",
    emotion: "waving",
  },
  register: {
    greeting: "Chọn Avatar & Nickname ở bước kế tiếp! ✨",
    emotion: "happy",
  },
  forgot: {
    greeting: "Bảo mật tài khoản 2 lớp 🛡️",
    emotion: "encouraging",
  },
  "setup-profile": {
    greeting: "Tạo hồ sơ học tập nhé!",
    emotion: "excited",
  },
};

// Thứ tự các mode để xác định hướng trượt chuyển cảnh (trái <-> phải)
const MODE_ORDER: Record<string, number> = {
  login: 0,
  register: 1,
  forgot: 2,
  "setup-profile": 3,
};

const STEP_ORDER: Record<string, number> = {
  request: 0,
  verify: 1,
  reset: 2,
};

const getStoredPendingForgot = () => {
  if (typeof window === "undefined") return null;
  try {
    const saved = sessionStorage.getItem("scoreup_pending_forgot");
    if (saved) return JSON.parse(saved);
  } catch {
    return null;
  }
  return null;
};

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = "login",
  syncUrl = false,
  onSuccess,
  variant = "modal",
}: AuthModalProps) {
  useBodyScrollLock(isOpen && variant === "modal");

  const { login, register, updateUserProfile, loginWithGoogle, loginWithFacebook, loginWithApple } = useAuth();
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "setup-profile">(initialMode);
  const [prevProps, setPrevProps] = useState({ isOpen, initialMode });

  // Auth fields
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  // Tên đăng nhập riêng cho luồng đăng ký (biến `username` ở trên dùng cho đăng nhập/quên mật khẩu)
  const [registerUsername, setRegisterUsername] = useState("");
  // Token xác thực OTP đã duyệt: cho phép sửa lại form (vd trùng username) mà không cần nhập lại OTP
  const [registrationToken, setRegistrationToken] = useState("");
  const [registrationTokenEmail, setRegistrationTokenEmail] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginSuccessMsg, setLoginSuccessMsg] = useState("");

  // Register OTP fields (2 bước: nhập form -> xác thực OTP)
  const [registerStep, setRegisterStep] = useState<"form" | "otp">("form");
  const [registerOtp, setRegisterOtp] = useState("");
  const [registerCooldown, setRegisterCooldown] = useState(0);
  const [registerSuccessMsg, setRegisterSuccessMsg] = useState("");

  // Forgot password fields (3 bước tách biệt: request -> verify -> reset)
  const [forgotStep, setForgotStep] = useState<"request" | "verify" | "reset">(() => {
    const stored = getStoredPendingForgot();
    if (stored?.step === "verify" || stored?.step === "reset") {
      return stored.step;
    }
    return "request";
  });
  const [forgotIdentifier, setForgotIdentifier] = useState(() => getStoredPendingForgot()?.identifier || "");
  const [forgotUid, setForgotUid] = useState(() => getStoredPendingForgot()?.uid || "");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotResetToken, setForgotResetToken] = useState(() => getStoredPendingForgot()?.resetToken || "");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
  const [forgotCooldown, setForgotCooldown] = useState(() => {
    const stored = getStoredPendingForgot();
    if (stored?.cooldownUntil) {
      return Math.max(0, Math.floor((stored.cooldownUntil - Date.now()) / 1000));
    }
    return 0;
  });
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState("");

  // Lời chào và biểu cảm tương ứng theo từng phần (mode)
  const scoryConfig = SCORY_BANNER_CONFIG[mode] || SCORY_BANNER_CONFIG.login;

  // Hướng trượt chuyển cảnh giữa các form và banner (forward: trượt sang trái, backward: trượt sang phải)
  const [slideDirection, setSlideDirection] = useState<"forward" | "backward">("forward");
  const slideAnimClass = slideDirection === "forward" ? "animate-authSlideForward" : "animate-authSlideBackward";

  // Trạng thái tương tác di chuyển Scory dọc theo đường line
  const [scoryPercent, setScoryPercent] = useState<number>(84);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [clickBeacon, setClickBeacon] = useState<{ xPercent: number; id: number } | null>(null);
  const lineTrackRef = useRef<HTMLDivElement>(null);
  const moveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Xử lý khi click vào các vị trí gần đường line để Scory lướt nhẹ nhàng tới
  const handleLineTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!lineTrackRef.current) return;
    const rect = lineTrackRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const rawPercent = (clickX / rect.width) * 100;

    // Giới hạn trong phạm vi an toàn (từ 16% để không chạm chữ bên trái tới 88%)
    const targetPercent = Math.max(16, Math.min(88, rawPercent));

    // Nếu khoảng cách click quá nhỏ (< 2%), không cần kích hoạt lại
    if (Math.abs(targetPercent - scoryPercent) < 2) return;

    setIsMoving(true);
    setScoryPercent(targetPercent);
    setClickBeacon({ xPercent: targetPercent, id: Date.now() });

    if (moveTimeoutRef.current) clearTimeout(moveTimeoutRef.current);
    moveTimeoutRef.current = setTimeout(() => {
      setIsMoving(false);
      setClickBeacon(null);
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (moveTimeoutRef.current) clearTimeout(moveTimeoutRef.current);
    };
  }, []);

  // Helper chuyển đổi mode và đồng bộ URL nếu syncUrl = true
  const switchMode = (newMode: "login" | "register" | "forgot" | "setup-profile") => {
    const currentOrder = MODE_ORDER[mode] ?? 0;
    const nextOrder = MODE_ORDER[newMode] ?? 0;
    setSlideDirection(nextOrder >= currentOrder ? "forward" : "backward");
    setMode(newMode);
    setErrorMsg("");
    setForgotSuccessMsg("");
    if (newMode !== "login") {
      setLoginSuccessMsg("");
    }
    if (newMode === "forgot") {
      setForgotStep("request");
    }
    if (newMode === "register") {
      setRegisterStep("form");
      setRegisterOtp("");
      setRegisterSuccessMsg("");
      setRegisterCooldown(0);
      setRegisterUsername("");
      setRegistrationToken("");
      setRegistrationTokenEmail("");
    }
    if (syncUrl && typeof window !== "undefined") {
      const search = window.location.search;
      if (newMode === "login" && window.location.pathname !== "/login") {
        window.history.pushState(null, "", `/login${search}`);
      } else if (newMode === "register" && window.location.pathname !== "/register") {
        window.history.pushState(null, "", `/register${search}`);
      } else if (newMode === "forgot" && window.location.pathname !== "/forgot-password") {
        window.history.pushState(null, "", `/forgot-password`);
      }
    }
  };

  // Helper chuyển đổi bước khôi phục mật khẩu (request -> verify -> reset)
  const switchForgotStep = (newStep: "request" | "verify" | "reset") => {
    const currentOrder = STEP_ORDER[forgotStep] ?? 0;
    const nextOrder = STEP_ORDER[newStep] ?? 0;
    setSlideDirection(nextOrder >= currentOrder ? "forward" : "backward");
    setForgotStep(newStep);
    setErrorMsg("");
    if (syncUrl && typeof window !== "undefined") {
      if (newStep === "verify") {
        window.history.pushState(null, "", "/forgot-password?step=verify");
      } else if (newStep === "reset") {
        window.history.pushState(null, "", "/forgot-password?step=reset");
      } else {
        window.history.pushState(null, "", "/forgot-password");
      }
    }
  };

  // Đồng bộ popstate (nút Back/Forward của trình duyệt)
  useEffect(() => {
    if (!syncUrl || typeof window === "undefined") return;
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === "/login") {
        setSlideDirection("backward");
        setMode("login");
      } else if (path === "/register") {
        setSlideDirection("forward");
        setMode("register");
      } else if (path === "/forgot-password") {
        setSlideDirection("forward");
        setMode("forgot");
        const stepParam = new URLSearchParams(window.location.search).get("step");
        if (stepParam === "verify") {
          setForgotStep("verify");
        } else if (stepParam === "reset") {
          setForgotStep("reset");
        } else {
          setForgotStep("request");
        }
      } else {
        onClose();
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [syncUrl, onClose]);

  // Sync mode if initialMode changes or modal opens without triggering useEffect lint warnings
  if (isOpen !== prevProps.isOpen || initialMode !== prevProps.initialMode) {
    setPrevProps({ isOpen, initialMode });
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg("");
      setForgotSuccessMsg("");
      setLoginSuccessMsg("");
    }
  }

  // Countdown timer cho nút gửi lại OTP trong forgot password
  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const timer = setInterval(() => {
      setForgotCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [forgotCooldown]);

  // Countdown timer cho nút gửi lại OTP trong register
  useEffect(() => {
    if (registerCooldown <= 0) return;
    const timer = setInterval(() => {
      setRegisterCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [registerCooldown]);

  // Setup Profile fields (sau khi đăng ký thành công)
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<"boy" | "girl">("boy");
  const [selectedAvatarIndex, setSelectedAvatarIndex] = useState(0);
  const [selectedBg, setSelectedBg] = useState(AVATAR_BG_COLORS[1]);

  const currentAvatars = gender === "boy" ? BOY_AVATARS : GIRL_AVATARS;

  // Quên mật khẩu: Gửi OTP tới email người dùng
  const handleRequestResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setForgotSuccessMsg("");

    const cleanInput = forgotIdentifier.trim();
    if (!cleanInput) {
      setErrorMsg("Vui lòng nhập Email hoặc Tên đăng nhập của bạn.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.sendResetOtp({
        identifier: cleanInput,
        email: cleanInput.includes("@") ? cleanInput : undefined,
      });

      const uid = data?.uid || (data as unknown as { data?: { uid?: string } })?.data?.uid || "";
      setForgotUid(uid);
      setForgotSuccessMsg(
        data?.message ||
        "Nếu email của bạn đã được đăng ký tài khoản trên hệ thống, bạn sẽ nhận được mã OTP xác nhận. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác/Spam)."
      );
      if (typeof window !== "undefined") {
        sessionStorage.setItem("scoreup_pending_forgot", JSON.stringify({
          uid,
          identifier: cleanInput,
          step: "verify",
          cooldownUntil: Date.now() + 60 * 1000
        }));
      }
      switchForgotStep("verify");
      setForgotCooldown(60);
    } catch (err: unknown) {
      console.error("send-reset-otp error:", err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Quên mật khẩu: Gửi lại mã OTP
  const handleResendResetOtp = async () => {
    if (forgotCooldown > 0 || loading) return;
    setErrorMsg("");
    setLoading(true);
    try {
      const data = await authService.sendResetOtp({
        identifier: forgotIdentifier.trim(),
        email: forgotIdentifier.includes("@") ? forgotIdentifier.trim() : undefined,
      });
      setForgotSuccessMsg(
        data?.message ||
        "Nếu email của bạn đã được đăng ký tài khoản trên hệ thống, mã OTP mới đã được gửi. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác/Spam)."
      );
      setForgotCooldown(60);
    } catch (err: unknown) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Quên mật khẩu: Bước 2 - Xác thực mã OTP trước khi cho phép đổi mật khẩu
  const handleVerifyResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setForgotSuccessMsg("");

    const cleanOtp = forgotOtp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setErrorMsg("Vui lòng nhập đủ 6 chữ số mã OTP.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.verifyResetOtp({
        uid: forgotUid,
        identifier: forgotIdentifier,
        email: forgotIdentifier.includes("@") ? forgotIdentifier : undefined,
        otp: cleanOtp,
      });

      const resetToken = data?.resetToken || (data as unknown as { data?: { resetToken?: string } })?.data?.resetToken || "";
      setForgotResetToken(resetToken);
      setErrorMsg("");
      setForgotSuccessMsg(data?.message || "Xác thực mã OTP thành công! Vui lòng đặt mật khẩu mới.");

      if (typeof window !== "undefined") {
        sessionStorage.setItem("scoreup_pending_forgot", JSON.stringify({
          uid: forgotUid,
          identifier: forgotIdentifier,
          step: "reset",
          resetToken,
        }));
      }

      switchForgotStep("reset");
    } catch (err: unknown) {
      console.error("verify-reset-otp error:", err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Quên mật khẩu: Bước 3 - Đặt lại mật khẩu mới sau khi đã xác thực OTP thành công
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (forgotNewPassword.length < 6) {
      setErrorMsg("Mật khẩu mới phải có tối thiểu 6 ký tự.");
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.");
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword({
        uid: forgotUid,
        resetToken: forgotResetToken,
        otp: forgotOtp.trim(),
        newPassword: forgotNewPassword,
        password: forgotNewPassword,
        identifier: forgotIdentifier,
        email: forgotIdentifier.includes("@") ? forgotIdentifier : undefined,
      });

      if (typeof window !== "undefined") {
        sessionStorage.removeItem("scoreup_pending_forgot");
      }

      setLoginSuccessMsg("Mật khẩu đã được thay đổi thành công! Vui lòng đăng nhập bằng mật khẩu mới.");
      if (forgotIdentifier.trim()) {
        setUsername(forgotIdentifier.trim());
      }
      switchMode("login");
      setForgotStep("request");
      setForgotOtp("");
      setForgotResetToken("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setForgotSuccessMsg("");
      setErrorMsg("");
    } catch (err: unknown) {
      console.error("reset-password error:", err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // Xử lý Đăng Nhập hoặc Đăng Ký tài khoản ban đầu
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    if (mode === "login") {
      const cleanIdentifier = username.trim().toLowerCase();
      if (!cleanIdentifier) {
        setErrorMsg("Vui lòng nhập Email hoặc Tên đăng nhập của bạn.");
        setLoading(false);
        return;
      }

      try {
        await login(cleanIdentifier, password);
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      } catch (err: unknown) {
        console.error("Auth error:", err);
        setErrorMsg(mapAuthErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    // mode === "register"
    if (!fullName.trim()) {
      setErrorMsg("Vui lòng nhập họ và tên đầy đủ của bạn.");
      setLoading(false);
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg("Vui lòng nhập địa chỉ email của bạn.");
      setLoading(false);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMsg("Định dạng email không hợp lệ. Vui lòng kiểm tra lại.");
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Mật khẩu phải có độ dài tối thiểu từ 6 ký tự trở lên.");
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.");
      setLoading(false);
      return;
    }
    // Kiểm tra username TRƯỚC khi gửi OTP để chắc chắn nhập đúng OTP là tạo được tài khoản ngay
    const cleanUsername = registerUsername.trim().toLowerCase();
    const usernameRegex = /^[a-z0-9_]{3,30}$/;
    if (!cleanUsername) {
      setErrorMsg("Vui lòng nhập tên đăng nhập của bạn.");
      setLoading(false);
      return;
    }
    if (!usernameRegex.test(cleanUsername)) {
      setErrorMsg(
        "Tên đăng nhập chỉ gồm chữ cái, chữ số và dấu gạch dưới (_), dài từ 3 đến 30 ký tự."
      );
      setLoading(false);
      return;
    }

    try {
      // Email đã được xác thực OTP trước đó (vd: quay lại sửa vì trùng username):
      // hoàn tất đăng ký luôn, không gửi OTP mới.
      if (registrationToken && cleanEmail === registrationTokenEmail) {
        await completeRegister(cleanEmail, cleanUsername, registrationToken);
        return;
      }
      const res = await authService.sendRegisterOtp({
        email: cleanEmail,
        fullName: fullName.trim(),
      });
      setRegisterSuccessMsg(
        res?.message ||
        `Mã xác thực OTP đã được gửi đến ${cleanEmail}. Vui lòng kiểm tra hộp thư.`
      );
      setRegisterCooldown(60);
      setRegisterStep("otp");
      setErrorMsg("");
    } catch (err: unknown) {
      console.error("send-register-otp error:", err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại mã OTP đăng ký
  const handleResendRegisterOtp = async () => {
    if (registerCooldown > 0 || loading) return;
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await authService.sendRegisterOtp({
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
      });
      setRegisterSuccessMsg(
        res.message || "Mã OTP mới đã được gửi đến email của bạn!"
      );
      setRegisterCooldown(60);
    } catch (err: unknown) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Lấy mã lỗi từ exception (AppException hoặc Axios error)
  const extractAuthErrorCode = (err: unknown): string => {
    const e = err as {
      code?: string;
      response?: { data?: { code?: string } };
    };
    return e?.code || e?.response?.data?.code || "";
  };

  // Hoàn tất tạo tài khoản sau khi OTP đã được xác thực (gửi kèm registrationToken)
  const completeRegister = async (
    cleanEmail: string,
    cleanUsername: string,
    token: string
  ) => {
    await register(fullName.trim(), cleanEmail, password, undefined, cleanUsername, token);
    setNickname(fullName.trim());
    setRegistrationToken("");
    setRegistrationTokenEmail("");
    setRegisterStep("form");
    setErrorMsg("");
    switchMode("setup-profile");
  };

  // Xác thực mã OTP và hoàn tất đăng ký tài khoản
  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const cleanOtp = registerOtp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setErrorMsg("Vui lòng nhập đủ 6 chữ số mã OTP.");
      return;
    }

    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = registerUsername.trim().toLowerCase();

    try {
      const verifyRes = await authService.verifyRegisterOtp({
        email: cleanEmail,
        otp: cleanOtp,
      });

      // BE trả về registrationToken sau khi OTP hợp lệ; dùng token này để tạo tài khoản
      const token = verifyRes?.registrationToken || "";
      if (!token) {
        setErrorMsg(
          "Không nhận được phiên đăng ký hợp lệ từ máy chủ. Vui lòng thử lại."
        );
        return;
      }
      setRegistrationToken(token);
      setRegistrationTokenEmail(cleanEmail);

      try {
        await completeRegister(cleanEmail, cleanUsername, token);
      } catch (regErr: unknown) {
        console.error("Register error:", regErr);
        setErrorMsg(mapAuthErrorMessage(regErr));
        const code = extractAuthErrorCode(regErr);
        // Trùng username/email: quay lại form cho người dùng sửa, giữ nguyên token đã xác thực OTP
        if (code === "USERNAME_ALREADY_EXISTS" || code === "EMAIL_ALREADY_EXISTS") {
          setRegisterStep("form");
        }
      }
    } catch (err: unknown) {
      console.error("verify-register-otp error:", err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Đăng nhập qua mạng xã hội (Google, Facebook, Apple)
  const handleSocialLogin = async (provider: "google" | "facebook" | "apple") => {
    setErrorMsg("");
    setLoading(true);
    try {
      if (provider === "google") {
        await loginWithGoogle();
      } else if (provider === "facebook") {
        await loginWithFacebook();
      } else {
        await loginWithApple();
      }
      if (onSuccess) {
        onSuccess();
      } else {
        onClose();
      }
    } catch (err: unknown) {
      console.error(`social-login-${provider} error:`, err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Xử lý Lưu Avatar & Nickname sau khi đăng ký
  const handleSaveProfile = async (useDefault = false) => {
    setErrorMsg("");
    setLoading(true);

    const finalNickname = useDefault
      ? (fullName.trim() || username.trim() || "User")
      : (nickname.trim() || fullName.trim() || username.trim() || "User");

    const chosenAvatar = currentAvatars[selectedAvatarIndex] || currentAvatars[0];
    const fullPhotoURL = buildAvatarPhotoURL(chosenAvatar, selectedBg);

    try {
      await updateUserProfile(finalNickname, fullPhotoURL, fullName.trim() || undefined);
      if (onSuccess) {
        onSuccess();
      } else {
        onClose();
      }
    } catch (err: unknown) {
      console.error("Save profile error:", err);
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const cardContent = (
    <div
      className={
        variant === "page"
          ? "w-full min-h-screen lg:h-screen flex flex-col lg:flex-row bg-slate-50 relative selection:bg-[var(--color-accent)] selection:text-[var(--color-primary)]"
          : "relative w-full max-w-[880px] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[92vh] md:h-[620px] flex flex-col md:flex-row transition-all duration-300"
      }
      onClick={(e) => e.stopPropagation()}
    >
        {/* ========================================================= */}
        {/* CỘT TRÁI: DUAL-PANE VISUAL COMPANION & MASCOT SHOWCASE     */}
        {/* ========================================================= */}
        {/* ========================================================= */}
        {/* CỘT TRÁI: DUAL-PANE ARTWORK BANNER (THEO HÌNH MẪU)         */}
        {/* ========================================================= */}
        <div
          className={
            variant === "page"
              ? "hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#07244C] via-[#0B3570] to-[#124285] p-6 sm:p-8 lg:p-10 xl:p-12 text-white flex-col justify-between relative overflow-hidden shrink-0 min-h-[420px] lg:h-full select-none"
              : "hidden md:flex md:w-1/2 bg-gradient-to-br from-[#07244C] via-[#0B3570] to-[#124285] p-6 sm:p-7 text-white flex-col justify-between relative overflow-hidden shrink-0 h-full select-none"
          }
        >
          {/* ========================================================= */}
          {/* HỆ THỐNG ĐỒ HỌA VECTOR NỀN CHUẨN XÁC THEO ẢNH MẪU         */}
          {/* Tone màu nhận diện Logo: Deep Navy (#07244C, #0B3570, #124285) */}
          {/* ========================================================= */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            {/* 1. MẢNG UỐN LƯỢN HỮU CƠ NỀN (ORGANIC FLUID BLOBS) */}
            <svg
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 600 700"
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                d="M -50 -50 L 340 -50 C 270 110 350 230 290 330 C 230 430 90 410 40 510 C -10 610 60 710 -50 750 Z"
                fill="url(#leftBlobGradient)"
              />
              <path
                d="M -30 200 C 130 160 210 260 230 360 C 250 460 170 560 70 620 C -20 680 -40 680 -50 680 Z"
                fill="#061B38"
                fillOpacity="0.45"
              />
              <defs>
                <linearGradient id="leftBlobGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#082A59" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="#051936" stopOpacity="0.45" />
                </linearGradient>
              </defs>
            </svg>

            {/* 2. MẢNG CHÉO VÁT GÓC TRÊN BÊN PHẢI (TOP-RIGHT ANGULAR FACET & SHADOW) */}
            <svg
              className="absolute top-0 right-0 w-[85%] h-[50%]"
              viewBox="0 0 500 300"
              preserveAspectRatio="none"
              fill="none"
            >
              {/* Vát góc chính: Từ cạnh trên chéo xuống cạnh phải */}
              <polygon
                points="170,0 500,0 500,185 170,0"
                fill="url(#topRightFacetGrad)"
              />
              {/* Dải bóng đổ chéo thứ cấp cắt qua */}
              <polygon
                points="250,0 500,135 500,215 325,0"
                fill="#04142B"
                fillOpacity="0.35"
              />
              <defs>
                <linearGradient id="topRightFacetGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#051B38" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#092750" stopOpacity="0.3" />
                </linearGradient>
              </defs>
            </svg>

            {/* 3. LƯỚI CHẤM BI (DOT MATRIX) GÓC TRÊN BÊN PHẢI (5 CỘT x 8 HÀNG) */}
            <div className="absolute top-10 right-7 sm:top-12 sm:right-9 grid grid-cols-5 gap-2.5 sm:gap-3 opacity-65">
              {Array.from({ length: 40 }).map((_, i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_3px_rgba(255,255,255,0.4)]"
                />
              ))}
            </div>

            {/* 4. ĐƯỜNG VÂN ĐỊA HÌNH (TOPOGRAPHIC CONTOUR LINES) GÓC TRÊN BÊN TRÁI */}
            <svg
              className="absolute top-0 left-0 w-[55%] max-w-[340px] h-[48%] max-h-[360px]"
              viewBox="0 0 340 380"
              fill="none"
            >
              {/* Đường 1 (trong cùng) */}
              <path
                d="M 25 0 C 35 30 18 55 30 80 C 42 105 70 115 55 145 C 40 175 18 200 0 220"
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đường 2 */}
              <path
                d="M 65 0 C 78 40 50 70 68 105 C 85 138 115 145 98 185 C 80 225 35 255 10 295 C 2 310 0 320 0 330"
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đường 3 */}
              <path
                d="M 115 0 C 128 50 90 85 112 130 C 132 170 160 178 142 230 C 122 275 65 310 30 360 C 12 385 0 400 0 400"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đường 4 */}
              <path
                d="M 170 0 C 182 60 135 105 162 160 C 185 205 210 215 188 275 C 162 325 102 365 60 415"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đường 5 (ngoài cùng) */}
              <path
                d="M 225 0 C 235 70 180 125 210 190 C 238 245 260 258 230 325 C 200 380 140 425 95 470"
                stroke="rgba(255,255,255,0.35)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>

            {/* 5. ĐƯỜNG VÂN ĐỊA HÌNH (TOPOGRAPHIC CONTOUR LINES) GÓC DƯỚI BÊN PHẢI */}
            <svg
              className="absolute bottom-0 right-0 w-[62%] max-w-[380px] h-[52%] max-h-[400px]"
              viewBox="0 0 380 380"
              fill="none"
            >
              {/* Đỉnh vân 1 (nhỏ trong cùng) */}
              <path
                d="M 310 380 C 305 330 315 300 335 280 C 355 260 375 270 380 268"
                stroke="rgba(255,255,255,0.8)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đỉnh vân 2 */}
              <path
                d="M 255 380 C 245 310 265 268 305 240 C 345 215 370 235 380 225"
                stroke="rgba(255,255,255,0.7)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đỉnh vân 3 */}
              <path
                d="M 195 380 C 180 290 210 230 265 200 C 320 170 360 195 380 180"
                stroke="rgba(255,255,255,0.6)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đỉnh vân 4 */}
              <path
                d="M 135 380 C 115 265 155 190 225 155 C 295 120 350 150 380 135"
                stroke="rgba(255,255,255,0.5)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đỉnh vân 5 */}
              <path
                d="M 75 380 C 50 240 100 150 185 110 C 270 70 340 105 380 90"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Đỉnh vân 6 (ngoài cùng lan rộng) */}
              <path
                d="M 15 380 C -15 210 45 110 145 65 C 245 20 330 60 380 45"
                stroke="rgba(255,255,255,0.3)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>

            {/* 6. HỌA TIẾT HÌNH HỌC TINH TẾ (GEOMETRIC MICRO-ACCENTS) */}
            {/* Dấu cộng trên (+) */}
            <span
              className="absolute top-[8%] left-[32%] text-white/70 text-2xl font-light leading-none select-none drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]"
            >
              +
            </span>

            {/* Vòng tròn rỗng trên (○) */}
            <div
              className="absolute top-[17%] right-[34%] w-5 h-5 rounded-full border-2 border-white/60 shadow-[0_0_8px_rgba(255,255,255,0.25)]"
            />

            {/* Dấu cộng dưới (+) */}
            <span
              className="absolute bottom-[28%] left-[48%] text-white/65 text-2xl font-light leading-none select-none drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]"
            >
              +
            </span>

            {/* Vòng tròn rỗng dưới (○) */}
            <div
              className="absolute bottom-[14%] left-[13%] w-6 h-6 rounded-full border-2 border-white/60 shadow-[0_0_8px_rgba(255,255,255,0.25)]"
            />
          </div>

          {/* Top Brand Banner */}
          <div className="relative z-10 flex items-center justify-between gap-3 mb-2 sm:mb-4">
            <Link href="/" className="inline-flex items-center gap-2 group cursor-pointer" title="ScoreUp TOEIC">
              <Image
                src="/logo-new.png"
                alt="ScoreUp TOEIC"
                width={140}
                height={40}
                priority
                className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>

            {variant === "page" ? (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/90 hover:text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-all shadow-xs"
              >
                <ArrowLeft size={13} />
                <span>Trang chủ</span>
              </Link>
            ) : null}
          </div>

          {/* Vùng nội dung chữ ở giữa theo bố cục mẫu */}
          <div className="relative z-10 my-auto py-8 px-2 sm:px-4 max-w-[540px] w-full text-left">
            <div key={`banner-text-${mode}`} className={slideAnimClass}>
              <h2 className="text-2xl sm:text-3xl lg:text-[1.85rem] xl:text-[2.25rem] 2xl:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-md whitespace-nowrap">
                {mode === "login"
                  ? "Chào mừng trở lại! 👋"
                  : mode === "register"
                  ? "Gia nhập ScoreUp! 🎓"
                  : mode === "forgot"
                  ? "Khôi phục mật khẩu 🔐"
                  : "Chọn Avatar Của Bạn"}
              </h2>
              <p className="text-white/85 text-sm sm:text-base lg:text-lg font-normal leading-relaxed drop-shadow-xs max-w-[380px]">
                {mode === "login"
                  ? "Đăng nhập để tiếp tục lộ trình ôn thi và chinh phục mục tiêu TOEIC hôm nay."
                  : mode === "register"
                  ? "Tạo tài khoản nhanh trong 30 giây để bắt đầu rèn luyện từ vựng và giải đề."
                  : mode === "forgot"
                  ? "Nhập email hoặc tên đăng nhập để nhận mã xác thực OTP an toàn."
                  : "Chọn giới tính & màu nền yêu thích"}
              </p>
            </div>
          </div>

          {/* Footer thương hiệu chân trang kèm Linh vật Scory đứng trên line */}
          <div
            ref={lineTrackRef}
            onClick={handleLineTrackClick}
            className="relative z-10 pt-3 border-t border-white/20 flex items-center justify-between text-white/60 text-xs cursor-pointer group/track transition-colors hover:border-white/40 select-none"
            title="Bấm vào bất kỳ đâu trên line để gọi Scory di chuyển tới!"
          >
            {/* Vùng đệm nhận click mở rộng phía trên đường line */}
            <div className="absolute -top-16 left-0 right-0 h-20 cursor-pointer" />

            {/* Hiệu ứng beacon điểm chạm khi click */}
            {clickBeacon && (
              <div
                className="absolute -top-1 pointer-events-none -translate-x-1/2 flex items-center justify-center z-10 transition-all duration-300"
                style={{ left: `${clickBeacon.xPercent}%` }}
              >
                <span className="w-4 h-4 rounded-full bg-[#FFB800] animate-ping opacity-80" />
                <span className="absolute w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#FFB800]" />
              </div>
            )}

            <span>ScoreUp TOEIC • Luyện thi tiếng Anh trực tuyến</span>

            {/* Linh vật Scory lướt từ từ nhẹ nhàng dọc theo line (giữ nguyên vẹn tỷ lệ, không xoay méo hình) */}
            <div
              className="absolute bottom-full z-20 flex flex-col items-center pointer-events-none -translate-x-1/2 transition-[left] duration-[2200ms] ease-[cubic-bezier(0.25,1,0.5,1)]"
              style={{
                left: `${scoryPercent}%`,
              }}
            >
              {/* Bong bóng chào: luôn thẳng thớm và hiển thị rõ ràng */}
              <div
                key={`scory-greeting-${mode}-${isMoving ? "moving" : "static"}`}
                className="mb-1.5 px-3 py-1 rounded-2xl bg-white/95 text-[var(--color-primary)] font-bold text-xs shadow-lg border border-white/60 flex items-center gap-1.5 whitespace-nowrap animate-authFade select-none"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isMoving ? "bg-[#FFB800] animate-ping" : "bg-[#FFB800]"
                  }`}
                />
                <span>{isMoving ? "Scory đang lướt tới đây~ ✨" : scoryConfig.greeting}</span>
              </div>

              {/* Thân Scory: Giữ nguyên 100% tỷ lệ hình ảnh chuẩn (không rotate, không lật méo) */}
              <div
                className={`flex flex-col items-center transition-transform duration-500 ease-out ${
                  isMoving ? "-translate-y-1.5" : "translate-y-[3px]"
                }`}
              >
                {/* Avatar Scory: chuyển động nhấp nhô nhẹ tự nhiên trong vector mà không biến dạng */}
                <ScoryAvatar
                  size="lg"
                  emotion={isMoving ? "happy" : scoryConfig.emotion}
                  isFloating={isMoving}
                  showThrusterGlow={true}
                  className="filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.4)]"
                />

                {/* Bệ bóng tiếp xúc / luồng phản lực êm dịu trên line */}
                <div
                  className={`rounded-full transition-all duration-500 ${
                    isMoving
                      ? "w-18 h-1.5 bg-[#FFB800]/60 blur-[1.5px] shadow-[0_0_12px_#FFB800]"
                      : "w-16 h-1.5 bg-[#FFB800]/50 blur-[1px] shadow-[0_0_10px_#FFB800] -mt-1"
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* CỘT PHẢI: FORM ACTION HOẶC SETUP NICKNAME                  */}
        {/* ========================================================= */}
        <div
          className={
            variant === "page"
              ? "w-full lg:w-1/2 bg-white p-6 sm:p-10 lg:p-12 xl:p-16 flex flex-col justify-between overflow-y-auto overflow-x-hidden min-h-screen lg:min-h-0 lg:h-full [scrollbar-gutter:stable]"
              : "w-full md:w-1/2 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto overflow-x-hidden h-full [scrollbar-gutter:stable]"
          }
        >
          {mode === "setup-profile" ? (
            /* --- BƯỚC 3: THIẾT LẬP AVATAR, MÀU NỀN & NICKNAME --- */
            <div key="setup-profile-step" className={variant === "page" ? `max-w-[480px] w-full mx-auto my-auto py-2 sm:py-4 flex flex-col justify-between ${slideAnimClass}` : `flex flex-col justify-between h-full ${slideAnimClass}`}>
              <div className="space-y-3">
                {/* Header bước Setup */}
                <div className="flex items-center justify-between gap-3">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-500" />
                    Đăng ký thành công!
                  </span>

                  {variant === "page" ? (
                    <Link
                      href="/"
                      className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Bỏ qua và về trang chủ
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                      aria-label="Đóng"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-bold text-[var(--color-primary)] tracking-tight">
                      Tạo hồ sơ học viên
                    </h3>
                    <Image
                      src="/logo.png"
                      alt="ScoreUp Logo"
                      width={24}
                      height={24}
                      priority
                      className={`${variant === "page" ? "lg:hidden" : "md:hidden"} w-6 h-6 object-contain shrink-0`}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chọn ảnh đại diện, màu nền và đặt tên hiển thị trước khi bắt đầu học.
                  </p>
                </div>

                {/* Chọn giới tính & Danh sách Avatar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Chọn ảnh đại diện:
                    </label>
                    <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setGender("boy");
                          setSelectedAvatarIndex(0);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          gender === "boy"
                            ? "bg-white text-[var(--color-primary)] shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Mẫu Nam ({BOY_AVATARS.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGender("girl");
                          setSelectedAvatarIndex(0);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          gender === "girl"
                            ? "bg-white text-[var(--color-primary)] shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Mẫu Nữ ({GIRL_AVATARS.length})
                      </button>
                    </div>
                  </div>

                  {/* Grid chọn Avatar */}
                  <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-28 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200/70 [scrollbar-width:thin]">
                    {currentAvatars.map((avatarPath, idx) => {
                      const isSelected = selectedAvatarIndex === idx;
                      return (
                        <button
                          key={avatarPath}
                          type="button"
                          onClick={() => setSelectedAvatarIndex(idx)}
                          className={`relative aspect-square rounded-xl p-0.5 flex items-end justify-center transition-all cursor-pointer ${
                            isSelected
                              ? "ring-2 ring-[#FFB800] scale-105 shadow-sm"
                              : "hover:scale-105 opacity-80 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: selectedBg }}
                        >
                          <Image
                            src={avatarPath}
                            alt="Avatar option"
                            width={40}
                            height={40}
                            className="w-full h-full object-contain object-bottom pointer-events-none"
                          />
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#FFB800] text-[#0B2F64] flex items-center justify-center font-black text-[8px] shadow-xs">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Chọn màu nền Avatar */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Chọn màu nền chân dung:
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {AVATAR_BG_COLORS.map((bgHex) => {
                      const isSelected = selectedBg.toLowerCase() === bgHex.toLowerCase();
                      return (
                        <button
                          key={bgHex}
                          type="button"
                          onClick={() => setSelectedBg(bgHex)}
                          className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full transition-transform cursor-pointer relative shadow-2xs ${
                            isSelected
                              ? "ring-2 ring-[var(--color-primary)] scale-110"
                              : "hover:scale-105 border border-slate-200"
                          }`}
                          style={{ backgroundColor: bgHex }}
                          title={bgHex}
                        >
                          {isSelected && (
                            <span
                              className="absolute inset-0 flex items-center justify-center text-[10px] font-black"
                              style={{ color: bgHex === "#0B2F64" ? "#FFF" : "#0B2F64" }}
                            >
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ô nhập Nickname */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Tên hiển thị (Nickname):
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Minh Tuấn..."
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-all bg-slate-50/50 focus:bg-white"
                  />
                  <p className="text-[11px] text-slate-400">
                    Tên này sẽ hiển thị trên thanh điều hướng và bảng xếp hạng.
                  </p>
                </div>

                {/* Thẻ xem trước hồ sơ (Student Card Preview) */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-full border border-slate-200 shadow-xs flex items-end justify-center overflow-hidden shrink-0"
                    style={{ backgroundColor: selectedBg }}
                  >
                    <Image
                      src={currentAvatars[selectedAvatarIndex]}
                      alt="Student Card Avatar"
                      width={48}
                      height={48}
                      className="w-full h-full object-contain object-bottom"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-[var(--color-primary)] truncate">
                        {nickname.trim() || fullName.trim() || username.trim() || "Tên học viên"}
                      </p>
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 text-slate-700 text-[10px] font-semibold shrink-0">
                        Học viên
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {fullName ? `${fullName} • ` : ""}{email || "hocvien@scoreup.local"}
                    </p>
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                    <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </div>

              {/* Nút hoàn tất hồ sơ */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSaveProfile(false)}
                  disabled={loading}
                  className="w-full h-11 py-2 px-4 rounded-xl font-bold text-sm bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Đang lưu hồ sơ...</span>
                    </>
                  ) : (
                    <>
                      <span>Hoàn tất và bắt đầu học</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveProfile(true)}
                  disabled={loading}
                  className="w-full py-1 text-xs text-slate-400 hover:text-slate-600 font-medium text-center cursor-pointer"
                >
                  Để sau (sử dụng họ tên mặc định)
                </button>
              </div>
            </div>
          ) : mode === "forgot" ? (
            /* --- KHÔI PHỤC MẬT KHẨU --- */
            <div key={`auth-forgot-${forgotStep}`} className={variant === "page" ? `max-w-[440px] w-full mx-auto my-auto py-4 flex flex-col ${slideAnimClass}` : `flex flex-col h-full ${slideAnimClass}`}>
              {/* Nút Đóng góc trên cho Modal */}
              {variant !== "page" && (
                <div className="flex justify-end mb-2 shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              <div className={variant === "page" ? "w-full" : "flex-1 flex flex-col justify-start pt-1 sm:pt-2"}>
                {/* Form Title & Top Bar (Chia 2 phần Trái và Phải) */}
                <div className="mb-3.5 shrink-0">
                  <div className="flex items-start justify-between gap-4">
                    {/* Div Trái: Trang chủ & Tiêu đề */}
                    <div className="flex-1 min-w-0">
                      {variant === "page" && (
                        <div className="lg:hidden mb-2 shrink-0">
                          <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[var(--color-primary)] transition-colors"
                          >
                            <ArrowLeft size={15} />
                            <span>Trang chủ</span>
                          </Link>
                        </div>
                      )}

                      <h3 className="text-2xl font-extrabold text-[var(--color-primary)] tracking-tight">
                        {forgotStep === "request"
                          ? "Quên Mật Khẩu"
                          : forgotStep === "verify"
                          ? "Xác Thực Mã OTP"
                          : "Đặt Lại Mật Khẩu Mới"}
                      </h3>
                    </div>

                    {/* Div Phải: Logo to hơn căn bằng line Trang chủ */}
                    <div className={`${variant === "page" ? "lg:hidden" : "md:hidden"} shrink-0`}>
                      <Image
                        src="/logo.png"
                        alt="ScoreUp Logo"
                        width={60}
                        height={60}
                        priority
                        className="w-14 h-14 sm:w-16 sm:h-16 object-contain"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 min-h-[34px] leading-relaxed">
                    {forgotStep === "request"
                      ? "Nhập Email hoặc Tên đăng nhập để nhận mã OTP khôi phục mật khẩu."
                      : forgotStep === "verify"
                      ? "Nhập mã xác thực 6 chữ số đã được gửi tới email của bạn để tiếp tục."
                      : "Thiết lập mật khẩu mới an toàn (tối thiểu 6 ký tự) cho tài khoản của bạn."}
                  </p>
                </div>

                {forgotStep === "request" ? (
                  /* Bước 1: Yêu cầu OTP */
                  <form onSubmit={handleRequestResetOtp} className={`space-y-4 ${slideAnimClass}`}>
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <Mail size={13} className="text-slate-400" />
                        <span>Email hoặc Tên đăng nhập:</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Nhập email hoặc tên đăng nhập của bạn..."
                        value={forgotIdentifier}
                        onChange={(e) => setForgotIdentifier(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {errorMsg && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-11 py-2.5 rounded-xl font-bold text-sm bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Đang gửi mã...</span>
                          </>
                        ) : (
                          <span>Gửi mã xác thực</span>
                        )}
                      </button>
                    </div>

                    <div className="pt-3 text-center">
                      <p className="text-sm text-slate-600">
                        Bạn nhớ mật khẩu rồi?{" "}
                        <button
                          type="button"
                          onClick={() => {
                            switchMode("login");
                            setErrorMsg("");
                            setForgotSuccessMsg("");
                          }}
                          className="font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] hover:underline ml-1 cursor-pointer transition-colors"
                        >
                          Quay lại Đăng nhập
                        </button>
                      </p>
                    </div>
                  </form>
                ) : forgotStep === "verify" ? (
                  /* Bước 2: Chỉ nhập mã xác thực OTP */
                  <form onSubmit={handleVerifyResetOtp} className={`space-y-4 ${slideAnimClass}`}>
                    {/* Success Message Banner */}
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2 animate-fadeIn shrink-0">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
                      <span>
                        {forgotSuccessMsg ||
                          "Mã OTP 6 chữ số đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác/Spam)."}
                      </span>
                    </div>

                    {/* Mã OTP */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <KeyRound size={13} className="text-slate-400" />
                          <span>Mã xác thực OTP (6 chữ số):</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleResendResetOtp}
                          disabled={forgotCooldown > 0 || loading}
                          className="text-[11px] text-[var(--color-primary)] hover:underline font-semibold disabled:text-slate-400 disabled:no-underline cursor-pointer"
                        >
                          {forgotCooldown > 0 ? `Gửi lại sau (${forgotCooldown}s)` : "Gửi lại OTP"}
                        </button>
                      </div>
                      <input
                        type="text"
                        maxLength={6}
                        required
                        autoFocus
                        placeholder="123456"
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-center font-mono tracking-widest text-2xl font-extrabold text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {errorMsg && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={loading || forgotOtp.trim().length < 6}
                        className="w-full h-11 py-2 rounded-xl font-bold text-sm bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Đang xác thực mã OTP...</span>
                          </>
                        ) : (
                          <span>Xác nhận mã OTP</span>
                        )}
                      </button>
                    </div>

                    <div className="pt-3 flex items-center justify-center gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          switchForgotStep("request");
                        }}
                        className="group inline-flex items-center gap-2 py-1.5 px-3 rounded-xl font-bold text-slate-600 hover:text-[var(--color-primary)] hover:bg-slate-100 transition-all cursor-pointer"
                      >
                        <span className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[var(--color-primary)]/10 flex items-center justify-center shrink-0 transition-colors">
                          <ArrowLeft size={15} className="text-slate-600 group-hover:text-[var(--color-primary)] group-hover:-translate-x-0.5 transition-transform" />
                        </span>
                        <span>Đổi tài khoản khác</span>
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => {
                          switchMode("login");
                        }}
                        className="py-1.5 px-3 rounded-xl font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)]/5 transition-colors cursor-pointer"
                      >
                        Về Đăng nhập
                      </button>
                    </div>
                  </form>
                ) : (
                  /* Bước 3: Đặt Lại Mật Khẩu Mới */
                  <form onSubmit={handleResetPassword} className={`space-y-3 ${slideAnimClass}`}>
                    {/* Success Message Banner */}
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2 mb-1 animate-fadeIn shrink-0">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
                      <span>
                        Mã OTP đã được xác thực thành công! Vui lòng thiết lập mật khẩu mới cho tài khoản.
                      </span>
                    </div>

                    {/* Mật khẩu mới */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <Lock size={13} className="text-slate-400" />
                        <span>Mật khẩu mới (tối thiểu 6 ký tự):</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showForgotNewPassword ? "text" : "password"}
                          required
                          autoFocus
                          placeholder="Nhập mật khẩu mới..."
                          value={forgotNewPassword}
                          onChange={(e) => setForgotNewPassword(e.target.value)}
                          className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 transition-all bg-slate-50/50 focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                          title={showForgotNewPassword ? "Ẩn" : "Hiện"}
                        >
                          {showForgotNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {/* Xác nhận mật khẩu mới */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <Lock size={13} className="text-slate-400" />
                        <span>Xác nhận mật khẩu mới:</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showForgotConfirmPassword ? "text" : "password"}
                          required
                          placeholder="Nhập lại mật khẩu mới..."
                          value={forgotConfirmPassword}
                          onChange={(e) => setForgotConfirmPassword(e.target.value)}
                          className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 transition-all bg-slate-50/50 focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                          title={showForgotConfirmPassword ? "Ẩn" : "Hiện"}
                        >
                          {showForgotConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {errorMsg && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-11 py-2 rounded-xl font-bold text-sm bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Đang lưu mật khẩu...</span>
                          </>
                        ) : (
                          <span>Lưu mật khẩu mới</span>
                        )}
                      </button>
                    </div>

                    <div className="pt-3 flex items-center justify-center gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          switchForgotStep("verify");
                        }}
                        className="group inline-flex items-center gap-2 py-1.5 px-3 rounded-xl font-bold text-slate-600 hover:text-[var(--color-primary)] hover:bg-slate-100 transition-all cursor-pointer"
                      >
                        <span className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[var(--color-primary)]/10 flex items-center justify-center shrink-0 transition-colors">
                          <ArrowLeft size={15} className="text-slate-600 group-hover:text-[var(--color-primary)] group-hover:-translate-x-0.5 transition-transform" />
                        </span>
                        <span>Nhập lại mã OTP</span>
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => {
                          switchMode("login");
                        }}
                        className="py-1.5 px-3 rounded-xl font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)]/5 transition-colors cursor-pointer"
                      >
                        Về Đăng nhập
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : (
            /* --- BƯỚC 1: FORM ĐĂNG NHẬP / ĐĂNG KÝ BAN ĐẦU --- */
            <div key={`auth-form-${mode}`} className={variant === "page" ? `max-w-[440px] w-full mx-auto my-auto py-4 flex flex-col ${slideAnimClass}` : `flex flex-col h-full ${slideAnimClass}`}>
              {/* Nút Đóng góc trên cho Modal */}
              {variant !== "page" && (
                <div className="flex justify-end mb-2 shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* Form Body Container: Top-anchored to prevent layout shift across modes */}
              <div className={variant === "page" ? "w-full" : "flex-1 flex flex-col justify-start pt-1 sm:pt-2"}>
                {/* Form Title & Top Bar: Chia 2 phần Trái (Trang chủ & Tiêu đề) và Phải (Logo) */}
                <div className="mb-6 shrink-0">
                  <div className="flex items-start justify-between gap-4">
                    {/* Div Trái: Trang chủ & Đăng nhập */}
                    <div className="flex-1 min-w-0">
                      {variant === "page" && (
                        <div className="lg:hidden mb-2 shrink-0">
                          <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[var(--color-primary)] transition-colors"
                          >
                            <ArrowLeft size={15} />
                            <span>Trang chủ</span>
                          </Link>
                        </div>
                      )}

                      <h3 className={`${variant === "page" ? "text-2xl sm:text-3xl" : "text-2xl"} font-bold text-[var(--color-primary)] tracking-tight`}>
                        {mode === "login"
                          ? "Đăng nhập"
                          : registerStep === "otp"
                          ? "Xác thực Email"
                          : "Tạo tài khoản"}
                      </h3>
                    </div>

                    {/* Div Phải: Logo to hơn căn bằng line Trang chủ */}
                    <div className={`${variant === "page" ? "lg:hidden" : "md:hidden"} shrink-0`}>
                      <Image
                        src="/logo.png"
                        alt="ScoreUp Logo"
                        width={60}
                        height={60}
                        priority
                        className="w-14 h-14 sm:w-16 sm:h-16 object-contain"
                      />
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                    {mode === "login"
                      ? "Nhập thông tin tài khoản của bạn để tiếp tục."
                      : registerStep === "otp"
                      ? `Nhập mã 6 chữ số đã được gửi tới ${email}`
                      : "Điền thông tin bên dưới để bắt đầu luyện thi TOEIC."}
                  </p>
                </div>

                {mode === "register" && registerStep === "otp" ? (
                  <form onSubmit={handleVerifyAndRegister} className="space-y-4 animate-fadeIn">
                    {/* Success Message Banner */}
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2 animate-fadeIn shrink-0">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
                      <span>{registerSuccessMsg || `Mã xác thực OTP đã được gửi đến email ${email}.`}</span>
                    </div>

                    {/* OTP Input */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <KeyRound size={13} className="text-slate-400" />
                          <span>Mã xác thực OTP (6 chữ số):</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleResendRegisterOtp}
                          disabled={registerCooldown > 0 || loading}
                          className="text-[11px] text-[var(--color-primary)] hover:underline font-semibold disabled:text-slate-400 disabled:no-underline cursor-pointer"
                        >
                          {registerCooldown > 0 ? `Gửi lại sau (${registerCooldown}s)` : "Gửi lại OTP"}
                        </button>
                      </div>
                      <input
                        type="text"
                        maxLength={6}
                        required
                        autoFocus
                        placeholder="123456"
                        value={registerOtp}
                        onChange={(e) => setRegisterOtp(e.target.value.replace(/\D/g, ""))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-center font-mono tracking-widest text-2xl font-extrabold text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {errorMsg && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={loading || registerOtp.trim().length < 6}
                        className="w-full h-11 py-2 rounded-xl font-bold text-sm bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Đang xác thực & tạo tài khoản...</span>
                          </>
                        ) : (
                          <>
                            <span>Xác thực tài khoản</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                    </div>

                    <div className="pt-3 flex items-center justify-center gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setRegisterStep("form");
                          setErrorMsg("");
                        }}
                        className="group inline-flex items-center gap-2 py-1.5 px-3 rounded-xl font-bold text-slate-600 hover:text-[var(--color-primary)] hover:bg-slate-100 transition-all cursor-pointer"
                      >
                        <span className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[var(--color-primary)]/10 flex items-center justify-center shrink-0 transition-colors">
                          <ArrowLeft size={15} className="text-slate-600 group-hover:text-[var(--color-primary)] group-hover:-translate-x-0.5 transition-transform" />
                        </span>
                        <span>Quay lại chỉnh sửa</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  /* Form Content */
                  <form
                    onSubmit={handleAuthSubmit}
                    className={mode === "login" ? "space-y-4.5 sm:space-y-5" : "space-y-2.5"}
                  >
                    {/* Trường Họ và tên đầy đủ (chỉ khi Đăng Ký) */}
                    {mode === "register" && (
                      <>
                        <div className="space-y-1">
                          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <User size={13} className="text-slate-400" />
                            <span>Họ và tên đầy đủ:</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ví dụ: Nguyễn Văn An"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all bg-slate-50/50 focus:bg-white"
                          />
                        </div>

                        {/* Trường Tên đăng nhập (username cho tài khoản mới) */}
                        <div className="space-y-1">
                          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <AtSign size={13} className="text-slate-400" />
                            <span>Tên đăng nhập:</span>
                          </label>
                          <input
                            type="text"
                            required
                            minLength={3}
                            maxLength={30}
                            pattern="[a-zA-Z0-9_]{3,30}"
                            title="Chỉ gồm chữ cái, chữ số và dấu gạch dưới (_), từ 3 đến 30 ký tự"
                            placeholder="Ví dụ: nguyenvana (3–30 ký tự, chỉ chữ, số, _)"
                            value={registerUsername}
                            onChange={(e) =>
                              setRegisterUsername(
                                e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                              )
                            }
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all bg-slate-50/50 focus:bg-white"
                          />
                        </div>

                        {/* Trường Địa chỉ Email */}
                        <div className="space-y-1">
                          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <Mail size={13} className="text-slate-400" />
                            <span>Địa chỉ Email:</span>
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="Ví dụ: hocvien@gmail.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all bg-slate-50/50 focus:bg-white"
                          />
                        </div>
                      </>
                    )}

                    {/* Trường Email đăng nhập (khi Đăng Nhập) */}
                    {mode === "login" && (
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <Mail size={13} className="text-slate-400" />
                          <span>Địa chỉ Email:</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Nhập email của bạn (hoặc username cũ)..."
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all bg-slate-50/50 focus:bg-white px-4 py-2.5 sm:py-3"
                        />
                      </div>
                    )}

                    {/* Trường Mật khẩu */}
                    <div className={mode === "login" ? "space-y-1.5" : "space-y-1"}>
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <Lock size={13} className="text-slate-400" />
                          <span>Mật khẩu:</span>
                        </span>
                        {mode === "login" ? (
                          <button
                            type="button"
                            onClick={() => {
                              switchMode("forgot");
                              setForgotStep("request");
                              setErrorMsg("");
                              setForgotSuccessMsg("");
                              if (username.trim()) {
                                setForgotIdentifier(username.trim());
                              }
                            }}
                            className="text-[11px] text-[var(--color-primary)] hover:underline font-semibold cursor-pointer"
                          >
                            Quên mật khẩu?
                          </button>
                        ) : (
                          <span className="text-[10px] font-normal text-slate-400">
                            Tối thiểu 6 ký tự
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          placeholder="Nhập mật khẩu..."
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className={`w-full pr-10 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all bg-slate-50/50 focus:bg-white px-4 py-2.5 ${
                            mode === "login" ? "sm:py-3" : ""
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                          title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {/* Trường Xác nhận mật khẩu (chỉ khi Đăng Ký) */}
                    {mode === "register" && (
                      <div className="space-y-1">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <Lock size={13} className="text-slate-400" />
                          <span>Xác nhận lại mật khẩu:</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? "text" : "password"}
                            required
                            placeholder="Nhập lại mật khẩu..."
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all bg-slate-50/50 focus:bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                            title={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                          >
                            {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Email đã được xác thực OTP trước đó: cho phép sửa form rồi hoàn tất ngay */}
                    {mode === "register" && registerStep === "form" && registrationToken && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
                        <span>
                          Email của bạn đã được xác thực OTP. Chỉnh sửa thông tin rồi bấm
                          "Tiếp tục" để hoàn tất tạo tài khoản (không cần nhập lại mã OTP).
                        </span>
                      </div>
                    )}

                    {/* Thông báo thành công nếu có (khi đổi mật khẩu xong) */}
                    {mode === "login" && loginSuccessMsg && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
                        <span>{loginSuccessMsg}</span>
                      </div>
                    )}

                    {/* Thông báo lỗi nếu có */}
                    {errorMsg && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                        <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {/* Nút Submit hành động */}
                    <div className={mode === "login" ? "pt-3 sm:pt-4" : "pt-2"}>
                      <button
                        type="submit"
                        disabled={loading}
                        className={`w-full rounded-xl font-bold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer ${
                          mode === "login" ? "h-12 py-2.5 text-base" : "h-11 py-2 text-sm"
                        }`}
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Đang xử lý thông tin...</span>
                          </>
                        ) : mode === "login" ? (
                          <>
                            <span>Đăng Nhập Vào Hệ Thống</span>
                            <ArrowRight size={16} />
                          </>
                        ) : (
                          <>
                            <span>Đăng ký</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                    </div>

                    {/* Đăng nhập nhanh qua Mạng Xã Hội */}
                    {mode === "login" && (
                      <div className="space-y-3 pt-3">
                        <div className="relative flex items-center justify-center">
                          <div className="border-t border-slate-200 w-full" />
                          <span className="bg-white px-2.5 text-[11px] font-medium text-slate-400 absolute">
                            Hoặc tiếp tục với
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleSocialLogin("google")}
                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all text-xs font-semibold text-slate-700 disabled:opacity-60 cursor-pointer shadow-xs"
                            title="Đăng nhập bằng Google"
                          >
                            <GoogleIcon className="w-4 h-4 shrink-0" />
                            <span className="hidden sm:inline">Google</span>
                          </button>
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleSocialLogin("facebook")}
                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all text-xs font-semibold text-slate-700 disabled:opacity-60 cursor-pointer shadow-xs"
                            title="Đăng nhập bằng Facebook"
                          >
                            <FacebookIcon className="w-4 h-4 shrink-0" />
                            <span className="hidden sm:inline">Facebook</span>
                          </button>
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleSocialLogin("apple")}
                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all text-xs font-semibold text-slate-700 disabled:opacity-60 cursor-pointer shadow-xs"
                            title="Đăng nhập bằng Apple"
                          >
                            <AppleIcon className="w-4 h-4 shrink-0 text-slate-900" />
                            <span className="hidden sm:inline">Apple</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Chuyển đổi Đăng nhập / Đăng ký */}
                    <div className="pt-4 text-center">
                      <p className="text-sm text-slate-500">
                        {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
                        <button
                          type="button"
                          onClick={() => {
                            switchMode(mode === "login" ? "register" : "login");
                            setErrorMsg("");
                          }}
                          className="font-semibold text-[var(--color-primary)] hover:underline ml-1 cursor-pointer transition-colors"
                        >
                          {mode === "login" ? "Đăng ký ngay" : "Đăng nhập tại đây"}
                        </button>
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
          {variant === "page" && (
            <div className="pt-6 mt-auto border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 shrink-0">
              <span>ScoreUp TOEIC © 2026</span>
              <div className="flex items-center gap-3 text-slate-400">
                <Link href="/community-tests" className="hover:text-slate-600 transition-colors">
                  Đề thi cộng đồng
                </Link>
                <span>•</span>
                <Link href="/vocabulary" className="hover:text-slate-600 transition-colors">
                  Từ vựng
                </Link>
                <span>•</span>
                <Link href="/mascot" className="hover:text-slate-600 transition-colors">
                  Linh vật Scory
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
  );

  if (variant === "page") {
    return cardContent;
  }

  return (
    <div
      className="positivus-modal-backdrop"
      onClick={onClose}
    >
      {cardContent}
    </div>
  );
}
