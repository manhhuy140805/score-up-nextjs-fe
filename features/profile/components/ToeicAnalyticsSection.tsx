"use client";

import React, { useState, useEffect, useId } from "react";
import Link from "next/link";
import {
  TrendingUp,
  AlertTriangle,
  BookOpen,
  ArrowRight,
  BarChart2,
  Calendar,
} from "lucide-react";
import {
  TimeRangeFilter,
  ExamAnalyticsTrendsResponse,
  ScoreTrendPoint,
} from "@/types";
import { getExamAnalyticsTrends } from "@/services/exam.service";

interface ToeicAnalyticsSectionProps {
  initialTimeRange?: TimeRangeFilter;
}

export function ToeicAnalyticsSection({ initialTimeRange = "30d" }: ToeicAnalyticsSectionProps) {
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>(initialTimeRange);
  const [data, setData] = useState<ExamAnalyticsTrendsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hoveredPoint, setHoveredPoint] = useState<ScoreTrendPoint | null>(null);
  const gradientId = useId();

  useEffect(() => {
    let isMounted = true;
    getExamAnalyticsTrends(timeRange)
      .then((res) => {
        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn("Failed to load exam analytics:", err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [timeRange]);

  const trends = data?.trends || [];
  const partBreakdown = data?.partBreakdown || [];
  const weakParts = data?.weakParts || [];
  const summary = data?.summary || {
    totalExams: 0,
    averageTotalScore: 0,
    highestTotalScore: 0,
    averageListeningScore: 0,
    averageReadingScore: 0,
  };

  // SVG Chart Dimensions
  const chartWidth = 600;
  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const pointsCount = trends.length;
  const maxScore = 990;

  const getX = (index: number) => {
    if (pointsCount <= 1) return chartWidth / 2;
    return paddingX + (index / (pointsCount - 1)) * (chartWidth - paddingX * 2);
  };

  const getY = (score: number) => {
    const clamped = Math.max(0, Math.min(maxScore, score));
    return chartHeight - paddingY - (clamped / maxScore) * (chartHeight - paddingY * 2);
  };

  const totalScorePoints = trends.map((t, i) => `${getX(i)},${getY(t.totalScore)}`).join(" ");
  const listeningPoints = trends.map((t, i) => `${getX(i)},${getY(t.listeningScore)}`).join(" ");
  const readingPoints = trends.map((t, i) => `${getX(i)},${getY(t.readingScore)}`).join(" ");

  return (
    <div className="space-y-6">
      {/* SECTION CONTAINER */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-6">
        {/* HEADER & TIME RANGE FILTER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp size={18} className="text-[#0B2F64]" />
              <span>Biểu đồ Xu hướng Điểm TOEIC & Part Yếu</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Phân tích hai kỹ năng Nghe & Đọc và nhận diện 2 Part cần ưu tiên khắc phục
            </p>
          </div>

          {/* Time Range Filter Buttons */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setTimeRange("7d")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                timeRange === "7d"
                  ? "bg-white text-slate-900 shadow-2xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              7 ngày qua
            </button>
            <button
              type="button"
              onClick={() => setTimeRange("30d")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                timeRange === "30d"
                  ? "bg-white text-slate-900 shadow-2xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              30 ngày qua
            </button>
            <button
              type="button"
              onClick={() => setTimeRange("all")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                timeRange === "all"
                  ? "bg-white text-slate-900 shadow-2xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center flex flex-col items-center justify-center gap-2">
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0B2F64] animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Đang tổng hợp dữ liệu xu hướng điểm số...</p>
          </div>
        ) : trends.length === 0 ? (
          /* EMPTY STATE */
          <div className="py-12 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0B2F64] flex items-center justify-center mx-auto shadow-2xs">
              <BarChart2 size={24} />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              Chưa có dữ liệu bài thi trong khoảng thời gian này
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Bạn chưa hoàn thành bài thi TOEIC nào. Hãy bắt đầu luyện tập một đề thi thử để hệ thống vẽ biểu đồ điểm số và đề xuất gợi ý ôn tập theo từng Part.
            </p>
            <div className="pt-2">
              <Link
                href="/community-tests"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-bold transition shadow-xs"
              >
                <span>Bắt đầu làm bài thi ngay</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* SCORE SUMMARY CARDS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70">
                <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider block">
                  Điểm cao nhất
                </span>
                <div className="mt-1 flex items-baseline gap-1 text-amber-900 font-numeric">
                  <span className="text-2xl font-black">{summary.highestTotalScore}</span>
                  <span className="text-xs font-bold text-amber-700">/ 990</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Điểm trung bình
                </span>
                <div className="mt-1 flex items-baseline gap-1 text-slate-900 font-numeric">
                  <span className="text-2xl font-black">{summary.averageTotalScore}</span>
                  <span className="text-xs font-bold text-slate-500">/ 990</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70">
                <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">
                  TB Nghe (Listening)
                </span>
                <div className="mt-1 flex items-baseline gap-1 text-blue-900 font-numeric">
                  <span className="text-2xl font-black">{summary.averageListeningScore}</span>
                  <span className="text-xs font-bold text-blue-600">/ 495</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
                  TB Đọc (Reading)
                </span>
                <div className="mt-1 flex items-baseline gap-1 text-emerald-900 font-numeric">
                  <span className="text-2xl font-black">{summary.averageReadingScore}</span>
                  <span className="text-xs font-bold text-emerald-600">/ 495</span>
                </div>
              </div>
            </div>

            {/* INTERACTIVE SCORE TREND CHART */}
            <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Calendar size={14} className="text-slate-500" />
                  <span>Diễn biến điểm số qua {trends.length} bài thi gần nhất</span>
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span>Tổng điểm (990)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    <span>Nghe (495)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                    <span>Đọc (495)</span>
                  </span>
                </div>
              </div>

              {/* Responsive SVG Chart */}
              <div className="relative w-full overflow-x-auto pt-2">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-48 sm:h-56 select-none"
                >
                  <defs>
                    <linearGradient id={`grad-total-${gradientId}`} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid lines */}
                  {[200, 450, 700, 990].map((score) => (
                    <g key={score}>
                      <line
                        x1={paddingX}
                        y1={getY(score)}
                        x2={chartWidth - paddingX}
                        y2={getY(score)}
                        stroke="#CBD5E1"
                        strokeDasharray="4 4"
                        strokeWidth="1"
                      />
                      <text
                        x={paddingX - 6}
                        y={getY(score) + 3}
                        fontSize="9"
                        fill="#94A3B8"
                        textAnchor="end"
                        fontFamily="monospace"
                      >
                        {score}
                      </text>
                    </g>
                  ))}

                  {/* Lines */}
                  {pointsCount > 1 ? (
                    <>
                      {/* Listening Score Line (Blue) */}
                      <polyline
                        fill="none"
                        stroke="#3B82F6"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={listeningPoints}
                      />

                      {/* Reading Score Line (Emerald) */}
                      <polyline
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={readingPoints}
                      />

                      {/* Total Score Line (Amber) */}
                      <polyline
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={totalScorePoints}
                      />
                    </>
                  ) : null}

                  {/* Data Points */}
                  {trends.map((t, idx) => {
                    const cx = getX(idx);
                    const cyTotal = getY(t.totalScore);
                    const isHovered = hoveredPoint?.id === t.id;

                    return (
                      <g key={t.id || idx}>
                        {/* Hover vertical guide line */}
                        {isHovered && (
                          <line
                            x1={cx}
                            y1={paddingY}
                            x2={cx}
                            y2={chartHeight - paddingY}
                            stroke="#94A3B8"
                            strokeWidth="1.5"
                            strokeDasharray="2 2"
                          />
                        )}

                        {/* Listening Dot */}
                        <circle
                          cx={cx}
                          cy={getY(t.listeningScore)}
                          r="3"
                          fill="#3B82F6"
                          className="transition-all"
                        />

                        {/* Reading Dot */}
                        <circle
                          cx={cx}
                          cy={getY(t.readingScore)}
                          r="3"
                          fill="#10B981"
                          className="transition-all"
                        />

                        {/* Total Score Dot */}
                        <circle
                          cx={cx}
                          cy={cyTotal}
                          r={isHovered ? "6" : "4.5"}
                          fill="#F59E0B"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          className="transition-all cursor-pointer"
                          onMouseEnter={() => setHoveredPoint(t)}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />

                        {/* X-axis label */}
                        <text
                          x={cx}
                          y={chartHeight - 8}
                          fontSize="9"
                          fill="#64748B"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                        >
                          #{idx + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Tooltip Card */}
                {hoveredPoint && (
                  <div className="absolute top-2 right-4 p-2.5 rounded-xl bg-slate-900/90 text-white text-[11px] shadow-lg backdrop-blur-xs space-y-1 pointer-events-none z-10 font-sans">
                    <p className="font-bold text-amber-300 truncate max-w-[200px]">
                      {hoveredPoint.testTitle}
                    </p>
                    <div className="flex items-center gap-3 font-numeric text-slate-200">
                      <span>Tổng: <strong className="text-white font-bold">{hoveredPoint.totalScore}</strong></span>
                      <span>Nghe: <strong className="text-blue-300 font-bold">{hoveredPoint.listeningScore}</strong></span>
                      <span>Đọc: <strong className="text-emerald-300 font-bold">{hoveredPoint.readingScore}</strong></span>
                    </div>
                    <span className="text-[10px] text-slate-400 block">{hoveredPoint.date}</span>
                  </div>
                )}
              </div>
            </div>

            {/* "ĐIỂM YẾU CẦN KHẮC PHỤC" (WEAK PARTS RECOMMENDATIONS) */}
            {weakParts.length > 0 && (
              <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-4">
                <div className="flex items-center gap-2 text-rose-800">
                  <AlertTriangle size={18} className="text-rose-600 shrink-0" />
                  <div>
                    <h4 className="text-sm font-bold text-rose-950">
                      Điểm Yếu Cần Khắc Phục (Weak Part Recommendations)
                    </h4>
                    <p className="text-xs text-rose-700">
                      Hệ thống tự động phát hiện 2 Part có độ chính xác thấp nhất và đề xuất kế hoạch ôn tập tức thì
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {weakParts.map((wp, idx) => (
                    <div
                      key={wp.part}
                      className="p-4 rounded-xl bg-white border border-rose-200/90 shadow-2xs space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-rose-100 text-rose-800">
                            Ưu tiên #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-rose-600 font-numeric">
                            Độ chính xác: {wp.accuracyPct}%
                          </span>
                        </div>

                        <h5 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          {wp.partName}
                        </h5>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {wp.recommendationReason}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <div className="w-28 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-rose-500 h-full rounded-full"
                            style={{ width: `${Math.min(100, Math.max(5, wp.accuracyPct))}%` }}
                          />
                        </div>

                        <Link
                          href={wp.targetPracticeUrl}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95"
                        >
                          <span>Luyện Part {wp.part}</span>
                          <ArrowRight size={11} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7-PART TOEIC ACCURACY BREAKDOWN GRID */}
            {partBreakdown.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <BookOpen size={16} className="text-[#0B2F64]" />
                    <span>Độ chính xác chi tiết theo 7 Part TOEIC</span>
                  </h4>
                  <span className="text-xs text-slate-500 font-numeric">
                    Tổng 7 Part (Listening & Reading)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                  {partBreakdown.map((part) => {
                    const isListening = part.section === "listening";
                    const isHigh = part.accuracyPct >= 70;
                    const isMed = part.accuracyPct >= 50 && part.accuracyPct < 70;

                    return (
                      <div
                        key={part.part}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:bg-white hover:border-slate-300 transition-all flex flex-col justify-between space-y-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-200/80 text-slate-700">
                              Part {part.part}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider ${
                                isListening ? "text-blue-600" : "text-emerald-600"
                              }`}
                            >
                              {isListening ? "Nghe" : "Đọc"}
                            </span>
                          </div>

                          <p className="text-[11px] font-semibold text-slate-800 line-clamp-2 leading-tight" title={part.partName}>
                            {part.partName.replace(/^Part \d+:\s*/, "")}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-baseline justify-between font-numeric">
                            <span
                              className={`text-sm font-black ${
                                isHigh
                                  ? "text-emerald-600"
                                  : isMed
                                  ? "text-amber-600"
                                  : "text-rose-600"
                              }`}
                            >
                              {part.accuracyPct}%
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {part.correctCount}/{part.totalQuestions}
                            </span>
                          </div>

                          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isHigh
                                  ? "bg-emerald-500"
                                  : isMed
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                              }`}
                              style={{ width: `${Math.min(100, Math.max(5, part.accuracyPct))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ToeicAnalyticsSection;
