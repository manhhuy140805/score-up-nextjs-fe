"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Trophy,
  Sparkles,
  RotateCcw,
  FileText,
  ArrowLeft,
} from "lucide-react";
import { playModuleCompleteSound } from "../utils/soundEffects";

export interface LearnCompleteViewProps {
  testTitle?: string;
  testId?: string;
  totalTerms: number;
  accuracyPct?: number;
  timeSpentSeconds?: number;
  onRestart: () => void;
  onTestMode?: () => void;
  onBack?: () => void;
  className?: string;
}

/**
 * Formats time spent in seconds to a human-readable Vietnamese string.
 */
function formatTimeSpent(seconds?: number): string {
  if (!seconds || seconds <= 0) return "< 1 phút";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins} phút ${secs} giây`;
}

export function LearnCompleteView({
  testTitle,
  testId,
  totalTerms,
  accuracyPct = 100,
  timeSpentSeconds,
  onRestart,
  onTestMode,
  onBack,
  className = "",
}: LearnCompleteViewProps) {
  const router = useRouter();
  const audioPlayedRef = useRef(false);

  // Play celebratory victory fanfare upon completing the module
  useEffect(() => {
    if (!audioPlayedRef.current) {
      audioPlayedRef.current = true;
      playModuleCompleteSound();
    }
  }, []);

  // Keyboard shortcut: Press Enter or Space to practice again immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onRestart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onRestart]);

  const handleTestModeClick = () => {
    if (onTestMode) {
      onTestMode();
    } else if (testId) {
      router.push(`/test/${encodeURIComponent(testId)}?mode=test`);
    }
  };

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else if (testId) {
      router.push(`/test/${encodeURIComponent(testId)}`);
    } else {
      router.back();
    }
  };

  return (
    <div
      className={`w-full max-w-xl mx-auto px-4 py-8 sm:py-14 flex flex-col items-center text-center animate-in fade-in-50 zoom-in-95 duration-400 select-none ${className}`}
    >
      {/* Celebration Centerpiece: Clean, elegant circular medal with celebratory sparkle */}
      <div className="relative mb-5 flex items-center justify-center">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-linear-to-b from-amber-50 to-amber-100/60 border border-amber-200/80 shadow-xs flex items-center justify-center text-amber-500">
          <Trophy className="w-10 h-10 sm:w-12 sm:h-12 text-amber-500 drop-shadow-2xs stroke-[1.8]" />
        </div>
        <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[#0B2F64] text-white flex items-center justify-center shadow-xs border-2 border-white">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
        </div>
      </div>

      {/* Main Title & Congratulations */}
      <h1 className="text-2xl sm:text-3xl font-black text-[#0B2F64] tracking-tight">
        Xuất sắc! Bạn đã làm chủ toàn bộ bài học
      </h1>

      {testTitle && (
        <p className="text-sm sm:text-base font-normal text-slate-500 max-w-md mx-auto mt-2 leading-relaxed">
          Học phần: <span className="font-semibold text-slate-800">{testTitle}</span>
        </p>
      )}

      {/* Unified Stats Panel: Clean 3-column metric layout */}
      <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 w-full max-w-lg my-7 shadow-2xs">
        {/* Metric 1: Total Mastered */}
        <div className="flex flex-col items-center px-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 font-numeric tracking-tight">
            {totalTerms}
          </span>
          <span className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block shrink-0" />
            <span>Từ thành thạo</span>
          </span>
        </div>

        {/* Metric 2: Accuracy */}
        <div className="flex flex-col items-center px-2">
          <span className="text-2xl sm:text-3xl font-black text-[#0B2F64] font-numeric tracking-tight">
            {accuracyPct}%
          </span>
          <span className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block shrink-0" />
            <span>Độ chính xác</span>
          </span>
        </div>

        {/* Metric 3: Time Spent */}
        <div className="flex flex-col items-center px-2">
          <span className="text-base sm:text-lg font-black text-slate-900 font-numeric tracking-tight mt-1 truncate max-w-full">
            {formatTimeSpent(timeSpentSeconds)}
          </span>
          <span className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block shrink-0" />
            <span>Thời gian học</span>
          </span>
        </div>
      </div>

      {/* Action Buttons: Primary (Practice Again) + Secondary (Test Mode) */}
      <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-lg">
        {/* Practice Again Button (Primary Action) */}
        <button
          type="button"
          onClick={onRestart}
          className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] text-white font-bold text-sm shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
        >
          <RotateCcw className="w-4 h-4 stroke-[2.2]" />
          <span>Học lại từ đầu</span>
        </button>

        {/* Test Mode Button (Secondary Action) */}
        <button
          type="button"
          onClick={handleTestModeClick}
          className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-[#0B2F64] font-bold text-sm border border-slate-200/90 shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
        >
          <FileText className="w-4 h-4 stroke-[2]" />
          <span>Làm bài kiểm tra</span>
        </button>
      </div>

      {/* Tertiary: Return to module page */}
      <button
        type="button"
        onClick={handleBackClick}
        className="mt-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#0B2F64] py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Về trang học phần</span>
      </button>
    </div>
  );
}

export default LearnCompleteView;
