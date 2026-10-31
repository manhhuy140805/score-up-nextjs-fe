import React from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Target,
  RotateCcw,
  ArrowDown,
  ArrowLeft,
  BookOpen
} from "lucide-react";
import { StudyMode } from "@/types";

interface ResultSummaryCardProps {
  accuracyPct: number;
  grade: {
    badge: string;
    color: string;
    bg: string;
    ringColor?: string;
  };
  solvedCount: number;
  total: number;
  timeSpentSeconds?: number;
  totalNeedingPractice?: number;
  activeMode?: StudyMode;
  onRetakeWrongOnly?: () => void;
  onRetake?: () => void;
  onViewQuestionsTab?: () => void;
  onBackToDetail?: () => void;
}

export function ResultSummaryCard({
  accuracyPct,
  grade,
  solvedCount,
  total,
  timeSpentSeconds = 0,
  totalNeedingPractice = 0,
  activeMode,
  onRetakeWrongOnly,
  onRetake,
  onViewQuestionsTab,
  onBackToDetail,
}: ResultSummaryCardProps) {
  const isFlashcard = activeMode === "flashcard";

  // SVG Circular Gauge calculations: spacious ring, slender stroke
  const radius = 72;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (accuracyPct / 100) * circumference;

  // Ring stroke color based on accuracy
  const ringColor =
    grade.ringColor ||
    (accuracyPct >= 90
      ? "#10B981"
      : accuracyPct >= 75
      ? "#3B82F6"
      : accuracyPct >= 50
      ? "#F59E0B"
      : "#EF4444");

  // Format time display
  const minutes = Math.floor(timeSpentSeconds / 60);
  const seconds = timeSpentSeconds % 60;
  const formattedDuration =
    minutes > 0
      ? `${minutes}p ${seconds > 0 ? `${seconds}s` : ""}`
      : `${seconds}s`;

  // Chế độ Thẻ ghi nhớ (Flashcard): Bố cục thích ứng (Adaptive Responsive)
  // Khung giữ nguyên kích thước cao ráo & thoáng đãng, nội dung bên trong tinh gọn, thanh thoát, tránh cảm giác ngợp.
  if (isFlashcard) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 sm:p-8 lg:py-14 lg:px-12 xl:py-16 xl:px-14 min-h-[360px] lg:min-h-[440px] xl:min-h-[460px] flex flex-col justify-center">
        <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-12 lg:items-center">
          {/* CỘT TRÁI: Vòng tròn tiến độ SVG kích thước thanh thoát, số % tinh tế */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            {/* Tiêu đề trên Mobile (hiển thị trên vòng tròn) */}
            <h2 className="lg:hidden text-lg sm:text-xl font-bold text-[#0B2F64] tracking-tight mb-3 text-center">
              Tổng kết thẻ ghi nhớ
            </h2>

            {/* SVG Circular Progress Ring - Tinh gọn, cân đối */}
            <div className="relative w-44 h-44 sm:w-48 sm:h-48 lg:w-52 lg:h-52 flex items-center justify-center my-1 lg:my-0">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 180 180">
                {/* Background Track Circle */}
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="transparent"
                  stroke="#FDE68A"
                  strokeWidth={strokeWidth}
                />
                {/* Foreground Progress Arc */}
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="transparent"
                  stroke="#10B981"
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>

              {/* Center Content: Tỷ lệ thuộc & Số % vừa vặn, thanh lịch */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-extrabold text-3xl sm:text-4xl text-slate-800 tracking-tight font-numeric">
                  {accuracyPct}%
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">
                  Tỷ lệ thuộc
                </span>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: Mở rộng 8 cột với nội dung tinh gọn, nhiều khoảng thở dễ chịu */}
          <div className="lg:col-span-8 flex flex-col items-center lg:items-stretch justify-center mt-5 lg:mt-0 space-y-5 lg:space-y-6">
            {/* Tiêu đề trên Desktop - Kích cỡ chuẩn mực, nhã nhặn */}
            <div className="hidden lg:block">
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B2F64] tracking-tight">
                Tổng kết thẻ ghi nhớ
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                Hoàn thành 1 vòng học • Kiểm tra lại từ vựng để củng cố phản xạ
              </p>
            </div>

            {/* Unified Metrics Bar - Kích thước gọn gàng, thanh thoát */}
            <div className="w-full max-w-md lg:max-w-none grid grid-cols-3 divide-x divide-slate-200/70 bg-slate-50/70 rounded-2xl border border-slate-200/70 py-3 sm:py-3.5 px-2.5 shadow-2xs">
              {/* Metric 1: Đã thuộc */}
              <div className="flex flex-col items-center justify-center px-2 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span>Đã thuộc</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold font-numeric text-slate-900 tracking-tight">
                  <span className="text-emerald-600">{solvedCount}</span>
                  <span className="text-xs font-normal text-slate-400 ml-0.5">/{total}</span>
                </div>
              </div>

              {/* Metric 2: Đang học */}
              <div className="flex flex-col items-center justify-center px-2 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span>Đang học</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold font-numeric text-slate-900 tracking-tight">
                  <span className="text-amber-600">{totalNeedingPractice}</span>
                  <span className="text-xs font-normal text-slate-400 ml-1">từ</span>
                </div>
              </div>

              {/* Metric 3: Thời gian */}
              <div className="flex flex-col items-center justify-center px-2 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                  <Clock size={13} className="text-slate-400 shrink-0" />
                  <span>Thời gian</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold font-numeric text-slate-900 tracking-tight">
                  {timeSpentSeconds > 0 ? formattedDuration : "< 1p"}
                </div>
              </div>
            </div>

            {/* Action CTAs - Chiều cao h-10 to h-11 chuẩn mực, chữ hiển thị trọn vẹn */}
            <div
              className={`w-full max-w-md lg:max-w-none grid gap-2.5 sm:gap-3 ${
                totalNeedingPractice > 0
                  ? "grid-cols-1 sm:grid-cols-3"
                  : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {totalNeedingPractice > 0 && onRetakeWrongOnly && (
                <button
                  type="button"
                  onClick={onRetakeWrongOnly}
                  className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-[#0B2F64] hover:bg-[#071F43] text-white text-xs sm:text-[13px] font-bold shadow-xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Target size={15} className="shrink-0" />
                  <span>Học {totalNeedingPractice} từ đang học</span>
                </button>
              )}

              {onRetake && (
                <button
                  type="button"
                  onClick={onRetake}
                  className={`h-10 sm:h-11 px-3 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    totalNeedingPractice > 0
                      ? "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs hover:border-slate-300"
                      : "bg-[#0B2F64] hover:bg-[#071F43] text-white font-bold shadow-xs"
                  }`}
                >
                  <RotateCcw size={15} className="shrink-0" />
                  <span>Học lại toàn bộ</span>
                </button>
              )}

              {onBackToDetail && (
                <button
                  type="button"
                  onClick={onBackToDetail}
                  className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-[13px] font-semibold shadow-2xs hover:border-slate-300 transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <ArrowLeft size={14} className="shrink-0" />
                  <span>Về trang chi tiết</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 sm:p-8 lg:py-14 lg:px-12 xl:py-16 xl:px-14 min-h-[360px] lg:min-h-[440px] xl:min-h-[460px] flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-center">
        {/* Left: SVG Circular Progress Ring */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center">
          <div className="relative w-44 h-44 sm:w-48 sm:h-48 lg:w-52 lg:h-52 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke={ringColor}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>

            {/* Center Content: clean, refined number and label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-extrabold text-3xl sm:text-4xl text-slate-800 tracking-tight font-numeric">
                {accuracyPct}%
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">
                Độ chính xác
              </span>
            </div>
          </div>

          <div className="mt-3 text-center">
            <span
              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border"
              style={{
                backgroundColor: grade.bg,
                color: grade.color,
                borderColor: `${grade.color}33`,
              }}
            >
              {grade.badge}
            </span>
            <p className="text-xs text-slate-500 font-medium mt-1.5">
              Đạt <strong className="text-slate-700 font-numeric">{solvedCount}</strong> / {total} câu
            </p>
          </div>
        </div>

        {/* Right: Key Stats & Direct Actions */}
        <div className="lg:col-span-8 flex flex-col justify-center space-y-5 lg:space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B2F64] tracking-tight">
              Tổng kết kết quả
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Xem lại kết quả làm bài và kiểm tra các phần cần cải thiện
            </p>
          </div>

          {/* 3 Core Metric Cards - Clean, authentic numbers, refined sizing */}
          <div className="grid grid-cols-3 gap-3">
            {/* Stat 1: Solved */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>Đúng</span>
              </div>
              <div className="text-lg sm:text-xl font-bold font-numeric text-slate-900">
                {solvedCount}
                <span className="text-xs font-normal text-slate-400 ml-1">/{total}</span>
              </div>
            </div>

            {/* Stat 2: Incorrect / Needs Review */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <XCircle size={14} className={totalNeedingPractice > 0 ? "text-rose-600 shrink-0" : "text-slate-400 shrink-0"} />
                <span>Cần ôn</span>
              </div>
              <div className="text-lg sm:text-xl font-bold font-numeric text-slate-900">
                <span className={totalNeedingPractice > 0 ? "text-rose-600" : "text-slate-900"}>
                  {totalNeedingPractice}
                </span>
                <span className="text-xs font-normal text-slate-400 ml-1">câu</span>
              </div>
            </div>

            {/* Stat 3: Time Spent */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <Clock size={14} className="text-blue-600 shrink-0" />
                <span>Thời gian</span>
              </div>
              <div className="text-lg sm:text-xl font-bold text-slate-900 font-numeric">
                {timeSpentSeconds > 0 ? formattedDuration : "< 1p"}
              </div>
            </div>
          </div>

          {/* Action CTAs: Direct and focused */}
          <div className="space-y-2.5 pt-0.5">
            <div
              className={`grid gap-2.5 sm:gap-3 ${
                totalNeedingPractice > 0
                  ? "grid-cols-1 sm:grid-cols-3"
                  : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {totalNeedingPractice > 0 && onRetakeWrongOnly && (
                <button
                  type="button"
                  onClick={onRetakeWrongOnly}
                  className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-[#0B2F64] hover:bg-[#071F43] text-white text-xs sm:text-[13px] font-bold shadow-xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Target size={15} className="shrink-0" />
                  <span>
                    Luyện lại {totalNeedingPractice} câu sai
                  </span>
                </button>
              )}

              {onRetake && (
                <button
                  type="button"
                  onClick={onRetake}
                  className={`h-10 sm:h-11 px-3 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    totalNeedingPractice > 0
                      ? "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs hover:border-slate-300"
                      : "bg-[#0B2F64] hover:bg-[#071F43] text-white font-bold shadow-xs"
                  }`}
                >
                  <RotateCcw size={15} className="shrink-0" />
                  <span>Luyện tập lại</span>
                </button>
              )}

              {onBackToDetail && (
                <button
                  type="button"
                  onClick={onBackToDetail}
                  className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-[13px] font-semibold shadow-2xs hover:border-slate-300 transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <ArrowLeft size={14} className="shrink-0" />
                  <span>Về trang chi tiết</span>
                </button>
              )}
            </div>

            {onViewQuestionsTab && (
              <button
                type="button"
                onClick={onViewQuestionsTab}
                className="w-full h-10 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600 hover:text-slate-900 text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <BookOpen size={14} className="text-slate-500 shrink-0" />
                <span>Xem chi tiết đáp án</span>
                <ArrowDown size={13} className="text-slate-400 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
