"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Check, Send } from "lucide-react";

interface ExamFooterProps {
  isSimulationMode?: boolean;
  isAnswerConfirmed: boolean;
  currentQuestionIndex: number;
  totalQuestions: number;
  onConfirmAnswer: () => void;
  onNextQuestion: () => void;
  onPrevQuestion?: () => void;
  onNextDirectQuestion?: () => void;
  onSubmitSimulation?: () => void;
}

export function ExamFooter({
  isSimulationMode = false,
  isAnswerConfirmed,
  currentQuestionIndex,
  totalQuestions,
  onConfirmAnswer,
  onNextQuestion,
  onPrevQuestion,
  onNextDirectQuestion,
  onSubmitSimulation,
}: ExamFooterProps) {
  const isFirst = currentQuestionIndex === 0;
  const isLast = currentQuestionIndex >= totalQuestions - 1;

  if (isSimulationMode) {
    return (
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        {/* NÚT CÂU TRƯỚC */}
        <button
          type="button"
          disabled={isFirst}
          onClick={onPrevQuestion}
          className={`py-2 px-3 sm:py-2.5 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shrink-0 ${
            isFirst
              ? "border-slate-200 text-slate-300 bg-slate-50 cursor-not-allowed"
              : "border-slate-200 text-slate-700 bg-white hover:border-slate-300 hover:bg-slate-50 cursor-pointer shadow-2xs active:scale-98"
          }`}
        >
          <ArrowLeft size={16} />
          <span>Câu trước</span>
        </button>

        {/* NÚT CÂU TIẾP THEO HOẶC NỘP BÀI */}
        {isLast ? (
          <button
            type="button"
            onClick={onSubmitSimulation}
            className="flex-1 sm:flex-initial py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[#0B2F64] font-extrabold text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
          >
            <Send size={15} />
            <span>Nộp bài thi</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNextDirectQuestion}
            className="flex-1 sm:flex-initial py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-xl bg-[#0B2F64] hover:bg-[#164282] text-white font-bold text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
          >
            <span>Câu tiếp theo</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2.5 sm:gap-4">
      {/* NÚT CÂU TRƯỚC TRONG PRACTICE MODE */}
      <button
        type="button"
        disabled={isFirst}
        onClick={onPrevQuestion}
        className={`py-2 px-3 sm:py-2.5 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shrink-0 ${
          isFirst
            ? "border-slate-200 text-slate-300 bg-slate-50 cursor-not-allowed"
            : "border-slate-200 text-slate-700 bg-white hover:border-slate-300 hover:bg-slate-50 cursor-pointer shadow-2xs active:scale-98"
        }`}
      >
        <ArrowLeft size={16} />
        <span>Câu trước</span>
      </button>

      {/* NÚT KIỂM TRA ĐÁP ÁN HOẶC TIẾP TỤC CÂU TIẾP THEO */}
      {!isAnswerConfirmed ? (
        <button
          type="button"
          onClick={onConfirmAnswer}
          className="flex-1 sm:flex-initial py-2 sm:py-2.5 px-3.5 sm:px-5 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[#0B2F64] font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer active:scale-98"
        >
          <Check size={16} strokeWidth={2.5} />
          <span>Kiểm tra đáp án</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onNextQuestion}
          className="flex-1 sm:flex-initial py-2 sm:py-2.5 px-3.5 sm:px-5 rounded-xl bg-[#0B2F64] hover:bg-[#164282] text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer active:scale-98"
        >
          <span>{isLast ? "Hoàn thành bài luyện" : "Câu tiếp theo"}</span>
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
