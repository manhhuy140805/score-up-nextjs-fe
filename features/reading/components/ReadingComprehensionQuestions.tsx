"use client";

import React, { useState } from "react";
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Lightbulb,
  Award,
  ChevronRight
} from "lucide-react";
import type { Question } from "@/types";

export interface ReadingComprehensionQuestionsProps {
  questions?: Question[];
  passageTitle?: string;
  onQuestionClick?: (questionId: number) => void;
}

const OPTION_PREFIXES = ["A", "B", "C", "D"];

export function ReadingComprehensionQuestions({
  questions = [],
  passageTitle,
  onQuestionClick
}: ReadingComprehensionQuestionsProps) {
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // Empty state when there are no questions
  if (!questions || questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shadow-inner">
          <HelpCircle size={28} />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <h4 className="text-base font-semibold text-slate-800">
            Chưa có câu hỏi đọc hiểu đi kèm
          </h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Học phần này hiện chưa có bộ câu hỏi đọc hiểu Part 7. Bạn có thể tập trung
            đọc bài và tra từ vựng mục tiêu ở tab bên cạnh.
          </p>
        </div>
      </div>
    );
  }

  // Answer selection handler
  const handleSelectOption = (questionId: number, optionIndex: number) => {
    if (isSubmitted) return;
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  // Grade calculation
  let correctCount = 0;
  if (isSubmitted) {
    questions.forEach((q) => {
      if (userAnswers[q.id] !== undefined && userAnswers[q.id] === q.answer) {
        correctCount += 1;
      }
    });
  }

  const answeredCount = Object.keys(userAnswers).length;
  const totalCount = questions.length;
  const scorePercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const handleSubmit = () => {
    if (answeredCount === 0) return;
    setIsSubmitted(true);
  };

  const handleReset = () => {
    setUserAnswers({});
    setIsSubmitted(false);
  };

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            Câu hỏi Đọc hiểu TOEIC
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
              {totalCount} câu
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isSubmitted
              ? `Kết quả kiểm tra: ${correctCount}/${totalCount} câu đúng (${scorePercent}%)`
              : `Đã trả lời ${answeredCount}/${totalCount} câu`}
          </p>
        </div>

        {isSubmitted ? (
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                scorePercent >= 80
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : scorePercent >= 50
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              <Award size={14} />
              {scorePercent >= 80 ? "Xuất sắc" : scorePercent >= 50 ? "Đạt yêu cầu" : "Cần ôn lại"}
            </span>
            <button
              onClick={handleReset}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={13} />
              Làm lại
            </button>
          </div>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={answeredCount === 0}
            className={`text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
              answeredCount > 0
                ? "bg-[var(--color-primary)] text-white hover:opacity-95"
                : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
            }`}
          >
            <CheckCircle2 size={14} />
            Kiểm tra đáp án
          </button>
        )}
      </div>

      {/* Questions list */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const selectedOption = userAnswers[q.id];
          const isAnswered = selectedOption !== undefined;
          const isCorrect = isAnswered && selectedOption === q.answer;

          return (
            <div
              key={q.id || idx}
              onClick={() => onQuestionClick && onQuestionClick(q.id)}
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 transition-all hover:border-slate-300"
            >
              {/* Question title & index */}
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md shrink-0">
                  Câu {idx + 1}
                </span>

                {isSubmitted && (
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${
                      isCorrect
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {isCorrect ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {isCorrect ? "Đúng" : "Sai"}
                  </span>
                )}
              </div>

              {/* Question content */}
              <p className="text-sm sm:text-[15px] font-semibold text-slate-800 leading-snug">
                {q.question}
              </p>

              {/* Options */}
              <div className="space-y-2 pt-1">
                {q.options.map((optionText, optIdx) => {
                  const isThisSelected = selectedOption === optIdx;
                  const isThisCorrectAnswer = q.answer === optIdx;

                  let optionStyle =
                    "border-slate-200 bg-slate-50/40 hover:bg-blue-50/40 hover:border-blue-300 text-slate-700";
                  let prefixStyle = "bg-white border-slate-200 text-slate-600";

                  if (isSubmitted) {
                    if (isThisCorrectAnswer) {
                      optionStyle =
                        "border-emerald-500 bg-emerald-50/90 text-emerald-950 font-medium";
                      prefixStyle = "bg-emerald-600 text-white border-emerald-600";
                    } else if (isThisSelected && !isThisCorrectAnswer) {
                      optionStyle =
                        "border-rose-400 bg-rose-50/90 text-rose-950 line-through decoration-rose-400";
                      prefixStyle = "bg-rose-600 text-white border-rose-600";
                    } else {
                      optionStyle = "border-slate-100 bg-slate-50/30 text-slate-400 opacity-60";
                      prefixStyle = "bg-slate-100 border-slate-200 text-slate-400";
                    }
                  } else if (isThisSelected) {
                    optionStyle =
                      "border-blue-600 bg-blue-50/80 text-blue-950 font-medium shadow-xs";
                    prefixStyle = "bg-blue-600 text-white border-blue-600";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isSubmitted}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectOption(q.id, optIdx);
                      }}
                      className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 transition-all cursor-pointer ${optionStyle}`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${prefixStyle}`}
                      >
                        {OPTION_PREFIXES[optIdx] || optIdx + 1}
                      </span>
                      <span className="flex-1 leading-relaxed">{optionText}</span>
                    </button>
                  );
                })}
              </div>

              {/* Explanation (when submitted) */}
              {isSubmitted && q.explanation && (
                <div className="mt-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-950 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900">
                    <Lightbulb size={14} className="text-blue-600 shrink-0" />
                    <span>Giải thích chi tiết:</span>
                  </div>
                  <p className="leading-relaxed pl-5 text-slate-700 whitespace-pre-line">
                    {q.explanation}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
