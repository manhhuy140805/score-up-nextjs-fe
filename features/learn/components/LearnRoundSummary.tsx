"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  ArrowRight,
  RotateCcw,
  Volume2,
  CheckCircle2,
} from "lucide-react";
import {
  LearnRoundSummaryData,
  WordMasteryStage,
  LearnRoundSummaryWordItem,
} from "../types";
import { playSpeechAudio } from "@/features/exam/utils/speech";
import { playRoundCompleteSound } from "../utils/soundEffects";

export interface LearnRoundSummaryProps {
  roundStats: LearnRoundSummaryData;
  onProceedNextRound: () => void;
  onRetryMissed?: () => void;
  className?: string;
}

/**
 * Returns stage badge metadata (colors, label, dot).
 */
function getStageBadge(stage: WordMasteryStage) {
  switch (stage) {
    case "mastered":
      return {
        label: "Đã thành thạo",
        bg: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
        dot: "bg-emerald-500",
      };
    case "familiar":
      return {
        label: "Đang ghi nhớ",
        bg: "bg-amber-50 text-amber-700 border-amber-200/70",
        dot: "bg-amber-500",
      };
    case "not_studied":
    default:
      return {
        label: "Chưa học",
        bg: "bg-slate-100 text-slate-600 border-slate-200/70",
        dot: "bg-slate-400",
      };
  }
}

