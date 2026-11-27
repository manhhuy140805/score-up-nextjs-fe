"use client";

import React, { useState, useMemo } from "react";
import { X, Star, Send } from "lucide-react";
import { UserAnswers, FlaggedQuestions, Question } from "@/types";
import {
  getPartStats,
  filterPaletteQuestions,
} from "../utils/examPaletteHelpers";

interface ExamQuestionPaletteProps {
  totalQuestions: number;
  currentQuestionIndex: number;
  userAnswers: UserAnswers;
  flaggedQuestions: FlaggedQuestions;
  isSimulationMode: boolean;
  questionIds?: number[];
  questions?: Question[];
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
  questions,
  solvedQuestionIds,
  wrongQuestionIds,
  onJumpToQuestion,
  onSubmitExam,
  onClose,
}: ExamQuestionPaletteProps) {
  const [activePartTab, setActivePartTab] = useState<number>(0);

  const safeAnswers = useMemo(() => userAnswers || {}, [userAnswers]);
  const safeFlags = flaggedQuestions || {};
  const answeredCount = Object.keys(safeAnswers).filter((k) => {
    const val = safeAnswers[Number(k)];
    return val !== undefined && val !== null && String(val).trim() !== "";
  }).length;
  const flaggedCount = Object.values(safeFlags).filter(Boolean).length;

  const partStats = useMemo(() => {
    if (!questions || questions.length === 0) return null;
    return getPartStats(questions, safeAnswers);
  }, [questions, safeAnswers]);

  const activePartCount = useMemo(() => {
    if (!partStats) return 0;
    return [1, 2, 3, 4, 5, 6, 7].filter((p) => (partStats[p]?.total || 0) > 0).length;
  }, [partStats]);

  const showPartTabs = Boolean(partStats && activePartCount > 1);

  const displayList = useMemo(() => {
    if (questions && questions.length > 0) {
      return filterPaletteQuestions(questions, activePartTab);
    }
    return Array.from({ length: totalQuestions }, (_, idx) => ({
      question: { id: questionIds ? questionIds[idx] : idx + 1 } as Question,
      originalIndex: idx,
    }));
  }, [questions, activePartTab, totalQuestions, questionIds]);

  const groupedByPart = useMemo(() => {
    if (!showPartTabs || activePartTab !== 0) return null;
    const groups: { part: number; items: typeof displayList }[] = [];
    const byPart = new Map<number, typeof displayList>();
    displayList.forEach((item) => {
      const p =
        item.question.part && item.question.part >= 1 && item.question.part <= 7
          ? item.question.part
          : 5;
      if (!byPart.has(p)) byPart.set(p, []);
      byPart.get(p)!.push(item);
    });
    [1, 2, 3, 4, 5, 6, 7].forEach((p) => {
      const items = byPart.get(p);
      if (items && items.length > 0) {
        groups.push({ part: p, items });
      }
    });
    return groups;
  }, [showPartTabs, activePartTab, displayList]);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 sm:p-4 shadow-academic-card flex flex-col h-full">
      {/* MOBILE SHEET HANDLE */}
      {onClose && (
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-2 block sm:hidden" />
      )}

      {/* PALETTE HEADER */}
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-100">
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

      {/* 7 PART TABS (PART 1 -> PART 7) - HIỂN THỊ KHI CÓ > 1 PART */}
      {showPartTabs && partStats && (
        <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-2 scrollbar-none border-b border-slate-100 text-xs">
          <button
            type="button"
            onClick={() => setActivePartTab(0)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
              activePartTab === 0
                ? "bg-[#0B2F64] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tất cả
          </button>
          {[1, 2, 3, 4, 5, 6, 7].map((p) => {
            const stat = partStats[p];
            if (!stat || stat.total === 0) return null;
            const isTabActive = activePartTab === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setActivePartTab(p)}
                className={`px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1 ${
                  isTabActive
                    ? "bg-[#0B2F64] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span>P{p}</span>
                <span
                  className={`text-[9px] px-1 py-0.2 rounded font-normal ${
                    isTabActive ? "bg-white/20 text-white" : "bg-white text-slate-500"
                  }`}
                >
                  {stat.answered}/{stat.total}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* PALETTE QUESTION GRID */}
      <div className="flex-1 overflow-y-auto max-h-[48vh] sm:max-h-[420px] pr-1">
        {displayList.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">
            Không có câu hỏi nào trong Part này.
          </div>
        ) : groupedByPart ? (
          <div className="space-y-3">
            {groupedByPart.map((group) => (
              <div key={group.part} className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${
                      group.part <= 4
                        ? "bg-sky-100 text-sky-800"
                        : "bg-emerald-100 text-emerald-900"
                    }`}
                  >
                    Part {group.part}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold font-numeric">
                    {partStats?.[group.part]?.answered ?? 0}/{group.items.length} câu
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-1.5">
                  {group.items.map(({ question, originalIndex }) => {
                    const qId = question.id;
                    const ansVal = safeAnswers[qId];
                    const isAnswered =
                      ansVal !== undefined && ansVal !== null && String(ansVal).trim() !== "";
                    const isCurrent = originalIndex === currentQuestionIndex;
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
                    } else if (isAnswered) {
                      buttonClass = "bg-blue-50 text-[#0B2F64] border-slate-200 font-bold";
                    }

                    if (isCurrent) {
                      buttonClass = `${buttonClass} ring-2 ring-[#0B2F64] shadow-xs`;
                      if (!isAnswered) {
                        buttonClass =
                          "bg-[#0B2F64] text-white border-transparent shadow-2xs font-extrabold ring-2 ring-[#0B2F64]/40";
                      }
                    }

                    return (
                      <button
                        key={originalIndex}
                        type="button"
                        onClick={() => onJumpToQuestion(originalIndex)}
                        className={`h-8 sm:h-8.5 rounded-lg border text-xs flex items-center justify-center relative transition-all cursor-pointer font-numeric ${buttonClass}`}
                        title={`Part ${group.part} - Câu ${originalIndex + 1}${isFlagged ? " (Đã cắm cờ)" : ""}`}
                      >
                        <span>{originalIndex + 1}</span>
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
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-1.5 sm:gap-1.5">
            {displayList.map(({ question, originalIndex }) => {
              const qId = question.id;
              const ansVal = safeAnswers[qId];
              const isAnswered =
                ansVal !== undefined && ansVal !== null && String(ansVal).trim() !== "";
              const isCurrent = originalIndex === currentQuestionIndex;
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
                  buttonClass =
                    "bg-[#0B2F64] text-white border-transparent shadow-2xs font-extrabold ring-2 ring-[#0B2F64]/40";
                }
              }

              return (
                <button
                  key={originalIndex}
                  type="button"
                  onClick={() => onJumpToQuestion(originalIndex)}
                  className={`h-8 sm:h-8.5 rounded-lg border text-xs flex items-center justify-center relative transition-all cursor-pointer font-numeric ${buttonClass}`}
                  title={`Câu ${originalIndex + 1}${isFlagged ? " (Đã cắm cờ)" : ""}${
                    !isSimulationMode && solvedQuestionIds?.has(qId)
                      ? " - Đúng"
                      : !isSimulationMode && wrongQuestionIds?.has(qId)
                      ? " - Sai"
                      : ""
                  }`}
                >
                  <span>{originalIndex + 1}</span>
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 flex items-center justify-center text-white shadow-2xs">
                      <Star size={8} fill="currentColor" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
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
