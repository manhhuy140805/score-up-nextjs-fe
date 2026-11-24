"use client";

import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { ToeicAnalyticsSection } from "@/features/profile/components/ToeicAnalyticsSection";
import { ArrowLeft, BarChart3, Lock } from "lucide-react";

export default function ProfileStatsPage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#0B2F64]/10 text-[#0B2F64] flex items-center justify-center mb-4">
            <Lock size={28} />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0B2F64] mb-2">Thống kê điểm số</h1>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            Vui lòng đăng nhập để theo dõi biểu đồ tiến độ điểm số TOEIC và nhận diện các Part cần khắc phục.
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/login?redirect=/profile/stats"
              className="px-8 py-3 rounded-full bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] font-black text-sm transition-all shadow-md cursor-pointer"
            >
              Đăng nhập ngay
            </Link>
            <Link
              href="/register?redirect=/profile/stats"
              className="px-8 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B2F64] font-black text-sm transition-all shadow-sm cursor-pointer"
            >
              Đăng ký tài khoản
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0B2F64] text-xs font-bold transition-all shadow-xs"
          >
            <ArrowLeft size={14} />
            <span>Về hồ sơ cá nhân</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <BarChart3 size={13} className="text-[#0B2F64]" />
            <span>Báo cáo phân tích năng lực</span>
          </span>
        </div>

        {/* TOEIC Analytics & Score Trends Component */}
        <ToeicAnalyticsSection />
      </main>

      <Footer />
    </div>
  );
}