export function LearnRoundSummary({
  roundStats,
  onProceedNextRound,
  onRetryMissed,
  className = "",
}: LearnRoundSummaryProps) {
  const [playingWord, setPlayingWord] = useState<string | null>(null);

  // Play celebratory victory fanfare sound once on mount
  useEffect(() => {
    playRoundCompleteSound();
  }, []);

  // Keyboard shortcut: Press Enter or Space to proceed to next round
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onProceedNextRound();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onProceedNextRound]);

  const handlePlayAudio = (word: string) => {
    if (!word) return;
    setPlayingWord(word);
    playSpeechAudio(word, "en-US", 1.0);
    setTimeout(() => {
      setPlayingWord((current) => (current === word ? null : current));
    }, 1200);
  };

  const wordsStudied = roundStats.wordsStudied || [];
  const missedTerms = wordsStudied.filter(
    (w) => w.wasCorrectFirstTry === false
  );
  const masteredInRoundTerms = wordsStudied.filter(
    (w) => w.wasCorrectFirstTry !== false
  );

  const proceedButtonText = roundStats.hasNextRound
    ? "Tiếp tục vòng sau"
    : "Xem tổng kết hoàn thành";

  const renderWordRow = (item: LearnRoundSummaryWordItem) => {
    const badge = getStageBadge(item.stage);
    const isPlaying = playingWord === item.word;

    return (
      <div
        key={item.questionId}
        className="py-3 px-3.5 sm:px-4 flex items-center justify-between gap-3 group hover:bg-slate-50/70 transition-colors"
      >
        {/* Left: Term and Meaning */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => handlePlayAudio(item.word)}
            aria-label={`Phát âm ${item.word}`}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-all cursor-pointer ${
              isPlaying
                ? "bg-[#0B2F64] text-white border-[#0B2F64] scale-105"
                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-[#0B2F64] hover:border-blue-200"
            }`}
            title="Phát âm tiếng Anh"
          >
            <Volume2 className={`w-3.5 h-3.5 ${isPlaying ? "animate-pulse" : ""}`} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {item.word}
              </span>
              {item.wasCorrectFirstTry === false && (
                <span
                  title="Từ này bạn đã từng trả lời sai trước đó"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/60"
                >
                  <RotateCcw className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                  <span>Đã làm sai trước đó</span>
                </span>
              )}
              {item.wasCorrectFirstTry === true && (
                <span
                  title="Đúng ngay lần đầu"
                  className="inline-flex items-center text-emerald-600"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                </span>
              )}
            </div>
            {item.meaning && (
              <p className="text-xs sm:text-sm text-slate-500 truncate mt-0.5">
                {item.meaning}
              </p>
            )}
          </div>
        </div>

        {/* Right: Stage Badge */}
        <div className="shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.bg}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
            <span>{badge.label}</span>
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`w-full max-w-4xl mx-auto flex flex-col justify-between bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-sm p-6 sm:p-8 gap-5 sm:gap-6 min-h-[500px] sm:min-h-[540px] transition-colors animate-in fade-in-50 duration-300 ${className}`}
    >
      {/* 1. Header Row: Exact Quizlet Checkpoint Header with a Single Primary Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Clean Celebration */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-blue-50 text-[#0B2F64] flex items-center justify-center shrink-0 shadow-2xs">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#0B2F64]" />
          </div>

          <div>
            <span className="text-xs font-bold text-[#0B2F64] tracking-wide uppercase font-numeric">
              Vòng {roundStats.roundIndex} / {Math.max(1, roundStats.totalRounds)}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight mt-0.5">
              {missedTerms.length === 0
                ? "Xuất sắc! Vòng học hoàn hảo!"
                : "Làm tốt lắm! Vòng học hoàn tất!"}
            </h2>
          </div>
        </div>

        {/* Right: Single Primary Continue Button (Exact Quizlet Flow) */}
        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={onProceedNextRound}
            className="group inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-xl font-bold text-sm text-white bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] shadow-sm hover:shadow transition-all cursor-pointer active:scale-98"
          >
            <span>{proceedButtonText}</span>
            <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </div>
      </div>

      {/* 2. Stats Summary Strip (Borderless, Soft, Clean & Airy) */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50/70 py-3.5 sm:py-4 px-2">
        {/* Mastered */}
        <div className="flex flex-col items-center justify-center text-center">
          <span className="text-2xl sm:text-3xl font-black text-emerald-600 font-numeric leading-none">
            {roundStats.masteredCount}
          </span>
          <span className="text-xs font-semibold text-slate-500 mt-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Thành thạo</span>
          </span>
        </div>

        {/* Familiar / In progress */}
        <div className="flex flex-col items-center justify-center text-center">
          <span className="text-2xl sm:text-3xl font-black text-amber-500 font-numeric leading-none">
            {roundStats.familiarCount}
          </span>
          <span className="text-xs font-semibold text-slate-500 mt-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            <span>Đang học</span>
          </span>
        </div>

        {/* Not studied */}
        <div className="flex flex-col items-center justify-center text-center">
          <span className="text-2xl sm:text-3xl font-black text-slate-400 font-numeric leading-none">
            {roundStats.notStudiedCount}
          </span>
          <span className="text-xs font-semibold text-slate-500 mt-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
            <span>Chưa học</span>
          </span>
        </div>
      </div>

      {/* 3. Words Studied in this Round (Grouped by Quizlet Performance) */}
      <div className="flex flex-col gap-4">
        {/* Group A: Needs Practice (Cần củng cố) - Only if any */}
        {missedTerms.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-amber-700 uppercase tracking-wider px-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span>Cần củng cố ({missedTerms.length})</span>
              </span>
              {onRetryMissed && (
                <button
                  type="button"
                  onClick={onRetryMissed}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-900 hover:underline inline-flex items-center gap-1 cursor-pointer normal-case"
                  title="Ôn tập lại ngay các từ vừa làm sai"
                >
                  <RotateCcw className="w-3 h-3 text-amber-600" />
                  <span>Ôn lại ngay</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-amber-200/70 bg-amber-50/20 overflow-hidden shadow-2xs">
              {missedTerms.map((item) => renderWordRow(item))}
            </div>
          </div>
        )}

        {/* Group B: Mastered / Well Known (Đã nắm được) */}
        {masteredInRoundTerms.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-700 uppercase tracking-wider px-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Đã nắm được ({masteredInRoundTerms.length})</span>
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs">
              {masteredInRoundTerms.map((item) => renderWordRow(item))}
            </div>
          </div>
        )}
      </div>

      {/* 4. Bottom Convenience Footer */}
      <div className="flex items-center justify-between pt-3 mt-auto border-t border-slate-100 text-xs text-slate-400 select-none">
        <span className="hidden sm:inline">
          Mẹo: Nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-semibold text-slate-600 border border-slate-200">Enter</kbd> hoặc <kbd className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-semibold text-slate-600 border border-slate-200">Space</kbd> để tiếp tục ngay
        </span>

        <button
          type="button"
          onClick={onProceedNextRound}
          className="ml-auto text-xs font-bold text-[#0B2F64] hover:text-[#164282] hover:underline inline-flex items-center gap-1.5 cursor-pointer py-1"
        >
          <span>{proceedButtonText}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default LearnRoundSummary;
