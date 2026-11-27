"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ListFilter,
  Keyboard,
  BookOpen,
  ChevronDown,
  Sparkles,
  Settings,
  Layers,
  FileText,
  Clock,
  Check,
  X,
  Pencil,
  Headphones,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import type { ReadingFontFamily, ReadingFontSize } from "../hooks/useReadingSession";
import { DEFAULT_TTS_VOICE, type TtsVoiceOption } from "@/services/tts.service";
import type { ReadingTtsPrefetchProgress } from "../utils/readingTtsPrefetcher";

export interface ReadingHeaderProps {
  moduleId: string;
  moduleTitle: string;
  articleTitle: string;
  encounteredCount: number;
  totalVocabsCount: number;
  fontFamily: ReadingFontFamily;
  onToggleFontFamily: () => void;
  fontSize: ReadingFontSize;
  onIncreaseFontSize: () => void;
  onDecreaseFontSize: () => void;
  isPlayingAudio?: boolean;
  onPlayAudio?: () => void;
  ttsVoice?: string;
  ttsVoices?: TtsVoiceOption[];
  onChangeTtsVoice?: (voice: string) => void;
  ttsPrefetchProgress?: ReadingTtsPrefetchProgress;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  canManage?: boolean;
  onOpenArticleModal?: () => void;
}

