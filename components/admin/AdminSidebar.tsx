"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Layers,
  FileText,
  BookOpen,
  Library,
  Users,
  Trophy,
  X,
  LogOut,
  ArrowLeft,
} from "lucide-react";

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab?: string;
  onSelectTab?: (tabKey: string) => void;
  counts?: {
    tests?: number;
    vocabulary?: number;
    users?: number;
    results?: number;
    categories?: number;
  };
}

export default function AdminSidebar({
  isOpen,
  onClose,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const displayName =
    user?.displayName ||
    (user?.email ? user.email.replace("@toeic.local", "") : "Admin");

  const menuItems = [
    {
      href: "/admin",
      label: "Tổng quan",
      icon: <LayoutDashboard size={17} strokeWidth={1.75} />,
    },
    {
      href: "/admin/categories",
      label: "Danh mục",
      icon: <Layers size={17} strokeWidth={1.75} />,
    },
    {
      href: "/admin/tests",
      label: "Đề thi",
      icon: <FileText size={17} strokeWidth={1.75} />,
    },
    {
      href: "/admin/vocabulary",
      label: "Từ vựng",
      icon: <BookOpen size={17} strokeWidth={1.75} />,
    },
    {
      href: "/admin/modules",
      label: "Học phần",
      icon: <Library size={17} strokeWidth={1.75} />,
    },
    {
      href: "/admin/users",
      label: "Người dùng",
      icon: <Users size={17} strokeWidth={1.75} />,
    },
    {
      href: "/admin/results",
      label: "Khảo thí",
      icon: <Trophy size={17} strokeWidth={1.75} />,
    },
  ];

  const isItemActive = (href: string) => {
    if (!pathname) return false;
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname.startsWith(href);
  };

  const handleNavClick = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <>
      {/* MOBILE BACKDROP */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      {/* COMPACT ADMIN SIDEBAR */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-60 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-200 ease-in-out shadow-xs lg:shadow-none lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* TOP BRAND HEADER & NAV */}
        <div className="flex flex-col flex-1 min-h-0">
          {/* BRAND LOGO HEADER */}
          <div className="h-16 px-4 border-b border-blue-900/50 flex items-center justify-between bg-[#0B2F64] text-white shrink-0">
            <div className="flex items-center gap-2">
              <Link href="/" className="flex items-center">
                <Image
                  src="/logo-new.png"
                  alt="ScoreUp Logo"
                  width={105}
                  height={32}
                  className="h-7 w-auto object-contain"
                  priority
                />
              </Link>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Đóng menu"
            >
              <X size={17} strokeWidth={1.75} />
            </button>
          </div>

          {/* NAV MENU */}
          <div className="flex-1 overflow-y-auto px-2.5 py-3">
            <div className="px-2.5 pb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Quản trị
            </div>

            <nav className="space-y-0.5">
              {menuItems.map((item) => {
                const isActive = isItemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={handleNavClick}
                    className={`group w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm transition-colors cursor-pointer text-left ${
                      isActive
                        ? "bg-blue-50/90 text-[#0B2F64] font-semibold border border-blue-100/80"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium border border-transparent"
                    }`}
                  >
                    <span
                      className={`shrink-0 transition-colors ${
                        isActive
                          ? "text-[#0B2F64]"
                          : "text-slate-400 group-hover:text-slate-600"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* BOTTOM USER & PORTAL SWITCH */}
        <div className="p-2.5 border-t border-slate-200/80 bg-slate-50/60 space-y-2 shrink-0">
          {/* USER INFO CARD */}
          <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200/80">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-md bg-slate-100 text-[#0B2F64] font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                {displayName[0]?.toUpperCase() || "A"}
              </span>
              <div className="min-w-0">
                <div
                  className="font-semibold text-xs text-slate-800 truncate"
                  title={displayName}
                >
                  {displayName}
                </div>
                <div className="text-[10px] text-slate-500 font-normal flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Quản trị viên</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              title="Đăng xuất"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Đăng xuất"
            >
              <LogOut size={15} strokeWidth={1.75} />
            </button>
          </div>

          {/* BACK TO LEARNER PORTAL */}
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-medium border border-slate-200 transition-colors"
          >
            <ArrowLeft size={13} strokeWidth={1.75} className="text-slate-400" />
            <span>Về trang học viên</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
