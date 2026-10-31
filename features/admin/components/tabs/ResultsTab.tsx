"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  Search,
  X,
} from "lucide-react";
import { ExamResultHistory, UserProfile, ToeicTest } from "@/types";

interface ResultsTabProps {
  results?: ExamResultHistory[];
  users?: UserProfile[];
  tests?: ToeicTest[];
  resultSearch?: string;
  setResultSearch?: (v: string) => void;
  filteredResults?: ExamResultHistory[];
}

type ResultWithMeta = ExamResultHistory & {
  userName?: string;
  userEmail?: string;
};

interface StudentLeaderboardItem {
  key: string;
  userId: string;
  displayName: string;
  username: string;
  email: string;
  avatarUrl?: string;
  totalSubmissions: number;
  totalCorrect: number;
  totalQuestions: number;
  avgAccuracy: number;
  totalTimeSeconds: number;
  lastActive: string;
}

type SortCriteria = "tests_count" | "correct_answers" | "avg_accuracy" | "time_spent";
type TimeFilter = "all" | "30days" | "7days";

const formatDuration = (totalSeconds: number): string => {
  if (!totalSeconds || totalSeconds <= 0) return "0p";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}p` : `${hours}h`;
  }
  return `${minutes}p`;
};

const formatDate = (dateStr?: string): string => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export default function ResultsTab({
  results = [],
  users = [],
  tests = [],
}: ResultsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortCriteria>("tests_count");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  // 1. Lọc kết quả theo mốc thời gian (idempotent, không dùng Date.now() trong render)
  const timeFilteredResults = useMemo(() => {
    if (timeFilter === "all") return results;

    let maxTs = 0;
    for (const r of results) {
      const ts = new Date(r.completedAt || r.createdAt || 0).getTime();
      if (!isNaN(ts) && ts > maxTs) {
        maxTs = ts;
      }
    }
    const daysLimit = timeFilter === "7days" ? 7 : 30;
    const timeThreshold = maxTs - daysLimit * 24 * 60 * 60 * 1000;

    return results.filter((r) => {
      const dateStr = r.completedAt || r.createdAt;
      if (!dateStr) return true;
      const t = new Date(dateStr).getTime();
      return !isNaN(t) && t >= timeThreshold;
    });
  }, [results, timeFilter]);

  // 2. Tra cứu Profile học viên
  const userMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    users.forEach((u) => {
      map.set(u.uid, u);
      if (u.email) map.set(u.email.toLowerCase(), u);
      if (u.username) map.set(u.username.toLowerCase(), u);
    });
    return map;
  }, [users]);

  // 3. Tổng hợp bảng xếp hạng
  const leaderboardList = useMemo<StudentLeaderboardItem[]>(() => {
    const aggMap = new Map<
      string,
      {
        userId: string;
        userNameRaw: string;
        userEmailRaw: string;
        totalSubmissions: number;
        totalCorrect: number;
        totalQuestions: number;
        accuracySum: number;
        totalTimeSeconds: number;
        lastActive: string;
      }
    >();

    timeFilteredResults.forEach((r) => {
      const rMeta = r as ResultWithMeta;
      const rawUserName = rMeta.userName || "";
      const rawUserEmail = rMeta.userEmail || "";
      const uid = r.userId || rawUserEmail || rawUserName || "anonymous";

      if (!aggMap.has(uid)) {
        aggMap.set(uid, {
          userId: r.userId || "",
          userNameRaw: rawUserName,
          userEmailRaw: rawUserEmail,
          totalSubmissions: 0,
          totalCorrect: 0,
          totalQuestions: 0,
          accuracySum: 0,
          totalTimeSeconds: 0,
          lastActive: r.completedAt || r.createdAt || "",
        });
      }

      const item = aggMap.get(uid)!;
      item.totalSubmissions += 1;
      item.totalCorrect += r.score || 0;
      item.totalQuestions += r.totalQuestions || 0;
      item.accuracySum += r.accuracyPct ?? 0;
      item.totalTimeSeconds += r.timeSpentSeconds || 0;

      const curDate = new Date(item.lastActive).getTime();
      const newDate = new Date(r.completedAt || r.createdAt || "").getTime();
      if (!isNaN(newDate) && (isNaN(curDate) || newDate > curDate)) {
        item.lastActive = r.completedAt || r.createdAt || "";
      }
    });

    const list: StudentLeaderboardItem[] = [];

    aggMap.forEach((agg, key) => {
      const matchedProfile =
        userMap.get(agg.userId) ||
        (agg.userEmailRaw ? userMap.get(agg.userEmailRaw.toLowerCase()) : undefined) ||
        (agg.userNameRaw ? userMap.get(agg.userNameRaw.toLowerCase()) : undefined);

      const displayName =
        matchedProfile?.displayName ||
        matchedProfile?.fullName ||
        agg.userNameRaw ||
        "Học viên";

      const username =
        matchedProfile?.username ||
        (agg.userNameRaw ? agg.userNameRaw.toLowerCase().replace(/\s+/g, "") : "user");
      const email =
        matchedProfile?.realEmail ||
        matchedProfile?.email ||
        agg.userEmailRaw ||
        "";
      const avatarUrl = matchedProfile?.photoURL || matchedProfile?.avatarUrl;
      const avgAccuracy =
        agg.totalSubmissions > 0
          ? Math.round(agg.accuracySum / agg.totalSubmissions)
          : 0;

      list.push({
        key,
        userId: agg.userId,
        displayName,
        username,
        email,
        avatarUrl,
        totalSubmissions: agg.totalSubmissions,
        totalCorrect: agg.totalCorrect,
        totalQuestions: agg.totalQuestions,
        avgAccuracy,
        totalTimeSeconds: agg.totalTimeSeconds,
        lastActive: agg.lastActive,
      });
    });

    return list.sort((a, b) => {
      if (sortBy === "tests_count") {
        if (b.totalSubmissions !== a.totalSubmissions) {
          return b.totalSubmissions - a.totalSubmissions;
        }
        return b.avgAccuracy - a.avgAccuracy;
      }
      if (sortBy === "correct_answers") {
        if (b.totalCorrect !== a.totalCorrect) {
          return b.totalCorrect - a.totalCorrect;
        }
        return b.avgAccuracy - a.avgAccuracy;
      }
      if (sortBy === "avg_accuracy") {
        if (b.avgAccuracy !== a.avgAccuracy) {
          return b.avgAccuracy - a.avgAccuracy;
        }
        return b.totalSubmissions - a.totalSubmissions;
      }
      if (sortBy === "time_spent") {
        return b.totalTimeSeconds - a.totalTimeSeconds;
      }
      return 0;
    });
  }, [timeFilteredResults, userMap, sortBy]);

  // 4. Lọc theo từ khóa tìm kiếm
  const filteredLeaderboard = useMemo(() => {
    if (!searchQuery.trim()) return leaderboardList;
    const q = searchQuery.toLowerCase().trim();
    return leaderboardList.filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [leaderboardList, searchQuery]);

  // 5. Thống kê vĩ mô
  const totalSubmissionsCount = timeFilteredResults.length;
  const activeLearnersCount = leaderboardList.length;
  const overallAvgAccuracy =
    timeFilteredResults.length > 0
      ? Math.round(
          timeFilteredResults.reduce((acc, r) => acc + (r.accuracyPct ?? 0), 0) /
            timeFilteredResults.length
        )
      : 0;
  const totalStudySeconds = timeFilteredResults.reduce(
    (acc, r) => acc + (r.timeSpentSeconds || 0),
    0
  );

  // 6. Top Đề thi được luyện nhiều nhất
  const topExams = useMemo(() => {
    const testLookup = new Map<string, ToeicTest>();
    tests.forEach((t) => testLookup.set(t.id, t));

    const examMap = new Map<
      string,
      {
        testId: string;
        title: string;
        attemptsCount: number;
        accuracySum: number;
      }
    >();

    timeFilteredResults.forEach((r) => {
      const tid = r.testId || "unknown";
      if (!examMap.has(tid)) {
        examMap.set(tid, {
          testId: tid,
          title: r.testTitle || "Đề thi TOEIC",
          attemptsCount: 0,
          accuracySum: 0,
        });
      }
      const e = examMap.get(tid)!;
      e.attemptsCount += 1;
      e.accuracySum += r.accuracyPct ?? 0;
    });

    return Array.from(examMap.values())
      .map((e) => {
        const found = testLookup.get(e.testId);
        return {
          ...e,
          title: found?.title || e.title,
          category: found?.category || "Chung",
          avgAccuracy:
            e.attemptsCount > 0 ? Math.round(e.accuracySum / e.attemptsCount) : 0,
        };
      })
      .sort((a, b) => b.attemptsCount - a.attemptsCount)
      .slice(0, 5);
  }, [timeFilteredResults, tests]);

  // 7. Phân bố điểm số theo phân vị
  const scoreDistribution = useMemo(() => {
    let excellent = 0; // >= 80%
    let good = 0; // 60 - 79%
    let needsImprovement = 0; // < 60%

    timeFilteredResults.forEach((r) => {
      const acc = r.accuracyPct ?? 0;
      if (acc >= 80) excellent++;
      else if (acc >= 60) good++;
      else needsImprovement++;
    });

    const total = timeFilteredResults.length || 1;
    return {
      excellent: {
        count: excellent,
        pct: Math.round((excellent / total) * 100),
      },
      good: {
        count: good,
        pct: Math.round((good / total) * 100),
      },
      needsImprovement: {
        count: needsImprovement,
        pct: Math.round((needsImprovement / total) * 100),
      },
    };
  }, [timeFilteredResults]);

  return (
    <div className="space-y-6">
      {/* 1. HEADER: Title & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Bảng xếp hạng học viên
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Thống kê thành tích làm bài và hiệu suất luyện đề toàn hệ thống
          </p>
        </div>

        {/* Segmented Time Filter */}
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTimeFilter("all")}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              timeFilter === "all"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => setTimeFilter("30days")}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              timeFilter === "30days"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            30 ngày qua
          </button>
          <button
            type="button"
            onClick={() => setTimeFilter("7days")}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              timeFilter === "7days"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            7 ngày qua
          </button>
        </div>
      </div>

      {/* 2. UNIFIED METRIC BAR: Crisp, non-slop single surface */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-slate-500">Lượt nộp bài</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {totalSubmissionsCount.toLocaleString("vi-VN")}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Tổng số bài hoàn thành</span>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-slate-500">Học viên tham gia</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {activeLearnersCount.toLocaleString("vi-VN")}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Đã có ít nhất 1 bài thi</span>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-slate-500">Độ chính xác trung bình</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {overallAvgAccuracy}%
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Tỷ lệ trả lời đúng</span>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-slate-500">Tổng thời gian luyện tập</span>
            <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight mt-1">
              {formatDuration(totalStudySeconds)}
            </div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Thời lượng làm bài</span>
          </div>
        </div>
      </div>

      {/* 3. LEADERBOARD TABLE WITH INTEGRATED TOOLBAR */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        {/* Table Toolbar */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
            {/* Search */}
            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm học viên theo tên, username, email..."
                className="w-full h-8.5 pl-8.5 pr-7 text-xs bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 transition-colors placeholder:text-slate-400 text-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="relative sm:w-56 shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortCriteria)}
                className="w-full h-8.5 px-2.5 text-xs bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 text-slate-700 font-medium cursor-pointer"
              >
                <option value="tests_count">Sắp xếp: Làm nhiều bài nhất</option>
                <option value="correct_answers">Sắp xếp: Nhiều câu đúng nhất</option>
                <option value="avg_accuracy">Sắp xếp: Độ chính xác cao nhất</option>
                <option value="time_spent">Sắp xếp: Thời gian luyện nhiều nhất</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500 font-medium self-end sm:self-auto">
            {filteredLeaderboard.length} học viên
          </div>
        </div>

        {/* Data Table */}
        {filteredLeaderboard.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {searchQuery ? "Không tìm thấy học viên" : "Chưa có dữ liệu bảng xếp hạng"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {searchQuery
                ? `Không có kết quả khớp với "${searchQuery}". Hãy thử từ khóa khác.`
                : "Bảng xếp hạng sẽ tự động cập nhật khi học viên hoàn thành bài thi."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                  <th className="px-4 py-3 w-14 text-center">#</th>
                  <th className="px-4 py-3">Học viên</th>
                  <th className="px-4 py-3 text-right">Số bài làm</th>
                  <th className="px-4 py-3 text-right">Tổng câu đúng</th>
                  <th className="px-4 py-3 text-right">Độ chính xác</th>
                  <th className="px-4 py-3 text-right">Thời gian luyện</th>
                  <th className="px-4 py-3 text-right">Lần thi gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeaderboard.map((student, rankIdx) => {
                  const rank = rankIdx + 1;
                  const displayInitial =
                    (student.displayName || student.username || "U")[0]?.toUpperCase() || "U";

                  return (
                    <tr
                      key={student.key}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      {/* Rank Numeral */}
                      <td className="px-4 py-3.5 text-center font-mono">
                        {rank === 1 ? (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded font-bold text-xs bg-amber-100/80 text-amber-900 border border-amber-200">
                            1
                          </span>
                        ) : rank === 2 ? (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded font-bold text-xs bg-slate-100 text-slate-700 border border-slate-200">
                            2
                          </span>
                        ) : rank === 3 ? (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded font-bold text-xs bg-orange-100/70 text-orange-900 border border-orange-200">
                            3
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">
                            {rank}
                          </span>
                        )}
                      </td>

                      {/* Student info */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {student.avatarUrl ? (
                            <span className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-slate-100 flex items-center justify-center">
                              <Image
                                src={student.avatarUrl.split("?")[0]}
                                alt={student.displayName}
                                width={32}
                                height={32}
                                unoptimized
                                className="w-full h-full object-cover"
                              />
                            </span>
                          ) : (
                            <span className="w-8 h-8 rounded-full bg-slate-800 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                              {displayInitial}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {student.displayName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              @{student.username}
                              {student.email && ` • ${student.email}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Submissions count */}
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-800">
                        {student.totalSubmissions}
                      </td>

                      {/* Total correct answers */}
                      <td className="px-4 py-3.5 text-right font-mono">
                        <span className="font-semibold text-slate-900">
                          {student.totalCorrect}
                        </span>
                        <span className="text-slate-400">
                          /{student.totalQuestions}
                        </span>
                      </td>

                      {/* Average accuracy */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                            <div
                              className={`h-full rounded-full ${
                                student.avgAccuracy >= 80
                                  ? "bg-emerald-600"
                                  : student.avgAccuracy >= 60
                                  ? "bg-amber-600"
                                  : "bg-slate-400"
                              }`}
                              style={{ width: `${student.avgAccuracy}%` }}
                            />
                          </div>
                          <span className="font-mono font-semibold text-slate-900 w-9 text-right">
                            {student.avgAccuracy}%
                          </span>
                        </div>
                      </td>

                      {/* Total time spent */}
                      <td className="px-4 py-3.5 text-right font-mono text-slate-600">
                        {formatDuration(student.totalTimeSeconds)}
                      </td>

                      {/* Last completed */}
                      <td className="px-4 py-3.5 text-right text-slate-500 font-mono text-[11px]">
                        {formatDate(student.lastActive)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. MACRO ANALYTICS: Clean 2-column breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Top Most Practiced Exams */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <h2 className="font-bold text-sm text-slate-900">
              Đề thi được luyện nhiều nhất
            </h2>
            <span className="text-xs text-slate-400 font-mono">Top {topExams.length}</span>
          </div>

          {topExams.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Chưa có dữ liệu bài làm đề thi
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {topExams.map((exam, idx) => (
                <div
                  key={exam.testId}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-slate-400 w-4 text-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate" title={exam.title}>
                        {exam.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {exam.category}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono">
                    <div className="font-semibold text-slate-900">
                      {exam.attemptsCount} lượt
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Đúng {exam.avgAccuracy}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Score Distribution (Stacked Single Bar) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <h2 className="font-bold text-sm text-slate-900">
              Phân bố kết quả làm bài
            </h2>
            <span className="text-xs text-slate-400 font-mono">{totalSubmissionsCount} bài nộp</span>
          </div>

          {totalSubmissionsCount === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Chưa có dữ liệu nộp bài
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              {/* Single Multi-Segment Progress Bar */}
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${scoreDistribution.excellent.pct}%` }}
                  title={`Xuất sắc: ${scoreDistribution.excellent.pct}%`}
                />
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${scoreDistribution.good.pct}%` }}
                  title={`Khá: ${scoreDistribution.good.pct}%`}
                />
                <div
                  className="h-full bg-slate-300 transition-all duration-300"
                  style={{ width: `${scoreDistribution.needsImprovement.pct}%` }}
                  title={`Cần cải thiện: ${scoreDistribution.needsImprovement.pct}%`}
                />
              </div>

              {/* Legend & Stats */}
              <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                    <span>Xuất sắc (≥80%)</span>
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-1">
                    {scoreDistribution.excellent.pct}%
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {scoreDistribution.excellent.count} bài
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    <span>Khá (60-79%)</span>
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-1">
                    {scoreDistribution.good.pct}%
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {scoreDistribution.good.count} bài
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                    <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                    <span>Cần cải thiện (&lt;60%)</span>
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-1">
                    {scoreDistribution.needsImprovement.pct}%
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {scoreDistribution.needsImprovement.count} bài
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
