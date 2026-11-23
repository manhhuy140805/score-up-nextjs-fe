"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  ExternalLink,
  Clock,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";
import { CategoryItem, ExamResultHistory, UserProfile, UserStudyModule } from "@/types";
import { AdminStats, AdminTab } from "../../types";
import UserActivityChart from "../UserActivityChart";

interface OverviewTabProps {
  stats?: AdminStats;
  categories?: CategoryItem[];
  modules?: UserStudyModule[];
  users?: UserProfile[];
  results?: ExamResultHistory[];
  setActiveTab: (tab: AdminTab) => void;
}

interface LeaderboardItem {
  userId: string;
  displayName: string;
  username: string;
  email?: string;
  photoURL?: string;
  usageCount: number;
  avgAccuracy: number;
}

type ResultWithMeta = ExamResultHistory & {
  userName?: string;
  userEmail?: string;
};

const getStudyModeLabel = (mode?: string): string => {
  switch (mode) {
    case "pos":
      return "Nhận biết loại từ";
    case "standard_mc":
      return "Trắc nghiệm Part 5";
    case "standard_mc_practice":
      return "Luyện tập có đáp án";
    case "flashcard":
      return "Flashcard từ vựng";
    case "dictation":
      return "Chép chính tả";
    case "meaning_mc_en_vi":
      return "Nghĩa EN → VI";
    case "meaning_mc_vi_en":
      return "Nghĩa VI → EN";
    case "meaning_essay":
      return "Tự luận gõ nghĩa";
    default:
      return mode || "Trắc nghiệm";
  }
};

