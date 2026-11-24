"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X,
  Check,
  Volume2,
  ArrowRight,
  Quote,
  CheckCircle2,
  Sparkles,
  Keyboard,
  RotateCcw,
} from "lucide-react";
import { LearnQueueItem } from "../types";
import { playSpeechAudio } from "@/features/exam/utils/speech";
import { evaluateAnswer } from "../utils/learnRoundHelper";
import { ScoryStreakBadge } from "./ScoryStreakBadge";
import { ScoryEmberCanvas } from "./ScoryEmberCanvas";

export interface LearnCorrectionViewProps {
  item: LearnQueueItem;
  lastUserAnswer: string | null;
  isCorrect?: boolean | null;
  isPreviouslyWrong?: boolean;
  consecutiveStreak?: number;
  onContinue: () => void;
  onPlayAudio?: () => void;
  className?: string;
}

/**
 * Checks whether the text contains Vietnamese diacritics.
 */
function containsVietnamese(text?: string): boolean {
  if (!text) return false;
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text);
}

/**
 * Formats a raw part of speech string into a compact standard label.
 */
function formatPosLabel(pos?: string): string | null {
  if (!pos) return null;
  const clean = pos.toLowerCase().trim();
  if (clean === "noun" || clean === "n") return "danh từ";
  if (clean === "verb" || clean === "v") return "động từ";
  if (clean === "adjective" || clean === "adj") return "tính từ";
  if (clean === "adverb" || clean === "adv") return "trạng từ";
  if (clean === "preposition" || clean === "prep") return "giới từ";
  if (clean === "conjunction" || clean === "conj") return "liên từ";
  return clean;
}

