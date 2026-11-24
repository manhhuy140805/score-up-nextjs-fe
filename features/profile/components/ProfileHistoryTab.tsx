"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  ArrowUpDown,
  FileCheck,
  Trophy,
  Target,
  Clock,
  RotateCcw,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { ExamResultHistory } from "@/types";
import { fetchUserExamResults } from "@/services/exam-result.service";

interface ProfileHistoryTabProps {
  userId?: string;
  initialResults?: ExamResultHistory[];
  loading?: boolean;
}

const ITEMS_PER_PAGE = 6;

type SortOption = "date-desc" | "date-asc" | "score-desc" | "score-asc";

export function ProfileHistoryTab({
  userId,
  initialResults = [],
  loading = false,
}: ProfileHistoryTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("date-desc");
  const [results, setResults] = useState<ExamResultHistory[]>(initialResults);
  const [isLoadingResults, setIsLoadingResults] = useState(loading);
  const [currentPage, setCurrentPage] = useState(1);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch or filter data when sort or search changes
  useEffect(() => {
    let active = true;
    setIsLoadingResults(true);

    const [sortBy, order] = sortOption.split("-") as ["date" | "score", "asc" | "desc"];

    fetchUserExamResults(userId, {
      sortBy,
      order,
      search: debouncedSearch.trim() || undefined,
    })
      .then((data) => {
        if (active) {
          setResults(Array.isArray(data) ? data : []);
          setIsLoadingResults(false);
        }
      })
      .catch((err) => {
        console.warn("Failed to query exam history:", err);
        if (active) {
          setIsLoadingResults(false);
        }
      });

    return () => {
      active = false;
    };
  }, [userId, sortOption, debouncedSearch]);

  // Computed summary metrics
  const statsSummary = useMemo(() => {
    if (!results || results.length === 0) {
      return { total: 0, highest: 0, average: 0 };
    }
    const scores = results.map((r) => r.totalScore ?? r.score ?? 0);
    const highest = Math.max(...scores);
    const totalScoreSum = scores.reduce((sum, val) => sum + val, 0);
    const average = Math.round(totalScoreSum / scores.length);
    return {
      total: results.length,
      highest,
      average,
    };
  }, [results]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(results.length / ITEMS_PER_PAGE));
  const paginatedResults = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return results.slice(start, start + ITEMS_PER_PAGE);
  }, [results, currentPage]);

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar: Tìm kiếm & Sắp xếp */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm kiếm theo tên đề thi..."
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FFB800]/50 focus:border-[#FFB800] transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Xóa tìm kiếm"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <ArrowUpDown
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as SortOption);
                setCurrentPage(1);
              }}
              className="pl-9 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FFB800]/50 cursor-pointer appearance-none transition-all"
            >
              <option value="date-desc">Mới nhất</option>
              <option value="date-asc">Cũ nhất</option>
              <option value="score-desc">Điểm cao nhất</option>
              <option value="score-asc">Điểm thấp nhất</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Thống kê nhanh kho đề thi cá nhân */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {/* Metric: Tổng số bài đã thi */}
        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Bài đã thi
            </span>
            <FileCheck size={16} className="text-[#0B2F64]" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold font-numeric text-[#0B2F64]">
              {isLoadingResults ? "..." : statsSummary.total}
            </span>
            <span className="text-xs text-slate-500 font-medium">bài</span>
          </div>
        </div>

        {/* Metric: Điểm kỷ lục */}
        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Điểm cao nhất
            </span>
            <Trophy size={16} className="text-[#FFB800]" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold font-numeric text-amber-600">
              {isLoadingResults
                ? "..."
                : statsSummary.total > 0
                ? statsSummary.highest
                : "--"}
            </span>
            {statsSummary.total > 0 && (
              <span className="text-xs text-slate-500 font-medium">/ 990</span>
            )}
          </div>
        </div>

        {/* Metric: Điểm trung bình */}
        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Điểm TB
            </span>
            <Target size={16} className="text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold font-numeric text-emerald-700">
              {isLoadingResults
                ? "..."
                : statsSummary.total > 0
                ? statsSummary.average
                : "--"}
            </span>
            {statsSummary.total > 0 && (
              <span className="text-xs text-slate-500 font-medium">/ 990</span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Danh sách bài thi trong kho lưu trữ */}
      <div>
        {isLoadingResults ? (
          <div className="py-16 text-center bg-white rounded-xl border border-slate-200">
            <div className="w-8 h-8 border-3 border-[#0B2F64] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600">Đang tải lịch sử bài thi...</p>
          </div>
        ) : results.length === 0 ? (
          <div className="py-12 px-6 rounded-xl border border-dashed border-slate-200 bg-white text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FileCheck size={24} />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              {searchTerm
                ? "Không tìm thấy kết quả phù hợp"
                : "Chưa có bài thi nào được ghi nhận"}
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {searchTerm
                ? `Không có bài thi nào khớp với từ khóa "${searchTerm}". Hãy thử từ khóa khác hoặc xóa bộ lọc.`
                : "Khi bạn hoàn thành bài thi thử TOEIC, lịch sử và điểm số phân tích chi tiết sẽ được tự động lưu lại tại đây."}
            </p>
            {searchTerm ? (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="mt-4 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                Xóa bộ lọc tìm kiếm
              </button>
            ) : (
              <Link
                href="/"
                className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-semibold transition-colors shadow-xs"
              >
                <Sparkles size={14} />
                <span>Khám phá đề thi ngay</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {paginatedResults.map((result, idx) => {
              const testKey = result.id || `${result.testId}-${idx}`;
              const formattedDate = result.completedAt
                ? new Date(result.completedAt).toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Gần đây";

              const totalScore = result.totalScore ?? result.score ?? 0;
              const listening = result.listeningScore;
              const reading = result.readingScore;
              const minutesSpent = Math.max(
                1,
                Math.round((result.timeSpentSeconds || 0) / 60)
              );

              return (
                <div
                  key={testKey}
                  className="p-4 sm:p-5 rounded-xl border border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-xs transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  {/* Left: Test info */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-slate-100 text-slate-700">
                        TOEIC
                      </span>
                      <h4
                        className="text-sm sm:text-base font-bold text-slate-900 truncate"
                        title={result.testTitle}
                      >
                        {result.testTitle || "Đề thi TOEIC Chuẩn"}
                      </h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock size={12} className="text-slate-400" />
                        <span>{formattedDate}</span>
                      </span>
                      <span>•</span>
                      <span>
                        Thời gian: <strong className="font-numeric text-slate-700">{minutesSpent}</strong> phút
                      </span>
                      {typeof result.accuracyPct === "number" && (
                        <>
                          <span>•</span>
                          <span>
                            Chính xác:{" "}
                            <strong className="font-numeric text-emerald-600">
                              {Math.round(result.accuracyPct)}%
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Middle: Score pill */}
                  <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                    <div className="text-left sm:text-right">
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl sm:text-2xl font-black font-numeric text-[#0B2F64]">
                          {totalScore}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">/ 990</span>
                      </div>
                      {(listening !== undefined || reading !== undefined) && (
                        <div className="text-[11px] text-slate-500 font-numeric flex items-center gap-1.5">
                          <span>Nghe: <strong className="text-slate-700">{listening ?? "--"}</strong></span>
                          <span>|</span>
                          <span>Đọc: <strong className="text-slate-700">{reading ?? "--"}</strong></span>
                        </div>
                      )}
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/test-result/${result.id || result.testId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-semibold transition-colors cursor-pointer"
                        title="Xem lại báo cáo và giải thích câu hỏi"
                      >
                        <span>Chi tiết</span>
                        <ExternalLink size={12} />
                      </Link>
                      <Link
                        href={`/exam/${result.testId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                        title="Làm lại đề thi này"
                      >
                        <RotateCcw size={12} />
                        <span className="hidden md:inline">Làm lại</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. Phân trang */}
        {results.length > ITEMS_PER_PAGE && (
          <div className="mt-6 flex items-center justify-between border-t border-slate-200/80 pt-4">
            <span className="text-xs text-slate-500">
              Trang <strong className="font-numeric text-slate-700">{currentPage}</strong> /{" "}
              <strong className="font-numeric text-slate-700">{totalPages}</strong> ({results.length} bài thi)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft size={14} />
                <span>Trước</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Sau</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
