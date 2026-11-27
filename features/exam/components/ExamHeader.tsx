"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  LayoutGrid,
  Send,
  X,
  Settings,
  ChevronDown,
  FileText,
  Layers,
  Sparkles,
  BookOpen,
  Keyboard,
  Check,
  Type,
  Languages,
  Volume2,
  Pencil,
  Headphones,
  RotateCcw,
  Printer,
} from "lucide-react";
import { ToeicTest, StudyMode } from "@/types";
import { MODE_LABELS } from "../hooks/useExamSession";
import ConfirmModal from "@/components/ConfirmModal";

interface ExamHeaderProps {
  testData: ToeicTest;
  activeMode: StudyMode | "reading";
  progressPercent: number;
  masteredCount: number;
  originalTotalQuestions: number;
  currentQuestionIndex?: number;
  remainingInQueue?: number;
  isSimulationMode?: boolean;
  timeLeft?: number;
  formattedTime?: string;
  onTogglePalette?: () => void;
  onPromptStopExam?: () => void;
  hasAnsweredQuestions?: boolean;
  // Cài đặt chung & Cỡ chữ
  fontSize?: "sm" | "md" | "lg";
  onChangeFontSize?: (size: "sm" | "md" | "lg") => void;
  // Cài đặt Thẻ ghi nhớ (Flashcard)
  flashcardFrontLang?: "en" | "vi";
  onChangeFlashcardFrontLang?: (lang: "en" | "vi") => void;
  autoPlayAudio?: boolean;
  onToggleAutoPlayAudio?: () => void;
  // Cài đặt Nghe chép chính tả (Dictation)
  playbackRate?: number;
  onChangePlaybackRate?: (rate: number) => void;
  // Cài đặt Thi thử (Simulation)
  timeWarningEnabled?: boolean;
  onToggleTimeWarning?: () => void;
  // Cài đặt Bài kiểm tra (Test Sheet)
  onNewTest?: () => void;
  onPrintTest?: () => void;
  paletteButtonTitle?: string;
  onClose?: () => void;
}

