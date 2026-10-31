"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Settings,
  Volume2,
  VolumeX,
  Sparkles,
  ChevronDown,
  Layers,
  Pencil,
  FileText,
  Headphones,
  BookOpen,
  Check,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { StudyMode } from "@/types";
import { LearnQuestionFormat } from "../types";

export interface LearnHeaderProps {
  title: string;
  testId?: string;
  currentRoundIndex?: number;
  totalRounds?: number;
  notStudiedCount: number;
  familiarCount: number;
  masteredCount: number;
  totalCount?: number;
  audioAutoplay?: boolean;
  questionFormat?: LearnQuestionFormat;
  onToggleAudio?: () => void;
  onPlayAudio?: () => void;
  onOpenSettings?: () => void;
  onBack?: () => void;
  confirmOnBack?: boolean;
  className?: string;
}

export function LearnHeader({
  title,
  testId,
  currentRoundIndex = 0,
  totalRounds = 1,
  notStudiedCount,
  familiarCount,
  masteredCount,
  totalCount,
  audioAutoplay = true,
  questionFormat = "smart_hybrid",
  onToggleAudio,
  onPlayAudio,
  onOpenSettings,
  onBack,
  confirmOnBack = true,
  className = "",
}: LearnHeaderProps) {
  const router = useRouter();

  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isConfirmExitOpen, setIsConfirmExitOpen] = useState(false);
  const [isConfirmSwitchModeOpen, setIsConfirmSwitchModeOpen] = useState(false);
  const [pendingTargetMode, setPendingTargetMode] = useState<StudyMode | "reading" | null>(null);

  const modeMenuRef = useRef<HTMLDivElement>(null);

  // Close mode menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(event.target as Node)) {
        setIsModeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close mode menu on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModeMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const performSwitchMode = (targetMode: StudyMode | "reading") => {
    if (!testId) return;
    if (targetMode === "reading") {
      router.push(`/test/${encodeURIComponent(testId)}/reading`);
      return;
    }
    router.push(`/exam/${encodeURIComponent(testId)}?mode=${targetMode}`);
  };

  const handleSwitchMode = (targetMode: StudyMode | "reading") => {
    setIsModeMenuOpen(false);
    if (targetMode === "meaning_mc_bilingual" || (targetMode as string) === "learn") return;
    if (confirmOnBack) {
      setPendingTargetMode(targetMode);
      setIsConfirmSwitchModeOpen(true);
    } else {
      performSwitchMode(targetMode);
    }
  };

  const executeExit = () => {
    setIsConfirmExitOpen(false);
    if (onBack) {
      onBack();
    } else if (testId) {
      router.push(`/test/${encodeURIComponent(testId)}`);
    } else {
      router.back();
    }
  };

  const handleExitRequest = () => {
    if (confirmOnBack) {
      setIsConfirmExitOpen(true);
    } else {
      executeExit();
    }
  };

  // Tính toán tổng số câu hỏi sẽ có trong đề và số câu đã trả lời đúng
  // Với học thích ứng (smart_hybrid), mỗi từ cần 2 câu đúng (nhận diện MC & tự luận recall) -> tổng câu = số từ * 2
  // Với chỉ trắc nghiệm hoặc chỉ tự luận, mỗi từ chỉ cần 1 câu đúng -> tổng câu = số từ * 1
  const totalWords = totalCount || notStudiedCount + familiarCount + masteredCount || 1;
  const isAdaptive = questionFormat === "smart_hybrid";
  const totalQuestions = isAdaptive ? totalWords * 2 : totalWords;

  // Số câu đã trả lời đúng (chỉ khi trả lời đúng thì số câu và thanh tiến trình mới tăng)
  const correctCount = Math.min(
    totalQuestions,
    Math.max(
      0,
      isAdaptive
        ? familiarCount * 1 + masteredCount * 2
        : masteredCount + familiarCount
    )
  );

  // Tính tỷ lệ thanh tiến trình chính xác theo số câu đúng trên tổng số câu hỏi
  const masteredPct = isAdaptive
    ? Math.min(100, Math.max(0, ((masteredCount * 2) / totalQuestions) * 100))
    : Math.min(100, Math.max(0, (masteredCount / totalQuestions) * 100));

  const familiarPct = isAdaptive
    ? Math.min(100 - masteredPct, Math.max(0, ((familiarCount * 1) / totalQuestions) * 100))
    : Math.min(100 - masteredPct, Math.max(0, (familiarCount / totalQuestions) * 100));

  const formatLabel =
    questionFormat === "mc_only"
      ? "Chỉ trắc nghiệm"
      : questionFormat === "written_only"
      ? "Chỉ tự luận"
      : "Học thích ứng";

  return (
    <>
      <header
        translate="no"
        className={`notranslate select-none sticky top-0 z-30 w-full bg-[#0B2F64] border-b border-white/10 shadow-sm text-white transition-colors ${className}`}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2">
          {/* LEFT CLUSTER: QUIZLET-STYLE MODE DROPDOWN (MATCHING EXAMHEADER & READINGHEADER) */}
          <div className="flex items-center gap-2 shrink-0" ref={modeMenuRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsModeMenuOpen((v) => !v)}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white border border-white/10 flex items-center gap-2 cursor-pointer shadow-xs transition-all active:scale-95"
                title="Chuyển phương thức học tập"
                aria-label="Chuyển phương thức học tập"
              >
                <div className="w-6 h-6 rounded-md bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <Sparkles size={13} strokeWidth={2.5} />
                </div>
                <span className="text-xs sm:text-sm font-bold text-white tracking-tight whitespace-nowrap">
                  {formatLabel}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-slate-300 transition-transform duration-200 shrink-0 ${
                    isModeMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Mode Switcher Popover */}
              {isModeMenuOpen && (
                <div className="absolute left-0 top-11 z-50 w-64 rounded-2xl bg-white border border-slate-200/90 shadow-2xl p-2 text-slate-800 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Phương thức học tập
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode("flashcard")}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Layers size={14} className="text-blue-600" />
                      <span>Thẻ ghi nhớ (Flashcard)</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsModeMenuOpen(false)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between bg-blue-50 text-[var(--color-primary)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles size={14} className="text-emerald-600" />
                      <span>Học &amp; Luyện tập</span>
                    </div>
                    <Check size={14} className="text-blue-600" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode("meaning_essay_bilingual")}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Pencil size={14} className="text-purple-600" />
                      <span>Tự luận (Viết)</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode("test")}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <FileText size={14} className="text-blue-600" />
                      <span>Kiểm tra</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode("dictation")}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Headphones size={14} className="text-amber-600" />
                      <span>Luyện chính tả</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode("reading")}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen size={14} className="text-blue-600" />
                      <span>Đọc hiểu ngữ cảnh AI</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CENTER CLUSTER: VERTICALLY STACKED COUNTER & TITLE (QUIZLET STYLE MATCHING EXAMHEADER) */}
          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0 px-1 sm:px-2 overflow-hidden">
            <div className="flex items-center gap-1.5 sm:gap-2 leading-tight">
              <span className="text-sm sm:text-base font-black text-white font-numeric tracking-wide whitespace-nowrap">
                {correctCount} / {totalQuestions}
              </span>
            </div>
            <span
              className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-300 truncate max-w-[200px] xs:max-w-[260px] sm:max-w-md mt-0.5 leading-tight whitespace-nowrap"
              title={title}
            >
              {title || "Học & Luyện tập"}
            </span>
          </div>

          {/* RIGHT CLUSTER: AUDIO, SETTINGS GEAR & CLOSE BUTTON (MATCHING EXAMHEADER & READINGHEADER) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Play Audio Button */}
            {onPlayAudio && (
              <button
                type="button"
                onClick={onPlayAudio}
                className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white border border-white/10 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                title="Phát lại âm thanh từ hiện tại"
                aria-label="Phát âm"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
              </button>
            )}

            {/* Audio Toggle */}
            {onToggleAudio && (
              <button
                type="button"
                onClick={onToggleAudio}
                className={`h-9 w-9 rounded-xl border transition-all flex items-center justify-center cursor-pointer shadow-xs active:scale-95 shrink-0 ${
                  audioAutoplay
                    ? "bg-white/15 text-white border-white/20 hover:bg-white/20"
                    : "bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white"
                }`}
                title={
                  audioAutoplay
                    ? "Đang bật tự động phát âm thanh (Nhấn để tắt)"
                    : "Đang tắt phát âm thanh (Nhấn để bật)"
                }
                aria-label={audioAutoplay ? "Tắt tự động phát âm" : "Bật tự động phát âm"}
              >
                {audioAutoplay ? (
                  <Volume2 className="w-4 h-4 text-blue-300" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
              </button>
            )}

            {/* Settings Modal Button */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white border border-white/10 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                title="Tùy chọn học"
                aria-label="Tùy chọn học"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Exit Close Button [ ✕ ] - FAR RIGHT (MATCHING EXAMHEADER) */}
            <button
              type="button"
              onClick={handleExitRequest}
              className="h-9 w-9 rounded-xl bg-white/10 hover:bg-rose-500/25 hover:border-rose-400/40 text-white/80 hover:text-rose-200 border border-white/10 flex items-center justify-center transition-all shadow-xs cursor-pointer shrink-0 active:scale-95"
              title="Đóng / Trở về chi tiết học phần"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* THANH TIẾN ĐỘ TINH TẾ (SLIM GLOW TRACK MATCHING EXAMHEADER) */}
        <div className="w-full h-[2.5px] sm:h-[3px] bg-white/10 overflow-hidden flex">
          <div
            className="h-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)] transition-all duration-300"
            style={{ width: `${masteredPct}%` }}
            title={`${masteredCount} từ đã thành thạo (${isAdaptive ? masteredCount * 2 : masteredCount} câu đúng)`}
          />
          <div
            className="h-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)] transition-all duration-300"
            style={{ width: `${familiarPct}%` }}
            title={`${familiarCount} từ đang làm quen (${familiarCount} câu đúng)`}
          />
        </div>
      </header>

      {/* Switch Mode Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmSwitchModeOpen}
        onClose={() => {
          setIsConfirmSwitchModeOpen(false);
          setPendingTargetMode(null);
        }}
        onConfirm={() => {
          setIsConfirmSwitchModeOpen(false);
          if (pendingTargetMode) {
            performSwitchMode(pendingTargetMode);
          }
        }}
        title="Đổi phương thức học tập?"
        message="Bạn đang trong phiên học hiện tại. Chuyển sang phương thức khác sẽ kết thúc phiên này. Bạn có chắc chắn muốn chuyển không?"
        confirmText="Chuyển phương thức"
        cancelText="Ở lại học tiếp"
        type="warning"
      />

      {/* Exit Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmExitOpen}
        onClose={() => setIsConfirmExitOpen(false)}
        onConfirm={executeExit}
        title="Thoát phiên học?"
        message={
          <div className="space-y-2">
            <p>
              Bạn có chắc chắn muốn rời khỏi phiên học {title ? <strong>&ldquo;{title}&rdquo;</strong> : "hiện tại"} không?
            </p>
            <p className="text-xs text-slate-500">
              Tiến độ các từ bạn đã hoàn thành trong các vòng trước vẫn được lưu vào hệ thống.
            </p>
          </div>
        }
        confirmText="Rời khỏi"
        cancelText="Tiếp tục học"
        type="warning"
      />
    </>
  );
}

export default LearnHeader;
