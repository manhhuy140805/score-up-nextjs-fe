"use client";

import React from "react";
import Link from "next/link";
import { Folder, Sparkles, Clock, ArrowRight, Target } from "lucide-react";

export function ProfileSidebar() {
  return (
    <div className="space-y-6">
      {/* Thẻ Khu vực cá nhân */}
      <div className="bg-white rounded-2xl p-6 border border-[#0B2F64]/8 shadow-[0_4px_20px_rgba(11,47,100,0.06)] space-y-4">
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#0B2F64]">
          Khu vực cá nhân
        </h3>

        <div className="space-y-2.5">
          <Link
            href="/my-space"
            className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-[#FFF8E6] transition-all group border border-slate-200/60 hover:border-[#FFB800]/50"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#0B2F64] flex items-center justify-center group-hover:bg-[#FFB800] transition-colors">
                <Folder size={16} />
              </div>
              <span className="text-xs font-bold text-[#1E293B] group-hover:text-[#0B2F64]">
                Bộ sưu tập học phần
              </span>
            </div>
            <ArrowRight size={14} className="text-[#64748B] group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/settings"
            className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 transition-all group border border-slate-200/60"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-200 text-[#0B2F64] flex items-center justify-center group-hover:bg-slate-300 transition-colors">
                <Sparkles size={16} />
              </div>
              <span className="text-xs font-bold text-[#1E293B] group-hover:text-[#0B2F64]">
                Cài đặt ôn tập
              </span>
            </div>
            <ArrowRight size={14} className="text-[#64748B] group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/notifications"
            className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 transition-all group border border-slate-200/60"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                <Clock size={16} />
              </div>
              <span className="text-xs font-bold text-[#1E293B] group-hover:text-[#0B2F64]">
                Thông báo hệ thống
              </span>
            </div>
            <ArrowRight size={14} className="text-[#64748B] group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>

      {/* Thẻ Bí quyết ôn luyện TOEIC (Deep Navy Card) */}
      <div className="bg-[#0B2F64] text-white rounded-2xl p-6 border border-[#071F43] shadow-[0_4px_20px_rgba(11,47,100,0.12)] relative overflow-hidden">
        <div className="relative z-10 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-[#FFB800]">
            <Target size={20} />
          </div>
          <h4 className="font-extrabold text-sm uppercase tracking-wide text-white">
            Bí quyết ôn luyện TOEIC
          </h4>
          <p className="text-xs text-white/80 leading-relaxed font-normal">
            Học từ vựng đều đặn 15 phút mỗi ngày cùng chế độ flashcard trắc nghiệm sẽ giúp bạn nâng từ 100 - 150 điểm chỉ trong 4 tuần!
          </p>
          <Link
            href="/?category=vocabulary"
            className="inline-flex items-center gap-2 pt-2 text-xs font-bold text-[#FFB800] hover:underline"
          >
            <span>Luyện từ vựng ngay</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
