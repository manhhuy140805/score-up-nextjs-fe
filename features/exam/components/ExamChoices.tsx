"use client";

import React from "react";
import IpaBadge from "@/components/IpaBadge";
import { StudyMode } from "@/types";
import { Check, X } from "lucide-react";

interface ExamChoicesProps {
  options: string[];
  selectedChoice: number | null;
  isAnswerConfirmed: boolean;
  isCurrentCorrect: boolean | null;
  correctAnswerIndex: number;
  activeMode: StudyMode;
  isSimulationMode?: boolean;
  fontSize?: "sm" | "md" | "lg";
  onSelectChoice: (index: number) => void;
}

export function ExamChoices({
  options,
  selectedChoice,
  isAnswerConfirmed,
  isCurrentCorrect,
  correctAnswerIndex,
  activeMode,
  isSimulationMode = false,
  fontSize = "md",
  onSelectChoice,
}: ExamChoicesProps) {
  if (!options || options.length === 0) return null;

  return (
    <div className="space-y-2 my-2.5 sm:my-3">
      {options.map((optText: string, optIdx: number) => {
        const isSelected = selectedChoice === optIdx;

        let stateClasses = "border-slate-200/90 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/60";

        if (isSimulationMode) {
          if (isSelected) {
            stateClasses =
              "border-slate-300 bg-blue-50/40 text-[#0B2F64] font-semibold shadow-2xs";
          }
        } else if (isAnswerConfirmed) {
          if (optIdx === correctAnswerIndex) {
            stateClasses =
              "border-slate-200 bg-emerald-50/60 text-emerald-950 font-semibold shadow-2xs";
          } else if (isSelected && !isCurrentCorrect) {
            stateClasses =
              "border-slate-200 bg-rose-50/60 text-rose-950 font-semibold shadow-2xs";
          } else {
            stateClasses = "border-slate-200/60 bg-slate-50/40 text-slate-400 opacity-60";
          }
        } else if (isSelected) {
          stateClasses =
            "border-slate-300 bg-blue-50/40 text-[#0B2F64] font-semibold shadow-2xs";
        }

        const rawOptionWord = optText.replace(/^[A-D]\.\s*/i, "").trim();
        const optionLetter = ["A", "B", "C", "D"][optIdx] || (optIdx + 1).toString();

        const isEnglishChoice =
          (activeMode.includes("vi_en") ||
            activeMode === "standard_mc" ||
            activeMode === "simulation" ||
            activeMode === "standard_mc_practice" ||
            activeMode === "meaning_mc") &&
          !rawOptionWord.includes("Danh từ") &&
          !rawOptionWord.includes("Động từ") &&
          /^[a-zA-Z\s\-\,\/\'\.]+$/.test(rawOptionWord);

        const isInteractive = !isAnswerConfirmed || isSimulationMode;

        return (
          <div
            key={optIdx}
            onClick={() => onSelectChoice(optIdx)}
            className={`w-full py-2.5 px-3 sm:py-2.5 sm:px-3.5 rounded-xl border transition-all flex items-center justify-between gap-2.5 sm:gap-3 ${stateClasses} ${
              isInteractive ? "cursor-pointer active:scale-[0.99]" : "cursor-default"
            }`}
          >
            <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              {/* KÝ HIỆU CHỮ CÁI A, B, C, D */}
              <div
                className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 transition-colors font-numeric ${
                  isAnswerConfirmed && !isSimulationMode
                    ? optIdx === correctAnswerIndex
                      ? "bg-emerald-600 border-transparent text-white"
                      : isSelected && !isCurrentCorrect
                      ? "bg-rose-600 border-transparent text-white"
                      : "border-slate-200 text-slate-400 bg-slate-50"
                    : isSelected
                    ? "bg-[#0B2F64] border-transparent text-white"
                    : "border-slate-200 text-slate-600 bg-slate-50"
                }`}
              >
                {isAnswerConfirmed && !isSimulationMode ? (
                  optIdx === correctAnswerIndex ? (
                    <Check size={14} strokeWidth={2.5} />
                  ) : isSelected && !isCurrentCorrect ? (
                    <X size={14} strokeWidth={2.5} />
                  ) : (
                    optionLetter
                  )
                ) : (
                  optionLetter
                )}
              </div>

              {/* NỘI DUNG ĐÁP ÁN */}
              <span
                className={`${
                  fontSize === "sm"
                    ? "text-xs"
                    : fontSize === "lg"
                    ? "text-sm sm:text-base"
                    : "text-xs sm:text-sm"
                } font-medium leading-snug break-words`}
              >
                {optText.replace(/^[A-D]\.\s*/i, "")}
              </span>
            </div>

            {/* IPA BADGE NẾU CÓ */}
            {isEnglishChoice && (
              <div className="shrink-0">
                <IpaBadge word={rawOptionWord} size="sm" showAudio={false} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