export function ExamHeader({
  testData,
  activeMode,
  progressPercent = 0,
  masteredCount,
  originalTotalQuestions,
  currentQuestionIndex,
  isSimulationMode,
  timeLeft = 0,
  formattedTime = "00:00",
  onTogglePalette,
  onPromptStopExam,
  hasAnsweredQuestions,
  fontSize = "md",
  onChangeFontSize,
  flashcardFrontLang = "en",
  onChangeFlashcardFrontLang,
  autoPlayAudio = false,
  onToggleAutoPlayAudio,
  playbackRate = 1.0,
  onChangePlaybackRate,
  timeWarningEnabled = true,
  onToggleTimeWarning,
  onNewTest,
  onPrintTest,
  paletteButtonTitle,
  onClose,
}: ExamHeaderProps) {
  const router = useRouter();

  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isConfirmExitOpen, setIsConfirmExitOpen] = useState(false);
  const [isConfirmSwitchModeOpen, setIsConfirmSwitchModeOpen] = useState(false);
  const [pendingTargetMode, setPendingTargetMode] = useState<StudyMode | "reading" | null>(null);

  const modeMenuRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  // Check if the user has answered any questions in this session
  const hasUserStarted =
    hasAnsweredQuestions ??
    (masteredCount > 0 || (currentQuestionIndex !== undefined && currentQuestionIndex > 0));

  // Prompt before page refresh/unload if user has made progress
  useEffect(() => {
    if (!hasUserStarted) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUserStarted]);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(event.target as Node)) {
        setIsModeMenuOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close menus on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModeMenuOpen(false);
        setIsSettingsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const isTimeRunningLow = isSimulationMode && timeLeft < 180;

  // Determine short mode label and icon matching Quizlet header
  const isRealExam =
    testData?.moduleType === "real_exam" ||
    testData?.categoryType === "part5-mc" ||
    testData?.categoryType === "full-test" ||
    activeMode === "standard_mc" ||
    activeMode === "standard_mc_practice" ||
    activeMode === "simulation";
  const isVocab = testData?.moduleType === "vocabulary" || !isRealExam;

  const getModeShortLabel = () => {
    if (activeMode === "flashcard") return "Thẻ ghi nhớ";
    if (activeMode === "test") return "Kiểm tra";
    if (activeMode === "dictation") return "Luyện chính tả";
    if (activeMode === "reading") return "Đọc hiểu";
    if (activeMode.startsWith("meaning_essay")) return "Tự luận";
    if (activeMode.startsWith("meaning_mc")) return "Học & Luyện tập";
    if (activeMode === "standard_mc_practice") return "Luyện tập";
    if (activeMode === "simulation" || activeMode === "standard_mc" || isSimulationMode) return "Thi thử TOEIC";
    return MODE_LABELS[activeMode as StudyMode] || "Kiểm tra";
  };

  const getModeIcon = () => {
    if (activeMode === "flashcard") {
      return <Layers size={13} strokeWidth={2.5} />;
    }
    if (activeMode.startsWith("meaning_essay")) {
      return <Pencil size={13} strokeWidth={2.5} />;
    }
    if (activeMode.startsWith("meaning_mc")) {
      return <Sparkles size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "dictation") {
      return <Headphones size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "reading") {
      return <BookOpen size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "test" || activeMode === "standard_mc_practice") {
      return <FileText size={13} strokeWidth={2.5} />;
    }
    if (isSimulationMode || activeMode === "standard_mc") {
      return <Clock size={13} strokeWidth={2.5} />;
    }
    return <Sparkles size={13} strokeWidth={2.5} />;
  };

  const performSwitchMode = (targetMode: StudyMode | "reading") => {
    const rawId = testData?.id || "";
    const cleanId =
      testData?.moduleSetId ||
      rawId.replace(/^custom_module_test_/, "") ||
      rawId;

    if (targetMode === "meaning_mc_bilingual" || (targetMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(cleanId)}/learn`);
      return;
    }
    if (targetMode === "reading") {
      router.push(`/test/${encodeURIComponent(cleanId)}/reading`);
      return;
    }
    router.push(`/exam/${encodeURIComponent(rawId)}?mode=${targetMode}`);
  };

  const handleSwitchMode = (targetMode: StudyMode | "reading") => {
    setIsModeMenuOpen(false);
    if (targetMode === activeMode) return;
    if (hasUserStarted) {
      setPendingTargetMode(targetMode);
      setIsConfirmSwitchModeOpen(true);
    } else {
      performSwitchMode(targetMode);
    }
  };

  // Close button returns directly to the module/test detail page
  const handleCloseToDetail = () => {
    const targetDetailId =
      testData?.moduleSetId ||
      testData?.id?.replace(/^custom_module_test_/, "") ||
      testData?.id;
    router.push(`/test/${encodeURIComponent(targetDetailId)}`);
  };

  const handlePerformClose = () => {
    if (onClose) {
      onClose();
    } else {
      handleCloseToDetail();
    }
  };

  const handleClickClose = () => {
    if (hasUserStarted) {
      setIsConfirmExitOpen(true);
    } else {
      handlePerformClose();
    }
  };

  return (
    <header
      translate="no"
      className="notranslate select-none sticky top-0 z-30 bg-[#0B2F64] border-b border-white/10 shadow-sm transition-colors text-white"
    >
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2">
        {/* LEFT CLUSTER: QUIZLET-STYLE MODE DROPDOWN */}
        <div className="flex items-center gap-2 shrink-0" ref={modeMenuRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsModeMenuOpen((v) => !v)}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white border border-white/10 flex items-center gap-2 cursor-pointer shadow-xs transition-all active:scale-95"
              title="Chuyển chế độ học tập"
              aria-label="Chuyển chế độ học tập"
            >
              <div className="w-6 h-6 rounded-md bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                {getModeIcon()}
              </div>
              <span className="text-xs sm:text-sm font-bold text-white tracking-tight">
                {getModeShortLabel()}
              </span>
              <ChevronDown
                size={14}
                className={`text-slate-300 transition-transform duration-200 ${
                  isModeMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Mode Switcher Popover */}
            {isModeMenuOpen && (
              <div className="absolute left-0 top-11 z-50 w-64 rounded-2xl bg-white border border-slate-200/90 shadow-2xl p-2 text-slate-800 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Chế độ học tập
                </div>

                {isVocab ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("flashcard")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode === "flashcard"
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Layers size={14} className="text-blue-600" />
                        <span>Thẻ ghi nhớ (Flashcard)</span>
                      </div>
                      {activeMode === "flashcard" && <Check size={14} className="text-blue-600" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("meaning_mc_bilingual")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode.startsWith("meaning_mc")
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles size={14} className="text-emerald-600" />
                        <span>Học & Luyện tập</span>
                      </div>
                      {activeMode.startsWith("meaning_mc") && (
                        <Check size={14} className="text-blue-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("meaning_essay_bilingual")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode.startsWith("meaning_essay")
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Pencil size={14} className="text-purple-600" />
                        <span>Tự luận (Viết)</span>
                      </div>
                      {activeMode.startsWith("meaning_essay") && (
                        <Check size={14} className="text-blue-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("test")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode === "test"
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-blue-600" />
                        <span>Kiểm tra</span>
                      </div>
                      {activeMode === "test" && <Check size={14} className="text-blue-600" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("dictation")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode === "dictation"
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Headphones size={14} className="text-amber-600" />
                        <span>Luyện chính tả</span>
                      </div>
                      {activeMode === "dictation" && <Check size={14} className="text-blue-600" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("reading")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode === "reading"
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <BookOpen size={14} className="text-blue-600" />
                        <span>Đọc hiểu ngữ cảnh AI</span>
                      </div>
                      {activeMode === "reading" && <Check size={14} className="text-blue-600" />}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("standard_mc_practice")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode === "standard_mc_practice"
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-blue-600" />
                        <span>Luyện đề từng câu</span>
                      </div>
                      {activeMode === "standard_mc_practice" && (
                        <Check size={14} className="text-blue-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("simulation")}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMode === "simulation" || activeMode === "standard_mc" || isSimulationMode
                          ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-amber-600" />
                        <span>Thi thử tính giờ (Real Exam)</span>
                      </div>
                      {(activeMode === "simulation" || activeMode === "standard_mc" || isSimulationMode) && (
                        <Check size={14} className="text-blue-600" />
                      )}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* CENTER CLUSTER: VERTICALLY STACKED COUNTER & TITLE (QUIZLET STYLE) */}
        <div
          onClick={onTogglePalette}
          className={`flex-1 flex flex-col items-center justify-center text-center min-w-0 px-1 sm:px-2 overflow-hidden ${
            onTogglePalette ? "cursor-pointer select-none group" : ""
          }`}
          title={onTogglePalette ? (paletteButtonTitle || "Danh sách câu hỏi") : undefined}
          role={onTogglePalette ? "button" : undefined}
          tabIndex={onTogglePalette ? 0 : undefined}
          onKeyDown={(e) => {
            if (onTogglePalette && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onTogglePalette();
            }
          }}
        >
          <span className="text-sm sm:text-base font-black text-white font-numeric tracking-wide leading-tight whitespace-nowrap group-hover:text-blue-200 transition-colors">
            {activeMode === "test" || isSimulationMode
              ? `${masteredCount} / ${originalTotalQuestions}`
              : `${currentQuestionIndex !== undefined ? Math.min(currentQuestionIndex + 1, originalTotalQuestions) : masteredCount} / ${originalTotalQuestions}`}
          </span>
          <span
            className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-slate-300 truncate max-w-full mt-0.5 leading-tight whitespace-nowrap transition-colors"
            title={testData.title}
          >
            {testData.title}
          </span>
        </div>

        {/* RIGHT CLUSTER: ACTION PILL, SETTINGS GEAR & CLOSE BUTTON */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* SIMULATION TIMER & SUBMIT */}
          {isSimulationMode && (
            <>
              <div
                className={`h-9 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-xs font-bold font-numeric transition-all ${
                  isTimeRunningLow
                    ? "bg-rose-500/25 text-rose-200 border border-rose-400/40 animate-pulse"
                    : "bg-white/10 border border-white/15 text-white"
                }`}
                title="Thời gian làm bài còn lại"
              >
                <Clock size={14} className={isTimeRunningLow ? "text-rose-300" : "text-blue-300"} />
                <span>{formattedTime}</span>
              </div>

              <button
                type="button"
                onClick={onPromptStopExam}
                className="h-9 px-3 sm:px-4 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] active:scale-95 text-[#0B2F64] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                title="Nộp bài thi"
              >
                <Send size={14} strokeWidth={2.2} />
                <span className="hidden sm:inline">Nộp bài</span>
              </button>
            </>
          )}

          {/* QUESTION PALETTE BUTTON (PRACTICE / FLASHCARD) */}
          {!isSimulationMode && onTogglePalette && (
            <button
              type="button"
              onClick={onTogglePalette}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white/90 hover:text-white border border-white/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 text-xs font-semibold shadow-xs"
              title={paletteButtonTitle || "Danh sách câu hỏi"}
              aria-label="Danh sách câu hỏi"
            >
              <LayoutGrid size={15} />
              <span className="hidden sm:inline text-xs font-semibold">Câu hỏi</span>
            </button>
          )}

          {/* SETTINGS GEAR [ ⚙ ] */}
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              onClick={() => setIsSettingsOpen((v) => !v)}
              className={`h-9 w-9 rounded-xl border transition-all shadow-xs cursor-pointer flex items-center justify-center shrink-0 ${
                isSettingsOpen
                  ? "bg-white text-[#0B2F64] border-white shadow-sm ring-2 ring-white/40"
                  : "bg-white/10 hover:bg-white/15 active:bg-white/20 border-white/10 text-white/90 hover:text-white"
              }`}
              title="Tùy chọn cài đặt bài làm"
              aria-label="Tùy chọn cài đặt bài làm"
            >
              <Settings
                size={16}
                className={isSettingsOpen ? "text-[#0B2F64]" : "text-white"}
              />
            </button>

            {/* Settings Popover */}
            {isSettingsOpen && (
              <div className="absolute right-0 top-11 z-50 w-80 sm:w-88 rounded-2xl bg-white border border-slate-200/90 shadow-2xl p-4 text-slate-800 space-y-3.5 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto">
                {/* Header with Title and Mode Info */}
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Settings size={15} />
                    </div>
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider text-[#0B2F64]">
                        Tùy chọn bài làm
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium truncate">
                        {isVocab ? "Học phần Từ vựng" : "Học phần Đề thi"} • {getModeShortLabel()}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
                    aria-label="Đóng"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* 1. ĐIỀU CHỈNH CỠ CHỮ (ÁP DỤNG CHUNG) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <Type size={13} className="text-blue-600" />
                      <span>Cỡ chữ bài làm</span>
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      {fontSize === "sm" ? "Nhỏ" : fontSize === "lg" ? "Lớn" : "Vừa (Chuẩn)"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => onChangeFontSize?.("sm")}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                        fontSize === "sm"
                          ? "bg-white text-[#0B2F64] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span className="text-[11px]">A-</span>
                      <span>Nhỏ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeFontSize?.("md")}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                        fontSize === "md"
                          ? "bg-white text-[#0B2F64] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span className="text-xs">A</span>
                      <span>Vừa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeFontSize?.("lg")}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                        fontSize === "lg"
                          ? "bg-white text-[#0B2F64] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span className="text-sm">A+</span>
                      <span>Lớn</span>
                    </button>
                  </div>
                </div>

                {/* 2. CÁC TÙY CHỌN RIÊNG CHO TỪNG PHƯƠNG THỨC HỌC */}

                {/* A. THẺ GHI NHỚ (FLASHCARD) */}
                {activeMode === "flashcard" && (
                  <div className="space-y-3 pt-2.5 border-t border-slate-100">
                    {/* Cài đặt mặt trước thẻ */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Languages size={13} className="text-blue-600" />
                        <span>Mặt trước của thẻ</span>
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeFlashcardFrontLang?.("en")}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-left flex flex-col gap-0.5 cursor-pointer ${
                            flashcardFrontLang === "en"
                              ? "bg-blue-50 border-blue-300 text-[#0B2F64]"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>Tiếng Anh</span>
                            {flashcardFrontLang === "en" && <Check size={13} className="text-[#0B2F64]" />}
                          </div>
                          <span className="text-[10px] font-normal text-slate-400">Từ vựng ➔ Nghĩa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeFlashcardFrontLang?.("vi")}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-left flex flex-col gap-0.5 cursor-pointer ${
                            flashcardFrontLang === "vi"
                              ? "bg-blue-50 border-blue-300 text-[#0B2F64]"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>Tiếng Việt</span>
                            {flashcardFrontLang === "vi" && <Check size={13} className="text-[#0B2F64]" />}
                          </div>
                          <span className="text-[10px] font-normal text-slate-400">Nghĩa ➔ Từ vựng</span>
                        </button>
                      </div>
                    </div>

                    {/* Tự động phát âm khi chuyển thẻ */}
                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2">
                        <Volume2 size={15} className="text-blue-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-700">Tự động phát âm thanh</div>
                          <div className="text-[10px] text-slate-400">Phát âm khi chuyển sang từ mới</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleAutoPlayAudio}
                        className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${
                          autoPlayAudio ? "bg-[#0B2F64]" : "bg-slate-300"
                        }`}
                        role="switch"
                        aria-checked={autoPlayAudio}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            autoPlayAudio ? "left-5" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}

                {/* B. NGHE CHÉP CHÍNH TẢ (DICTATION) */}
                {activeMode === "dictation" && (
                  <div className="space-y-3 pt-2.5 border-t border-slate-100">
                    {/* Tốc độ đọc */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Volume2 size={13} className="text-blue-600" />
                        <span>Tốc độ đọc âm thanh</span>
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                        {[
                          { label: "0.75x", sub: "Chậm", val: 0.75 },
                          { label: "1.0x", sub: "Chuẩn", val: 1.0 },
                          { label: "1.25x", sub: "Nhanh", val: 1.25 },
                        ].map((item) => (
                          <button
                            key={item.val}
                            type="button"
                            onClick={() => onChangePlaybackRate?.(item.val)}
                            className={`py-1.5 px-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex flex-col items-center ${
                              playbackRate === item.val
                                ? "bg-white text-[#0B2F64] shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <span>{item.label}</span>
                            <span className="text-[9px] font-medium text-slate-400">{item.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* C. THI THỬ (SIMULATION) */}
                {isSimulationMode && (
                  <div className="space-y-2.5 pt-2.5 border-t border-slate-100">
                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2">
                        <Clock size={15} className="text-amber-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-700">Cảnh báo thời gian</div>
                          <div className="text-[10px] text-slate-400">Nhắc nhở khi còn dưới 3 phút</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleTimeWarning}
                        className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${
                          timeWarningEnabled ? "bg-[#0B2F64]" : "bg-slate-300"
                        }`}
                        role="switch"
                        aria-checked={timeWarningEnabled}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            timeWarningEnabled ? "left-5" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}

                {/* D. TÙY CHỌN BÀI KIỂM TRA (TEST SHEET) */}
                {activeMode === "test" && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {onNewTest && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          onNewTest();
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-[var(--color-primary)] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <RotateCcw size={14} />
                        <span>Tạo đề kiểm tra mới</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        if (onPrintTest) {
                          onPrintTest();
                        } else {
                          window.print();
                        }
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Printer size={14} />
                      <span>In đề bài kiểm tra</span>
                    </button>
                  </div>
                )}

                {/* E. XEM BẢNG CÂU HỎI (Cho tất cả chế độ trừ Flashcard) */}
                {activeMode !== "flashcard" && onTogglePalette && (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        onTogglePalette();
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                    >
                      <LayoutGrid size={15} className="text-slate-600" />
                      <span>Xem bảng danh sách câu hỏi</span>
                    </button>
                  </div>
                )}

                {/* 3. PHÍM TẮT HỮU ÍCH THEO ĐÚNG PHƯƠNG THỨC ĐANG HỌC */}
                <div className="space-y-2 pt-2.5 border-t border-slate-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Keyboard size={13} className="text-slate-400" />
                    <span>Phím tắt {getModeShortLabel()}</span>
                  </span>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    {/* Phím tắt Flashcard */}
                    {activeMode === "flashcard" ? (
                      <>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Lật thẻ:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Space / &uarr; &darr;
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span className="text-emerald-700 font-medium">Đã thuộc:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-200 text-emerald-800 shadow-2xs">
                            &rarr; hoặc 2
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span className="text-rose-700 font-medium">Cần ôn lại:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-rose-200 text-rose-800 shadow-2xs">
                            &larr; hoặc 1
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Hoàn tác (Undo):</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Z / Backspace
                          </span>
                        </div>
                      </>
                    ) : activeMode === "test" ? (
                      /* Phím tắt Bài kiểm tra (Test Sheet) */
                      <>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chuyển câu:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Cuộn / Tab
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Nộp bài:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Nút ở cuối trang
                          </span>
                        </div>
                      </>
                    ) : activeMode === "dictation" ? (
                      /* Phím tắt Dictation */
                      <>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Nghe lại âm thanh:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Ctrl + Space
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Kiểm tra đáp án:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Enter
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chuyển câu:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            &rarr; hoặc Tab
                          </span>
                        </div>
                      </>
                    ) : activeMode.startsWith("meaning_essay") ? (
                      /* Phím tắt Essay */
                      <>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Kiểm tra đáp án:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Enter
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chuyển câu:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            &rarr; hoặc Tab
                          </span>
                        </div>
                      </>
                    ) : isSimulationMode ? (
                      /* Phím tắt Simulation */
                      <>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chọn đáp án:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            A / B / C / D hoặc 1-4
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chuyển câu trước / sau:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            &larr; / &rarr;
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Cắm cờ xem lại:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            F
                          </span>
                        </div>
                      </>
                    ) : (
                      /* Phím tắt Trắc nghiệm / Luyện tập */
                      <>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chọn đáp án:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            A / B / C / D hoặc 1-4
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Xác nhận / Tiếp tục:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            Space hoặc Enter
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                          <span>Chuyển câu:</span>
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                            &larr; / &rarr;
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* EXIT CLOSE BUTTON [ ✕ ] - RETURNS TO MODULE DETAIL */}
          <button
            type="button"
            onClick={handleClickClose}
            className="h-9 w-9 rounded-xl bg-white/10 hover:bg-rose-500/25 hover:border-rose-400/40 text-white/80 hover:text-rose-200 border border-white/10 flex items-center justify-center transition-all shadow-xs cursor-pointer shrink-0"
            title="Đóng / Trở về chi tiết học phần"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* THANH TIẾN ĐỘ TINH TẾ (SLIM GLOW TRACK) */}
      <div className="w-full h-[2.5px] sm:h-[3px] bg-white/10 overflow-hidden">
        <div
          className="h-full bg-[var(--color-accent)] shadow-[0_0_8px_rgba(255,184,0,0.5)] transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
        />
      </div>

      {/* CONFIRM EXIT MODAL */}
      <ConfirmModal
        isOpen={isConfirmExitOpen}
        title="Thoát phiên làm bài?"
        message="Bạn đã làm một số câu hỏi trong phiên này. Nếu thoát bây giờ, tiến độ hiện tại sẽ không được lưu. Bạn có chắc chắn muốn thoát không?"
        confirmText="Thoát phiên học"
        cancelText="Ở lại làm tiếp"
        type="danger"
        onConfirm={() => {
          setIsConfirmExitOpen(false);
          handlePerformClose();
        }}
        onClose={() => setIsConfirmExitOpen(false)}
      />

      {/* CONFIRM SWITCH MODE MODAL */}
      <ConfirmModal
        isOpen={isConfirmSwitchModeOpen}
        title="Chuyển sang phương thức học khác?"
        message="Bạn đã làm một số câu hỏi. Nếu chuyển sang phương thức học khác bây giờ, tiến độ phiên học hiện tại sẽ không được lưu. Bạn có chắc chắn muốn chuyển không?"
        confirmText="Chuyển phương thức"
        cancelText="Ở lại làm tiếp"
        type="warning"
        onConfirm={() => {
          setIsConfirmSwitchModeOpen(false);
          if (pendingTargetMode) {
            performSwitchMode(pendingTargetMode);
            setPendingTargetMode(null);
          }
        }}
        onClose={() => {
          setIsConfirmSwitchModeOpen(false);
          setPendingTargetMode(null);
        }}
      />
    </header>
  );
}
