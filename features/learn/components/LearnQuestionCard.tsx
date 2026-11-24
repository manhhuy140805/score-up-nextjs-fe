"use client";

import React, { useState } from "react";
import { Volume2, Quote, Flag, RotateCcw } from "lucide-react";
import { LearnQueueItem } from "../types";
import { LearnChoiceList } from "./LearnChoiceList";
import { LearnWrittenInput } from "./LearnWrittenInput";
import { playSpeechAudio } from "@/features/exam/utils/speech";
import { ScoryStreakBadge } from "./ScoryStreakBadge";

export interface LearnQuestionCardProps {
  item: LearnQueueItem;
  onSubmitAnswer: (answer: string) => void;
  onSkip: () => void;
  onPlayAudio?: () => void;
  consecutiveStreak?: number;
  disabled?: boolean;
  selectedChoice?: string | null;
  isPreviouslyWrong?: boolean;
  className?: string;
}

/**
 * Checks whether the text contains Vietnamese diacritics.
 */
function containsVietnamese(text?: string): boolean {
  if (!text) return false;
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text);
}

/**
 * Formats a raw part of speech string into a compact standard label.
 */
function formatPosLabel(pos?: string): string | null {
  if (!pos) return null;
  const clean = pos.toLowerCase().trim();
  if (clean === "noun" || clean === "n") return "danh từ";
  if (clean === "verb" || clean === "v") return "động từ";
  if (clean === "adjective" || clean === "adj") return "tính từ";
  if (clean === "adverb" || clean === "adv") return "trạng từ";
  if (clean === "preposition" || clean === "prep") return "giới từ";
  if (clean === "conjunction" || clean === "conj") return "liên từ";
  return clean;
}

export function LearnQuestionCard({
  item,
  onSubmitAnswer,
  onSkip,
  onPlayAudio,
  consecutiveStreak = 0,
  disabled = false,
  selectedChoice = null,
  isPreviouslyWrong = false,
  className = "",
}: LearnQuestionCardProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Determine if the prompt text is in English
  const isPromptEnglish = Boolean(item.prompt && !containsVietnamese(item.prompt));

  // Determine what English word can be spoken
  const englishWordToSpeak = isPromptEnglish
    ? item.prompt
    : !containsVietnamese(item.correctAnswer)
    ? item.correctAnswer
    : "";

  const handleAudioClick = () => {
    setIsPlayingAudio(true);
    setTimeout(() => setIsPlayingAudio(false), 800);

    if (onPlayAudio) {
      onPlayAudio();
    } else if (englishWordToSpeak) {
      playSpeechAudio(englishWordToSpeak, "en-US", 1.0);
    }
  };

  const posLabel = formatPosLabel(item.pos);

  return (
    <div
      className={`w-full max-w-4xl mx-auto bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-sm p-6 sm:p-8 flex flex-col justify-between min-h-[500px] sm:min-h-[540px] transition-all ${className}`}
    >
      {/* Top Section: Definition/Term Tag + Scory Streak Mascot */}
      <div>
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center gap-2 text-slate-400 text-xs sm:text-sm font-semibold select-none">
            <span>{isPromptEnglish ? "Thuật ngữ" : "Định nghĩa"}</span>
            {(isPromptEnglish || onPlayAudio || englishWordToSpeak) && (
              <button
                type="button"
                onClick={handleAudioClick}
                className="text-slate-400 hover:text-[#0B2F64] transition-colors p-0.5 rounded cursor-pointer"
                title="Phát âm"
                aria-label="Phát âm"
              >
                <Volume2
                  className={`w-4 h-4 ${
                    isPlayingAudio ? "animate-pulse text-[#0B2F64]" : ""
                  }`}
                />
              </button>
            )}
            {posLabel && (
              <span className="text-xs text-slate-400 font-normal italic">
                ({posLabel})
              </span>
            )}
          </div>

          {/* Scory Mascot & Streak Celebration Badge */}
          <ScoryStreakBadge consecutiveStreak={consecutiveStreak} />
        </div>

        {/* Prompt Word / Meaning */}
        <div className="mt-3 sm:mt-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug break-words">
            {item.prompt}
          </h2>
          {isPromptEnglish && item.ipa && (
            <p className="text-sm font-mono text-slate-400 mt-1">
              /{item.ipa}/
            </p>
          )}
        </div>

        {/* Reserved Slot for Mistake Badge (Eliminates Layout Shift) */}
        <div className="h-7 mt-2.5 sm:mt-3 flex items-center">
          {(isPreviouslyWrong || item.isPreviouslyWrong || item.isRetry) ? (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs animate-in fade-in-50 duration-200"
              title="Từ này bạn đã từng trả lời sai trước đó và đang được luyện tập lại"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Đã làm sai trước đó</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Middle Section: Choices + Reserved Example Slot */}
      <div className="mt-6 sm:mt-8 space-y-3.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-400 select-none">
          {item.questionType === "mc" ? "Chọn đáp án đúng" : "Nhập đáp án chính xác"}
        </p>

        {item.questionType === "mc" ? (
          <LearnChoiceList
            options={item.options}
            selectedChoice={selectedChoice}
            onSelectChoice={onSubmitAnswer}
            onSkip={onSkip}
            showFooter={false}
            disabled={disabled}
          />
        ) : (
          <LearnWrittenInput
            key={item.questionId}
            onSubmit={onSubmitAnswer}
            onSkip={onSkip}
            showFooter={false}
            disabled={disabled}
            targetAnswer={item.correctAnswer}
          />
        )}

        {/* Reserved slot for example to eliminate layout shift during correction */}
        {item.example && (
          <div className="pt-2">
            <div className="relative p-3.5 sm:p-4 rounded-xl border border-dashed border-slate-200/80 bg-slate-50/20 overflow-hidden">
              {/* Subtle placeholder indicator */}
              <div className="flex items-center gap-1.5 text-slate-300 text-xs font-medium select-none">
                <Quote className="w-3.5 h-3.5 text-slate-300" />
                <span>Ví dụ ngữ cảnh</span>
              </div>

              {/* Invisible ghost text that accurately matches the example's size */}
              <div
                className="invisible select-none pointer-events-none mt-1 space-y-1"
                aria-hidden="true"
              >
                <p className="text-sm sm:text-base italic font-medium leading-relaxed">
                  &ldquo;{item.example}&rdquo;
                </p>
                {item.exampleVi && (
                  <p className="text-xs sm:text-sm font-medium mt-1">
                    {item.exampleVi}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bar: Keyboard hint on left, "Bạn không biết?" on right */}
      <div className="flex items-center justify-between pt-5 mt-auto border-t border-slate-100">
        <div className="text-xs text-slate-400 font-medium hidden sm:flex items-center gap-1.5 select-none">
          {item.questionType === "mc" ? (
            <>
              <span>Dùng phím</span>
              <kbd className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-100 border border-slate-200 rounded text-slate-600 shadow-2xs">
                1
              </kbd>
              <span>-</span>
              <kbd className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-100 border border-slate-200 rounded text-slate-600 shadow-2xs">
                {item.options?.length || 4}
              </kbd>
              <span>để chọn nhanh</span>
            </>
          ) : (
            <span>Nhấn Enter để kiểm tra đáp án</span>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onSkip}
          className="w-full sm:w-auto ml-auto inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#0B2F64] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Bạn không biết?</span>
        </button>
      </div>
    </div>
  );
}

export default LearnQuestionCard;
