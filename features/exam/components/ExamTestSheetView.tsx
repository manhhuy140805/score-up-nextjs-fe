"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  TestSheetQuestion,
  TestGradingResult,
} from "../types";
import { ToeicTest } from "@/types";
import { ExamTestSheetCard } from "./ExamTestSheetCard";
import { ExamHeader } from "./ExamHeader";
import { ExamQuestionPalette } from "./ExamQuestionPalette";
import ConfirmModal from "@/components/ConfirmModal";
import { scrollToTopInstant } from "../utils/scrollHelpers";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Target,
  Settings,
  Send,
  Clock,
} from "lucide-react";

export interface ExamTestSheetViewProps {
  questions: TestSheetQuestion[];
  testTitle: string;
  testId?: string;
  testData?: ToeicTest;
  onExit: () => void;
  onSubmit: (
    answers: Record<number, string | number>,
    timeSpent: number
  ) => Promise<void>;
  gradingResult: TestGradingResult | null;
  onRetakeAll: () => void;
  onRetakeWrong: () => void;
  onNewTest: () => void;
  onPlayAudio: (text: string) => void;
}

function formatSeconds(totalSecs: number): string {
  const m = Math.floor(Math.max(0, totalSecs) / 60);
  const s = Math.max(0, totalSecs) % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function getScoreEvaluation(pct: number): { label: string; badgeClass: string } {
  if (pct >= 90) {
    return {
      label: "Xuất sắc",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    };
  }
  if (pct >= 75) {
    return {
      label: "Rất tốt",
      badgeClass: "bg-blue-50 text-blue-700 border-blue-200/80",
    };
  }
  if (pct >= 50) {
    return {
      label: "Đạt yêu cầu",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
    };
  }
  return {
    label: "Cần cải thiện",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
  };
}

export function ExamTestSheetView({
  questions,
  testTitle,
  testId,
  testData,
  onExit,
  onSubmit,
  gradingResult,
  onRetakeAll,
  onRetakeWrong,
  onNewTest,
  onPlayAudio,
}: ExamTestSheetViewProps) {
  const [userAnswers, setUserAnswers] = useState<Record<number, string | number>>({});
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  const [isConfirmSubmitOpen, setIsConfirmSubmitOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg">("md");
  const [isPaletteOpen, setIsPaletteOpen] = useState<boolean>(false);

  const questionIds = useMemo(() => questions.map((q) => q.id), [questions]);

  const solvedQuestionIds = useMemo(() => {
    if (!gradingResult) return new Set<number>();
    return new Set(
      gradingResult.gradedQuestions.filter((g) => g.isCorrect).map((g) => g.id)
    );
  }, [gradingResult]);

  const wrongQuestionIds = useMemo(() => {
    if (!gradingResult) return new Set<number>();
    return new Set(
      gradingResult.gradedQuestions.filter((g) => !g.isCorrect).map((g) => g.id)
    );
  }, [gradingResult]);

  // Timer: Runs when test is in progress, stops when graded
  useEffect(() => {
    if (gradingResult) return;
    const interval = setInterval(() => {
      setTimeSpentSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gradingResult]);

  // Reset local answers if questions change (e.g. on retake)
  useEffect(() => {
    if (!gradingResult) {
      setUserAnswers({});
      setTimeSpentSeconds(0);
    }
  }, [questions, gradingResult]);

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(userAnswers).filter((k) => {
    const val = userAnswers[Number(k)];
    return val !== undefined && val !== null && String(val).trim() !== "";
  }).length;
  const remainingCount = Math.max(0, totalQuestions - answeredCount);
  const progressPct =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  // Prompt before page refresh/unload if user has answered questions and not yet graded
  useEffect(() => {
    if (answeredCount === 0 || gradingResult) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [answeredCount, gradingResult]);

  // Cuộn ngay lập tức lên đầu trang khi có kết quả chấm điểm (không dùng hiệu ứng cuộn mượt)
  useEffect(() => {
    if (gradingResult) {
      scrollToTopInstant();
    }
  }, [gradingResult]);

  const handleSelectChoice = (qId: number, choiceIdx: number) => {
    setUserAnswers((prev) => ({
      ...prev,
      [qId]: choiceIdx,
    }));
  };

  const handleChangeEssay = (qId: number, val: string) => {
    setUserAnswers((prev) => ({
      ...prev,
      [qId]: val,
    }));
  };

  const handleConfirmSubmit = async () => {
    setIsConfirmSubmitOpen(false);
    setIsSubmitting(true);
    try {
      await onSubmit(userAnswers, timeSpentSeconds);
      scrollToTopInstant();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJumpToQuestion = (idx: number) => {
    const targetQ = questions[idx];
    if (targetQ) {
      const el = document.getElementById(`question-card-${targetQ.id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    setIsPaletteOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col pb-12">
      {/* UNIFIED EXAM HEADER */}
      <ExamHeader
        testData={
          testData ||
          ({
            id: testId || "",
            title: testTitle,
            moduleType: "vocabulary",
          } as ToeicTest)
        }
        activeMode="test"
        progressPercent={progressPct}
        masteredCount={answeredCount}
        originalTotalQuestions={totalQuestions}
        hasAnsweredQuestions={answeredCount > 0 && !gradingResult}
        onClose={onExit}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        onTogglePalette={() => setIsPaletteOpen((prev) => !prev)}
        paletteButtonTitle="Danh sách câu hỏi"
        onNewTest={onNewTest}
        onPrintTest={() => window.print()}
        onPromptStopExam={() => {}}
      />

      {/* MAIN CONTENT AREA */}
      <main className="max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex-1 space-y-4">
        {/* SCORE SUMMARY BANNER (IN REVIEW MODE - FLASHCARD STYLE EXPANDED CARD) */}
        {gradingResult && (() => {
          const accuracyPct = gradingResult.scorePercentage;
          const evalInfo = getScoreEvaluation(accuracyPct);
          const needsPracticeCount =
            gradingResult.wrongCount + gradingResult.unansweredCount;

          // SVG Circular Gauge calculations (Chuẩn Flashcard Summary)
          const radius = 72;
          const strokeWidth = 8;
          const circumference = 2 * Math.PI * radius;
          const strokeDashoffset =
            circumference - (accuracyPct / 100) * circumference;

          const ringColor =
            accuracyPct >= 90
              ? "#10B981"
              : accuracyPct >= 75
              ? "#3B82F6"
              : accuracyPct >= 50
              ? "#F59E0B"
              : "#EF4444";

          return (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs p-6 sm:p-8 lg:py-10 lg:px-10 animate-smoothFade">
              <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-10 lg:items-center">
                {/* CỘT TRÁI: VÒNG TRÒN TIẾN ĐỘ SVG (CIRCULAR GAUGE) */}
                <div className="lg:col-span-4 flex flex-col items-center justify-center">
                  {/* Tiêu đề trên Mobile */}
                  <h2 className="lg:hidden text-lg sm:text-xl font-bold text-[#0B2F64] tracking-tight mb-2 text-center">
                    Tổng kết bài kiểm tra
                  </h2>

                  {/* SVG Circular Progress Ring */}
                  <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center my-1 lg:my-0">
                    <svg
                      className="w-full h-full -rotate-90 transform"
                      viewBox="0 0 180 180"
                    >
                      {/* Background Track Circle */}
                      <circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="transparent"
                        stroke="#F1F5F9"
                        strokeWidth={strokeWidth}
                      />
                      {/* Foreground Progress Arc */}
                      <circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="transparent"
                        stroke={ringColor}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>

                    {/* Center Content: Tỷ lệ % & Nhãn */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-extrabold text-3xl sm:text-4xl text-slate-800 tracking-tight font-numeric">
                        {accuracyPct}%
                      </span>
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">
                        Tỷ lệ đúng
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 text-center">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${evalInfo.badgeClass}`}
                    >
                      {evalInfo.label}
                    </span>
                    <p className="text-xs text-slate-500 font-medium mt-1.5 font-numeric">
                      Đúng <strong className="text-slate-700">{gradingResult.correctCount}</strong> / {gradingResult.totalQuestions} câu
                    </p>
                  </div>
                </div>

                {/* CỘT PHẢI: MỞ RỘNG 8 CỘT VỚI THÔNG SỐ VÀ CÁC NÚT THAO TÁC */}
                <div className="lg:col-span-8 flex flex-col items-center lg:items-stretch justify-center mt-5 lg:mt-0 space-y-5 lg:space-y-6">
                  {/* Tiêu đề trên Desktop */}
                  <div className="hidden lg:block">
                    <h2 className="text-xl sm:text-2xl font-bold text-[#0B2F64] tracking-tight">
                      Tổng kết bài kiểm tra
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                      Hoàn thành bài kiểm tra • Xem lại kết quả làm bài và kiểm tra các câu cần cải thiện
                    </p>
                  </div>

                  {/* Unified Metrics Bar - 3 ô cân đối */}
                  <div className="w-full max-w-md lg:max-w-none grid grid-cols-3 divide-x divide-slate-200/70 bg-slate-50/70 rounded-2xl border border-slate-200/70 py-3 sm:py-3.5 px-2.5 shadow-2xs">
                    {/* Metric 1: Đúng */}
                    <div className="flex flex-col items-center justify-center px-2 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        <span>Đúng</span>
                      </div>
                      <div className="text-lg sm:text-xl font-extrabold font-numeric text-slate-900 tracking-tight">
                        <span className="text-emerald-600">{gradingResult.correctCount}</span>
                        <span className="text-xs font-normal text-slate-400 ml-0.5">/{gradingResult.totalQuestions}</span>
                      </div>
                    </div>

                    {/* Metric 2: Chưa đúng */}
                    <div className="flex flex-col items-center justify-center px-2 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        <span>Chưa đúng</span>
                      </div>
                      <div className="text-lg sm:text-xl font-extrabold font-numeric text-slate-900 tracking-tight">
                        <span className={needsPracticeCount > 0 ? "text-rose-600" : "text-slate-700"}>
                          {needsPracticeCount}
                        </span>
                        <span className="text-xs font-normal text-slate-400 ml-1">câu</span>
                      </div>
                    </div>

                    {/* Metric 3: Thời gian */}
                    <div className="flex flex-col items-center justify-center px-2 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                        <Clock size={13} className="text-slate-400 shrink-0" />
                        <span>Thời gian</span>
                      </div>
                      <div className="text-lg sm:text-xl font-extrabold font-numeric text-slate-900 tracking-tight text-slate-700">
                        {formatSeconds(gradingResult.timeSpentSeconds)}
                      </div>
                    </div>
                  </div>

                  {/* Action CTAs - Chuẩn Flashcard button grid */}
                  <div
                    className={`w-full max-w-md lg:max-w-none grid gap-2.5 sm:gap-3 ${
                      needsPracticeCount > 0
                        ? "grid-cols-1 sm:grid-cols-3"
                        : "grid-cols-1 sm:grid-cols-2"
                    }`}
                  >
                    {needsPracticeCount > 0 && (
                      <button
                        type="button"
                        onClick={onRetakeWrong}
                        className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-[#0B2F64] hover:bg-[#071F43] text-white text-xs sm:text-[13px] font-bold shadow-xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Target size={15} className="shrink-0" />
                        <span>Luyện {needsPracticeCount} câu sai</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onRetakeAll}
                      className={`h-10 sm:h-11 px-3 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        needsPracticeCount > 0
                          ? "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs hover:border-slate-300"
                          : "bg-[#0B2F64] hover:bg-[#071F43] text-white font-bold shadow-xs"
                      }`}
                    >
                      <RotateCcw size={15} className="shrink-0" />
                      <span>Làm lại toàn bộ</span>
                    </button>

                    <button
                      type="button"
                      onClick={onNewTest}
                      className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-[13px] font-semibold shadow-2xs hover:border-slate-300 transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Settings size={15} className="shrink-0" />
                      <span>Tùy chỉnh đề mới</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* CONTINUOUS QUESTIONS LIST */}
        <div className="space-y-4">
          {questions.map((q) => {
            const gradedInfo = gradingResult?.gradedQuestions.find(
              (g) => g.id === q.id
            );

            return (
              <ExamTestSheetCard
                key={q.id}
                question={q}
                userAnswer={userAnswers[q.id]}
                onSelectChoice={handleSelectChoice}
                onChangeEssay={handleChangeEssay}
                isReviewMode={Boolean(gradingResult)}
                gradedInfo={gradedInfo}
                onPlayAudio={onPlayAudio}
                fontSize={fontSize}
              />
            );
          })}
        </div>

        {/* SUBMIT BUTTON AT END OF TEST */}
        {!gradingResult && (
          <div className="pt-4 pb-6 flex justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsConfirmSubmitOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[#071F43] active:scale-95 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <Send size={14} />
              <span>{isSubmitting ? "Đang chấm điểm..." : "Nộp bài"}</span>
            </button>
          </div>
        )}
      </main>

      {/* CONFIRM SUBMIT MODAL */}
      <ConfirmModal
        isOpen={isConfirmSubmitOpen}
        title={
          remainingCount > 0
            ? "Chưa hoàn thành tất cả câu hỏi"
            : "Xác nhận nộp bài"
        }
        message={
          remainingCount > 0
            ? `Bạn vẫn còn ${remainingCount} câu hỏi chưa trả lời. Các câu chưa làm sẽ được tính là sai. Bạn có chắc chắn muốn nộp bài ngay bây giờ?`
            : `Bạn đã hoàn thành đủ ${totalQuestions}/${totalQuestions} câu hỏi. Bạn có muốn nộp bài để xem điểm số và lời giải chi tiết?`
        }
        confirmText={remainingCount > 0 ? "Nộp luôn" : "Nộp bài"}
        cancelText="Làm tiếp"
        type={remainingCount > 0 ? "warning" : "info"}
        onConfirm={handleConfirmSubmit}
        onClose={() => setIsConfirmSubmitOpen(false)}
      />

      {/* QUESTION PALETTE MODAL (BẢNG DANH SÁCH CÂU HỎI) */}
      {isPaletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
          onClick={() => setIsPaletteOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[85vh] bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl animate-smoothFade"
            onClick={(e) => e.stopPropagation()}
          >
            <ExamQuestionPalette
              totalQuestions={totalQuestions}
              currentQuestionIndex={-1}
              userAnswers={userAnswers}
              flaggedQuestions={{}}
              isSimulationMode={!gradingResult}
              questionIds={questionIds}
              solvedQuestionIds={solvedQuestionIds}
              wrongQuestionIds={wrongQuestionIds}
              onJumpToQuestion={handleJumpToQuestion}
              onClose={() => setIsPaletteOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
