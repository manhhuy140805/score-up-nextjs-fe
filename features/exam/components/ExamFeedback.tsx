"use client";

import React from "react";
import { StudyMode } from "@/types";
import { TransformedQuestion } from "../types";
import { CheckCircle2, AlertCircle, Loader2, Lightbulb, BookOpen, FileText } from "lucide-react";
import {
  getQuestionDisplayExample,
  getQuestionDisplayExampleVi,
  getCompletedQuestion,
  getQuestionTranslation,
  getQuestionExplanation,
} from "../utils/textHelpers";

interface ExamFeedbackProps {
  currentQ: TransformedQuestion;
  activeMode: StudyMode;
  isCurrentCorrect: boolean | null;
  autoTranslations: Record<number, string>;
  translatingQuestionIds: Set<number>;
}

export function ExamFeedback({
  currentQ,
  activeMode,
  isCurrentCorrect,
  autoTranslations,
  translatingQuestionIds,
}: ExamFeedbackProps) {
  const isVocab =
    activeMode !== "standard_mc" &&
    activeMode !== "simulation" &&
    activeMode !== "standard_mc_practice";
  const exampleText = getQuestionDisplayExample(currentQ);
  const exampleViText = getQuestionDisplayExampleVi(currentQ);
  const completedQuestion = getCompletedQuestion(currentQ);
  const translation =
    getQuestionTranslation(currentQ) || autoTranslations[currentQ.id];
  const explanation = getQuestionExplanation(currentQ);

  return (
    <div className="mt-3.5 sm:mt-4 p-3.5 sm:p-4.5 rounded-xl border border-slate-200/80 bg-white shadow-2xs space-y-2.5 sm:space-y-3 transition-all animate-fadeIn">
      {/* STATUS HEADER - MINIMALIST & PROFESSIONAL */}
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
            isCurrentCorrect
              ? "bg-emerald-50 text-emerald-800"
              : "bg-rose-50 text-rose-800"
          }`}
        >
          {isCurrentCorrect ? (
            <>
              <CheckCircle2 size={14} className="text-emerald-700" />
              <span>Đáp án chính xác</span>
            </>
          ) : (
            <>
              <AlertCircle size={14} className="text-rose-700" />
              <span>Đáp án chưa chính xác</span>
            </>
          )}
        </span>
      </div>

      {isVocab ? (
        /* CHẾ ĐỘ TỪ VỰNG: VÍ DỤ VÀ DỊCH NGHĨA LIÊN KẾT */
        Boolean(exampleText || exampleViText) && (
          <div className="p-3 sm:p-3.5 rounded-lg bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <BookOpen size={13} className="text-slate-400 shrink-0" />
              <span>Ví dụ & Dịch nghĩa</span>
            </div>
            {exampleText && (
              <p className="text-xs sm:text-sm italic text-slate-800 m-0 leading-relaxed">
                &quot;{exampleText}&quot;
              </p>
            )}
            {exampleViText && (
              <p className="text-xs sm:text-sm italic text-slate-600 m-0 leading-relaxed pt-1.5 border-t border-slate-100">
                {exampleViText}
              </p>
            )}
          </div>
        )
      ) : (
        /* CHẾ ĐỘ LUYỆN ĐỀ / THI THỬ: */
        <div className="space-y-2 sm:space-y-2.5">
          {/* 1. KHỐI GIẢI THÍCH CHI TIẾT (NỔI BẬT) */}
          {explanation && (
            <div className="p-3 sm:p-3.5 rounded-lg bg-white border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B2F64]">
                <Lightbulb size={14} className="text-amber-500 shrink-0" />
                <span>Giải thích chi tiết</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-800 font-normal leading-relaxed whitespace-pre-line m-0">
                {explanation}
              </p>
            </div>
          )}

          {/* 2. KHỐI LIÊN KẾT: CÂU HOÀN CHỈNH & DỊCH NGHĨA */}
          {Boolean(completedQuestion || translation || translatingQuestionIds.has(currentQ.id)) && (
            <div className="p-3 sm:p-3.5 rounded-lg bg-white border border-slate-200/80 shadow-2xs space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <BookOpen size={13} className="text-slate-400 shrink-0" />
                <span>Câu hoàn chỉnh & Dịch nghĩa</span>
              </div>

              {completedQuestion && (
                <p className="text-xs sm:text-sm font-semibold text-slate-900 m-0 leading-relaxed">
                  {completedQuestion}
                </p>
              )}

              {translation ? (
                <div className="pt-1.5 border-t border-slate-100">
                  <p className="text-xs sm:text-sm italic text-slate-600 m-0 leading-relaxed">
                    {translation}
                  </p>
                </div>
              ) : translatingQuestionIds.has(currentQ.id) ? (
                <div className="pt-1.5 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 size={13} className="animate-spin text-slate-500" />
                  <span>Đang tải bản dịch tiếng Việt...</span>
                </div>
              ) : null}
            </div>
          )}

          {/* 3. TRANSCRIPT NẾU CÓ (PART 1-4) */}
          {currentQ.transcript && (
            <div className="p-3 sm:p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <FileText size={13} className="text-blue-600 shrink-0" />
                <span>Lời thoại bài nghe (Transcript)</span>
              </div>
              <p className="text-xs sm:text-sm italic text-slate-700 leading-relaxed whitespace-pre-line m-0">
                {currentQ.transcript}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
