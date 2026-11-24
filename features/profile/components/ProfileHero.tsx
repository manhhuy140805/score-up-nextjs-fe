"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Camera } from "lucide-react";
import { ProfileState, ProfileActions } from "../types";

interface ProfileHeroProps {
  state: ProfileState;
  isAdmin: boolean;
  actions?: ProfileActions;
}

export function ProfileHero({ state, isAdmin, actions }: ProfileHeroProps) {
  const {
    fullNameInput,
    nicknameInput,
    cleanUsername,
    roleLabel,
    currentPhotoUrl,
    currentPhotoBg,
    stats,
    loadingStats,
    targetScore
  } = state;

  return (
    <section className="bg-[#0B2F64] text-white pt-7 pb-9 border-b border-[#071F43] relative overflow-hidden">
      {/* Subtle decorative circles */}
      <div className="absolute top-0 right-0 -mr-24 -mt-24 w-80 h-80 rounded-full bg-white/5 pointer-events-none" />
      <div className="absolute bottom-0 left-12 -mb-16 w-48 h-48 rounded-full bg-[#FFB800]/10 pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-white/70 font-semibold mb-5" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
          <ChevronRight size={14} className="text-white/40" />
          <span className="text-[#FFB800] font-bold">Hồ sơ cá nhân</span>
        </nav>

        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 bg-white/10 backdrop-blur-md rounded-2xl p-6 sm:p-7 border border-white/15 shadow-[0_4px_20px_rgba(11,47,100,0.15)]">
          {/* Avatar Container */}
          <div className="relative group shrink-0">
            <div
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-end justify-center shadow-md ring-4 ring-[#FFB800] overflow-hidden"
              style={{ backgroundColor: currentPhotoBg || "#FEF3C7" }}
            >
              {currentPhotoUrl ? (
                <Image
                  src={currentPhotoUrl}
                  alt={nicknameInput || "Avatar"}
                  width={112}
                  height={112}
                  priority
                  unoptimized={Boolean(
                    currentPhotoUrl.startsWith("blob:") ||
                    currentPhotoUrl.startsWith("data:") ||
                    currentPhotoUrl.startsWith("http")
                  )}
                  className="w-full h-full object-contain object-bottom"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-black text-3xl text-[#0B2F64] bg-[#FFB800]">
                  {(nicknameInput[0] || fullNameInput[0] || "U").toUpperCase()}
                </div>
              )}
            </div>
            {actions && (
              <button
                type="button"
                onClick={() => actions.setActiveTab("avatar")}
                className="absolute inset-0 rounded-full bg-slate-900/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity cursor-pointer text-[10px] font-bold gap-1"
                title="Thay đổi ảnh đại diện"
              >
                <Camera size={18} />
                <span>Đổi ảnh</span>
              </button>
            )}
            <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#0B2F64] shadow-xs" title="Đang trực tuyến" />
          </div>

          {/* User Bio Details */}
          <div className="flex-1 text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mb-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                {fullNameInput || "Học viên TOEIC"}
              </h1>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs border ${
                  isAdmin
                    ? "bg-[#FFB800] text-[#0B2F64] border-[#FFB800]"
                    : "bg-blue-500/20 text-blue-200 border-blue-400/30"
                }`}
              >
                <ShieldCheck size={13} />
                <span>{roleLabel}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-white/80 font-medium mb-4">
              <span className="text-[#FFB800] font-bold">
                Nickname: {nicknameInput || "Chưa đặt"}
              </span>
              {cleanUsername && (
                <>
                  <span className="text-white/30">•</span>
                  <span className="font-mono text-xs text-white/90">@{cleanUsername}</span>
                </>
              )}
            </div>

            {/* Quick Stats Grid: 3 Ô tóm tắt (Số đề đã làm, Độ chính xác TB, Mục tiêu TOEIC) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 pt-3 border-t border-white/10 max-w-xl">
              <div className="bg-white/10 rounded-2xl px-3.5 py-2.5 text-center sm:text-left">
                <p className="text-[11px] font-bold text-white/70 uppercase tracking-wider">Số đề đã làm</p>
                <p className="text-lg sm:text-xl font-extrabold text-[#FFB800]">
                  {loadingStats ? "..." : (
                    <>
                      <span className="font-numeric text-xl sm:text-2xl font-bold tracking-tight">{stats.completedExamsCount}</span>{" "}
                      <span className="text-xs font-semibold text-white/80">đề</span>
                    </>
                  )}
                </p>
              </div>
              <div className="bg-white/10 rounded-2xl px-3.5 py-2.5 text-center sm:text-left">
                <p className="text-[11px] font-bold text-white/70 uppercase tracking-wider">Độ chính xác TB</p>
                <p className="text-lg sm:text-xl font-extrabold text-emerald-400">
                  {loadingStats ? "..." : (
                    <>
                      <span className="font-numeric text-xl sm:text-2xl font-bold tracking-tight">{stats.averageAccuracy}</span>
                      <span className="text-xs font-semibold text-emerald-300 ml-0.5">%</span>
                    </>
                  )}
                </p>
              </div>
              <div className="bg-white/10 rounded-2xl px-3.5 py-2.5 text-center sm:text-left">
                <p className="text-[11px] font-bold text-white/70 uppercase tracking-wider">Mục tiêu TOEIC</p>
                <p className="text-lg sm:text-xl font-extrabold text-amber-300">
                  <span className="font-numeric text-xl sm:text-2xl font-bold tracking-tight">{targetScore}</span>
                  <span className="text-xs font-semibold ml-0.5">+</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
