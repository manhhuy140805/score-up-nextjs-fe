"use client";

import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/features/profile/hooks/useProfile";
import {
  ProfileHero,
  ProfileTabNav,
  ProfileStatsTab,
  ProfileHistoryTab,
  ProfileAccountTab,
  ProfileAvatarTab,
  ProfileSidebar
} from "@/features/profile/components";
import { CheckCircle2, AlertCircle, Lock } from "lucide-react";

export default function ProfilePage() {
  const { user, profile, isAdmin, updateUserProfile } = useAuth();
  const { state, actions } = useProfile({ user, profile, isAdmin, updateUserProfile });

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#0B2F64]/10 text-[#0B2F64] flex items-center justify-center mb-4">
            <Lock size={28} />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0B2F64] mb-2">Hồ sơ cá nhân</h1>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            Vui lòng đăng nhập để theo dõi lộ trình ôn luyện, xem thống kê kết quả làm bài và tùy chỉnh hồ sơ học viên.
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/login?redirect=/profile"
              className="px-8 py-3 rounded-full bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] font-black text-sm transition-all shadow-md cursor-pointer"
            >
              Đăng nhập ngay
            </Link>
            <Link
              href="/register?redirect=/profile"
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
      <div>
        <Navbar />
        <ProfileHero state={state} isAdmin={isAdmin} actions={actions} />

        <section className="bg-[#F8FAFC] py-10 min-h-[550px]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            {state.successMsg && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 animate-fadeIn">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <p className="text-sm font-bold">{state.successMsg}</p>
              </div>
            )}
            {state.errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 animate-fadeIn">
                <AlertCircle size={18} className="text-rose-600 shrink-0" />
                <p className="text-sm font-bold">{state.errorMsg}</p>
              </div>
            )}

            <ProfileTabNav activeTab={state.activeTab} onTabChange={actions.setActiveTab} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8">
                {state.activeTab === "stats" && (
                  <ProfileStatsTab
                    stats={state.stats}
                    loadingStats={state.loadingStats}
                    onNavigateTab={actions.setActiveTab}
                  />
                )}
                {state.activeTab === "history" && (
                  <ProfileHistoryTab
                    userId={user?.uid}
                    initialResults={state.stats.recentResults}
                    loading={state.loadingStats}
                  />
                )}
                {state.activeTab === "account" && (
                  <ProfileAccountTab state={state} actions={actions} />
                )}
                {state.activeTab === "avatar" && (
                  <ProfileAvatarTab state={state} actions={actions} />
                )}
              </div>

              <aside className="lg:col-span-4">
                <ProfileSidebar />
              </aside>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
