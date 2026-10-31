"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import {
  Settings,
  Bell,
  Volume2,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  Sparkles,
  Save,
  Clock,
  BookOpen,
  RotateCcw
} from "lucide-react";

interface StudySettings {
  autoPlayAudio?: boolean;
  showIPA?: boolean;
  autoAdvance?: boolean;
  dailyGoalMinutes?: number;
  dailyReminder?: boolean;
  reminderTime?: string;
  newExamAlert?: boolean;
}

const getStoredSettings = (): StudySettings | null => {
  if (typeof window === "undefined") return null;
  try {
    const saved = localStorage.getItem("scoreup_study_settings");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();

  // Study Settings (initialized lazily)
  const [autoPlayAudio, setAutoPlayAudio] = useState(() => getStoredSettings()?.autoPlayAudio ?? true);
  const [showIPA, setShowIPA] = useState(() => getStoredSettings()?.showIPA ?? true);
  const [autoAdvance, setAutoAdvance] = useState(() => getStoredSettings()?.autoAdvance ?? false);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(() => getStoredSettings()?.dailyGoalMinutes ?? 30);

  // Notification Settings (initialized lazily)
  const [dailyReminder, setDailyReminder] = useState(() => getStoredSettings()?.dailyReminder ?? true);
  const [reminderTime, setReminderTime] = useState(() => getStoredSettings()?.reminderTime ?? "20:00");
  const [newExamAlert, setNewExamAlert] = useState(() => getStoredSettings()?.newExamAlert ?? true);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [pwdError, setPwdError] = useState("");

  // Save Settings State
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState("");

  const handleSaveSettings = () => {
    setIsSavingSettings(true);
    const settings = {
      autoPlayAudio,
      showIPA,
      autoAdvance,
      dailyGoalMinutes,
      dailyReminder,
      reminderTime,
      newExamAlert
    };
    try {
      localStorage.setItem("scoreup_study_settings", JSON.stringify(settings));
      setSettingsSuccess("Đã lưu các thiết lập cài đặt của bạn!");
      setTimeout(() => setSettingsSuccess(""), 3500);
    } catch {
      // ignore
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdSuccess("");
    setPwdError("");

    if (!user || !user.email) {
      setPwdError("Vui lòng đăng nhập để đổi mật khẩu.");
      return;
    }

    if (newPassword.length < 6) {
      setPwdError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPwdError("Mật khẩu xác nhận không trùng khớp.");
      return;
    }

    setPwdLoading(true);

    try {
      // Re-authenticate
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      // Update password
      await updatePassword(user, newPassword);

      setPwdSuccess("Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới của bạn.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setTimeout(() => setPwdSuccess(""), 4000);
    } catch (err: unknown) {
      console.error("Change password error:", err);
      const authErr = err as { code?: string; message?: string };
      if (authErr.code === "auth/invalid-credential" || authErr.code === "auth/wrong-password") {
        setPwdError("Mật khẩu hiện tại không chính xác.");
      } else {
        setPwdError("Không thể đổi mật khẩu. Vui lòng kiểm tra lại thông tin!");
      }
    } finally {
      setPwdLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center p-8">
          <Loader2 className="w-10 h-10 text-[#0B2F64] animate-spin mb-3" />
          <p className="text-sm font-semibold text-[#64748B]">Đang tải cài đặt...</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <Navbar />

      <main className="flex-1">
        {/* BANNER HEADER: DEEP NAVY (#0B2F64) */}
        <section className="bg-[#0B2F64] text-white pt-7 pb-9 border-b border-[#071F43] relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Breadcrumbs */}
            <nav className="flex items-center gap-2 text-xs text-white/70 font-semibold mb-4" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
              <ChevronRight size={14} className="text-white/40" />
              <Link href="/profile" className="hover:text-white transition-colors">Hồ sơ</Link>
              <ChevronRight size={14} className="text-white/40" />
              <span className="text-[#FFB800] font-bold">Cài đặt</span>
            </nav>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-[#FFB800] border border-white/15 shadow-sm">
                <Settings size={24} />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight uppercase">
                  Cài đặt & Tùy chọn hệ thống
                </h1>
                <p className="text-xs sm:text-sm text-white/80 font-medium">
                  Tùy chỉnh trải nghiệm ôn tập TOEIC, thông báo nhắc nhở và quản lý bảo mật
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CONTENT CONTAINER: #F8FAFC */}
        <section className="py-10 bg-[#F8FAFC]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {settingsSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3 shadow-xs animate-fadeIn">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-sm font-bold">{settingsSuccess}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              {/* SECTION 1: TÙY CHỌN ÔN TẬP */}
              <div className="md:col-span-12 lg:col-span-7 space-y-8">
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B2F64]/8 shadow-[0_4px_20px_rgba(11,47,100,0.06)]">
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B2F64] flex items-center justify-center font-bold">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#0B2F64]">
                        Tùy chọn luyện thi & Từ vựng
                      </h2>
                      <p className="text-xs text-[#64748B] font-medium">
                        Tối ưu giao diện và hành vi khi làm bài kiểm tra
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Toggle: Tự động phát âm thanh */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/60 hover:bg-slate-100/60 transition-colors">
                      <div className="space-y-0.5 pr-4">
                        <p className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
                          <Volume2 size={16} className="text-[#0B2F64]" />
                          Tự động phát audio phát âm
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Tự động bật audio khi mở câu hỏi Listening hoặc từ vựng mới
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={autoPlayAudio}
                          onChange={(e) => setAutoPlayAudio(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0B2F64]"></div>
                      </label>
                    </div>

                    {/* Toggle: Hiển thị IPA phiên âm quốc tế */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/60 hover:bg-slate-100/60 transition-colors">
                      <div className="space-y-0.5 pr-4">
                        <p className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
                          <Sparkles size={16} className="text-[#FFB800]" />
                          Hiển thị phiên âm IPA
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Luôn kèm ký hiệu phiên âm quốc tế chuẩn Oxford bên cạnh từ vựng
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={showIPA}
                          onChange={(e) => setShowIPA(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0B2F64]"></div>
                      </label>
                    </div>

                    {/* Toggle: Tự động chuyển câu khi trả lời đúng */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/60 hover:bg-slate-100/60 transition-colors">
                      <div className="space-y-0.5 pr-4">
                        <p className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
                          <RotateCcw size={16} className="text-emerald-600" />
                          Tự động chuyển câu tiếp theo
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Chuyển sang câu hỏi kế tiếp ngay sau khi chọn đáp án trắc nghiệm
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={autoAdvance}
                          onChange={(e) => setAutoAdvance(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0B2F64]"></div>
                      </label>
                    </div>

                    {/* Thời gian học mục tiêu hàng ngày */}
                    <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
                          <Clock size={16} className="text-amber-500" />
                          Mục tiêu học mỗi ngày
                        </p>
                        <span className="text-sm font-extrabold text-[#0B2F64]">
                          {dailyGoalMinutes} phút/ngày
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {[15, 30, 45, 60].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => setDailyGoalMinutes(mins)}
                            className={`py-2 px-3 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                              dailyGoalMinutes === mins
                                ? "bg-[#0B2F64] text-white border-[#0B2F64] shadow-xs"
                                : "bg-white text-[#1E293B] border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {mins} phút
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      disabled={isSavingSettings}
                      className="px-6 py-2.5 rounded-full bg-[#0B2F64] hover:bg-[#164282] text-white font-bold text-sm transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer"
                    >
                      <Save size={16} />
                      <span>Lưu tùy chọn</span>
                    </button>
                  </div>
                </div>

                {/* SECTION 2: THÔNG BÁO & NHẮC NHỞ */}
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B2F64]/8 shadow-[0_4px_20px_rgba(11,47,100,0.06)]">
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF8E6] text-[#FFB800] flex items-center justify-center font-bold">
                      <Bell size={20} />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#0B2F64]">
                        Thông báo & Nhắc nhở học tập
                      </h2>
                      <p className="text-xs text-[#64748B] font-medium">
                        Duy trì chuỗi học tập (Streak) và nhận cập nhật đề thi
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/60">
                      <div className="space-y-0.5 pr-4">
                        <p className="text-sm font-bold text-[#1E293B]">Nhắc nhở ôn bài hàng ngày</p>
                        <p className="text-xs text-[#64748B]">Gửi thông báo nhắc nhở khi đến giờ học</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={dailyReminder}
                          onChange={(e) => setDailyReminder(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0B2F64]"></div>
                      </label>
                    </div>

                    {dailyReminder && (
                      <div className="p-3.5 rounded-xl bg-[#FFF8E6] border border-[#FFB800]/40 flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-900">Khung giờ nhắc học:</span>
                        <input
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="px-3 py-1.5 rounded-full border border-slate-300 bg-white text-xs font-bold text-[#1E293B]"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/60">
                      <div className="space-y-0.5 pr-4">
                        <p className="text-sm font-bold text-[#1E293B]">Đề thi mới từ hệ thống</p>
                        <p className="text-xs text-[#64748B]">Thông báo khi có bộ đề TOEIC format mới</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={newExamAlert}
                          onChange={(e) => setNewExamAlert(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0B2F64]"></div>
                      </label>
                    </div>
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="px-6 py-2.5 rounded-full bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] font-black text-xs uppercase tracking-wide transition-all shadow-md active:scale-95 cursor-pointer"
                    >
                      Lưu cấu hình thông báo
                    </button>
                  </div>
                </div>
              </div>

              {/* SECTION 3: BẢO MẬT & ĐỔI MẬT KHẨU */}
              <div className="md:col-span-12 lg:col-span-5 space-y-8">
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B2F64]/8 shadow-[0_4px_20px_rgba(11,47,100,0.06)]">
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                      <Lock size={20} />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#0B2F64]">
                        Bảo mật tài khoản
                      </h2>
                      <p className="text-xs text-[#64748B] font-medium">
                        Thay đổi mật khẩu đăng nhập an toàn
                      </p>
                    </div>
                  </div>

                  {!user ? (
                    <div className="text-center py-6">
                      <p className="text-xs text-[#64748B] mb-4">
                        Bạn chưa đăng nhập tài khoản ScoreUp.
                      </p>
                      <Link
                        href="/login?redirect=/settings"
                        className="inline-block px-5 py-2.5 rounded-full bg-[#0B2F64] text-white text-xs font-bold shadow-md hover:bg-[#164282] transition-colors"
                      >
                        Đăng nhập để đổi mật khẩu
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      {pwdSuccess && (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0" />
                          <span>{pwdSuccess}</span>
                        </div>
                      )}

                      {pwdError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                          <AlertCircle size={15} className="shrink-0" />
                          <span>{pwdError}</span>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-1.5">
                          Mật khẩu hiện tại
                        </label>
                        <input
                          type={showPassword ? "text" : "password"}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          required
                          placeholder="••••••••"
                          className="w-full px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-slate-200 text-[#1E293B] text-sm focus:outline-hidden focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-1.5">
                          Mật khẩu mới (tối thiểu 6 ký tự)
                        </label>
                        <input
                          type={showPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          placeholder="••••••••"
                          className="w-full px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-slate-200 text-[#1E293B] text-sm focus:outline-hidden focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-1.5">
                          Xác nhận mật khẩu mới
                        </label>
                        <input
                          type={showPassword ? "text" : "password"}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          required
                          placeholder="••••••••"
                          className="w-full px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-slate-200 text-[#1E293B] text-sm focus:outline-hidden focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-xs font-semibold text-[#64748B] hover:text-[#0B2F64] flex items-center gap-1.5"
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                          <span>{showPassword ? "Ẩn ký tự" : "Hiện ký tự"}</span>
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={pwdLoading}
                        className="w-full mt-2 py-3 rounded-full bg-[#0B2F64] hover:bg-[#164282] text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {pwdLoading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Đang cập nhật...</span>
                          </>
                        ) : (
                          <span>Cập nhật mật khẩu</span>
                        )}
                      </button>
                    </form>
                  )}
                </div>

                {/* THÔNG TIN HỆ THỐNG */}
                <div className="bg-white rounded-2xl p-6 text-[#64748B] text-xs space-y-2 border border-[#0B2F64]/8 shadow-xs">
                  <p className="font-extrabold text-[#0B2F64] uppercase tracking-wider">ScoreUp TOEIC Web App</p>
                  <p>Phiên bản hệ thống: <strong>v2.4.0 (EdTech Modern)</strong></p>
                  <p>Môi trường lưu trữ: Firestore Cloud Database & Firebase Auth</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
