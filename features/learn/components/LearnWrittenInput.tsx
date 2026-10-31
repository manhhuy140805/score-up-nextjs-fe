"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Flag, X, Lightbulb, CornerDownLeft } from "lucide-react";
import { generateMaskedHint } from "../utils";

export interface LearnWrittenInputProps {
  onSubmit: (answer: string) => void;
  onSkip: () => void;
  showFooter?: boolean;
  disabled?: boolean;
  targetAnswer?: string;
  placeholder?: string;
  className?: string;
}

export function LearnWrittenInput({
  onSubmit,
  onSkip,
  showFooter = false,
  disabled = false,
  targetAnswer = "",
  placeholder = "Gõ câu trả lời bằng tiếng Anh...",
  className = "",
}: LearnWrittenInputProps) {
  const [value, setValue] = useState<string>("");
  const [showHint, setShowHint] = useState<boolean>(false);
  const [prevTargetAnswer, setPrevTargetAnswer] = useState<string>(targetAnswer);
  const inputRef = useRef<HTMLInputElement>(null);

  // Safely adjust state during render when targetAnswer changes (React recommended pattern)
  if (prevTargetAnswer !== targetAnswer) {
    setPrevTargetAnswer(targetAnswer);
    setValue("");
    setShowHint(false);
  }

  // Auto-focus input on mount or whenever the target answer changes
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [targetAnswer]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;

    const trimmed = value.trim();
    if (!trimmed) {
      // Re-focus if user tries to submit an empty input
      inputRef.current?.focus();
      return;
    }

    onSubmit(trimmed);
  };

  const handleClear = useCallback(() => {
    setValue("");
    inputRef.current?.focus();
  }, []);

  const targetLength = targetAnswer ? targetAnswer.trim().length : 0;
  const maskedHint = useMemo(() => generateMaskedHint(targetAnswer), [targetAnswer]);

  return (
    <div className={`w-full space-y-3 sm:space-y-4 ${className}`}>
      {/* Form with input and action buttons */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={value}
            disabled={disabled}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck="false"
            className="w-full px-4 sm:px-5 py-3.5 sm:py-4 pr-28 text-base sm:text-lg font-medium rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/20 transition-all shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
          />

          {/* Right Action Cluster inside input */}
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {/* Clear button if text entered */}
            {value.length > 0 && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Xóa nội dung nhập"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Submit button inside input */}
            <button
              type="submit"
              disabled={disabled || !value.trim()}
              aria-label="Kiểm tra đáp án"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#0B2F64] text-white hover:bg-[#164282] active:scale-[0.98] shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#0B2F64] cursor-pointer"
            >
              <span>Kiểm tra</span>
              <CornerDownLeft className="w-3.5 h-3.5 opacity-80 hidden sm:inline-block" />
            </button>
          </div>
        </div>

        {/* Hints and Counter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
          {/* Left: First letter and length hints */}
          <div className="flex items-center gap-2">
            {targetLength > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-700 hover:bg-amber-50 border border-amber-200/80 shadow-2xs transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-3 h-3" />
                  <span>{showHint ? "Ẩn gợi ý" : "Gợi ý"}</span>
                </button>

                {showHint && (
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-mono bg-slate-100 border border-slate-200/70 px-2.5 py-0.5 rounded-lg text-xs shadow-2xs">
                    <span className="font-sans font-medium text-slate-500">Gợi ý:</span>
                    <strong className="text-[#0B2F64] tracking-wider">{maskedHint}</strong>
                  </span>
                )}

                <span className="text-slate-400">•</span>
                <span className="font-numeric">{targetLength} ký tự</span>
              </>
            )}
          </div>

          {/* Right: User input character count */}
          <div className="font-mono text-slate-400 font-numeric text-xs font-semibold">
            {value.length > 0 && `${value.length} ký tự`}
          </div>
        </div>
      </form>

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

export default LearnWrittenInput;
