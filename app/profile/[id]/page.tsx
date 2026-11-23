"use client";

import React, { use, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { UserProfile, UserLearningStats } from "@/types";
import { userService } from "@/services/user.service";
import { parseAvatarInfo } from "@/lib/avatars";
import { useAuth } from "@/context/AuthContext";
import {
  ChevronRight,
  UserPlus,
  MessageSquare,
  ShieldCheck,
  FileCheck,
  BookOpen,
  Target,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Share2,
  Folder,
} from "lucide-react";

interface PublicProfilePageProps {
  params: Promise<{ id: string }>;
}

export default function PublicProfilePage({ params }: PublicProfilePageProps) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserLearningStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadPublicProfile() {
      setLoading(true);
      setError(null);
      try {
        const data = await userService.getPublicProfile(userId);
        if (!isMounted) return;
        setProfile(data);

        // Nạp thêm thông tin thống kê học tập nếu có
        try {
          const statsData = await userService.getLearningStats(userId);
          if (isMounted) setStats(statsData);
        } catch {
          // Thống kê là tùy chọn cho profile công khai
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        console.warn("Could not load public profile:", err);
        setError("Không tìm thấy thông tin người dùng hoặc tài khoản không tồn tại.");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (userId) {
      loadPublicProfile();
    }

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const isOwnProfile = currentUser?.uid === userId;
  const { avatarUrl, avatarBg } = parseAvatarInfo(profile?.photoURL);
  const roleLabel = profile?.role === "admin" ? "Quản trị viên" : "Học viên";

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between text-[#1E293B]">
      <div>
        <Navbar />

        {/* HERO / BANNER SECTION */}
        <section className="bg-[#0B2F64] text-white pt-7 pb-10 border-b border-[#071F43] relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-24 -mt-24 w-80 h-80 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute bottom-0 left-12 -mb-16 w-48 h-48 rounded-full bg-[#FFB800]/10 pointer-events-none" />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Breadcrumbs */}
            <nav className="flex items-center gap-2 text-xs text-white/70 font-semibold mb-5" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
              <ChevronRight size={14} className="text-white/40" />
              <Link href="/community" className="hover:text-white transition-colors">Cộng đồng</Link>
              <ChevronRight size={14} className="text-white/40" />
              <span className="text-[#FFB800] font-bold">
                {profile ? `@${profile.username || "user"}` : "Hồ sơ người dùng"}
              </span>
            </nav>

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center text-white/70 space-y-3">
                <Loader2 size={32} className="animate-spin text-[#FFB800]" />
                <p className="text-sm font-medium">Đang tải hồ sơ người dùng...</p>
              </div>
            ) : error || !profile ? (
              <div className="py-12 bg-white/10 rounded-2xl p-6 sm:p-8 text-center border border-white/15">
                <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center mx-auto mb-3">
                  <AlertCircle size={24} />
                </div>
                <h2 className="text-lg font-bold text-white mb-1">
                  {error || "Không tìm thấy người dùng"}
                </h2>
                <p className="text-xs text-white/70 max-w-md mx-auto mb-5">
                  Tài khoản này có thể đã bị xóa hoặc đường dẫn không hợp lệ. Vui lòng thử tìm kiếm lại trên Cộng đồng học tập.
                </p>
                <Link
                  href="/community"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] text-xs font-bold transition-all shadow-md"
                >
                  <ArrowLeft size={14} />
                  <span>Quay lại Cộng đồng</span>
                </Link>
              </div>
            ) : (
              /* USER PROFILE HEADER CARD */
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 bg-white/10 backdrop-blur-md rounded-2xl p-6 sm:p-7 border border-white/15 shadow-[0_4px_20px_rgba(11,47,100,0.15)]">
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-end justify-center shadow-md ring-4 ring-[#FFB800] overflow-hidden"
                    style={{ backgroundColor: avatarBg || "#FEF3C7" }}
                  >
                    {avatarUrl ? (
                      <Image
                        src={avatarUrl}
                        alt={profile.displayName || "Avatar"}
                        width={112}
                        height={112}
                        priority
                        unoptimized={Boolean(
                          avatarUrl.startsWith("blob:") ||
                          avatarUrl.startsWith("data:") ||
                          avatarUrl.startsWith("http")
                        )}
                        className="w-full h-full object-contain object-bottom pointer-events-none"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#0B2F64] text-white font-black text-2xl">
                        {(profile.displayName || profile.username || "U").charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0B2F64]" title="Trực tuyến" />
                </div>

                {/* Profile Meta */}
                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      {profile.fullName || profile.displayName || profile.username}
                    </h1>
                    {profile.nickname && profile.nickname !== profile.fullName && (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/20 text-[#FFB800] border border-white/10">
                        {profile.nickname}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/30">
                      <ShieldCheck size={12} />
                      <span>{roleLabel}</span>
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-white/80 font-mono">
                    @{profile.username || "user"}
                  </p>

                  {profile.bio && (
                    <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-2xl pt-1">
                      {profile.bio}
                    </p>
                  )}

                  {/* Actions Bar */}
                  <div className="pt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    {isOwnProfile ? (
                      <Link
                        href="/profile"
                        className="px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all border border-white/25"
                      >
                        Chỉnh sửa hồ sơ của bạn
                      </Link>
                    ) : (
                      <>
                        <Link
                          href={`/community?chat=${profile.uid}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] text-xs font-bold transition-all shadow-xs active:scale-95"
                        >
                          <MessageSquare size={14} />
                          <span>Gửi tin nhắn</span>
                        </Link>
                        <Link
                          href="/community"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all border border-white/25 active:scale-95"
                        >
                          <UserPlus size={14} />
                          <span>Kết bạn</span>
                        </Link>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-all border border-white/15 cursor-pointer"
                      title="Sao chép liên kết hồ sơ"
                    >
                      <Share2 size={13} />
                      <span>{copied ? "Đã sao chép!" : "Chia sẻ"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* DETAIL CONTENT: STATS & OVERVIEW */}
        {profile && !loading && (
          <section className="py-10 bg-[#F8FAFC]">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              {/* STATS OVERVIEW CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Đề thi hoàn thành</span>
                    <FileCheck size={18} className="text-[#0B2F64]" />
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#0B2F64]">
                      {stats ? stats.completedExamsCount : "--"}
                    </span>
                    <span className="text-xs font-medium text-slate-500">bài thi</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Câu hỏi & Từ vựng</span>
                    <BookOpen size={18} className="text-[#0084FF]" />
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#0B2F64]">
                      {stats ? stats.totalQuestionsStudied : "--"}
                    </span>
                    <span className="text-xs font-medium text-slate-500">câu & từ</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Độ chính xác TB</span>
                    <Target size={18} className="text-emerald-600" />
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-slate-900">
                      {stats ? stats.averageAccuracy : "--"}
                    </span>
                    <span className="text-lg font-bold text-slate-500">%</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Học phần chia sẻ</span>
                    <Folder size={18} className="text-purple-600" />
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#0B2F64]">
                      {stats ? stats.totalModulesCount : "--"}
                    </span>
                    <span className="text-xs font-medium text-slate-500">học phần</span>
                  </div>
                </div>
              </div>

              {/* BIO & COMMUNITY ACTIONS CARD */}
              <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  Thông tin học tập công khai
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {profile.bio || "Học viên chưa cập nhật lời giới thiệu chi tiết. Hãy cùng kết bạn và chia sẻ kinh nghiệm ôn thi TOEIC nhé!"}
                </p>

                <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-100">
                  <span>Mã học viên: <strong className="font-mono text-slate-600">{profile.uid}</strong></span>
                  <Link
                    href="/community"
                    className="text-[#0B2F64] hover:underline font-semibold flex items-center gap-1"
                  >
                    <span>Xem thêm thành viên trong Cộng đồng</span>
                    <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
}