export default function OverviewTab({
  stats,
  users = [],
  results = [],
  modules = [],
  setActiveTab,
}: OverviewTabProps) {
  const [activeTableTab, setActiveTableTab] = useState<"users" | "results">("users");

  const totalUsersCount = stats?.totalUsersCount ?? (users.length > 0 ? users.length : 0);
  const totalTestsCount = stats?.totalTestsCount || 0;
  const totalVocabCount = stats?.totalVocabCount || 0;
  const totalSubmissions = stats?.totalSubmissions ?? (results.length > 0 ? results.length : 0);
  const avgAccuracy = stats?.avgAccuracy ?? (results.length > 0 ? Math.round(results.reduce((acc, r) => acc + (r.accuracyPct || 0), 0) / results.length) : 0);
  const adminUsersCount = users.filter((u) => u.role === "admin").length;

  // Real Leaderboard: aggregate from actual submission results
  const leaderboard = useMemo<LeaderboardItem[]>(() => {
    const userStatsMap = new Map<string, { usageCount: number; totalAccuracy: number }>();

    results.forEach((r) => {
      const rMeta = r as ResultWithMeta;
      const uid = r.userId || rMeta.userEmail || rMeta.userName || "anonymous";
      const existing = userStatsMap.get(uid) || { usageCount: 0, totalAccuracy: 0 };
      existing.usageCount += 1;
      existing.totalAccuracy += (r.accuracyPct || 0);
      userStatsMap.set(uid, existing);
    });

    const items: LeaderboardItem[] = [];

    userStatsMap.forEach((userStat, uid) => {
      if (uid === "anonymous" && userStatsMap.size > 1) return;
      const matched = users.find(
        (u) => u.uid === uid || u.email === uid || u.username === uid
      );

      items.push({
        userId: uid,
        displayName: matched?.displayName || matched?.username || (uid.length > 14 ? `${uid.slice(0, 10)}...` : uid),
        username: matched?.username || (matched?.email ? matched.email.split("@")[0] : uid),
        email: matched?.email,
        photoURL: matched?.photoURL || matched?.avatarUrl,
        usageCount: userStat.usageCount,
        avgAccuracy: userStat.usageCount > 0 ? Math.round(userStat.totalAccuracy / userStat.usageCount) : 0,
      });
    });

    return items
      .sort((a, b) => b.usageCount - a.usageCount || b.avgAccuracy - a.avgAccuracy)
      .slice(0, 5);
  }, [results, users]);

  // Sort recent users by lastActive
  const recentUsers = useMemo(() => {
    return [...users]
      .sort((a, b) => {
        const timeA = a.lastActive ? new Date(a.lastActive).getTime() : 0;
        const timeB = b.lastActive ? new Date(b.lastActive).getTime() : 0;
        return timeB - timeA;
      })
      .slice(0, 8);
  }, [users]);

  // Sort recent submissions by date
  const recentSubmissions = useMemo(() => {
    return [...results]
      .sort((a, b) => {
        const timeA = a.completedAt || a.createdAt ? new Date(a.completedAt || a.createdAt || "").getTime() : 0;
        const timeB = b.completedAt || b.createdAt ? new Date(b.completedAt || b.createdAt || "").getTime() : 0;
        return timeB - timeA;
      })
      .slice(0, 8);
  }, [results]);

  return (
    <div className="space-y-6">
      {/* 1. SECTION HEADER: Title & Quick Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Tổng quan quản trị
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Chỉ số hoạt động, phân tích học tập và dữ liệu toàn hệ thống ScoreUp
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>
            Học viên: <strong className="text-slate-900 font-mono font-bold">{totalUsersCount}</strong>
          </span>
          <span className="text-slate-300">•</span>
          <span>
            Lượt nộp: <strong className="text-slate-900 font-mono font-bold">{totalSubmissions}</strong>
          </span>
          <span className="text-slate-300">•</span>
          <span>
            Chính xác TB: <strong className="text-slate-900 font-mono font-bold">{avgAccuracy}%</strong>
          </span>
        </div>
      </div>

      {/* 2. TOP KPI METRICS: Crisp Unified Metric Strip */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          {/* Metric 1: Users */}
          <div
            onClick={() => setActiveTab("users")}
            className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-medium text-slate-500">Học viên đăng ký</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {totalUsersCount}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              {adminUsersCount > 0 ? `${adminUsersCount} quản trị viên` : "Tài khoản học tập"}
            </span>
          </div>

          {/* Metric 2: Submissions */}
          <div
            onClick={() => setActiveTab("results")}
            className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-medium text-slate-500">Lượt nộp bài</span>
            <div className="text-2xl font-bold text-[#0B2F64] font-mono tracking-tight mt-1">
              {totalSubmissions}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              Chính xác TB: <strong className="text-slate-700 font-semibold">{avgAccuracy}%</strong>
            </span>
          </div>

          {/* Metric 3: Tests */}
          <div
            onClick={() => setActiveTab("tests")}
            className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-medium text-slate-500">Đề thi thực chiến</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {totalTestsCount}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              Kho đề thi thử TOEIC
            </span>
          </div>

          {/* Metric 4: Vocabulary */}
          <div
            onClick={() => setActiveTab("vocabulary")}
            className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-medium text-slate-500">Bộ từ vựng hệ thống</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {totalVocabCount}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              Bộ Flashcard chuyên đề
            </span>
          </div>
        </div>
      </div>

      {/* 3. ACTIVITY CHART & ACTIVE LEARNERS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Left 2/3: Activity Chart */}
        <div className="lg:col-span-2">
          <UserActivityChart users={users} modules={modules} results={results} />
        </div>

        {/* Right 1/3: Active Learners */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-sm text-slate-900 leading-tight">
                  Học viên tích cực
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Xếp hạng theo tần suất làm bài
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("results")}
                className="text-xs font-semibold text-[#0B2F64] hover:underline cursor-pointer"
              >
                Xem chi tiết
              </button>
            </div>

            {/* List */}
            {leaderboard.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Chưa có dữ liệu bài làm được ghi nhận.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {leaderboard.map((item, idx) => {
                  const rankNum = idx + 1;
                  const initial = (item.displayName || item.username || "U")[0]?.toUpperCase() || "U";

                  return (
                    <div
                      key={item.userId}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Numerical rank */}
                        <span className="font-mono font-medium text-xs text-slate-400 w-4 shrink-0 text-center">
                          {rankNum}
                        </span>

                        {/* Avatar */}
                        {item.photoURL ? (
                          <span className="w-7 h-7 rounded-full overflow-hidden border border-slate-200 shrink-0 bg-slate-100 flex items-center justify-center">
                            <Image
                              src={item.photoURL.split("?")[0]}
                              alt={item.displayName}
                              width={28}
                              height={28}
                              unoptimized
                              className="w-full h-full object-cover"
                            />
                          </span>
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center font-semibold text-[11px] shrink-0">
                            {initial}
                          </div>
                        )}

                        {/* User Details */}
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {item.displayName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate">
                            @{item.username}
                          </div>
                        </div>
                      </div>

                      {/* Usage Count & Accuracy */}
                      <div className="text-right shrink-0 font-mono">
                        <div className="font-semibold text-slate-900">
                          {item.usageCount} bài
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Đúng {item.avgAccuracy}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 mt-3 border-t border-slate-100 text-right">
            <span className="text-[11px] text-slate-400 font-mono">
              Đồng bộ thời gian thực
            </span>
          </div>
        </div>
      </div>

      {/* 4. RECENT ACTIVITY STREAM (RECENT USERS & RESULTS) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        {/* Toggle Bar */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setActiveTableTab("users")}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeTableTab === "users"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Học viên mới ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTableTab("results")}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeTableTab === "results"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Lượt nộp bài gần nhất ({results.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab(activeTableTab === "users" ? "users" : "results")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2F64] hover:underline transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>
              {activeTableTab === "users" ? "Quản lý người dùng" : "Bảng xếp hạng chi tiết"}
            </span>
            <ExternalLink size={13} />
          </button>
        </div>

        {/* Table 1: Recent Users */}
        {activeTableTab === "users" && (
          <div className="overflow-x-auto">
            {recentUsers.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Chưa có dữ liệu học viên trong hệ thống.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Học viên</th>
                    <th className="py-3 px-4">Tài khoản & Email</th>
                    <th className="py-3 px-4">Vai trò</th>
                    <th className="py-3 px-4 text-right">Hoạt động gần nhất</th>
                    <th className="py-3 px-4 text-right w-24">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentUsers.map((u) => {
                    const isAdminUser = u.role === "admin";
                    const isTeacherUser = u.role === "teacher";
                    const initial = (u.displayName || u.username || "U")[0]?.toUpperCase() || "U";
                    const lastActiveStr = u.lastActive
                      ? new Date(u.lastActive).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                      : "Mới tham gia";

                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            {u.photoURL || u.avatarUrl ? (
                              <span className="w-7 h-7 rounded-full overflow-hidden border border-slate-200 shrink-0 bg-slate-100 flex items-center justify-center">
                                <Image
                                  src={(u.photoURL || u.avatarUrl || "").split("?")[0]}
                                  alt={u.displayName || u.username}
                                  width={28}
                                  height={28}
                                  unoptimized
                                  className="w-full h-full object-cover"
                                />
                              </span>
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center font-semibold text-[11px] shrink-0">
                                {initial}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate">
                                {u.displayName || "Học viên"}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono truncate">
                                @{u.username}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                          {u.realEmail || u.email || "—"}
                        </td>

                        <td className="py-3 px-4">
                          {isAdminUser ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-md">
                              <ShieldCheck size={12} className="shrink-0" />
                              <span>Admin</span>
                            </span>
                          ) : isTeacherUser ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-700 bg-purple-50 border border-purple-200/80 px-2 py-0.5 rounded-md">
                              <GraduationCap size={12} className="shrink-0" />
                              <span>Giáo viên</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md">
                              Học viên
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right font-mono text-slate-500 text-[11px]">
                          {lastActiveStr}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setActiveTab("users")}
                            className="text-xs font-semibold text-[#0B2F64] hover:underline cursor-pointer"
                          >
                            Hồ sơ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Table 2: Recent Submissions */}
        {activeTableTab === "results" && (
          <div className="overflow-x-auto">
            {recentSubmissions.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Chưa có lượt nộp bài hoặc kết quả luyện thi nào.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Đề thi</th>
                    <th className="py-3 px-4">Học viên</th>
                    <th className="py-3 px-4">Chế độ</th>
                    <th className="py-3 px-4 text-right">Điểm số & Độ chính xác</th>
                    <th className="py-3 px-4 text-right">Thời gian hoàn thành</th>
                    <th className="py-3 px-4 text-right w-24">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentSubmissions.map((r, i) => {
                    const dateStr = r.completedAt || r.createdAt
                      ? new Date(r.completedAt || r.createdAt || "").toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                      : "Vừa xong";

                    const isHigh = (r.accuracyPct ?? 0) >= 80;
                    const isMedium = (r.accuracyPct ?? 0) >= 60 && (r.accuracyPct ?? 0) < 80;

                    const rMeta = r as ResultWithMeta;

                    return (
                      <tr key={r.id || i} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900 truncate max-w-xs" title={r.testTitle}>
                          {r.testTitle}
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          {rMeta.userName || rMeta.userEmail || "Ẩn danh"}
                        </td>

                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {getStudyModeLabel(r.studyMode)}
                        </td>

                        <td className="py-3 px-4 text-right font-mono">
                          <span className="font-semibold text-slate-800">
                            {r.score}/{r.totalQuestions}
                          </span>{" "}
                          <span
                            className={`ml-1 text-[11px] font-semibold ${
                              isHigh
                                ? "text-emerald-700"
                                : isMedium
                                ? "text-amber-700"
                                : "text-slate-500"
                            }`}
                          >
                            ({r.accuracyPct}%)
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right text-slate-500 font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1 justify-end">
                            <Clock size={11} className="text-slate-400" />
                            <span>{dateStr}</span>
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setActiveTab("results")}
                            className="text-xs font-semibold text-[#0B2F64] hover:underline cursor-pointer"
                          >
                            Xem bài
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