export function ReadingHeader({
  moduleId,
  moduleTitle,
  articleTitle,
  encounteredCount,
  totalVocabsCount,
  fontFamily,
  onToggleFontFamily,
  fontSize,
  onIncreaseFontSize,
  onDecreaseFontSize,
  isPlayingAudio = false,
  onPlayAudio,
  ttsVoice,
  ttsVoices,
  onChangeTtsVoice,
  ttsPrefetchProgress,
  onToggleSidebar,
  isSidebarOpen = false,
  canManage = false,
  onOpenArticleModal
}: ReadingHeaderProps) {
  const router = useRouter();

  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isConfirmExitOpen, setIsConfirmExitOpen] = useState(false);
  const [isConfirmSwitchModeOpen, setIsConfirmSwitchModeOpen] = useState(false);
  const [pendingTargetMode, setPendingTargetMode] = useState<string | null>(null);

  const modeMenuRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  // Prompt before page refresh/unload if user has made progress
  useEffect(() => {
    if (encounteredCount === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [encounteredCount]);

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

  const performSwitchMode = (targetMode: string) => {
    if (targetMode === "reading") return;
    if (targetMode === "meaning_mc_bilingual" || targetMode === "learn") {
      router.push(`/test/${encodeURIComponent(moduleId)}/learn`);
      return;
    }
    router.push(`/exam/${encodeURIComponent(moduleId)}?mode=${targetMode}`);
  };

  const handleSwitchMode = (targetMode: string) => {
    setIsModeMenuOpen(false);
    if (targetMode === "reading") return;
    if (encounteredCount > 0) {
      setPendingTargetMode(targetMode);
      setIsConfirmSwitchModeOpen(true);
    } else {
      performSwitchMode(targetMode);
    }
  };

  const handlePerformClose = () => {
    router.push(`/test/${encodeURIComponent(moduleId)}`);
  };

  const handleClickClose = () => {
    if (encounteredCount > 0) {
      setIsConfirmExitOpen(true);
    } else {
      handlePerformClose();
    }
  };

  const readingProgressPct =
    totalVocabsCount > 0
      ? Math.round((encounteredCount / totalVocabsCount) * 100)
      : 0;

  return (
    <header
      translate="no"
      className="notranslate select-none sticky top-0 z-40 bg-[#0B2F64] border-b border-white/10 shadow-sm text-white transition-colors"
    >
      <div className="max-w-7xl mx-auto px-2 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-1.5 sm:gap-2">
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
                <BookOpen size={13} strokeWidth={2.5} />
              </div>
              <span className="text-xs sm:text-sm font-bold text-white tracking-tight whitespace-nowrap">
                Đọc hiểu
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
                  Chế độ học tập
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
                  onClick={() => handleSwitchMode("meaning_mc_bilingual")}
                  className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-emerald-600" />
                    <span>Học & Luyện tập</span>
                  </div>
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
                  onClick={() => setIsModeMenuOpen(false)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between bg-blue-50 text-[var(--color-primary)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <BookOpen size={14} className="text-blue-600" />
                    <span>Đọc hiểu ngữ cảnh AI</span>
                  </div>
                  <Check size={14} className="text-blue-600" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* CENTER CLUSTER: VERTICALLY STACKED COUNTER & TITLE (QUIZLET STYLE) */}
        <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0 px-1 sm:px-2 overflow-hidden">
          <span className="text-sm sm:text-base font-black text-white font-numeric tracking-wide leading-tight whitespace-nowrap">
            {encounteredCount} / {totalVocabsCount}
          </span>
          <span
            className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate max-w-full mt-0.5 leading-tight whitespace-nowrap"
            title={articleTitle ? `${moduleTitle} - ${articleTitle}` : moduleTitle}
          >
            {moduleTitle || articleTitle || "Bài đọc hiểu ngữ cảnh"}
          </span>
        </div>

        {/* RIGHT CLUSTER: SETTINGS GEAR & CLOSE BUTTON (MATCHING FLASHCARD HEADER) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* MOBILE SIDEBAR TOGGLE */}
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className={`h-9 w-9 sm:w-auto sm:px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 lg:hidden shrink-0 ${
                isSidebarOpen
                  ? "bg-blue-600 border-blue-500 text-white shadow-xs"
                  : "bg-white/10 hover:bg-white/15 active:bg-white/20 border-white/10 text-white"
              }`}
              title="Danh sách từ vựng"
              aria-label="Danh sách từ vựng"
            >
              <ListFilter size={16} />
              <span className="hidden sm:inline text-xs font-numeric font-bold">
                {encounteredCount}/{totalVocabsCount}
              </span>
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
              title="Tùy chỉnh đọc hiểu"
              aria-label="Tùy chỉnh đọc hiểu"
            >
              <Settings size={16} className={isSettingsOpen ? "text-[#0B2F64]" : "text-white"} />
            </button>

            {/* Settings & Reading Options Popover */}
            {isSettingsOpen && (
              <div className="absolute right-0 top-11 z-50 w-72 sm:w-80 rounded-2xl bg-white border border-slate-200/90 shadow-2xl p-4 text-slate-800 space-y-3.5 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B2F64] flex items-center gap-1.5">
                    <Settings size={14} className="text-[#0B2F64]" />
                    Tùy chỉnh đọc hiểu
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Kiểu chữ */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-600 font-medium">Kiểu chữ:</span>
                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 text-xs">
                    <button
                      type="button"
                      onClick={onToggleFontFamily}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        fontFamily === "sans"
                          ? "bg-white text-[var(--color-primary)] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Sans-serif
                    </button>
                    <button
                      type="button"
                      onClick={onToggleFontFamily}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        fontFamily === "serif"
                          ? "bg-white text-[var(--color-primary)] shadow-xs font-serif"
                          : "text-slate-600 hover:text-slate-900 font-serif"
                      }`}
                    >
                      Serif
                    </button>
                  </div>
                </div>

                {/* Cỡ chữ */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-600 font-medium">Cỡ chữ bài đọc:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onDecreaseFontSize}
                      disabled={fontSize === "sm"}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 font-bold text-xs text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                      title="Giảm cỡ chữ"
                    >
                      A-
                    </button>
                    <span className="text-xs font-semibold text-slate-600 px-2 uppercase min-w-[50px] text-center">
                      {fontSize === "sm" ? "Nhỏ" : fontSize === "base" ? "Vừa" : fontSize === "lg" ? "Lớn" : "Rất lớn"}
                    </span>
                    <button
                      type="button"
                      onClick={onIncreaseFontSize}
                      disabled={fontSize === "xl"}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 font-bold text-xs text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                      title="Tăng cỡ chữ"
                    >
                      A+
                    </button>
                  </div>
                </div>

                {/* Giọng đọc Neural TTS */}
                {ttsVoices && ttsVoices.length > 0 && onChangeTtsVoice && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="reading-tts-voice-select"
                        className="text-xs text-slate-600 font-medium inline-flex items-center gap-1.5"
                      >
                        <Headphones size={13} className="text-[#0B2F64]" />
                        <span>Giọng đọc:</span>
                      </label>
                      <select
                        id="reading-tts-voice-select"
                        value={ttsVoice || DEFAULT_TTS_VOICE}
                        onChange={(e) => onChangeTtsVoice(e.target.value)}
                        className="max-w-[155px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0B2F64] cursor-pointer"
                      >
                        {ttsVoices.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {ttsPrefetchProgress && ttsPrefetchProgress.total > 0 && (
                      <div className="text-[11px] text-slate-500 flex items-center justify-between px-0.5">
                        <span>Âm thanh bài đọc:</span>
                        <span className="font-semibold text-[#0B2F64]">
                          {ttsPrefetchProgress.status === "ready"
                            ? `Sẵn sàng (${ttsPrefetchProgress.completed}/${ttsPrefetchProgress.total} câu)`
                            : ttsPrefetchProgress.status === "prefetching"
                            ? `Đang chuẩn bị (${ttsPrefetchProgress.completed}/${ttsPrefetchProgress.total})`
                            : `Đã tải ${ttsPrefetchProgress.completed}/${ttsPrefetchProgress.total} câu`}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Nút Biên soạn AI dành cho tác giả / quản trị */}
                {canManage && onOpenArticleModal && (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        onOpenArticleModal();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                    >
                      <Sparkles size={14} className="text-amber-600" />
                      <span>Biên soạn lại bài đọc AI</span>
                    </button>
                  </div>
                )}

                {/* Shortcuts Info */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Keyboard size={13} className="text-slate-400" />
                    Phím tắt đọc hiểu
                  </span>
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                      <span>Câu tiếp theo:</span>
                      <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                        J hoặc &darr;
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                      <span>Câu trước đó:</span>
                      <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                        K hoặc &uarr;
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                      <span>Nghe phát âm:</span>
                      <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                        Space
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50">
                      <span>Đóng popup tra từ:</span>
                      <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 shadow-2xs">
                        Esc
                      </span>
                    </div>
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
          style={{ width: `${Math.min(100, Math.max(0, readingProgressPct))}%` }}
        />
      </div>

      {/* CONFIRM EXIT MODAL */}
      <ConfirmModal
        isOpen={isConfirmExitOpen}
        title="Thoát phiên học đọc hiểu?"
        message="Bạn đã bắt đầu đọc hiểu bài học này. Nếu thoát bây giờ, các tương tác trong phiên đọc hiện tại sẽ không được lưu. Bạn có chắc chắn muốn thoát không?"
        confirmText="Thoát phiên học"
        cancelText="Ở lại đọc tiếp"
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
        message="Bạn đang trong phiên đọc hiểu bài học. Nếu chuyển sang phương thức học khác bây giờ, tiến độ phiên học hiện tại sẽ không được lưu. Bạn có chắc chắn muốn chuyển không?"
        confirmText="Chuyển phương thức"
        cancelText="Ở lại đọc tiếp"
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
