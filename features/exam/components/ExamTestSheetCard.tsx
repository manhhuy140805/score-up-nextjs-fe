"use client";

import React from "react";
import { TestSheetQuestion, GradedQuestionItem } from "../types";
import {
  Volume2,
  CheckCircle2,
  XCircle,
  HelpCircle,
} from "lucide-react";

interface ExamTestSheetCardProps {
  question: TestSheetQuestion;
  userAnswer: string | number | undefined;
  onSelectChoice: (qId: number, choiceIdx: number) => void;
  onChangeEssay: (qId: number, val: string) => void;
  isReviewMode: boolean;
  gradedInfo?: GradedQuestionItem;
  onPlayAudio: (text: string) => void;
  fontSize: "sm" | "md" | "lg";
}

export function ExamTestSheetCard({
  question,
  userAnswer,
  onSelectChoice,
  onChangeEssay,
  isReviewMode,
  gradedInfo,
  onPlayAudio,
  fontSize,
}: ExamTestSheetCardProps) {
  const isMc = question.questionType === "mc";
  const isCorrect = gradedInfo?.isCorrect;
  const isWrong = gradedInfo?.status === "wrong";
  const isUnanswered = gradedInfo?.status === "unanswered";

  const textSizeClass =
    fontSize === "sm"
      ? "text-sm"
      : fontSize === "lg"
      ? "text-lg sm:text-xl"
      : "text-base sm:text-lg";

  const englishAudioText =
    question.modeDirection === "en_vi"
      ? question.targetWord || question.displayPrompt
      : question.targetWord;

  return (
    <div
      id={`question-card-${question.id}`}
      className={`rounded-2xl border p-4 sm:p-5 bg-white transition-all shadow-2xs ${
        isReviewMode
          ? isCorrect
            ? "border-emerald-200/90"
            : "border-slate-200/90"
          : "border-slate-200/90 hover:border-slate-300"
      }`}
    >
      {/* CARD HEADER */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs sm:text-sm font-extrabold text-slate-500 font-numeric tracking-wide">
          Câu {question.itemIndex}
        </span>

        <div className="flex items-center gap-2">
          {englishAudioText && (
            <button
              type="button"
              onClick={() => onPlayAudio(englishAudioText)}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-[var(--color-primary)] text-slate-500 flex items-center justify-center transition cursor-pointer"
              title="Nghe phát âm"
              aria-label="Nghe phát âm"
            >
              <Volume2 size={14} />
            </button>
          )}

          {isReviewMode && (
            <div>
              {isCorrect && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold">
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  <span>Đúng</span>
                </span>
              )}
              {isWrong && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 text-[11px] font-bold">
                  <XCircle size={12} className="text-rose-600" />
                  <span>Chưa đúng</span>
                </span>
              )}
              {isUnanswered && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80 text-[11px] font-bold">
                  <HelpCircle size={12} className="text-slate-400" />
                  <span>Chưa làm</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* PROMPT */}
      <div className="mb-4">
        <h3
          className={`font-extrabold text-slate-900 leading-snug tracking-tight ${textSizeClass}`}
        >
          {question.displayPrompt}
        </h3>
        {question.ipa && question.modeDirection === "en_vi" && (
          <span className="text-xs text-slate-500 font-mono mt-0.5 inline-block">
            {question.ipa}
          </span>
        )}
      </div>

      {/* ANSWER AREA */}
      {isMc ? (
        /* TRẮC NGHIỆM */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {question.options.map((optText, optIdx) => {
            const letter = ["A", "B", "C", "D"][optIdx] || String(optIdx + 1);
            const isSelected = userAnswer === optIdx;
            const isAnswerKey = optIdx === question.answer;

            let btnStyle =
              "bg-white border-slate-200 hover:bg-slate-50 text-slate-800";

            if (isReviewMode) {
              if (isAnswerKey) {
                btnStyle =
                  "bg-emerald-50 border-emerald-500 text-emerald-900 font-extrabold ring-1 ring-emerald-400";
              } else if (isSelected && !isAnswerKey) {
                btnStyle =
                  "bg-rose-50 border-rose-400 text-rose-900 font-bold line-through opacity-85";
              } else {
                btnStyle =
                  "bg-slate-50/60 border-slate-200/70 text-slate-400 opacity-60";
              }
            } else if (isSelected) {
              btnStyle =
                "bg-blue-50/80 border-[var(--color-primary)] text-[var(--color-primary)] font-bold ring-1 ring-[var(--color-primary)]/30 shadow-2xs";
            }

            return (
              <button
                type="button"
                key={optIdx}
                disabled={isReviewMode}
                onClick={() => onSelectChoice(question.id, optIdx)}
                className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-all flex items-center justify-between gap-2.5 cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? "bg-[var(--color-primary)] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="leading-snug">{optText}</span>
                </div>

                <div className="shrink-0">
                  {isReviewMode ? (
                    isAnswerKey ? (
                      <CheckCircle2 size={16} className="text-emerald-600" />
                    ) : isSelected ? (
                      <XCircle size={16} className="text-rose-600" />
                    ) : null
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* TỰ LUẬN */
        <div>
          {isReviewMode ? (
            <div>
              {isCorrect ? (
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 sm:p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-500">Đáp án của bạn:</span>
                    <strong className="font-extrabold text-emerald-900">
                      "{userAnswer}"
                    </strong>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 shrink-0">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <span>Chính xác</span>
                  </span>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5 space-y-2 text-xs sm:text-sm">
                  {/* Dòng 1: Câu trả lời của người dùng */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className="font-semibold text-slate-500 shrink-0">Bạn đã nhập:</span>
                      <span
                        className={`font-semibold ${
                          typeof userAnswer === "string" && userAnswer.trim()
                            ? "text-rose-600 line-through"
                            : "text-slate-400 italic"
                        }`}
                      >
                        {typeof userAnswer === "string" && userAnswer.trim()
                          ? `"${userAnswer}"`
                          : "(để trống)"}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-rose-600 flex items-center gap-1 shrink-0">
                      <XCircle size={13} />
                      <span>{isUnanswered ? "Chưa làm" : "Chưa đúng"}</span>
                    </span>
                  </div>

                  {/* Dòng 2: Đáp án chuẩn xác */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className="font-semibold text-slate-500 shrink-0">Đáp án chính xác:</span>
                      <strong className="font-extrabold text-emerald-700">
                        "{question.expectedAnswer || question.targetWord || question.targetMeaning}"
                      </strong>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 shrink-0">
                      <CheckCircle2 size={13} className="text-emerald-600" />
                      <span>Đáp án đúng</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <input
                type="text"
                value={typeof userAnswer === "string" ? userAnswer : ""}
                onChange={(e) => onChangeEssay(question.id, e.target.value)}
                placeholder="Nhập câu trả lời..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-blue-500/15 text-xs sm:text-sm font-medium text-slate-900 transition-all shadow-2xs"
              />
            </div>
          )}
        </div>
      )}

      {/* EXPLANATION & CONTEXT (IN REVIEW MODE) */}
      {isReviewMode && (question.explanation || question.example) && (
        <div className="mt-3.5 pt-3 border-t border-slate-100/90 text-xs text-slate-600 space-y-1.5">
          {question.explanation && (
            <div>
              <span className="font-bold text-slate-700 block mb-0.5">
                Giải thích chi tiết:
              </span>
              <p className="leading-relaxed text-slate-600 m-0">
                {question.explanation}
              </p>
            </div>
          )}

          {question.example && (
            <div className="text-slate-600 pt-1 text-[11px] sm:text-xs">
              <span className="font-bold text-slate-700">Ví dụ: </span>
              <span className="italic text-slate-700">&quot;{question.example}&quot;</span>
              {question.exampleVi && (
                <span className="text-slate-500 ml-1.5">({question.exampleVi})</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
