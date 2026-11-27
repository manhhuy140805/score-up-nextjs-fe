"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ScoryAvatar } from "./ScoryAvatar";
import {
  X,
  Headphones,
  AlertCircle,
  MessageSquarePlus,
  Keyboard,
  ChevronRight,
  Flame,
  Trophy,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasToken } from "@/lib/auth-tokens";
import {
  ContactModal,
  ReportModal,
  FeedbackModal,
  ShortcutsModal,
  ScoryModalType,
} from "./ScoryActionModals";
import { LevelUpCelebrationModal } from "./LevelUpCelebrationModal";
import {
  MASCOT_STATS_DEFAULT_TTL_MS,
  applyMascotUpdateToStats,
  getLocalMascotStats,
  getMascotStats,
  normalizeMascotStats,
  subscribeMascotUpdates,
  MascotStatsResponse,
} from "@/services/mascot.service";
import { ScoryEmotion } from "../types";

const SCORY_GREETING_STORAGE_KEY = "scoreup_scory_greeting_dismissed";

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-otp",
  "/setup-profile",
];

export const ScoryCompanionWidget: React.FC = () => {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const userName = profile?.displayName || user?.displayName || "";

  // Câu chào mặc định tắt khi SSR, kiểm tra localStorage sau khi mount để tránh lỗi hydration
  const [isBubbleOpen, setIsBubbleOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ScoryModalType>(null);
  const [stats, setStats] = useState<MascotStatsResponse | null>(null);
  const [isLevelUpModalOpen, setIsLevelUpModalOpen] = useState(false);
  const [levelUpInfo, setLevelUpInfo] = useState<{
    newLevel: number;
    streak: number;
    xpGained?: number;
  }>({ newLevel: 1, streak: 1 });

  const containerRef = useRef<HTMLDivElement>(null);
  const prevLevelRef = useRef<number | null>(null);

  const userId = user?.uid || null;
  const isExcludedRoute =
    !pathname ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/exam") ||
    AUTH_ROUTES.some((route) => pathname.startsWith(route));

  // Nạp trạng thái linh vật (có TTL & in-flight dedupe) và lắng nghe cập nhật từ sự kiện XP
  useEffect(() => {
    if (isExcludedRoute) {
      return;
    }

    let isMounted = true;

    if (userId && hasToken()) {
      getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }).then((data) => {
        if (!isMounted) return;
        setStats(data);
        prevLevelRef.current = data.companionLevel;
      });
    } else {
      const localStats = getLocalMascotStats() || normalizeMascotStats();
      setStats(localStats);
      prevLevelRef.current = localStats.companionLevel;
    }

    const unsubscribe = subscribeMascotUpdates((updateData) => {
      if (!isMounted) return;

      if ("leveledUp" in updateData && updateData.leveledUp) {
        setLevelUpInfo((prev) => ({
          newLevel: updateData.companionLevel,
          streak: prev.streak,
          xpGained: updateData.addedXp,
        }));
        setIsLevelUpModalOpen(true);
      }

      setStats((prev) => applyMascotUpdateToStats(prev, updateData));
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [userId, isExcludedRoute]);

  // Chỉ hiển thị câu chào ở lần đầu vào trang, nếu người dùng đã tắt thì không hiển thị lại
  useEffect(() => {
    try {
      const isDismissed = localStorage.getItem(SCORY_GREETING_STORAGE_KEY);
      if (isDismissed !== "true") {
        setIsBubbleOpen(true);
      }
    } catch {
      setIsBubbleOpen(true);
    }
  }, []);

  // Xử lý đóng menu khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleDismissBubble = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setIsBubbleOpen(false);
    try {
      localStorage.setItem(SCORY_GREETING_STORAGE_KEY, "true");
    } catch {
      // Fallback an toàn nếu localStorage bị chặn
    }
  };

  const handleToggleMenu = () => {
    setIsMenuOpen((prev) => {
      const next = !prev;
      if (next && isBubbleOpen) {
        handleDismissBubble();
      }
      return next;
    });
  };

  const handleOpenAction = (modalType: ScoryModalType) => {
    setIsMenuOpen(false);
    setActiveModal(modalType);
  };

  const questionText = userName
    ? `${userName} ơi, bạn có cần giúp đỡ gì không?`
    : "Bạn có cần giúp đỡ gì không?";

  const menuItems = [
    {
      id: "contact" as const,
      label: "Liên hệ hỗ trợ",
      icon: Headphones,
    },
    {
      id: "report" as const,
      label: "Báo cáo sự cố đề thi",
      icon: AlertCircle,
    },
    {
      id: "feedback" as const,
      label: "Đóng góp ý kiến",
      icon: MessageSquarePlus,
    },
    {
      id: "shortcuts" as const,
      label: "Phím tắt & Hướng dẫn",
      icon: Keyboard,
    },
  ];

  // Không hiển thị trên trang làm bài thi, khu vực quản trị admin và các trang xác thực (login, register, forgot-password, verify-otp, setup-profile)
  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/exam") ||
    (pathname && AUTH_ROUTES.some((route) => pathname.startsWith(route)))
  ) {
    return null;
  }

  return (
    <>
      {/* 1. CỤM LINH VẬT & POPOVER HỖ TRỢ */}
      <div
        ref={containerRef}
        className="fixed bottom-6 right-6 z-40 flex flex-col items-end pointer-events-none select-none"
      >
        {/* A. BÓNG THOẠI HỎI THĂM (NỔI BẬT VỚI ACCENT GOLD & BRAND NAVY) */}
        {!isMenuOpen && isBubbleOpen && (
          <div
            onClick={handleToggleMenu}
            className="pointer-events-auto relative mb-2.5 mr-1 bg-white rounded-2xl shadow-xl shadow-[#0B2F64]/10 border border-slate-200/90 pl-3.5 pr-2 py-2.5 animate-in fade-in slide-in-from-bottom-2 duration-150 cursor-pointer group hover:border-[#0B2F64]/40 hover:shadow-2xl transition-all"
            title="Bấm để mở danh sách trợ giúp"
          >
            <div className="flex items-center gap-2.5">
              {/* Điểm nhấn Accent Gold sống động */}
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FFB800]"></span>
              </span>

              <span className="text-[13px] font-bold text-[#0B2F64] tracking-tight whitespace-nowrap group-hover:text-blue-700 transition-colors">
                {questionText}
              </span>

              <button
                type="button"
                onClick={handleDismissBubble}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors ml-1"
                aria-label="Đóng lời nhắc"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mũi tên trỏ vào Scory */}
            <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-white absolute right-9 -bottom-[7px] drop-shadow-[0_2px_2px_rgba(0,0,0,0.08)]" />
          </div>
        )}

        {/* B. MENU POPOVER BOLDER (ĐẬM CHẤT THƯƠNG HIỆU SCOREUP, GỌN GÀNG, SẮC NÉT) */}
        {isMenuOpen && (
          <div className="pointer-events-auto relative mb-2.5 mr-1 w-72 bg-white rounded-2xl shadow-2xl shadow-[#0B2F64]/20 border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ring-1 ring-[#0B2F64]/5">
            {/* Header ScoreUp Deep Navy quyền uy & chuyên nghiệp */}
            <div className="px-4 py-3 bg-[#0B2F64] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/logo.png"
                  alt="ScoreUp Logo"
                  width={20}
                  height={20}
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-xs font-bold tracking-wide">Trung tâm trợ giúp</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Đóng bảng hỗ trợ"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* THẺ GAMIFICATION (FE-56): Chuỗi ngày học Streak Flame & Level XP */}
            {stats && (
              <div className="p-3 bg-gradient-to-b from-slate-50 to-blue-50/40 border-b border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100/80 text-[var(--color-primary)] font-black text-[11px]">
                      <Trophy size={11} className="text-amber-500 fill-amber-400" />
                      <span>Cấp {stats.companionLevel}</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 capitalize">
                      {stats.companionMood === "happy"
                        ? "Vui vẻ"
                        : stats.companionMood === "excited"
                        ? "Hào hứng"
                        : stats.companionMood === "encouraging"
                        ? "Động viên"
                        : stats.companionMood === "thinking"
                        ? "Suy tư"
                        : "Thư giãn"}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-[11px] shadow-xs"
                    title={`Kỷ lục học tập: ${stats.maxStreak} ngày`}
                  >
                    <Flame size={12} className="fill-amber-200 text-amber-100 animate-pulse" />
                    <span>{stats.currentStreak} ngày</span>
                  </div>
                </div>

                {/* Thanh tiến trình XP */}
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                    <span className="flex items-center gap-1 text-slate-600">
                      <Zap size={10} className="text-amber-500 fill-amber-500" />
                      <span>Kinh nghiệm (XP)</span>
                    </span>
                    <span className="font-numeric font-extrabold text-[var(--color-primary)]">
                      {stats.currentXp} / {stats.nextLevelXp} XP
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            5,
                            Math.round(
                              (stats.currentXp / Math.max(1, stats.nextLevelXp)) * 100
                            )
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Link dẫn tới trang Studio Scory */}
                <Link
                  href="/mascot"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-between pt-1 text-[11px] font-extrabold text-[var(--color-primary)] hover:text-blue-700 transition-colors group"
                >
                  <span className="group-hover:underline">Phòng thí nghiệm Scory Studio</span>
                  <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            )}

            {/* Danh sách hành động với hiệu ứng tương tác cao cấp */}
            <div className="p-2 space-y-1">
              {menuItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenAction(item.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-all text-left group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#0B2F64] text-slate-600 group-hover:text-amber-300 transition-all duration-200 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105">
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-slate-700 group-hover:text-[#0B2F64] transition-colors flex-1">
                      {item.label}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0B2F64] group-hover:translate-x-0.5 transition-all" />
                  </button>
                );
              })}
            </div>

            {/* Mũi tên định vị trỏ xuống đầu Scory */}
            <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-white absolute right-9 -bottom-[7px] drop-shadow-[0_2px_2px_rgba(0,0,0,0.08)]" />
          </div>
        )}

        {/* C. LINH VẬT SCORY NỀN TRONG SUỐT */}
        <div className="pointer-events-auto relative">
          <button
            type="button"
            onClick={handleToggleMenu}
            className="p-0 bg-transparent border-none cursor-pointer focus:outline-none transition-transform duration-200 hover:scale-110 active:scale-95 relative"
            aria-label="Tương tác với Scory"
          >
            {/* Streak flame badge trên icon Scory (FE-56) */}
            {stats && stats.currentStreak > 0 && (
              <div
                className="absolute -top-1 -right-1 z-10 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black shadow-md border-2 border-white pointer-events-none"
                title={`Chuỗi học tập liên tục: ${stats.currentStreak} ngày`}
              >
                <Flame className="w-3 h-3 fill-amber-200 text-amber-100 animate-pulse" />
                <span>{stats.currentStreak}</span>
              </div>
            )}

            <div className="relative filter drop-shadow-[0_10px_20px_rgba(11,47,100,0.25)]">
              <ScoryAvatar
                size="md"
                emotion={
                  isMenuOpen
                    ? "waving"
                    : ((stats?.companionMood as ScoryEmotion) || "happy")
                }
                isFloating={true}
              />
            </div>
          </button>
        </div>
      </div>

      {/* 3. CÁC MODAL HỖ TRỢ & CHÚC MỪNG THĂNG CẤP */}
      <LevelUpCelebrationModal
        isOpen={isLevelUpModalOpen}
        onClose={() => setIsLevelUpModalOpen(false)}
        newLevel={levelUpInfo.newLevel}
        currentStreak={levelUpInfo.streak}
        xpGained={levelUpInfo.xpGained}
      />

      <ContactModal
        isOpen={activeModal === "contact"}
        onClose={() => setActiveModal(null)}
      />

      <ReportModal
        isOpen={activeModal === "report"}
        onClose={() => setActiveModal(null)}
      />

      <FeedbackModal
        isOpen={activeModal === "feedback"}
        onClose={() => setActiveModal(null)}
      />

      <ShortcutsModal
        isOpen={activeModal === "shortcuts"}
        onClose={() => setActiveModal(null)}
      />
    </>
  );
};
