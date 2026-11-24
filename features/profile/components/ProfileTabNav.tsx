"use client";

import React from "react";
import { BarChart3, User, Palette, History } from "lucide-react";
import { ProfileTab } from "../types";

interface ProfileTabNavProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
}

export function ProfileTabNav({ activeTab, onTabChange }: ProfileTabNavProps) {
  return (
    <div className="border-b border-slate-200/90 mb-8">
      <nav className="flex gap-4 sm:gap-8 overflow-x-auto no-scrollbar -mb-px" aria-label="Tabs">
        {/* Tab 1: Thống kê học tập */}
        <button
          type="button"
          onClick={() => onTabChange("stats")}
          className={`flex items-center gap-2 py-4 px-1 text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "stats"
              ? "border-[#FFB800] text-[#0B2F64]"
              : "border-transparent text-[#64748B] hover:text-[#0B2F64] hover:border-slate-300"
          }`}
        >
          <BarChart3
            size={18}
            className={activeTab === "stats" ? "text-[#0B2F64]" : "text-[#64748B]"}
          />
          <span>Thống kê học tập</span>
        </button>

        {/* Tab 2: Thông tin tài khoản */}
        <button
          type="button"
          onClick={() => onTabChange("account")}
          className={`flex items-center gap-2 py-4 px-1 text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "account"
              ? "border-[#FFB800] text-[#0B2F64]"
              : "border-transparent text-[#64748B] hover:text-[#0B2F64] hover:border-slate-300"
          }`}
        >
          <User
            size={18}
            className={activeTab === "account" ? "text-[#0B2F64]" : "text-[#64748B]"}
          />
          <span>Thông tin tài khoản</span>
        </button>

        {/* Tab 3: Tùy chỉnh Avatar */}
        <button
          type="button"
          onClick={() => onTabChange("avatar")}
          className={`flex items-center gap-2 py-4 px-1 text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "avatar"
              ? "border-[#FFB800] text-[#0B2F64]"
              : "border-transparent text-[#64748B] hover:text-[#0B2F64] hover:border-slate-300"
          }`}
        >
          <Palette
            size={18}
            className={activeTab === "avatar" ? "text-[#0B2F64]" : "text-[#64748B]"}
          />
          <span>Ảnh đại diện (Avatar)</span>
        </button>

        {/* Tab 4: Lịch sử thi (FE-31) */}
        <button
          type="button"
          onClick={() => onTabChange("history")}
          className={`flex items-center gap-2 py-4 px-1 text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "history"
              ? "border-[#FFB800] text-[#0B2F64]"
              : "border-transparent text-[#64748B] hover:text-[#0B2F64] hover:border-slate-300"
          }`}
        >
          <History
            size={18}
            className={activeTab === "history" ? "text-[#0B2F64]" : "text-[#64748B]"}
          />
          <span>Lịch sử thi</span>
        </button>
      </nav>
    </div>
  );
}