export function LearnCorrectionView({
  item,
  lastUserAnswer,
  isCorrect = false,
  isPreviouslyWrong = false,
  consecutiveStreak = 0,
  onContinue,
  onPlayAudio,
  className = "",
}: LearnCorrectionViewProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isPlayingExampleAudio, setIsPlayingExampleAudio] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [prevQuestionId, setPrevQuestionId] = useState(item.questionId);
  const practiceInputRef = useRef<HTMLInputElement>(null);

  // Reset typed input when question changes
  if (prevQuestionId !== item.questionId) {
    setPrevQuestionId(item.questionId);
    setTypedInput("");
  }

  // Determine if prompt is in English
  const isPromptEnglish = Boolean(item.prompt && !containsVietnamese(item.prompt));

  // Determine what English word can be spoken
  const englishWordToSpeak = isPromptEnglish
    ? item.prompt
    : !containsVietnamese(item.correctAnswer)
    ? item.correctAnswer
    : "";

  const isWrittenMode = item.questionType === "written";

  // In written mode, validate user practice typing (if answer was correct, automatically matched)
  const isTypedMatch = useMemo(() => {
    if (!isWrittenMode || isCorrect) return true;
    return evaluateAnswer(typedInput, item.correctAnswer, false);
  }, [isWrittenMode, isCorrect, typedInput, item.correctAnswer]);

  // Focus practice input automatically when in written mode (only if answer was incorrect)
  useEffect(() => {
    if (isWrittenMode && !isCorrect) {
      const timer = setTimeout(() => {
        practiceInputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isWrittenMode, isCorrect, item.questionId]);

  // Handle Enter or Space key press to continue
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;

      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (e.key === "Enter" || (e.key === " " && !isInput)) {
        if (isWrittenMode && !isTypedMatch) {
          return;
        }
        e.preventDefault();
        onContinue();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isWrittenMode, isTypedMatch, onContinue]);

  const handleAudioClick = () => {
    setIsPlayingAudio(true);
    setTimeout(() => setIsPlayingAudio(false), 800);

    if (onPlayAudio) {
      onPlayAudio();
    } else if (englishWordToSpeak) {
      playSpeechAudio(englishWordToSpeak, "en-US", 1.0);
    }
  };

  const handleExampleAudioClick = () => {
    if (!item.example) return;
    setIsPlayingExampleAudio(true);
    setTimeout(() => setIsPlayingExampleAudio(false), 1200);
    playSpeechAudio(item.example, "en-US", 1.0);
  };

  const posLabel = formatPosLabel(item.pos);
  const isSkipAnswer = !lastUserAnswer || !lastUserAnswer.trim();
  const hasOptions = Array.isArray(item.options) && item.options.length > 0;

  return (
    <div
      className={`w-full max-w-4xl mx-auto bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-sm p-6 sm:p-8 flex flex-col justify-between min-h-[500px] sm:min-h-[540px] transition-all relative overflow-hidden ${className}`}
    >
      {/* Hiệu ứng tàn lửa than hồng bung tỏa khi đạt chuỗi 3+ */}
      {isCorrect && consecutiveStreak >= 3 && (
        <ScoryEmberCanvas
          key={`ember-burst-${consecutiveStreak}-${item.questionId}`}
          streak={consecutiveStreak}
        />
      )}

      {/* Top Section: Prompt Term / Definition (Matching QuestionCard) */}
      <div>
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center gap-2 text-slate-400 text-xs sm:text-sm font-semibold select-none">
            <span>{isPromptEnglish ? "Thuật ngữ" : "Định nghĩa"}</span>
            {(isPromptEnglish || onPlayAudio || englishWordToSpeak) && (
              <button
                type="button"
                onClick={handleAudioClick}
                className="text-slate-400 hover:text-[#0B2F64] transition-colors p-0.5 rounded cursor-pointer"
                title="Phát âm từ"
                aria-label="Phát âm từ"
              >
                <Volume2
                  className={`w-4 h-4 ${
                    isPlayingAudio ? "animate-pulse text-[#0B2F64]" : ""
                  }`}
                />
              </button>
            )}
            {posLabel && (
              <span className="text-xs text-slate-400 font-normal italic">
                ({posLabel})
              </span>
            )}
          </div>

          {/* Scory Mascot & Streak Celebration Badge */}
          <ScoryStreakBadge consecutiveStreak={consecutiveStreak} />
        </div>

        {/* Prompt Word / Meaning */}
        <div className="mt-3 sm:mt-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug break-words">
            {item.prompt}
          </h2>
          {isPromptEnglish && item.ipa && (
            <p className="text-sm font-mono text-slate-400 mt-1">
              /{item.ipa}/
            </p>
          )}
        </div>

        {/* Reserved Slot for Mistake Badge (Eliminates Layout Shift) */}
        <div className="h-7 mt-2.5 sm:mt-3 flex items-center">
          {(isPreviouslyWrong || item.isPreviouslyWrong || item.isRetry) ? (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs animate-in fade-in-50 duration-200"
              title="Từ này bạn đã từng trả lời sai trước đó và đang được luyện tập lại"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Đã làm sai trước đó</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Middle Section: Feedback Subtitle + Answers + Example */}
      <div className="mt-6 sm:mt-8 space-y-3.5">
        {/* Feedback subtitle */}
        {isCorrect ? (
          <p className="text-xs sm:text-sm font-semibold text-emerald-600 select-none flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Chính xác! Rất tốt!</span>
          </p>
        ) : (
          <p className="text-xs sm:text-sm font-semibold text-amber-600 select-none">
            Đừng lo, bạn vẫn đang học mà!
          </p>
        )}

        {/* Multiple Choice Format: 2x2 grid with wrong (X) and correct (Check) highlighted */}
        {!isWrittenMode && hasOptions ? (
          <div
            role="group"
            aria-label="Kết quả câu hỏi trắc nghiệm"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3"
          >
            {item.options!.map((option, idx) => {
              const isCorrectOption = option.trim().toLowerCase() === item.correctAnswer.trim().toLowerCase();
              const isSelectedWrong =
                !isCorrect &&
                Boolean(
                  lastUserAnswer &&
                  lastUserAnswer.trim().toLowerCase() === option.trim().toLowerCase()
                );
              const shortcutNumber = idx + 1;

              let cardStyle = "border-slate-200/90 bg-slate-50/50 text-slate-400 opacity-60";
              if (isCorrectOption) {
                cardStyle = "border-2 border-emerald-500 bg-emerald-50/60 text-slate-900 font-bold shadow-2xs";
              } else if (isSelectedWrong) {
                cardStyle = "border-2 border-orange-500 bg-orange-50/50 text-slate-900 font-semibold shadow-2xs";
              }

              return (
                <div
                  key={`${idx}-${option}`}
                  className={`relative flex items-center gap-3 p-3.5 sm:p-4 rounded-xl border text-left transition-all ${cardStyle}`}
                >
                  {/* Status Icon or Shortcut Number */}
                  <span className="w-5 text-center shrink-0 flex items-center justify-center">
                    {isCorrectOption ? (
                      <Check className="w-5 h-5 text-emerald-600 stroke-[3]" />
                    ) : isSelectedWrong ? (
                      <X className="w-5 h-5 text-orange-600 stroke-[2.5]" />
                    ) : (
                      <span className="font-bold font-numeric text-xs sm:text-sm text-slate-400">
                        {shortcutNumber}
                      </span>
                    )}
                  </span>

                  {/* Option Text */}
                  <span className="text-sm sm:text-base leading-snug break-words flex-1">
                    {option}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          /* Written Mode: User Answer vs Correct Answer */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {!isCorrect && (
              <div className="flex items-center gap-3 p-3.5 sm:p-4 rounded-xl border-2 border-orange-500 bg-orange-50/50 text-slate-900 shadow-2xs">
                <span className="w-5 text-center shrink-0 flex items-center justify-center">
                  <X className="w-5 h-5 text-orange-600 stroke-[2.5]" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                    Câu trả lời của bạn
                  </p>
                  <p
                    className={`text-sm sm:text-base font-semibold break-words mt-0.5 ${
                      isSkipAnswer ? "text-orange-600/80 italic" : "line-through text-slate-900"
                    }`}
                  >
                    {isSkipAnswer ? "Chưa có câu trả lời (Tôi chưa biết)" : lastUserAnswer}
                  </p>
                </div>
              </div>
            )}

            {/* Correct Answer Card */}
            <div
              className={`flex items-center gap-3 p-3.5 sm:p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50/60 text-slate-900 font-bold shadow-2xs ${
                isCorrect ? "sm:col-span-2" : ""
              }`}
            >
              <span className="w-5 text-center shrink-0 flex items-center justify-center">
                <Check className="w-5 h-5 text-emerald-600 stroke-[3]" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Đáp án chính xác
                </p>
                <p className="text-sm sm:text-base font-bold text-slate-900 break-words mt-0.5">
                  {item.correctAnswer}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Example Sentence Section ("và ví dụ ngay phía dưới") */}
        {item.example && (
          <div className="pt-2">
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80 shadow-2xs animate-in fade-in-50 duration-200">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 select-none">
                  <Quote className="w-3.5 h-3.5 text-[#0B2F64]" />
                  <span>Ví dụ:</span>
                </p>
                <button
                  type="button"
                  onClick={handleExampleAudioClick}
                  className="text-slate-400 hover:text-[#0B2F64] transition-colors p-0.5 rounded cursor-pointer"
                  title="Nghe câu ví dụ"
                  aria-label="Nghe câu ví dụ"
                >
                  <Volume2
                    className={`w-4 h-4 ${
                      isPlayingExampleAudio ? "animate-pulse text-[#0B2F64]" : ""
                    }`}
                  />
                </button>
              </div>
              <p className="text-sm sm:text-base text-slate-800 italic font-medium leading-relaxed">
                &ldquo;{item.example}&rdquo;
              </p>
              {item.exampleVi && (
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                  {item.exampleVi}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Written Mode Reinforcement: User types correct word if incorrect */}
        {isWrittenMode && !isCorrect && (
          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-2.5 shadow-2xs">
            <div className="flex items-center gap-2 text-[#0B2F64] text-xs sm:text-sm font-bold">
              <Keyboard className="w-4 h-4 text-[#0B2F64]" />
              <span>Gõ lại đáp án đúng để tiếp tục:</span>
            </div>

            <div className="relative">
              <input
                ref={practiceInputRef}
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={`Gõ: "${item.correctAnswer}"`}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck="false"
                className={`w-full px-4 py-2.5 pr-10 text-base font-medium rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all shadow-2xs ${
                  isTypedMatch
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-slate-300 focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/20"
                }`}
              />
              {isTypedMatch && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              )}
            </div>

            {isTypedMatch ? (
              <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Chính xác! Nhấn Enter hoặc nút bên dưới để tiếp tục.
              </p>
            ) : (
              <p className="text-xs text-slate-600">
                Gợi ý: Cần gõ đúng chính tả từ <strong className="font-mono text-[#0B2F64]">{item.correctAnswer}</strong> để ghi nhớ vào não bộ.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Bar: Keyboard hint on left, "Tiếp tục" button on right */}
      <div className="flex items-center justify-between pt-5 mt-auto border-t border-slate-100">
        <div className="text-xs text-slate-400 font-medium hidden sm:flex items-center gap-1.5 select-none">
          <span>Nhấn</span>
          <kbd className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-100 border border-slate-200 rounded text-slate-600 shadow-2xs">
            Enter
          </kbd>
          {(!isWrittenMode || isCorrect) && (
            <>
              <span>hoặc</span>
              <kbd className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-100 border border-slate-200 rounded text-slate-600 shadow-2xs">
                Space
              </kbd>
            </>
          )}
          <span>để tiếp tục</span>
        </div>

        <button
          type="button"
          disabled={isWrittenMode && !isCorrect && !isTypedMatch}
          onClick={onContinue}
          aria-label="Tiếp tục sang câu tiếp theo"
          className="w-full sm:w-auto ml-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm bg-[#0B2F64] hover:bg-[#164282] active:scale-[0.98] text-white shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>Tiếp tục</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default LearnCorrectionView;
