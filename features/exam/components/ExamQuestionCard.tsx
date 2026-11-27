"use client";

import React from "react";
import { Star, Volume2, Headphones, BookOpen } from "lucide-react";
import IpaBadge from "@/components/IpaBadge";
import { StudyMode } from "@/types";
import { TransformedQuestion } from "../types";

interface ExamQuestionCardProps {
  currentQ: TransformedQuestion;
  currentQuestionIndex: number;
  originalTotalQuestions: number;
  isVocabExercise: boolean;
  englishWord: string;
  promptText: string;
  activeMode: StudyMode;
  isAnswerConfirmed: boolean;
  isFlagged: boolean;
  fontSize?: "sm" | "md" | "lg";
  questionTimeLeft?: number;
  quizDuration?: number;
  hidePassageInCard?: boolean;
  onToggleFlag: () => void;
  onPlayAudio: () => void;
}

export function ExamQuestionCard({
  currentQ,
  currentQuestionIndex,
  originalTotalQuestions,
  isVocabExercise,
  englishWord,
  promptText,
  activeMode,
  isAnswerConfirmed,
  isFlagged,
  fontSize = "md",
  questionTimeLeft,
  quizDuration = 12,
  hidePassageInCard = false,
  onToggleFlag,
  onPlayAudio,
}: ExamQuestionCardProps) {
  const showIpaAndAudio =
    (activeMode === "pos" ||
      activeMode.includes("en_vi") ||
      isAnswerConfirmed ||
      (typeof promptText === "string" && /^[a-zA-Z\s\-\,\/\.]+$/.test(promptText.trim()))) &&
    !!englishWord;

  const partNumber =
    typeof currentQ.part === "number" && currentQ.part >= 1 && currentQ.part <= 7
      ? currentQ.part
      : null;

  const cleanPartLabel = (() => {
    if (isVocabExercise) {
      return currentQ.partLabel || "Từ vựng";
    }
    if (partNumber !== null) {
      if (currentQ.partName && !/^part\s*\d+$/i.test(currentQ.partName.trim())) {
        return currentQ.partName.toLowerCase().includes(`part ${partNumber}`)
          ? currentQ.partName
          : `Part ${partNumber} • ${currentQ.partName}`;
      }
      return `Part ${partNumber}`;
    }
    if (currentQ.partName) return currentQ.partName;
    return currentQ.partLabel || "Part 5";
  })();

  return (
    <div className="w-full">
      {/* THẺ HEADER THÔNG TIN CÂU HỎI */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 sm:mb-3 border-b border-slate-200/80 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-[#0B2F64] text-xs font-bold uppercase tracking-wide font-numeric shrink-0 whitespace-nowrap shadow-2xs">
            Câu {currentQuestionIndex + 1} / {originalTotalQuestions}
          </span>
          {!isVocabExercise && partNumber !== null ? (
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider truncate ${
                partNumber <= 4
                  ? "bg-sky-100/90 text-sky-800 border border-sky-200/70"
                  : "bg-emerald-100/80 text-emerald-900 border border-emerald-200/70"
              }`}
              title={cleanPartLabel}
            >
              {cleanPartLabel}
            </span>
          ) : (
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
              {cleanPartLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleFlag}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap shadow-2xs ${
            isFlagged
              ? "text-amber-800 bg-amber-50 border border-amber-200/80"
              : "text-slate-600 bg-white border border-slate-200/80 hover:bg-slate-50"
          }`}
          title={isFlagged ? "Bỏ cắm cờ câu này" : "Cắm cờ câu hỏi để xem lại sau"}
        >
          <Star size={14} fill={isFlagged ? "currentColor" : "none"} className="shrink-0" />
          <span>{isFlagged ? "Đã cắm cờ" : "Cắm cờ"}</span>
        </button>
      </div>

      {/* QUIZ PER-QUESTION TIMER BAR */}
      {activeMode === "quiz" && questionTimeLeft !== undefined && (
        <div className="mb-3 px-0.5">
          <div className="flex items-center justify-between text-xs font-bold mb-1">
            <span className="text-slate-500">Thời gian phản xạ:</span>
            <span className={`font-mono font-extrabold ${questionTimeLeft <= 3 ? "text-rose-600 animate-pulse" : questionTimeLeft <= 6 ? "text-amber-600" : "text-emerald-600"}`}>⏱ {questionTimeLeft}s</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200/80">
            <div className={`h-full transition-all duration-300 ease-linear rounded-full ${questionTimeLeft <= 3 ? "bg-rose-500" : questionTimeLeft <= 6 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.max(0, Math.min(100, (questionTimeLeft / quizDuration) * 100))}%` }} />
          </div>
        </div>
      )}

      {/* NỘI DUNG ĐỀ BÀI */}
      {isVocabExercise ? (
        <div className="flex flex-col items-center justify-center py-3.5 sm:py-5 my-1.5 text-center bg-white border border-slate-200/80 rounded-xl shadow-2xs px-4">
          <h2
            className={`${
              fontSize === "sm"
                ? "text-xl sm:text-2xl"
                : fontSize === "lg"
                ? "text-3xl sm:text-4xl"
                : "text-2xl sm:text-3xl"
            } font-extrabold text-[#0B2F64] tracking-tight m-0`}
          >
            {promptText}
          </h2>

          {showIpaAndAudio && (
            <div className="flex items-center gap-2 mt-2">
              <IpaBadge
                word={englishWord}
                pos={currentQ.pos}
                fallbackIpa={currentQ.ipa}
                size="md"
              />
              <button
                type="button"
                onClick={onPlayAudio}
                className="w-8.5 h-8.5 rounded-full bg-slate-100 hover:bg-[var(--color-accent)] text-[#0B2F64] flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105"
                title="Nghe phát âm"
                aria-label="Nghe phát âm"
              >
                <Volume2 size={16} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 mb-2.5 sm:mb-3">
          {/* AUDIO PLAYER (PART 1–4) */}
          {currentQ.audioUrl && (
            <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2F64] shrink-0">
                <Headphones size={15} className="text-sky-600" />
                <span>Audio câu hỏi</span>
              </div>
              <audio
                key={`${currentQ.id}-${currentQ.audioUrl}`}
                controls
                preload="metadata"
                src={currentQ.audioUrl}
                className="w-full h-9"
              />
            </div>
          )}

          {/* HÌNH ẢNH (PART 1 / PART 7) */}
          {currentQ.imageUrl && (!hidePassageInCard || !currentQ.passage) && (
            <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentQ.imageUrl}
                alt={`Hình minh họa câu ${currentQuestionIndex + 1}`}
                className="max-h-72 w-auto rounded-lg object-contain"
              />
            </div>
          )}

          {/* ĐOẠN VĂN (KHI KHÔNG HIỂN THỊ Ở CỘT TRÁI RIÊNG) */}
          {!hidePassageInCard && currentQ.passage && (
            <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs space-y-2 max-h-72 overflow-y-auto">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0B2F64]">
                <BookOpen size={14} className="text-emerald-600 shrink-0" />
                <span>{currentQ.passageTitle || "Đoạn văn đọc hiểu"}</span>
              </div>
              <div
                className={`${
                  fontSize === "sm"
                    ? "text-xs"
                    : fontSize === "lg"
                      ? "text-sm sm:text-base"
                      : "text-xs sm:text-sm"
                } text-slate-700 leading-relaxed whitespace-pre-line font-normal`}
              >
                {currentQ.passage}
              </div>
            </div>
          )}

          {/* NỘI DUNG CÂU HỎI */}
          <div
            className={`p-3.5 sm:p-4.5 rounded-xl bg-white border border-slate-200/80 text-slate-900 ${
              fontSize === "sm"
                ? "text-xs sm:text-sm"
                : fontSize === "lg"
                  ? "text-base sm:text-lg"
                  : "text-sm sm:text-base"
            } font-semibold leading-relaxed shadow-2xs`}
          >
            {promptText}
          </div>
        </div>
      )}
    </div>
  );
}
