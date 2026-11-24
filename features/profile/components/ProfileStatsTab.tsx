"use client";

import React from "react";
import Link from "next/link";
import {
  FileCheck,
  BookOpen,
  Target,
  Folder,
  ArrowRight,
  Clock,
  RotateCcw,
  FileText,
} from "lucide-react";
import { UserLearningStats } from "@/types";
import { ProfileTab } from "../types";
import { ToeicAnalyticsSection } from "./ToeicAnalyticsSection";

interface ProfileStatsTabProps {
  stats: UserLearningStats;
  loadingStats: boolean;
  onNavigateTab?: (tab: ProfileTab) => void;
}

export function ProfileStatsTab({ stats, loadingStats, onNavigateTab }: ProfileStatsTabProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
        {/* Header: Clean & Understated */}
        <div className="mb-6 pb-4 border-b border-slate-100">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Thống kê học tập
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng hợp tiến độ luyện thi và vốn từ vựng đã tích lũy
          </p>
        </div>

        {/* 4 Clean Metric Cards (Đồng nhất, tinh tế, không màu mè) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {/* Metric 1: Số đề đã làm */}
          <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-slate-300 transition-all">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Số đề đã làm
              </span>
              <FileCheck size={18} className="text-slate-400" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-extrabold font-numeric text-[#0B2F64] tracking-tight">
                {loadingStats ? "..." : stats.completedExamsCount}
              </span>
              <span className="text-xs font-medium text-slate-500">đề thi</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Đã hoàn thành và nộp bài
            </p>
          </div>

          {/* Metric 2: Số câu hỏi đã học */}
          <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-slate-300 transition-all">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Câu hỏi & Từ vựng
              </span>
              <BookOpen size={18} className="text-slate-400" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-extrabold font-numeric text-[#0B2F64] tracking-tight">
                {loadingStats ? "..." : stats.totalQuestionsStudied}
              </span>
              <span className="text-xs font-medium text-slate-500">câu & từ</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-numeric font-semibold text-slate-700">{stats.totalQuestionsPracticed}</span> câu đề thi • <span className="font-numeric font-semibold text-slate-700">{stats.totalVocabCount}</span> từ vựng
            </p>
          </div>

          {/* Metric 3: Độ chính xác trung bình */}
          <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-slate-300 transition-all">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Độ chính xác trung bình
              </span>
              <Target size={18} className="text-slate-400" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-extrabold font-numeric text-slate-900 tracking-tight">
                {loadingStats ? "..." : stats.averageAccuracy}
              </span>
              <span className="text-lg font-bold text-slate-500">%</span>
            </div>
            <div className="mt-2 w-full bg-slate-200/70 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, stats.averageAccuracy))}%` }}
              />
            </div>
          </div>

          {/* Metric 4: Học phần cá nhân */}
          <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-slate-300 transition-all">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Học phần cá nhân
              </span>
              <Folder size={18} className="text-slate-400" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-extrabold font-numeric text-[#0B2F64] tracking-tight">
                {loadingStats ? "..." : stats.totalModulesCount}
              </span>
              <span className="text-xs font-medium text-slate-500">học phần</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
              <span>Trong <strong className="font-numeric font-semibold text-slate-700">{stats.totalFoldersCount}</strong> thư mục lưu trữ</span>
              <Link
                href="/my-space"
                className="font-medium text-[#0B2F64] hover:underline inline-flex items-center gap-0.5"
              >
                Chi tiết <ArrowRight size={11} />
              </Link>
            </div>
          </div>
        </div>

        {/* Biểu đồ xu hướng điểm TOEIC & Khuyến nghị ôn tập theo Part (FE-57) */}
        <div className="mb-8">
          <ToeicAnalyticsSection />
        </div>

        {/* Danh sách đề thi đã làm gần đây */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Lịch sử làm bài gần đây
            </h3>
            <div className="flex items-center gap-3">
              {stats.recentResults.length > 0 && (
                <span className="text-xs text-slate-500">
                  {stats.recentResults.length} bài thi gần nhất
                </span>
              )}
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab("history")}
                  className="text-xs font-semibold text-[#0B2F64] hover:text-[#164282] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Xem tất cả</span>
                  <ArrowRight size={12} />
                </button>
              )}
            </div>
          </div>

          {stats.recentResults.length === 0 ? (
            <div className="py-10 px-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <FileCheck size={20} />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                Chưa có bài thi nào được hoàn thành
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Khi hoàn thành các bài thi thử hoặc mini-test, điểm số và kết quả chi tiết của bạn sẽ được tự động lưu lại tại đây.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <span>Làm bài thi ngay</span>
                  <ArrowRight size={13} />
                </Link>
                <Link
                  href="/?category=vocabulary"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-xs"
                >
                  <span>Luyện từ vựng</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden bg-white">
              {stats.recentResults.slice(0, 5).map((result, idx) => (
                <div
                  key={result.id || idx}
                  className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold text-slate-900 truncate" title={result.testTitle}>
                      {result.testTitle}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        <span className="font-numeric">
                          {result.completedAt
                            ? new Date(result.completedAt).toLocaleDateString("vi-VN", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit"
                              })
                            : "Vừa xong"}
                        </span>
                      </span>
                      <span>•</span>
                      <span>
                        Đúng: <strong className="font-numeric font-bold text-slate-800">{result.score}/{result.totalQuestions}</strong> câu
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border font-numeric ${
                        (result.accuracyPct || 0) >= 70
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : (result.accuracyPct || 0) >= 50
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {result.accuracyPct || 0}%
                    </span>
                    <Link
                      href={`/test-result/${encodeURIComponent(result.id || result.testId)}`}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors flex items-center gap-1 shadow-2xs"
                      title="Xem chi tiết báo cáo và giải thích câu hỏi"
                    >
                      <FileText size={12} />
                      <span>Chi tiết</span>
                    </Link>
                    <Link
                      href={`/exam/${result.testId}`}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors flex items-center gap-1 shadow-2xs"
                    >
                      <RotateCcw size={12} />
                      <span>Làm lại</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
