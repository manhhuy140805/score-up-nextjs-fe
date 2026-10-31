"use client";

import React from "react";
import { StudyMode } from "@/types";

interface ExamEssayInputProps {
  typedAnswer: string;
  isAnswerConfirmed: boolean;
  isCurrentCorrect: boolean | null;
  activeMode: StudyMode;
  essayInputRef: React.RefObject<HTMLInputElement | null>;
  fontSize?: "sm" | "md" | "lg";
  onChange: (value: string) => void;
}

export function ExamEssayInput({
  typedAnswer,
  isAnswerConfirmed,
  isCurrentCorrect,
  activeMode,
  essayInputRef,
  fontSize = "md",
  onChange,
}: ExamEssayInputProps) {
  if (!activeMode.startsWith("meaning_essay")) return null;

  const isEnglishPrompt =
    activeMode === "meaning_essay_en_vi";

  return (
    <div className="my-4 sm:my-5 w-full">
      <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2">
        {isEnglishPrompt ? "Gõ nghĩa tiếng Việt tương ứng:" : "Gõ từ vựng tiếng Anh tương ứng:"}
      </label>
      <div className="relative">
        <input
          ref={essayInputRef}
          type="text"
          disabled={isAnswerConfirmed}
          value={typedAnswer}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            isEnglishPrompt
              ? "Nhập nghĩa tiếng Việt vào đây..."
              : "Nhập từ tiếng Anh vào đây..."
          }
          className={`w-full py-3 px-4 rounded-xl ${
            fontSize === "sm"
              ? "text-sm sm:text-base"
              : fontSize === "lg"
              ? "text-lg sm:text-xl"
              : "text-base sm:text-lg"
          } font-medium border transition-all outline-none ${
            isAnswerConfirmed
              ? isCurrentCorrect
                ? "bg-emerald-50/60 border-slate-300 text-emerald-950 font-semibold"
                : "bg-rose-50/60 border-slate-300 text-rose-950 font-semibold"
              : "bg-white border-slate-300 focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10 text-slate-800"
          }`}
        />
      </div>
    </div>
  );
}
