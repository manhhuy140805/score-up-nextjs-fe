"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useNotificationSocket } from "@/hooks/useNotificationSocket";
import { SearchWithSuggestions } from "./SearchWithSuggestions";
import {
  BookOpen,
  Sparkles,
  Folder,
  MessageSquare,
  Zap,
  Menu,
  X,
  LogOut,
  ChevronDown,
  ChevronRight,
  User,
  Settings,
  Bell,
  Users,
  GraduationCap,
  ShieldCheck
} from "lucide-react";

/**
 * Rút gọn tên hiển thị trên thanh điều hướng nếu tên quá dài:
 * - Tên ngắn (<= 10 ký tự): Giữ nguyên.
 * - Tên dài (> 10 ký tự): Lấy 2 từ cuối (nếu <= 11 ký tự), hoặc chỉ lấy 1 từ cuối cùng.
 */
function formatShortDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Học viên";
  if (trimmed.length <= 10) return trimmed;

  const words = trimmed.split(/\s+/);
  if (words.length === 1) {
    return trimmed;
  }

  const lastTwo = words.slice(-2).join(" ");
  if (lastTwo.length <= 11) {
    return lastTwo;
  }

  return words[words.length - 1];
}

export default function Navbar() {
  const { user, profile, logout, loading, isAdmin } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { unreadCount, latestNotification, clearLatestNotification } = useNotificationSocket(!!user);

  // Tự động đóng toast thông báo sau 5 giây
  useEffect(() => {
    if (!latestNotification) return;
    const timer = setTimeout(() => {
      clearLatestNotification();
    }, 5000);
    return () => clearTimeout(timer);
  }, [latestNotification, clearLatestNotification]);


  // Handle click outside to close user submenu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isUserMenuOpen]);

  // Handle Escape key to close user submenu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isUserMenuOpen]);

  const isAuthRoute = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password";
  const loginHref = !isAuthRoute && pathname && pathname !== "/"
    ? `/login?redirect=${encodeURIComponent(pathname)}`
    : "/login";

  // Xử lý thông tin người dùng nhất quán, tránh trùng lặp hiển thị giữa nickname, fullName và username
  const cleanUsername = (
    profile?.username ||
    (user?.email ? user.email.replace("@toeic.local", "") : "")
  ).trim();

  const rawFullName = (profile?.fullName || user?.displayName || "").trim();
  const rawNickname = (profile?.nickname || "").trim();

  // Tên hiển thị chính: Ưu tiên Nickname nếu có đặt, kế đến là Họ tên đầy đủ (nếu khác username), hoặc fallback
  const primaryDisplayName =
    rawNickname ||
    (rawFullName && rawFullName.toLowerCase() !== cleanUsername.toLowerCase() ? rawFullName : "") ||
    rawFullName ||
    cleanUsername ||
    "Học viên";

  // Họ tên phụ: Chỉ hiển thị khi có họ tên đầy đủ, và họ tên này khác với Tên chính hiển thị và khác username
  const secondaryFullName =
    rawFullName &&
    rawFullName.toLowerCase() !== primaryDisplayName.toLowerCase() &&
    rawFullName.toLowerCase() !== cleanUsername.toLowerCase()
      ? rawFullName
      : null;

  // Tên rút gọn cho nút Trigger trên Navbar
  const shortDisplayName = formatShortDisplayName(primaryDisplayName);

  const roleLabel = isAdmin ? "Admin" : "Học viên";
  const userAvatarUrl = user?.photoURL ? user.photoURL.split("?")[0] : null;
  const userAvatarBg = user?.photoURL
    ? new URLSearchParams(user.photoURL.split("?")[1] || "").get("bg") || "#FEF3C7"
    : "#FEF3C7";

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-[var(--color-primary)] text-white shadow-md transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* BRAND LOGO */}
            <Link href="/" className="flex items-center group shrink-0">
              <Image
                src="/logo-new.png"
                alt="ScoreUp TOEIC"
                width={140}
                height={42}
                priority
                className="h-9 sm:h-10 w-auto object-contain group-hover:scale-105 transition-transform"
              />
            </Link>

            {/* GLOBAL SEARCH WITH CLASSIFIED SUGGESTIONS (FE-59) */}
            <div className="hidden md:flex flex-1 max-w-xs lg:max-w-sm mx-4">
              <SearchWithSuggestions
                searchQuery=""
                onSearchChange={(q) => {
                  if (q.trim()) router.push(`/?search=${encodeURIComponent(q.trim())}`);
                }}
                placeholder="Tìm đề thi, học phần, thư mục..."
                showPills={false}
                inputClassName="!py-1.5 !text-xs !bg-white/10 !text-white !placeholder-white/60 !border-white/20 focus:!bg-white focus:!text-slate-900 focus:!placeholder-slate-400 focus:!border-white"
                enableClassifiedSuggestions={true}
              />
            </div>

            {/* RIGHT SECTION: NAV LINKS + USER ACTIONS */}
            <div className="flex items-center gap-4 sm:gap-6 lg:gap-8">
              {/* DESKTOP NAV LINKS: THƯ VIỆN ĐỀ THI, TỪ VỰNG, CÁ NHÂN */}
              <ul className="hidden lg:flex items-center gap-7 list-none m-0 p-0">
              <li>
                <Link
                  href="/"
                  className={`relative py-2 text-sm font-bold tracking-wide transition-colors duration-200 hover:text-[var(--color-accent)] flex items-center gap-2 ${
                    pathname === "/" ? "text-white" : "text-white/80"
                  }`}
                >
                  <BookOpen size={16} />
                  <span>Thư viện đề thi</span>
                  {pathname === "/" && (
                    <span className="absolute bottom-0 left-0 w-full h-[3px] bg-[var(--color-accent)] rounded-full animate-fadeIn" />
                  )}
                </Link>
              </li>
              {/* Navigation link to Vocabulary */}
              <li>
                <Link
                  href="/vocabulary"
                  className={`relative py-2 text-sm font-bold tracking-wide transition-colors duration-200 hover:text-[var(--color-accent)] flex items-center gap-2 ${
                    pathname === "/vocabulary" ? "text-white" : "text-white/80"
                  }`}
                >
                  <Sparkles size={16} />
                  <span>Từ vựng</span>
                  {pathname === "/vocabulary" && (
                    <span className="absolute bottom-0 left-0 w-full h-[3px] bg-[var(--color-accent)] rounded-full animate-fadeIn" />
                  )}
                </Link>
              </li>
              <li>
                <Link
                  href="/community-tests"
                  className={`relative py-2 text-sm font-bold tracking-wide transition-colors duration-200 hover:text-[var(--color-accent)] flex items-center gap-2 ${
                    pathname === "/community-tests" ? "text-white" : "text-white/80"
                  }`}
                >
                  <Users size={16} />
                  <span>Cộng đồng</span>
                  {pathname === "/community-tests" && (
                    <span className="absolute bottom-0 left-0 w-full h-[3px] bg-[var(--color-accent)] rounded-full animate-fadeIn" />
                  )}
                </Link>
              </li>
              <li>
                <Link
                  href="/my-space"
                  className={`relative py-2 text-sm font-bold tracking-wide transition-colors duration-200 hover:text-[var(--color-accent)] flex items-center gap-2 ${
                    pathname === "/my-space" ? "text-white" : "text-white/80"
                  }`}
                >
                  <Folder size={16} />
                  <span>Cá nhân</span>
                  {pathname === "/my-space" && (
                    <span className="absolute bottom-0 left-0 w-full h-[3px] bg-[var(--color-accent)] rounded-full animate-fadeIn" />
                  )}
                </Link>
              </li>
            </ul>

            {/* DESKTOP USER SECTION & SUBMENU */}
            <div className="hidden lg:flex items-center">

              {loading ? (
                <div className="w-28 sm:w-36 h-10 rounded-full bg-white/10 animate-pulse shrink-0" />
              ) : user ? (
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <Link
                    href="/notifications"
                    className="relative p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                    title="Thông báo"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse shadow-xs">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </Link>

                  <Link
                    href="/community"
                    className="relative p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                    title="Tin nhắn & Trò chuyện"
                  >
                    <MessageSquare size={18} />
                  </Link>

                  <div className="relative shrink-0" ref={userMenuRef}>
                  {/* TRIGGER: AVATAR + NICKNAME */}
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className={`group h-10 pl-2 pr-3.5 rounded-full flex items-center gap-2.5 transition-all duration-200 border shrink-0 cursor-pointer select-none max-w-[190px] ${
                      isUserMenuOpen
                        ? "bg-white/20 border-white/35 shadow-xs ring-2 ring-white/10"
                        : "bg-white/10 hover:bg-white/15 border-white/15 hover:border-white/25"
                    }`}
                    aria-expanded={isUserMenuOpen}
                    aria-haspopup="true"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {userAvatarUrl ? (
                        <span
                          className="w-7 h-7 rounded-full flex items-end justify-center shadow-xs ring-1.5 ring-white/30 shrink-0 overflow-hidden"
                          style={{ backgroundColor: userAvatarBg }}
                        >
                          <Image
                            src={userAvatarUrl}
                            alt={primaryDisplayName}
                            width={28}
                            height={28}
                            className="w-full h-full object-contain object-bottom"
                          />
                        </span>
                      ) : (
                        <span className="w-7 h-7 rounded-full bg-[var(--color-accent)] text-[var(--color-primary)] font-black text-xs flex items-center justify-center shadow-xs ring-1.5 ring-white/30 shrink-0">
                          {primaryDisplayName[0]?.toUpperCase() || "U"}
                        </span>
                      )}
                      <span
                        className="truncate text-xs font-bold text-white tracking-tight text-left"
                        title={primaryDisplayName}
                      >
                        {shortDisplayName}
                      </span>
                    </div>
                    <ChevronDown
                      size={14}
                      className={`text-white/70 transition-transform duration-200 shrink-0 ml-0.5 group-hover:text-white ${
                        isUserMenuOpen ? "rotate-180 text-white" : ""
                      }`}
                    />
                  </button>

                  {/* SUBMENU DROPDOWN */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-full mt-2.5 w-76 sm:w-80 bg-white text-[var(--color-text-main)] rounded-2xl shadow-[0_12px_40px_-8px_rgba(11,47,100,0.14),0_4px_12px_rgba(0,0,0,0.04)] border border-slate-200/80 overflow-hidden z-50 animate-dropdown">
                      {/* Profile Card Header: Avatar, Tên chính, Role Badge, Username */}
                      <div className="p-4 bg-gradient-to-b from-slate-50/95 via-slate-50/70 to-white border-b border-slate-100 flex items-center gap-3.5">
                        {userAvatarUrl ? (
                          <span
                            className="w-12 h-12 rounded-full flex items-end justify-center shrink-0 shadow-xs ring-2 ring-white ring-offset-2 ring-offset-slate-100 overflow-hidden"
                            style={{ backgroundColor: userAvatarBg }}
                          >
                            <Image
                              src={userAvatarUrl}
                              alt={primaryDisplayName}
                              width={48}
                              height={48}
                              className="w-full h-full object-contain object-bottom"
                            />
                          </span>
                        ) : (
                          <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-black text-base flex items-center justify-center shrink-0 shadow-xs ring-2 ring-white ring-offset-2 ring-offset-slate-100">
                            {primaryDisplayName[0]?.toUpperCase() || "U"}
                          </span>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          {/* Hàng 1: Tên hiển thị chính + Role Badge */}
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-extrabold text-sm text-[var(--color-primary)] truncate" title={primaryDisplayName}>
                              {primaryDisplayName}
                            </p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 border inline-flex items-center gap-1 ${
                                isAdmin
                                  ? "bg-amber-50 text-amber-900 border-amber-200/80"
                                  : "bg-blue-50 text-blue-700 border-blue-200/80"
                              }`}
                            >
                              {isAdmin ? (
                                <ShieldCheck size={11} className="text-amber-600" />
                              ) : (
                                <GraduationCap size={11} className="text-blue-600" />
                              )}
                              <span>{roleLabel}</span>
                            </span>
                          </div>

                          {/* Hàng 2: Họ tên phụ (nếu có) hoặc @username */}
                          {secondaryFullName && (
                            <p className="text-xs text-slate-500 font-medium truncate" title={`Họ tên: ${secondaryFullName}`}>
                              {secondaryFullName}
                            </p>
                          )}
                          {cleanUsername && (
                            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono truncate">
                              <span className="text-slate-300">@</span>
                              <span className="truncate">{cleanUsername}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Submenu Links: Hồ sơ cá nhân, Tin nhắn & Bạn bè, Thông báo, Cài đặt, Admin */}
                      <div className="p-2 space-y-0.5">
                        <Link
                          href="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-slate-50 transition-all duration-150"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <User size={16} className="text-slate-400 group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
                            <span className="truncate">Hồ sơ cá nhân</span>
                          </div>
                          <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                        </Link>

                        <Link
                          href="/community"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-slate-50 transition-all duration-150"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MessageSquare size={16} className="text-slate-400 group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
                            <span className="truncate">Tin nhắn & Bạn bè</span>
                          </div>
                          <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                        </Link>

                        <Link
                          href="/notifications"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-slate-50 transition-all duration-150"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Bell size={16} className="text-slate-400 group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
                            <span className="truncate">Thông báo</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            {unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                                {unreadCount > 99 ? "99+" : unreadCount}
                              </span>
                            )}
                            <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </div>
                        </Link>

                        <Link
                          href="/settings"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-slate-50 transition-all duration-150"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Settings size={16} className="text-slate-400 group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
                            <span className="truncate">Cài đặt</span>
                          </div>
                          <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                        </Link>

                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--color-primary)] bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/50 transition-all duration-150 mt-1 mb-0.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Zap size={16} className="text-amber-500 fill-amber-500 shrink-0" />
                              <span className="truncate">Không gian Quản trị (Admin)</span>
                            </div>
                            <ChevronRight size={14} className="text-amber-500/70 group-hover:translate-x-0.5 transition-transform shrink-0 ml-2" />
                          </Link>
                        )}
                      </div>

                      {/* Logout Action */}
                      <div className="p-2 pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50/80 transition-all duration-150 text-left cursor-pointer group"
                        >
                          <LogOut size={16} className="text-rose-500 group-hover:text-rose-600 transition-colors shrink-0" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
                /* GUEST ACTIONS: 1 NÚT BẮT ĐẦU NGAY DUY NHẤT */
                <Link
                  href={loginHref}
                  className="px-5 h-9 rounded-full bg-[var(--color-accent)] hover:opacity-90 text-[var(--color-primary)] font-bold text-xs transition-all flex items-center justify-center shrink-0 shadow-xs hover:shadow-md cursor-pointer"
                >
                  <span>Bắt đầu ngay</span>
                </Link>
              )}
            </div>

              {/* MOBILE HAMBURGER BUTTON */}
              <div className="flex lg:hidden items-center">
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none"
                  aria-label="Menu"
                >
                  {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE DRAWER */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-[var(--color-primary-dark)] border-t border-white/10 px-4 pt-4 pb-6 space-y-3 animate-fadeIn">
            {/* Mobile Global Search (FE-59) */}
            <div className="pb-1">
              <SearchWithSuggestions
                searchQuery=""
                onSearchChange={(q) => {
                  if (q.trim()) {
                    setIsMobileMenuOpen(false);
                    router.push(`/?search=${encodeURIComponent(q.trim())}`);
                  }
                }}
                placeholder="Tìm đề thi, học phần, thư mục..."
                showPills={false}
                inputClassName="!py-2 !text-xs !bg-white/10 !text-white !placeholder-white/60 !border-white/20 focus:!bg-white focus:!text-slate-900"
                enableClassifiedSuggestions={true}
                onSelectItem={() => setIsMobileMenuOpen(false)}
              />
            </div>

            {/* Mobile Links */}
            <ul className="flex flex-col space-y-1 list-none p-0 m-0">
              <li>
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    pathname === "/"
                      ? "bg-white/15 text-[var(--color-accent)] font-bold"
                      : "text-white/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <BookOpen size={16} />
                    Thư viện đề thi
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/vocabulary"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    pathname === "/vocabulary"
                      ? "bg-white/15 text-[var(--color-accent)] font-bold"
                      : "text-white/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles size={16} />
                    Từ vựng
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/community-tests"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    pathname === "/community-tests"
                      ? "bg-white/15 text-[var(--color-accent)] font-bold"
                      : "text-white/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Users size={16} />
                    Cộng đồng
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/my-space"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    pathname === "/my-space"
                      ? "bg-white/15 text-[var(--color-accent)] font-bold"
                      : "text-white/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Folder size={16} />
                    Cá nhân
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/community"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    pathname === "/community"
                      ? "bg-white/15 text-[var(--color-accent)] font-bold"
                      : "text-white/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <MessageSquare size={16} />
                    Bạn bè & Trò chuyện
                  </span>
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link
                    href="/admin"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold text-[var(--color-accent)] bg-white/10 hover:bg-white/15 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Zap size={16} fill="currentColor" />
                      Không gian Quản trị (Admin)
                    </span>
                  </Link>
                </li>
              )}
            </ul>

            {/* Mobile Auth actions */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              {user ? (
                <div className="space-y-3 px-1">
                  <div className="flex items-center gap-3 p-3 bg-white/10 rounded-2xl border border-white/10">
                    {userAvatarUrl ? (
                      <span
                        className="w-11 h-11 rounded-full flex items-end justify-center shrink-0 overflow-hidden ring-2 ring-white/20"
                        style={{ backgroundColor: userAvatarBg }}
                      >
                        <Image
                          src={userAvatarUrl}
                          alt={primaryDisplayName}
                          width={44}
                          height={44}
                          className="w-full h-full object-contain object-bottom"
                        />
                      </span>
                    ) : (
                      <span className="w-11 h-11 rounded-full bg-[var(--color-accent)] text-[var(--color-primary)] font-black text-sm flex items-center justify-center shrink-0 ring-2 ring-white/20">
                        {primaryDisplayName[0]?.toUpperCase() || "U"}
                      </span>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-sm font-bold text-white truncate" title={primaryDisplayName}>
                          {primaryDisplayName}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 inline-flex items-center gap-1 ${
                            isAdmin ? "bg-amber-400 text-slate-900" : "bg-white/20 text-white"
                          }`}
                        >
                          {isAdmin ? <ShieldCheck size={10} /> : <GraduationCap size={10} />}
                          <span>{roleLabel}</span>
                        </span>
                      </div>
                      {secondaryFullName && (
                        <p className="text-xs text-white/70 truncate">
                          {secondaryFullName}
                        </p>
                      )}
                      {cleanUsername && (
                        <p className="text-[11px] text-white/60 font-mono truncate">
                          @{cleanUsername}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <User size={15} />
                        Hồ sơ cá nhân
                      </span>
                      <ChevronRight size={14} className="text-white/40" />
                    </Link>
                    <Link
                      href="/notifications"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bell size={15} />
                        Thông báo
                      </span>
                      <div className="flex items-center gap-1.5">
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                        <ChevronRight size={14} className="text-white/40" />
                      </div>
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Settings size={15} />
                        Cài đặt
                      </span>
                      <ChevronRight size={14} className="text-white/40" />
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => logout()}
                    className="w-full py-2.5 rounded-xl text-xs text-rose-200 hover:text-white bg-rose-500/20 hover:bg-rose-500/30 font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut size={15} /> Đăng xuất
                  </button>
                </div>
              ) : (
                <Link
                  href={loginHref}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full py-2.5 rounded-full bg-[var(--color-accent)] hover:opacity-90 text-[var(--color-primary)] font-bold text-sm text-center flex items-center justify-center transition-all shadow-xs"
                >
                  <span>Bắt đầu ngay</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* REALTIME TOAST NOTIFICATION POPUP */}
      {latestNotification && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-white rounded-2xl shadow-2xl border border-slate-200/80 p-4 flex items-start gap-3 animate-fadeIn">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 shrink-0 mt-0.5">
            <Bell size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <h4 className="text-xs font-bold text-slate-900 truncate">
                {latestNotification.title}
              </h4>
              <span className="text-[10px] text-slate-400 shrink-0">vừa xong</span>
            </div>
            <p className="text-xs text-slate-600 line-clamp-2 mt-1">
              {latestNotification.message}
            </p>
            {latestNotification.actionUrl && (
              <Link
                href={latestNotification.actionUrl}
                onClick={clearLatestNotification}
                className="inline-block mt-2 text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
              >
                {latestNotification.actionLabel || "Xem chi tiết →"}
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={clearLatestNotification}
            className="text-slate-400 hover:text-slate-600 p-1 shrink-0 -mr-1 -mt-1 cursor-pointer"
            title="Đóng thông báo"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
