"use client";

import React, { useEffect, useCallback } from "react";
import { Flag, Check } from "lucide-react";

export interface LearnChoiceListProps {
  options?: string[];
  selectedChoice?: string | null;
  onSelectChoice: (choice: string) => void;
  onSkip?: () => void;
  showFooter?: boolean;
  disabled?: boolean;
  className?: string;
}

export function LearnChoiceList({
  options = [],
  selectedChoice = null,
  onSelectChoice,
  onSkip,
  showFooter = false,
  disabled = false,
  className = "",
}: LearnChoiceListProps) {
  // Handle keyboard shortcuts (1, 2, 3, 4)
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.isComposing) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;

      // Guard against firing when typing inside an active input or textarea
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toUpperCase();
      if (tagName === "INPUT" || tagName === "TEXTAREA" || target?.isContentEditable) {
        return;
      }

      // Check keys 1..4 (or up to options length)
      const keyNumber = parseInt(e.key, 10);
      if (!isNaN(keyNumber) && keyNumber >= 1 && keyNumber <= options.length) {
        e.preventDefault();
        const chosenOption = options[keyNumber - 1];
        if (chosenOption !== undefined) {
          onSelectChoice(chosenOption);
        }
      }
    },
    [disabled, options, onSelectChoice]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!options || options.length === 0) {
    return (
      <div className={`text-center py-6 text-slate-500 ${className}`}>
        Không có lựa chọn nào để hiển thị.
      </div>
    );
  }

  return (
    <div className={`w-full space-y-3 sm:space-y-4 ${className}`}>
      {/* 2x2 Grid of options (matching Quizlet layout) */}
      <div
        role="group"
        aria-label="Danh sách lựa chọn đáp án"
        className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3"
      >
        {options.map((option, idx) => {
          const isSelected = selectedChoice === option;
          const shortcutNumber = idx + 1;

          return (
            <button
              key={`${idx}-${option}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelectChoice(option)}
              aria-label={`Lựa chọn ${shortcutNumber}: ${option}`}
              className={`group relative flex items-center gap-3 p-3.5 sm:p-4 rounded-xl border text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2F64] ${
                isSelected
                  ? "border-[#0B2F64] bg-blue-50/60 text-[#0B2F64] font-bold shadow-2xs ring-1 ring-[#0B2F64]/30"
                  : "border-slate-200/90 bg-white text-slate-800 hover:border-[#0B2F64] hover:bg-slate-50/60 shadow-2xs"
              } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer active:scale-[0.99]"}`}
            >
              {/* Number (1, 2, 3, 4) */}
              <span
                className={`font-bold font-numeric text-xs sm:text-sm w-5 text-center shrink-0 transition-colors ${
                  isSelected
                    ? "text-[#0B2F64]"
                    : "text-slate-400 group-hover:text-[#0B2F64]"
                }`}
              >
                {isSelected ? <Check className="w-4 h-4 stroke-[3] mx-auto text-[#0B2F64]" /> : shortcutNumber}
              </span>

              {/* Option text */}
              <span className="text-sm sm:text-base font-medium leading-snug break-words flex-1">
                {option}
              </span>

              {/* Desktop keyboard hint */}
              <span className="hidden md:inline-flex items-center text-[10px] font-bold font-numeric text-slate-400 uppercase tracking-wider px-1 py-0.5 rounded border border-slate-200/70 bg-slate-50 opacity-0 group-hover:opacity-100 transition-opacity">
                {shortcutNumber}
              </span>
            </button>
          );
        })}
      </div>

      {/* Optional Footer inside Card if rendered standalone */}
      {showFooter && onSkip && (
        <div className="flex items-center justify-end gap-3 pt-1 select-none">
          <button
            type="button"
            className="p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            title="Báo cáo câu hỏi"
            aria-label="Báo cáo câu hỏi"
          >
            <Flag className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onSkip}
            className="text-xs sm:text-sm font-semibold text-[#0B2F64]/80 hover:text-[#0B2F64] hover:underline transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Bạn không biết?
          </button>
        </div>
      )}
    </div>
  );
}

export default LearnChoiceList;
