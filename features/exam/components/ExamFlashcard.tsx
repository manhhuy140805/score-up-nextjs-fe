"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Volume2,
  Star,
  RotateCw,
  Check,
  Undo2,
  Languages,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import IpaBadge from "@/components/IpaBadge";
import { TransformedQuestion } from "../types";
import {
  getQuestionDisplayExample,
  getQuestionDisplayExampleVi,
} from "../utils/textHelpers";

interface ExamFlashcardProps {
  currentQ: TransformedQuestion;
  currentQuestionIndex: number;
  totalQuestions?: number;
  englishWord: string;
  isCardFlipped: boolean;
  isFlagged: boolean;
  canUndo?: boolean;
  frontLang?: "en" | "vi";
  fontSize?: "sm" | "md" | "lg";
  autoPlayAudio?: boolean;
  cardStatus?: "memorized" | "review" | "new";
  onSelectFrontLang?: (lang: "en" | "vi") => void;
  onUndo?: () => void;
  onFlipCard: () => void;
  onGrade: (memorized: boolean) => void;
  onToggleFlag: () => void;
  onPlayAudio: () => void;
}

const DRAG_THRESHOLD = 80;

export function ExamFlashcard({
  currentQ,
  currentQuestionIndex,
  englishWord,
  isCardFlipped,
  isFlagged,
  canUndo = false,
  frontLang: propFrontLang,
  fontSize = "md",
  autoPlayAudio = false,
  cardStatus,
  onSelectFrontLang,
  onUndo,
  onFlipCard,
  onGrade,
  onToggleFlag,
  onPlayAudio,
}: ExamFlashcardProps) {
  // Front language configuration & Settings popover
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  // Gesture & Drag / Swipe State
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<"left" | "right" | null>(null);

  const dragStartXRef = useRef<number>(0);
  const dragStartYRef = useRef<number>(0);
  const dragDistanceRef = useRef<number>(0);
  const isPointerDownRef = useRef<boolean>(false);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);

  // Front language preference (local fallback + prop synchronization)
  const [localFrontLang, setLocalFrontLang] = useState<"en" | "vi">(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("flashcard_front_lang");
        if (saved === "vi" || saved === "en") return saved;
      } catch {}
    }
    return "en";
  });

  const frontLang = propFrontLang ?? localFrontLang;

  // Handle selecting front language
  const handleSelectFrontLang = (lang: "en" | "vi") => {
    setLocalFrontLang(lang);
    onSelectFrontLang?.(lang);
    try {
      localStorage.setItem("flashcard_front_lang", lang);
    } catch {}
    setIsSettingsOpen(false);
  };

  // Tự động phát âm khi chuyển sang từ mới nếu bật autoPlayAudio
  useEffect(() => {
    if (autoPlayAudio && englishWord) {
      const timer = setTimeout(() => {
        onPlayAudio();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentQuestionIndex, autoPlayAudio, englishWord, onPlayAudio]);

  // Tự động phát âm audio chuẩn khi lật sang mặt sau của thẻ (FE-38)
  const prevFlippedRef = useRef(isCardFlipped);
  useEffect(() => {
    if (!prevFlippedRef.current && isCardFlipped) {
      onPlayAudio();
    }
    prevFlippedRef.current = isCardFlipped;
  }, [isCardFlipped, onPlayAudio]);

  // Close settings popover on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(e.target as Node)
      ) {
        setIsSettingsOpen(false);
      }
    };

    if (isSettingsOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isSettingsOpen]);

  // Reset drag position & flip transition when question changes (render-time state adjustment)
  const [noFlipTransition, setNoFlipTransition] = useState(false);
  const currentQuestionKey = `${currentQ.id}-${currentQuestionIndex}`;
  const [prevQuestionKey, setPrevQuestionKey] = useState<string>(currentQuestionKey);
  if (prevQuestionKey !== currentQuestionKey) {
    setPrevQuestionKey(currentQuestionKey);
    setDragOffset(0);
    setIsDragging(false);
    setIsExiting(null);
    setNoFlipTransition(true);
  }

  useEffect(() => {
    if (noFlipTransition) {
      const timer = setTimeout(() => setNoFlipTransition(false), 200);
      return () => clearTimeout(timer);
    }
  }, [noFlipTransition]);

  // Trigger grade with smooth fly-out animation
  const handleGradeWithExit = useCallback(
    (memorized: boolean) => {
      if (isExiting !== null) return;
      setIsExiting(memorized ? "right" : "left");
      setTimeout(() => {
        onGrade(memorized);
        setIsExiting(null);
        setDragOffset(0);
      }, 200);
    },
    [isExiting, onGrade]
  );

  // Pointer drag & swipe gesture handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isExiting !== null) return;
    isPointerDownRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragDistanceRef.current = 0;
    isHorizontalSwipeRef.current = null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || isExiting !== null) return;
    const deltaX = e.clientX - dragStartXRef.current;
    const deltaY = e.clientY - dragStartYRef.current;

    // Disambiguate horizontal swipe vs vertical scroll
    if (isHorizontalSwipeRef.current === null) {
      if (Math.abs(deltaX) > 6 || Math.abs(deltaY) > 6) {
        if (Math.abs(deltaX) >= Math.abs(deltaY)) {
          isHorizontalSwipeRef.current = true;
          try {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          } catch {}
        } else {
          isHorizontalSwipeRef.current = false;
          return;
        }
      } else {
        return;
      }
    }

    if (!isHorizontalSwipeRef.current) return;

    dragDistanceRef.current = Math.abs(deltaX);
    setIsDragging(true);
    setDragOffset(deltaX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    const wasHorizontal = isHorizontalSwipeRef.current === true;
    const finalOffset = dragOffset;

    setIsDragging(false);

    if (wasHorizontal && finalOffset > DRAG_THRESHOLD) {
      // Swiped Right -> Đã thuộc
      handleGradeWithExit(true);
    } else if (wasHorizontal && finalOffset < -DRAG_THRESHOLD) {
      // Swiped Left -> Cần ôn lại
      handleGradeWithExit(false);
    } else {
      // Check if it was a quick click/tap rather than a drag
      if (dragDistanceRef.current < 8) {
        onFlipCard();
      }
      setDragOffset(0);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = false;
    setIsDragging(false);
    setDragOffset(0);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  const exampleText = getQuestionDisplayExample(currentQ);
  const exampleViText = getQuestionDisplayExampleVi(currentQ);
  const targetMeaningText =
    currentQ.targetMeaning || currentQ.meaning || currentQ.displayPrompt || "";
  const displayWord =
    currentQ.targetWord || englishWord || currentQ.question || "";

  // Dynamic swipe styles
  const cardRotation = isDragging ? dragOffset * 0.05 : 0;
  const isSwipingRight = dragOffset > 25 || isExiting === "right";
  const isSwipingLeft = dragOffset < -25 || isExiting === "left";
  const swipeRightOpacity =
    isExiting === "right" ? 1 : Math.min(1, Math.max(0, (dragOffset - 25) / 55));
  const swipeLeftOpacity =
    isExiting === "left" ? 1 : Math.min(1, Math.max(0, (-dragOffset - 25) / 55));

  const getCardTransformStyle = () => {
    if (isExiting === "right") {
      return {
        transform: "translateX(150%) rotate(18deg)",
        opacity: 0,
        transition: "transform 0.22s ease-out, opacity 0.22s ease-out",
      };
    }
    if (isExiting === "left") {
      return {
        transform: "translateX(-150%) rotate(-18deg)",
        opacity: 0,
        transition: "transform 0.22s ease-out, opacity 0.22s ease-out",
      };
    }
    if (isDragging) {
      return {
        transform: `translateX(${dragOffset}px) rotate(${cardRotation}deg)`,
        transition: "none",
        cursor: "grabbing",
      };
    }
    return {
      transform: "translateX(0) rotate(0)",
      transition: "transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
      cursor: "grab",
    };
  };

  // Helper to stylize Part of Speech badge
  const getPosBadge = (pos?: string) => {
    if (!pos) return null;
    const lower = pos.toLowerCase();
    if (lower.startsWith("n")) {
      return { label: "Danh từ (n.)", bg: "bg-blue-50 text-blue-700 border-blue-200" };
    }
    if (lower.startsWith("v")) {
      return { label: "Động từ (v.)", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    }
    if (lower.startsWith("adj")) {
      return { label: "Tính từ (adj.)", bg: "bg-amber-50 text-amber-700 border-amber-200" };
    }
    if (lower.startsWith("adv")) {
      return { label: "Trạng từ (adv.)", bg: "bg-purple-50 text-purple-700 border-purple-200" };
    }
    return { label: pos, bg: "bg-slate-100 text-slate-700 border-slate-200" };
  };

  const posBadge = getPosBadge(currentQ.pos);

  // Helper to highlight target word in example sentence
  const renderHighlightedExample = (example: string, targetWord: string) => {
    if (!example || !targetWord) return example;
    const cleanWord = targetWord.trim().toLowerCase();
    const regex = new RegExp(`\\b(${cleanWord}\\w*)\\b`, "gi");
    const parts = example.split(regex);
    return parts.map((part, i) => {
      if (part.toLowerCase().startsWith(cleanWord)) {
        return (
          <span
            key={i}
            className="font-extrabold text-[#0B2F64] underline decoration-blue-300 underline-offset-2"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  // Font size responsive classes
  const frontWordSizeClass =
    fontSize === "sm"
      ? "text-2xl sm:text-3xl md:text-4xl"
      : fontSize === "lg"
      ? "text-4xl sm:text-5xl md:text-6xl"
      : "text-3xl sm:text-4xl md:text-5xl";

  const backWordSizeClass =
    fontSize === "sm"
      ? "text-xl sm:text-2xl"
      : fontSize === "lg"
      ? "text-3xl sm:text-4xl"
      : "text-2xl sm:text-3xl";

  const backMeaningSizeClass =
    fontSize === "sm"
      ? "text-lg sm:text-xl"
      : fontSize === "lg"
      ? "text-2xl sm:text-3xl"
      : "text-xl sm:text-2xl";

  const backExampleSizeClass =
    fontSize === "sm"
      ? "text-xs"
      : fontSize === "lg"
      ? "text-sm sm:text-base"
      : "text-xs sm:text-sm";

  return (
    <div className="w-full flex-1 flex flex-col items-center select-none min-h-0 h-full">
      {/* 1. TOP UTILITY TOOLBAR (SETTINGS & UNDO & SHORTCUTS) */}
      <div className="w-full flex items-center justify-between pb-2 sm:pb-3 px-1 shrink-0">
        {/* Left: Language front face toggle */}
        <div className="relative" ref={settingsRef}>
          <button
            type="button"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs ${
              isSettingsOpen
                ? "bg-blue-50 text-[#0B2F64] border-blue-300"
                : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
            }`}
            title="Thiết lập mặt trước thẻ ghi nhớ"
          >
            <Languages size={14} className="text-[#0B2F64]" />
            <span className="text-slate-400 font-normal hidden sm:inline">Mặt trước:</span>
            <span className="font-bold text-[#0B2F64]">
              {frontLang === "en" ? "Tiếng Anh" : "Tiếng Việt"}
            </span>
          </button>

          {/* Settings Popover */}
          {isSettingsOpen && (
            <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-40 animate-in fade-in zoom-in-95 duration-150">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-2">
                Cài đặt mặt trước thẻ
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => handleSelectFrontLang("en")}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition cursor-pointer ${
                    frontLang === "en"
                      ? "bg-blue-50 text-[#0B2F64] font-bold border border-blue-200"
                      : "text-slate-700 hover:bg-slate-50 border border-transparent font-medium"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold">Tiếng Anh</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-100 text-[#0B2F64] font-medium">
                        Mặc định
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                      Mặt trước: Từ vựng ➔ Mặt sau: Nghĩa
                    </div>
                  </div>
                  {frontLang === "en" && <Check size={14} className="text-[#0B2F64] shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectFrontLang("vi")}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition cursor-pointer ${
                    frontLang === "vi"
                      ? "bg-blue-50 text-[#0B2F64] font-bold border border-blue-200"
                      : "text-slate-700 hover:bg-slate-50 border border-transparent font-medium"
                  }`}
                >
                  <div>
                    <div className="font-bold">Tiếng Việt</div>
                    <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                      Mặt trước: Nghĩa ➔ Mặt sau: Từ vựng
                    </div>
                  </div>
                  {frontLang === "vi" && <Check size={14} className="text-[#0B2F64] shrink-0" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Undo & Flag actions */}
        <div className="flex items-center gap-2">
          {/* Undo Button */}
          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-all shadow-2xs ${
                canUndo
                  ? "bg-white text-slate-700 hover:bg-slate-50 border-slate-200 cursor-pointer active:scale-95 text-slate-800"
                  : "bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed opacity-60"
              }`}
              title={canUndo ? "Hoàn tác thẻ vừa đánh giá" : "Chưa có thao tác nào để hoàn tác"}
            >
              <Undo2 size={13} className={canUndo ? "text-slate-600" : "text-slate-300"} />
              <span className="hidden sm:inline">Quay lại</span>
            </button>
          )}

          {/* Flag Button */}
          <button
            type="button"
            onClick={onToggleFlag}
            className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors cursor-pointer shadow-2xs ${
              isFlagged
                ? "text-amber-700 bg-amber-50 border-amber-200"
                : "text-slate-600 bg-white hover:bg-slate-50 border-slate-200"
            }`}
            title={isFlagged ? "Bỏ gắn cờ câu hỏi" : "Gắn cờ để xem lại sau"}
          >
            <Star
              size={13}
              fill={isFlagged ? "currentColor" : "none"}
              className={isFlagged ? "text-amber-500" : "text-slate-400"}
            />
            <span className="hidden sm:inline">{isFlagged ? "Đã gắn cờ" : "Gắn cờ"}</span>
          </button>
        </div>
      </div>

      {/* 2. SWIPEABLE FLASHCARD CONTAINER WITH 3D FLIP */}
      <div className="flashcard-perspective w-full flex-1 flex flex-col relative touch-none py-1 min-h-0 select-none">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          style={getCardTransformStyle()}
          className="w-full h-full flex-1 relative select-none"
        >
          {/* SWIPE STAMP: ĐÃ THUỘC (SWIPE RIGHT) */}
          {isSwipingRight && (
            <div
              style={{
                opacity: swipeRightOpacity,
                transform: `translateX(-50%) scale(${0.95 + swipeRightOpacity * 0.05})`,
              }}
              className="absolute top-3 sm:top-4 left-1/2 z-30 px-3.5 py-1.5 rounded-full border border-emerald-300 bg-emerald-50/95 text-emerald-800 font-bold text-xs sm:text-sm flex items-center gap-1.5 pointer-events-none select-none shadow-xs"
            >
              <span>Đã thuộc</span>
              <ArrowRight size={14} strokeWidth={2.5} className="text-emerald-600" />
            </div>
          )}

          {/* SWIPE STAMP: CẦN ÔN LẠI (SWIPE LEFT - MŨI TÊN ĐỨNG TRƯỚC) */}
          {isSwipingLeft && (
            <div
              style={{
                opacity: swipeLeftOpacity,
                transform: `translateX(-50%) scale(${0.95 + swipeLeftOpacity * 0.05})`,
              }}
              className="absolute top-3 sm:top-4 left-1/2 z-30 px-3.5 py-1.5 rounded-full border border-rose-300 bg-rose-50/95 text-rose-800 font-bold text-xs sm:text-sm flex items-center gap-1.5 pointer-events-none select-none shadow-xs"
            >
              <ArrowLeft size={14} strokeWidth={2.5} className="text-rose-600" />
              <span>Cần ôn lại</span>
            </div>
          )}

          {/* 3D FLIP INNER WRAPPER */}
          <div
            className={`flashcard-inner ${isCardFlipped ? "is-flipped" : ""} ${
              noFlipTransition ? "no-flip-transition" : ""
            }`}
          >
            {/* FRONT FACE (MẶT TRƯỚC) */}
            <div
              className={`flashcard-face flashcard-face-front p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl border transition-colors duration-200 flex flex-col justify-between shadow-academic-card hover:shadow-academic-hover bg-white ${
                isSwipingRight
                  ? "border-emerald-300 ring-2 ring-emerald-500/20 bg-emerald-50/20"
                  : isSwipingLeft
                  ? "border-rose-300 ring-2 ring-rose-500/20 bg-rose-50/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {/* TOP INFO ROW */}
              <div className="flex items-center justify-between w-full border-b border-slate-100 pb-3 shrink-0 relative">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 truncate max-w-[120px] sm:max-w-none">
                  {frontLang === "en" ? "Mặt trước: Từ vựng" : "Mặt trước: Nghĩa tiếng Việt"}
                </span>

                {/* CENTER STATUS BADGE (NẾU ĐÃ ĐÁNH GIÁ: CẦN ÔN LẠI HOẶC ĐÃ THUỘC) */}
                {cardStatus === "review" && (
                  <div className="absolute left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/90 flex items-center gap-1 shadow-2xs">
                    <ArrowLeft size={11} strokeWidth={2.5} className="text-rose-600" />
                    <span>Cần ôn lại</span>
                  </div>
                )}
                {cardStatus === "memorized" && (
                  <div className="absolute left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/90 flex items-center gap-1 shadow-2xs">
                    <span>Đã thuộc</span>
                    <ArrowRight size={11} strokeWidth={2.5} className="text-emerald-600" />
                  </div>
                )}

                {posBadge && (
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${posBadge.bg} shrink-0`}>
                    {posBadge.label}
                  </span>
                )}
              </div>

              {/* CENTER CONTENT */}
              <div className="flex-1 flex flex-col items-center justify-center my-auto py-4 text-center overflow-y-auto w-full min-h-0">
                {frontLang === "en" ? (
                  <div className="flex flex-col items-center gap-3">
                    <h2 className={`${frontWordSizeClass} font-extrabold text-[#0B2F64] tracking-tight m-0 select-text`}>
                      {displayWord}
                    </h2>

                    <div className="flex items-center gap-2.5 mt-1">
                      <IpaBadge
                        word={displayWord}
                        pos={currentQ.pos}
                        fallbackIpa={currentQ.ipa}
                        size="md"
                      />
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayAudio();
                        }}
                        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-blue-50 text-[#0B2F64] hover:text-blue-700 flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105"
                        title="Nghe phát âm chuẩn"
                      >
                        <Volume2 size={18} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 max-w-lg">
                    <div className={`${frontWordSizeClass} font-extrabold text-[#0B2F64] leading-snug select-text`}>
                      {targetMeaningText}
                    </div>
                    <span className="text-xs text-slate-400 font-medium mt-1">
                      Nhấn thẻ để lật xem từ vựng tiếng Anh & ví dụ
                    </span>
                  </div>
                )}
              </div>

              {/* BOTTOM HINT */}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2.5 border-t border-slate-100 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px]">
                  <span>Kéo sang</span>
                  <span className="font-bold text-rose-600">Trái (Cần ôn)</span>
                  <span>hoặc</span>
                  <span className="font-bold text-emerald-600">Phải (Đã thuộc)</span>
                </span>
                <span className="sm:hidden text-[11px]">Vuốt ngang để đánh giá</span>

                <div className="flex items-center gap-1 text-[11px] text-[#0B2F64] font-semibold ml-auto">
                  <RotateCw size={12} className="animate-spin-once" />
                  <span>Nhấn thẻ để lật mặt</span>
                </div>
              </div>
            </div>

            {/* BACK FACE (MẶT SAU - ĐẦY ĐỦ THÔNG TIN TỪ VỰNG, NGHĨA & VÍ DỤ) */}
            <div
              className={`flashcard-face flashcard-face-back p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl border transition-colors duration-200 flex flex-col justify-between shadow-academic-card hover:shadow-academic-hover bg-[#F8FAFC] ${
                isSwipingRight
                  ? "border-emerald-300 ring-2 ring-emerald-500/20 bg-emerald-50/20"
                  : isSwipingLeft
                  ? "border-rose-300 ring-2 ring-rose-500/20 bg-rose-50/20"
                  : "border-slate-300 hover:border-slate-400"
              }`}
            >
              {/* TOP INFO ROW */}
              <div className="flex items-center justify-between w-full border-b border-slate-200/80 pb-3 shrink-0 relative">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 truncate max-w-[120px] sm:max-w-none">
                  {frontLang === "en" ? "Mặt sau: Nghĩa & Ví dụ" : "Mặt sau: Từ vựng & Ví dụ"}
                </span>

                {/* CENTER STATUS BADGE */}
                {cardStatus === "review" && (
                  <div className="absolute left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/90 flex items-center gap-1 shadow-2xs">
                    <ArrowLeft size={11} strokeWidth={2.5} className="text-rose-600" />
                    <span>Cần ôn lại</span>
                  </div>
                )}
                {cardStatus === "memorized" && (
                  <div className="absolute left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/90 flex items-center gap-1 shadow-2xs">
                    <span>Đã thuộc</span>
                    <ArrowRight size={11} strokeWidth={2.5} className="text-emerald-600" />
                  </div>
                )}

                {posBadge && (
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${posBadge.bg} shrink-0`}>
                    {posBadge.label}
                  </span>
                )}
              </div>

              {/* CENTER CONTENT: ĐẦY ĐỦ TỪ VỰNG + NGHĨA + VÍ DỤ */}
              <div className="flex-1 flex flex-col items-center justify-center my-auto py-3 text-center overflow-y-auto w-full min-h-0">
                <div className="space-y-3.5 w-full max-w-xl mx-auto flex flex-col items-center">
                  {/* 1. THÔNG TIN ĐẦY ĐỦ CỦA TỪ Ở MẶT TRƯỚC (TỪ TIẾNG ANH, IPA, NÚT PHÁT ÂM) */}
                  <div className="flex items-center justify-center gap-2.5 flex-wrap">
                    <span className={`${backWordSizeClass} font-black text-[#0B2F64] tracking-tight select-text`}>
                      {displayWord}
                    </span>
                    <IpaBadge
                      word={displayWord}
                      pos={currentQ.pos}
                      fallbackIpa={currentQ.ipa}
                      size="sm"
                    />
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayAudio();
                      }}
                      className="w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-100 text-[#0B2F64] flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 border border-blue-200"
                      title="Nghe phát âm chuẩn"
                    >
                      <Volume2 size={16} />
                    </button>
                  </div>

                  {/* 2. NGHĨA TIẾNG VIỆT (GIẢI THÍCH NGỮ NGHĨA) */}
                  <div className={`${backMeaningSizeClass} font-bold text-slate-800 leading-snug select-text`}>
                    {targetMeaningText}
                  </div>

                  {/* 3. CÂU VÍ DỤ MINH HỌA & BẢN DỊCH TIẾNG VIỆT */}
                  {exampleText && (
                    <div className={`mt-1 p-3.5 sm:p-4 rounded-xl bg-white border border-slate-200/90 text-left w-full ${backExampleSizeClass} text-slate-700 shadow-2xs`}>
                      <p className="leading-relaxed font-medium text-slate-800 m-0">
                        &ldquo;{renderHighlightedExample(exampleText, displayWord)}&rdquo;
                      </p>
                      {exampleViText && (
                        <p className="not-italic text-slate-500 text-xs mt-1.5 pt-1.5 border-t border-slate-100 m-0">
                          <span className="font-bold text-slate-600 mr-1">Dịch:</span>
                          {exampleViText}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM HINT */}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2.5 border-t border-slate-200/80 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px]">
                  <span>Kéo sang</span>
                  <span className="font-bold text-rose-600">Trái (Cần ôn)</span>
                  <span>hoặc</span>
                  <span className="font-bold text-emerald-600">Phải (Đã thuộc)</span>
                </span>
                <span className="sm:hidden text-[11px]">Vuốt ngang để đánh giá</span>

                <div className="flex items-center gap-1 text-[11px] text-[#0B2F64] font-semibold ml-auto">
                  <RotateCw size={12} className="animate-spin-once" />
                  <span>Nhấn thẻ để lật lại</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM ACTION BUTTONS: CẦN ÔN LẠI | LẬT THẺ | ĐÃ THUỘC */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 w-full mt-3 sm:mt-4 shrink-0">
        {/* Nút Cần ôn lại (Vuốt sang trái - mũi tên đứng trước) */}
        <button
          type="button"
          onClick={() => handleGradeWithExit(false)}
          className="py-3 px-3 sm:px-5 rounded-xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-200/80 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-98"
          title="Đánh dấu cần ôn lại"
        >
          <ArrowLeft size={16} strokeWidth={2.5} />
          <span>Cần ôn lại</span>
        </button>

        {/* Nút Lật thẻ */}
        <button
          type="button"
          onClick={onFlipCard}
          className="py-3 px-3 sm:px-5 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 border border-slate-200 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-98"
          title="Lật thẻ"
        >
          <RotateCw size={15} />
          <span>Lật thẻ</span>
        </button>

        {/* Nút Đã thuộc (Vuốt sang phải - mũi tên đứng sau) */}
        <button
          type="button"
          onClick={() => handleGradeWithExit(true)}
          className="py-3 px-3 sm:px-5 rounded-xl bg-emerald-50 hover:bg-emerald-100 active:bg-emerald-200 text-emerald-700 border border-emerald-200/80 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-98"
          title="Đánh dấu đã thuộc"
        >
          <span>Đã thuộc</span>
          <ArrowRight size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
