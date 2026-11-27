"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { speakWord, useWordIPA } from "@/lib/ipa";
import {
  Volume2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  Maximize2,
  Play,
  Pause,
  Languages,
  Check,
} from "lucide-react";

export interface FlashcardItem {
  id?: string | number;
  word: string;
  meaning: string;
  ipa?: string;
  pos?: string;
  example?: string;
  exampleVi?: string;
}

export interface FlashcardPreviewProps {
  cards: FlashcardItem[];
  onOpenFullFlashcard: () => void;
  title?: string;
}

export default function FlashcardPreview({
  cards: initialCards,
  onOpenFullFlashcard,
  title = "Thẻ Ghi Nhớ Tương Tác",
}: FlashcardPreviewProps) {
  const [cards, setCards] = useState<FlashcardItem[]>(initialCards);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Gesture & Drag / Swipe State
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<"left" | "right" | null>(null);
  const [slideAnim, setSlideAnim] = useState<"slide-in-right" | "slide-in-left" | null>(null);
  const [noFlipTransition, setNoFlipTransition] = useState<boolean>(false);

  // Front language configuration: 'en' = Tiếng Anh (Mặc định), 'vi' = Tiếng Việt
  const [frontLang, setFrontLang] = useState<"en" | "vi">("en");
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const dragStartXRef = useRef<number>(0);
  const dragStartYRef = useRef<number>(0);
  const dragDistanceRef = useRef<number>(0);
  const isPointerDownRef = useRef<boolean>(false);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);

  const DRAG_THRESHOLD = 60;

  // Restore saved front language preference from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("flashcard_front_lang");
      if (saved === "vi" || saved === "en") {
        setFrontLang(saved);
      }
    } catch {}
  }, []);

  // Handle switching front language
  const handleSelectFrontLang = (lang: "en" | "vi") => {
    if (lang === frontLang) {
      setIsSettingsOpen(false);
      return;
    }
    setNoFlipTransition(true);
    setIsFlipped(false);
    setFrontLang(lang);
    try {
      localStorage.setItem("flashcard_front_lang", lang);
    } catch {}
    setIsSettingsOpen(false);
    setTimeout(() => setNoFlipTransition(false), 200);
  };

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

  const prevDeckSignatureRef = useRef<string>(
    initialCards.map((c) => `${c.id ?? ""}:${c.word}`).join("|")
  );

  useEffect(() => {
    const nextSignature = initialCards.map((c) => `${c.id ?? ""}:${c.word}`).join("|");
    if (nextSignature === prevDeckSignatureRef.current) {
      // Deck items unchanged (e.g. async IPA enrichment completed) -> preserve active index, flip & shuffle
      setCards((prevCards) => {
        const byKey = new Map<string, FlashcardItem>();
        initialCards.forEach((c) => byKey.set(`${c.id ?? ""}:${c.word}`, c));
        return prevCards.map((c) => byKey.get(`${c.id ?? ""}:${c.word}`) || c);
      });
      return;
    }

    prevDeckSignatureRef.current = nextSignature;
    setCards(initialCards);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsAutoPlaying(false);
    setDragOffset(0);
    setIsDragging(false);
    setIsExiting(null);
    setSlideAnim(null);
    setNoFlipTransition(false);
  }, [initialCards]);

  const current = cards[currentIndex];
  const { ipa: resolvedCurrentIpa } = useWordIPA(current?.word, current?.ipa);
  const displayIpa = resolvedCurrentIpa || current?.ipa || null;

  const handleNext = useCallback(() => {
    if (currentIndex < cards.length - 1) {
      setNoFlipTransition(true);
      setIsFlipped(false);
      setCurrentIndex((prev) => prev + 1);
      setTimeout(() => setNoFlipTransition(false), 200);
    } else if (isAutoPlaying) {
      // Loop back to start in autoplay
      setNoFlipTransition(true);
      setIsFlipped(false);
      setCurrentIndex(0);
      setTimeout(() => setNoFlipTransition(false), 200);
    }
  }, [currentIndex, cards.length, isAutoPlaying]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setNoFlipTransition(true);
      setIsFlipped(false);
      setCurrentIndex((prev) => prev - 1);
      setTimeout(() => setNoFlipTransition(false), 200);
    }
  }, [currentIndex]);

  const triggerNext = useCallback(() => {
    if (currentIndex < cards.length - 1 || isAutoPlaying) {
      setNoFlipTransition(true);
      setIsFlipped(false);
      setSlideAnim("slide-in-right");
      handleNext();
      setTimeout(() => {
        setSlideAnim(null);
        setNoFlipTransition(false);
      }, 300);
    }
  }, [currentIndex, cards.length, isAutoPlaying, handleNext]);

  const triggerPrev = useCallback(() => {
    if (currentIndex > 0) {
      setNoFlipTransition(true);
      setIsFlipped(false);
      setSlideAnim("slide-in-left");
      handlePrev();
      setTimeout(() => {
        setSlideAnim(null);
        setNoFlipTransition(false);
      }, 300);
    }
  }, [currentIndex, handlePrev]);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleShuffle = () => {
    if (isShuffled) {
      setCards(initialCards);
      setIsShuffled(false);
    } else {
      const shuffled = [...cards].sort(() => Math.random() - 0.5);
      setCards(shuffled);
      setIsShuffled(true);
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setDragOffset(0);
  };

  const handlePlayAudio = useCallback(
    (e?: React.MouseEvent | React.SyntheticEvent) => {
      if (e) e.stopPropagation();
      if (current?.word) {
        setIsSpeaking(true);
        speakWord(current.word);
        setTimeout(() => setIsSpeaking(false), 1200);
      }
    },
    [current?.word]
  );

  // POINTER DRAG & SWIPE GESTURE HANDLERS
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

    // Apply elastic damping at deck boundaries
    const isAtStart = currentIndex === 0 && deltaX > 0;
    const isAtEnd = currentIndex === cards.length - 1 && deltaX < 0;
    const dampedDelta = isAtStart || isAtEnd ? deltaX * 0.25 : deltaX;

    setDragOffset(dampedDelta);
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

    if (wasHorizontal && finalOffset < -DRAG_THRESHOLD) {
      // Swiped Left -> Advance to next card
      if (currentIndex < cards.length - 1) {
        setIsExiting("left");
        setTimeout(() => {
          setNoFlipTransition(true);
          setIsFlipped(false);
          handleNext();
          setIsExiting(null);
          setDragOffset(0);
          setSlideAnim("slide-in-right");
          setTimeout(() => {
            setSlideAnim(null);
            setNoFlipTransition(false);
          }, 300);
        }, 140);
        return;
      }
    } else if (wasHorizontal && finalOffset > DRAG_THRESHOLD) {
      // Swiped Right -> Return to previous card
      if (currentIndex > 0) {
        setIsExiting("right");
        setTimeout(() => {
          setNoFlipTransition(true);
          setIsFlipped(false);
          handlePrev();
          setIsExiting(null);
          setDragOffset(0);
          setSlideAnim("slide-in-left");
          setTimeout(() => {
            setSlideAnim(null);
            setNoFlipTransition(false);
          }, 300);
        }, 140);
        return;
      }
    }

    // Didn't cross threshold or at boundary -> spring snap back
    setDragOffset(0);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleClickCard = () => {
    // If user dragged more than 8px, exiting, sliding, or during card switch transition, ignore flip
    if (
      dragDistanceRef.current > 8 ||
      isExiting !== null ||
      slideAnim !== null ||
      noFlipTransition
    ) {
      return;
    }
    handleFlip();
  };

  // Keyboard navigation: Space to flip, Arrows to navigate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        handleFlip();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        triggerNext();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        triggerPrev();
      } else if (
        e.key === "Control" ||
        e.code === "ControlLeft" ||
        e.code === "ControlRight"
      ) {
        handlePlayAudio();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleFlip, triggerNext, triggerPrev, handlePlayAudio]);

  // Auto-play interval
  useEffect(() => {
    if (!isAutoPlaying) {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setInterval(() => {
      setIsFlipped((prev) => {
        if (!prev) {
          return true; // Flip to meaning
        } else {
          triggerNext(); // Move to next card with slide animation
          return false;
        }
      });
    }, 3000);

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [isAutoPlaying, triggerNext]);

  if (!current || cards.length === 0) return null;

  const progressPercent = Math.round(((currentIndex + 1) / cards.length) * 100);

  // Helper POS styling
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

  const posBadge = getPosBadge(current.pos);

  // Helper highlight target word in example
  const renderHighlightedExample = (example: string, targetWord: string) => {
    if (!example || !targetWord) return example;
    const cleanWord = targetWord.trim().toLowerCase();
    const regex = new RegExp(`\\b(${cleanWord}\\w*)\\b`, "gi");
    const parts = example.split(regex);

    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase().startsWith(cleanWord) ? (
            <span
              key={i}
              className="font-bold text-blue-700 bg-blue-100/70 px-1 py-0.5 rounded not-italic"
            >
              {part}
            </span>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  return (
    <div className="mb-10 max-w-3xl mx-auto w-full">
      {/* SECTION HEADER */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-5 rounded-full bg-[var(--color-primary)]" />
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* LANGUAGE SETTING DROPDOWN */}
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              onClick={() => setIsSettingsOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 text-xs font-bold transition py-1.5 px-3 rounded-xl border cursor-pointer shadow-2xs active:scale-95 ${
                isSettingsOpen
                  ? "bg-blue-50 text-[var(--color-primary)] border-blue-300"
                  : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200 hover:border-slate-300"
              }`}
              title="Thiết lập ngôn ngữ mặt trước thẻ"
            >
              <Languages size={14} className="text-blue-600" />
              <span className="hidden sm:inline text-slate-500 font-medium">Mặt trước:</span>
              <span className="font-extrabold text-[var(--color-primary)]">
                {frontLang === "en" ? "Tiếng Anh" : "Tiếng Việt"}
              </span>
            </button>

            {/* SETTINGS POPOVER MENU */}
            {isSettingsOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-2.5 z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1">
                  Mặt trước của thẻ
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => handleSelectFrontLang("en")}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition cursor-pointer ${
                      frontLang === "en"
                        ? "bg-blue-50 text-[var(--color-primary)] font-bold border border-blue-200"
                        : "text-slate-700 hover:bg-slate-50 border border-transparent font-medium"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold">Tiếng Anh</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 font-medium">
                          Mặc định
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                        Mặt trước: Từ vựng ➔ Mặt sau: Nghĩa
                      </div>
                    </div>
                    {frontLang === "en" && (
                      <Check size={16} className="text-[var(--color-primary)] shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectFrontLang("vi")}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition cursor-pointer ${
                      frontLang === "vi"
                        ? "bg-blue-50 text-[var(--color-primary)] font-bold border border-blue-200"
                        : "text-slate-700 hover:bg-slate-50 border border-transparent font-medium"
                    }`}
                  >
                    <div>
                      <div className="font-bold">Tiếng Việt</div>
                      <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                        Mặt trước: Nghĩa ➔ Mặt sau: Từ vựng
                      </div>
                    </div>
                    {frontLang === "vi" && (
                      <Check size={16} className="text-[var(--color-primary)] shrink-0" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* FULLSCREEN BUTTON */}
          <button
            type="button"
            onClick={onOpenFullFlashcard}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:text-blue-900 transition py-1.5 px-3 rounded-xl hover:bg-slate-100 border border-slate-200 cursor-pointer shadow-2xs active:scale-95"
            title="Mở chế độ học thẻ toàn màn hình"
          >
            <Maximize2 size={13} />
            <span className="hidden sm:inline">Toàn màn hình</span>
            <span className="sm:hidden">Mở rộng</span>
          </button>
        </div>
      </div>

      {/* FLASHCARD 3D INTERACTIVE CARD CONTAINER (ROTATES AROUND VERTICAL AXIS & SUPPORTS DRAG/SWIPE) */}
      <div
        className="flashcard-perspective relative w-full h-[380px] sm:h-[440px] select-none cursor-grab active:cursor-grabbing overflow-x-clip"
        style={{ touchAction: "pan-y" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClick={handleClickCard}
      >
        {/* DRAGGABLE & ANIMATED CARD WRAPPER */}
        <div
          className={`w-full h-full ${
            slideAnim === "slide-in-right"
              ? "animate-card-slide-in-right"
              : slideAnim === "slide-in-left"
              ? "animate-card-slide-in-left"
              : ""
          }`}
          style={
            isExiting === "left"
              ? {
                  transform: "translateX(-115%)",
                  opacity: 0,
                  transition: "transform 0.15s ease-in, opacity 0.15s ease-in",
                }
              : isExiting === "right"
              ? {
                  transform: "translateX(115%)",
                  opacity: 0,
                  transition: "transform 0.15s ease-in, opacity 0.15s ease-in",
                }
              : slideAnim
              ? undefined
              : {
                  transform: `translateX(${dragOffset}px)`,
                  transition: isDragging
                    ? "none"
                    : "transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease",
                }
          }
        >
          <div
            className={`flashcard-inner ${isFlipped ? "is-flipped" : ""} ${
              noFlipTransition ? "no-flip-transition" : ""
            }`}
          >
            {/* FRONT FACE (MẶT TRƯỚC - TIẾNG ANH) */}
            <div className="flashcard-face flashcard-face-front flex flex-col justify-between p-6 sm:p-8 md:p-10 bg-white border-2 border-slate-200/90 hover:border-blue-400 text-slate-900 shadow-sm hover:shadow-md transition-colors">
              {/* TOP BAR */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200/60">
                    Thẻ {currentIndex + 1} / {cards.length}
                  </span>

                  {posBadge && (
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${posBadge.bg}`}>
                      {posBadge.label}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={handlePlayAudio}
                    className={`p-2.5 rounded-full transition-all active:scale-90 cursor-pointer border ${
                      isSpeaking
                        ? "bg-blue-600 text-white animate-pulse border-blue-600"
                        : "text-slate-600 hover:bg-blue-50 hover:text-[var(--color-primary)] border-transparent hover:border-blue-200"
                    }`}
                    title="Phát âm chuẩn bản xứ (Phím tắt: Ctrl)"
                  >
                    <Volume2 size={22} className={isSpeaking ? "scale-110" : ""} />
                  </button>

                  <span className="text-xs font-semibold text-slate-400 hidden sm:inline-flex items-center gap-1">
                    <RotateCw size={13} />
                    Nhấp để lật
                  </span>
                </div>
              </div>

              {/* CENTER CONTENT */}
              <div className="my-auto py-4 text-center">
                {frontLang === "en" ? (
                  <div className="space-y-2 sm:space-y-2.5">
                    <div className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-[var(--color-primary)] select-text">
                      {current.word}
                    </div>
                    {displayIpa && (
                      <div className="inline-block text-xs sm:text-sm font-mono font-semibold text-blue-600 bg-blue-50/80 border border-blue-200/60 px-3 py-0.5 rounded-full">
                        /{displayIpa.replace(/^\/+|\/+$/g, "")}/
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2 sm:space-y-2.5">
                    <div className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 select-text">
                      {current.meaning}
                    </div>
                    <div className="inline-block text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200/60 px-3 py-0.5 rounded-full">
                      Định nghĩa tiếng Việt
                    </div>
                  </div>
                )}
              </div>

              {/* BOTTOM HINT & ACTIONS */}
              <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                <span className="text-slate-400 hidden sm:inline-flex items-center gap-1.5 flex-wrap">
                  <span>Phím tắt:</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    Space
                  </kbd>
                  <span>lật,</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    Ctrl
                  </kbd>
                  <span>nghe,</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    ←
                  </kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    →
                  </kbd>
                  <span>chuyển</span>
                </span>
                <span className="text-slate-400 sm:hidden text-[11px] font-medium">
                  Kéo sang ngang để chuyển
                </span>

                <span className="font-bold text-[var(--color-primary)] ml-auto">
                  {frontLang === "en" ? "Xem nghĩa tiếng Việt ➔" : "Xem từ tiếng Anh ➔"}
                </span>
              </div>
            </div>

            {/* BACK FACE (MẶT SAU - TIẾNG VIỆT) */}
            <div className="flashcard-face flashcard-face-back flex flex-col justify-between p-6 sm:p-8 md:p-10 bg-[#F8FAFC] border-2 border-blue-200/90 hover:border-blue-300 text-slate-900 shadow-sm hover:shadow-md transition-colors">
              {/* TOP BAR */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
                    Thẻ {currentIndex + 1} / {cards.length}
                  </span>

                  {posBadge && (
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${posBadge.bg}`}>
                      {posBadge.label}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={handlePlayAudio}
                    className={`p-2.5 rounded-full transition-all active:scale-90 cursor-pointer border ${
                      isSpeaking
                        ? "bg-blue-600 text-white animate-pulse border-blue-600"
                        : "text-slate-600 hover:bg-blue-50 hover:text-[var(--color-primary)] border-transparent hover:border-blue-200"
                    }`}
                    title="Phát âm chuẩn bản xứ (Phím tắt: Ctrl)"
                  >
                    <Volume2 size={22} className={isSpeaking ? "scale-110" : ""} />
                  </button>

                  <span className="text-xs font-semibold text-slate-400 hidden sm:inline-flex items-center gap-1">
                    <RotateCw size={13} />
                    Nhấp để lật
                  </span>
                </div>
              </div>

              {/* CENTER CONTENT */}
              <div className="my-auto py-3 text-center overflow-y-auto px-2">
                <div className="space-y-2.5 sm:space-y-3">
                  {frontLang === "en" ? (
                    <>
                      {/* ORIGINAL VOCABULARY WORD & IPA */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <span className="text-base sm:text-lg md:text-xl font-bold text-[var(--color-primary)] tracking-tight">
                          {current.word}
                        </span>
                        {displayIpa && (
                          <span className="text-[11px] sm:text-xs font-mono font-medium text-blue-600 bg-blue-100/60 border border-blue-200/70 px-2 py-0.5 rounded-full">
                            /{displayIpa.replace(/^\/+|\/+$/g, "")}/
                          </span>
                        )}
                      </div>

                      {/* VIETNAMESE MEANING */}
                      <div className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                        {current.meaning}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* VIETNAMESE MEANING REMINDER */}
                      <div className="text-sm sm:text-base font-semibold text-slate-500">
                        {current.meaning}
                      </div>

                      {/* ENGLISH TARGET WORD & IPA */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <span className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--color-primary)] tracking-tight">
                          {current.word}
                        </span>
                        {displayIpa && (
                          <span className="text-xs sm:text-sm font-mono font-bold text-blue-600 bg-blue-100/60 border border-blue-200/70 px-2.5 py-0.5 rounded-full">
                            /{displayIpa.replace(/^\/+|\/+$/g, "")}/
                          </span>
                        )}
                      </div>
                    </>
                  )}

                  {/* BILINGUAL EXAMPLE BOX */}
                  {current.example && (
                    <div className="max-w-xl mx-auto rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-4 text-xs sm:text-sm italic text-slate-700 shadow-2xs text-left">
                      <p className="leading-relaxed font-medium text-slate-800">
                        &ldquo;{renderHighlightedExample(current.example, current.word)}&rdquo;
                      </p>
                      {current.exampleVi && (
                        <p className="not-italic text-slate-500 text-xs mt-1.5 pt-1.5 border-t border-slate-100">
                          <span className="font-bold text-slate-600 mr-1">Dịch:</span>
                          {current.exampleVi}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM HINT */}
              <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                <span className="text-slate-400 hidden sm:inline-flex items-center gap-1.5 flex-wrap">
                  <span>Phím tắt:</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    Space
                  </kbd>
                  <span>lật,</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    Ctrl
                  </kbd>
                  <span>nghe,</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    ←
                  </kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold border border-slate-300">
                    →
                  </kbd>
                  <span>chuyển</span>
                </span>
                <span className="text-slate-400 sm:hidden text-[11px] font-medium">
                  Kéo sang ngang để chuyển
                </span>

                <span className="font-bold text-[var(--color-primary)] ml-auto">
                  {frontLang === "en" ? "↺ Xem từ tiếng Anh" : "↺ Xem nghĩa tiếng Việt"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* FLOATING DRAG HINT BADGES */}
        {dragOffset < -24 && (
          <div
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 pointer-events-none transition-opacity duration-150"
            style={{ opacity: Math.min(1, Math.abs(dragOffset) / 55) }}
          >
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-primary)] text-white font-extrabold text-xs shadow-lg backdrop-blur-xs">
              <span>{currentIndex < cards.length - 1 ? "Thẻ tiếp" : "Hết thẻ"}</span>
              <ChevronRight size={14} />
            </div>
          </div>
        )}

        {dragOffset > 24 && (
          <div
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 pointer-events-none transition-opacity duration-150"
            style={{ opacity: Math.min(1, Math.abs(dragOffset) / 55) }}
          >
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-primary)] text-white font-extrabold text-xs shadow-lg backdrop-blur-xs">
              <ChevronLeft size={14} />
              <span>{currentIndex > 0 ? "Thẻ trước" : "Đầu thẻ"}</span>
            </div>
          </div>
        )}
      </div>

      {/* CONTROLS ROW */}
      <div className="mt-4 flex items-center justify-between gap-3 px-1 flex-wrap">
        {/* SHUFFLE & AUTOPLAY CONTROLS */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 shadow-2xs ${
              isShuffled
                ? "bg-purple-100 text-purple-800 border-purple-300"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
            title="Xáo trộn ngẫu nhiên thứ tự từ vựng"
          >
            <Shuffle size={14} className={isShuffled ? "animate-spin" : ""} />
            <span>{isShuffled ? "Đã xáo trộn" : "Xáo trộn"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAutoPlaying((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 shadow-2xs ${
              isAutoPlaying
                ? "bg-amber-100 text-amber-800 border-amber-300"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
            title="Tự động lật và chuyển thẻ mỗi 3 giây"
          >
            {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{isAutoPlaying ? "Dừng tự động" : "Tự động chạy"}</span>
          </button>
        </div>

        {/* PREV / NEXT NAVIGATION CONTROLS */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerPrev}
            disabled={currentIndex === 0}
            className="p-2 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer active:scale-95 shadow-2xs hover:border-[var(--color-primary)]"
            title="Thẻ trước (←)"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="min-w-[80px] text-center font-extrabold text-xs text-slate-800 px-2.5 py-1 bg-slate-100/80 rounded-full border border-slate-200">
            {currentIndex + 1} / {cards.length}
          </div>

          <button
            type="button"
            onClick={triggerNext}
            disabled={currentIndex === cards.length - 1}
            className="p-2 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer active:scale-95 shadow-2xs hover:border-[var(--color-primary)]"
            title="Thẻ sau (→)"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* SMOOTH PROGRESS BAR */}
      <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
        <div
          className="h-full bg-gradient-to-r from-blue-600 to-[var(--color-primary)] rounded-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}
