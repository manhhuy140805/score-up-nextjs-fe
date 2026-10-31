"use client";

import React from "react";
import { X, Star, Send } from "lucide-react";
import { UserAnswers, FlaggedQuestions } from "@/types";

interface ExamQuestionPaletteProps {
  totalQuestions: number;
  currentQuestionIndex: number;
  userAnswers: UserAnswers;
  flaggedQuestions: FlaggedQuestions;
  isSimulationMode: boolean;
  questionIds?: number[];
  solvedQuestionIds?: Set<number>;
  wrongQuestionIds?: Set<number>;
  onJumpToQuestion: (index: number) => void;
  onSubmitExam?: () => void;
  onClose?: () => void;
}

export function ExamQuestionPalette({
  totalQuestions,
  currentQuestionIndex,
  userAnswers = {},
  flaggedQuestions = {},
  isSimulationMode,
  questionIds,
  solvedQuestionIds,
  wrongQuestionIds,
  onJumpToQuestion,
  onSubmitExam,
  onClose,
}: ExamQuestionPaletteProps) {
  const safeAnswers = userAnswers || {};
  const safeFlags = flaggedQuestions || {};
  const answeredCount = Object.keys(safeAnswers).filter((k) => {
    const val = safeAnswers[Number(k)];
    return val !== undefined && val !== null && String(val).trim() !== "";
  }).length;
  const flaggedCount = Object.values(safeFlags).filter(Boolean).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 sm:p-4 shadow-academic-card flex flex-col h-full">
      {/* MOBILE SHEET HANDLE */}
      {onClose && (
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-2 block sm:hidden" />
      )}

      {/* PALETTE HEADER */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2F64] m-0">
            Danh sách câu hỏi
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 m-0 font-numeric">
            Đã làm: <strong className="text-slate-800">{answeredCount}</strong> / {totalQuestions}
            {flaggedCount > 0 && (
              <span className="text-amber-600 ml-2 font-semibold">
                &bull; {flaggedCount} cắm cờ
              </span>
            )}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Đóng bảng câu hỏi"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* PALETTE QUESTION GRID */}
      <div className="flex-1 overflow-y-auto max-h-[48vh] sm:max-h-[420px] pr-1">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-1.5">
          {Array.from({ length: totalQuestions }, (_, idx) => {
            const qId = questionIds ? questionIds[idx] : idx + 1;
            const ansVal = safeAnswers[qId];
            const isAnswered =
              ansVal !== undefined && ansVal !== null && String(ansVal).trim() !== "";
            const isCurrent = idx === currentQuestionIndex;
            const isFlagged = !!safeFlags[qId];

            let buttonClass = "bg-white text-slate-600 border-slate-200 hover:border-slate-300";

            if (!isSimulationMode) {
              if (solvedQuestionIds?.has(qId)) {
                buttonClass = "bg-emerald-50 text-emerald-800 border-slate-200 font-bold";
              } else if (wrongQuestionIds?.has(qId)) {
                buttonClass = "bg-rose-50 text-rose-800 border-slate-200 font-bold";
              } else if (isAnswered) {
                buttonClass = "bg-blue-50 text-[#0B2F64] border-slate-200 font-bold";
              }
            } else {
              if (isAnswered) {
                buttonClass = "bg-blue-50 text-[#0B2F64] border-slate-200 font-bold";
              }
            }

            if (isCurrent) {
              buttonClass = `${buttonClass} ring-2 ring-[#0B2F64] shadow-xs`;
              if (!isAnswered) {
                buttonClass = "bg-[#0B2F64] text-white border-transparent shadow-2xs font-extrabold ring-2 ring-[#0B2F64]/40";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onJumpToQuestion(idx)}
                className={`h-8 sm:h-8.5 rounded-lg border text-xs flex items-center justify-center relative transition-all cursor-pointer font-numeric ${buttonClass}`}
                title={`Câu ${idx + 1}${isFlagged ? " (Đã cắm cờ)" : ""}${
                  !isSimulationMode && solvedQuestionIds?.has(qId)
                    ? " - Đúng"
                    : !isSimulationMode && wrongQuestionIds?.has(qId)
                    ? " - Sai"
                    : ""
                }`}
              >
                <span>{idx + 1}</span>
                {isFlagged && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 flex items-center justify-center text-white shadow-2xs">
                    <Star size={8} fill="currentColor" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* PALETTE LEGEND */}
      <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        {!isSimulationMode ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              <span>Đúng</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
              <span>Sai</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
              <span>Chưa làm</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              <span>Đã làm</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
              <span>Chưa làm</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
              <span>Cắm cờ</span>
            </div>
          </>
        )}
      </div>

      {/* NÚT NỘP BÀI NHANH TRONG PALETTE */}
      {isSimulationMode && onSubmitExam && (
        <div className="pt-2.5 mt-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onSubmitExam}
            className="w-full py-2 px-3 sm:py-2.5 sm:px-4 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[#0B2F64] font-extrabold text-xs uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98"
          >
            <Send size={14} />
            <span>NỘP BÀI THI</span>
          </button>
        </div>
      )}
    </div>
  );
}
