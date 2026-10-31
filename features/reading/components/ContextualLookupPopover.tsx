"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Volume2,
  Check,
  Plus,
  Trash2,
  X,
  Loader2,
  Pin,
  PinOff,
  Languages,
  ArrowLeft,
} from "lucide-react";
import { LookupTarget } from "../types";
import { DictionaryEntry, DictionarySense } from "@/lib/dictionary/types";
import { extractSubWords, cleanWord } from "../utils/textTokenizer";

export interface ContextualLookupPopoverProps {
  selectedTarget: LookupTarget | null;
  currentSentence?: string;
  onClose: () => void;
  onSaveWord?: (wordData: {
    word: string;
    meaning: string;
    pos: string;
    ipa?: string;
  }) => Promise<void> | void;
  onRemoveWord?: (wordOrId: string) => Promise<void> | void;
  canManage?: boolean;
}

/**
 * Format full English part-of-speech label (noun, verb, adjective, adverb...)
 */
function formatFullPos(sense: DictionarySense): string {
  const code = (sense.posCode || "").toLowerCase().trim();
  const raw = (sense.pos || "").toLowerCase().trim();
  if (code === "n" || raw === "n" || raw.includes("noun") || raw.includes("danh từ")) return "noun";
  if (code === "v" || raw === "v" || raw.includes("verb") || raw.includes("động từ")) return "verb";
  if (code === "adj" || raw === "adj" || raw.includes("adjective") || raw.includes("tính từ")) return "adjective";
  if (code === "adv" || raw === "adv" || raw.includes("adverb") || raw.includes("trạng từ") || raw.includes("phó từ")) return "adverb";
  if (code === "prep" || raw === "prep" || raw.includes("preposition") || raw.includes("giới từ")) return "preposition";
  if (code === "conj" || raw === "conj" || raw.includes("conjunction") || raw.includes("liên từ")) return "conjunction";
  if (code === "phrase" || raw === "phrase" || raw.includes("cụm từ")) return "phrase";
  return raw || "noun";
}

/**
 * Highlight the searched word inside the full English sentence
 */
function renderSentenceWithHighlight(sentence: string, targetWord: string) {
  if (!sentence || !targetWord) return sentence;
  try {
    const cleanTarget = targetWord.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(\\b${cleanTarget}[a-z]*\\b)`, "gi");
    const parts = sentence.split(regex);
    if (parts.length === 1) return sentence;
    return parts.map((part, i) =>
      regex.test(part) ? (
        <span
          key={i}
          className="font-bold text-amber-950 not-italic bg-amber-100 px-1 py-0.5 rounded border-b border-amber-300"
        >
          {part}
        </span>
      ) : (
        part
      )
    );
  } catch {
    return sentence;
  }
}

export function ContextualLookupPopover({
  selectedTarget,
  currentSentence,
  onClose,
  onSaveWord,
  onRemoveWord,
}: ContextualLookupPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  // 1. Popover positioning state
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    placement: "top" | "bottom";
    isFallback: boolean;
  }>({
    top: 0,
    left: 0,
    placement: "bottom",
    isFallback: true,
  });

  // 2. Pinning state
  const [isPinned, setIsPinned] = useState<boolean>(false);

  // 3. Load saved pinning preference from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("scoreup_reading_lookup_pinned");
      if (saved === "true") {
        setIsPinned(true);
      }
    } catch {}
  }, []);

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("scoreup_reading_lookup_pinned", String(next));
      } catch {}
      return next;
    });
  };

  // 4. Drill-down navigation for constituent words in phrases
  const [internalTarget, setInternalTarget] = useState<LookupTarget | null>(null);
  const [parentTarget, setParentTarget] = useState<LookupTarget | null>(null);

  // Reset drill-down state whenever selectedTarget prop changes from outside
  useEffect(() => {
    setInternalTarget(null);
    setParentTarget(null);
  }, [selectedTarget]);

  const activeTarget = internalTarget || selectedTarget;

  // 5. Multi-Sense Dictionary State
  const [dictionaryEntry, setDictionaryEntry] = useState<DictionaryEntry | null>(
    selectedTarget?.dictionaryEntry || null
  );
  const [selectedSenseMeaning, setSelectedSenseMeaning] = useState<string>(
    selectedTarget?.selectedSenseMeaning || selectedTarget?.meaning || ""
  );
  const [selectedPos, setSelectedPos] = useState<string>(
    selectedTarget?.pos || ""
  );
  const [isLoadingLookup, setIsLoadingLookup] = useState<boolean>(false);

  // 6. Sentence Translation State
  const [sentenceTranslation, setSentenceTranslation] = useState<string>("");
  const [phraseTranslation, setPhraseTranslation] = useState<string>("");
  const [isLoadingSentence, setIsLoadingSentence] = useState<boolean>(false);

  // 7. Saving / Removing State
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);

  // 8. Close on Escape & Click Outside
  useEffect(() => {
    if (!activeTarget) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (isPinned) return;
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [activeTarget, isPinned, onClose]);

  // 9. Load dictionary lookup whenever activeTarget changes
  useEffect(() => {
    if (!activeTarget) return;

    setIsSaved(false);
    setPhraseTranslation("");

    // If pre-loaded, hydrate immediately
    if (activeTarget.dictionaryEntry) {
      const entry = activeTarget.dictionaryEntry;
      setDictionaryEntry(entry);

      const moduleMatchesSense =
        activeTarget.meaning &&
        entry.senses?.some((s) =>
          s.meanings.some(
            (m) =>
              m.toLowerCase().includes(activeTarget.meaning!.toLowerCase()) ||
              activeTarget.meaning!.toLowerCase().includes(m.toLowerCase())
          )
        );

      const initialMeaning =
        activeTarget.selectedSenseMeaning ||
        (moduleMatchesSense ? activeTarget.meaning : null) ||
        entry.contextMeaning ||
        activeTarget.meaning ||
        entry.senses?.[0]?.meanings?.[0] ||
        "";
      setSelectedSenseMeaning(initialMeaning);
      setSelectedPos(
        activeTarget.pos || entry.senses?.[0]?.posCode || entry.senses?.[0]?.pos || ""
      );
      setIsLoadingLookup(false);
      return;
    }

    const fallbackMeaning =
      activeTarget.selectedSenseMeaning || activeTarget.meaning || "";
    setSelectedSenseMeaning(fallbackMeaning);
    setSelectedPos(activeTarget.pos || "");
    setDictionaryEntry(null);
    setIsLoadingLookup(true);

    let isMounted = true;
    const targetWord = activeTarget.word.trim();
    const sentenceText = (currentSentence || activeTarget.sentenceText || "").trim();
    const isMulti = targetWord.split(/\s+/).length > 1;

    if (isMulti && !activeTarget.meaning) {
      fetch(`/api/translate?text=${encodeURIComponent(targetWord)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!isMounted) return;
          if (data?.translation) {
            setPhraseTranslation(data.translation);
          }
        })
        .catch(() => {});
    }

    fetch("/api/dictionary/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        word: targetWord,
        sentence: sentenceText || undefined,
      }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (!isMounted) return;
        if (data?.success && data?.entry) {
          const entry: DictionaryEntry = data.entry;
          setDictionaryEntry(entry);

          const moduleMatchesSense =
            activeTarget.meaning &&
            entry.senses?.some((s) =>
              s.meanings.some(
                (m) =>
                  m.toLowerCase().includes(activeTarget.meaning!.toLowerCase()) ||
                  activeTarget.meaning!.toLowerCase().includes(m.toLowerCase())
              )
            );

          const initialMeaning =
            (moduleMatchesSense ? activeTarget.meaning : null) ||
            entry.contextMeaning ||
            activeTarget.meaning ||
            entry.senses?.[0]?.meanings?.[0] ||
            "";
          setSelectedSenseMeaning(initialMeaning);

          if (!activeTarget.pos && entry.senses?.length) {
            const matchingSense = entry.senses.find((s) =>
              s.meanings.some(
                (m) => m.trim().toLowerCase() === initialMeaning.trim().toLowerCase()
              )
            );
            if (matchingSense) {
              setSelectedPos(matchingSense.posCode || matchingSense.pos);
            } else {
              setSelectedPos(entry.senses[0].posCode || entry.senses[0].pos);
            }
          }
        } else {
          if (activeTarget.meaning) {
            setSelectedSenseMeaning(activeTarget.meaning);
          } else {
            setSelectedSenseMeaning("Không tìm thấy từ trong từ điển.");
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          if (activeTarget.meaning) {
            setSelectedSenseMeaning(activeTarget.meaning);
          } else {
            setSelectedSenseMeaning("Chưa có dữ liệu nghĩa tiếng Việt.");
          }
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingLookup(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [activeTarget, currentSentence]);

  // 10. Automatically fetch sentence translation for the full sentence directly below
  useEffect(() => {
    const rawSentence = (currentSentence || activeTarget?.sentenceText || "").trim();
    if (!rawSentence) {
      setSentenceTranslation("");
      setIsLoadingSentence(false);
      return;
    }

    let isMounted = true;
    setIsLoadingSentence(true);
    setSentenceTranslation("");

    fetch(`/api/translate?text=${encodeURIComponent(rawSentence)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted) return;
        if (data?.translation) {
          setSentenceTranslation(data.translation);
        } else {
          setSentenceTranslation("Không thể tải bản dịch câu lúc này.");
        }
      })
      .catch(() => {
        if (isMounted) {
          setSentenceTranslation("Không thể tải bản dịch câu lúc này.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingSentence(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [currentSentence, activeTarget?.sentenceText]);

  // 11. Popover Position Calculation
  const updatePosition = useCallback(() => {
    if (typeof window === "undefined" || !activeTarget) return;

    if (isPinned) {
      return;
    }

    if (!activeTarget.boundingBox) {
      setPopoverPos({
        top: 0,
        left: 0,
        placement: "bottom",
        isFallback: true,
      });
      return;
    }

    const { top, bottom, left } = activeTarget.boundingBox;
    const popoverWidth = 420;
    const padding = 16;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (viewportWidth < 640) {
      setPopoverPos({
        top: 0,
        left: 0,
        placement: "bottom",
        isFallback: true,
      });
      return;
    }

    const actualHeight = popoverRef.current?.offsetHeight || 420;
    const spaceBelow = viewportHeight - bottom;
    const spaceAbove = top;

    let placeAbove = false;
    if (spaceBelow < actualHeight + padding) {
      if (spaceAbove >= actualHeight + padding || spaceAbove > spaceBelow) {
        placeAbove = true;
      }
    }

    let calculatedTop: number;
    if (placeAbove) {
      calculatedTop = top - actualHeight - 8;
      if (calculatedTop < padding) {
        calculatedTop = padding;
      }
    } else {
      calculatedTop = bottom + 8;
      if (calculatedTop + actualHeight > viewportHeight - padding) {
        calculatedTop = Math.max(padding, viewportHeight - actualHeight - padding);
      }
    }

    const calculatedLeft = Math.max(
      padding,
      Math.min(viewportWidth - popoverWidth - padding, left)
    );

    setPopoverPos({
      top: calculatedTop,
      left: calculatedLeft,
      placement: placeAbove ? "top" : "bottom",
      isFallback: false,
    });
  }, [activeTarget, isPinned]);

  // 12. Position resize & scroll listeners
  useEffect(() => {
    if (!activeTarget) return;

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    let observer: ResizeObserver | null = null;
    if (popoverRef.current && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        updatePosition();
      });
      observer.observe(popoverRef.current);
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      if (observer) {
        observer.disconnect();
      }
    };
  }, [activeTarget, updatePosition]);

  // ── EARLY RETURN AFTER ALL HOOKS ──────────────────────────────
  if (!activeTarget) return null;

  const isMultiWord = activeTarget.word.trim().split(/\s+/).length > 1;
  const isPhraseOrMultiWord =
    isMultiWord ||
    activeTarget.pos === "phrase" ||
    activeTarget.pos === "Cụm từ" ||
    activeTarget.pos === "Cụm từ liên kết" ||
    dictionaryEntry?.senses?.[0]?.posCode === "phrase" ||
    Boolean(
      dictionaryEntry?.senses?.some(
        (s) => s.posCode === "phrase" || (s.pos || "").toLowerCase().includes("cụm")
      )
    );
  const sentenceText = (currentSentence || activeTarget.sentenceText || "").trim();
  const subWords =
    activeTarget.subWords ||
    (isPhraseOrMultiWord ? extractSubWords(activeTarget.word, activeTarget.pos) : []);

  const resolvedIpa = activeTarget.ipa || dictionaryEntry?.ipa;
  const displayIpa = resolvedIpa
    ? resolvedIpa.replace(/^\/+|\/+$/g, "").trim()
    : null;

  // Text-to-speech
  const handleSpeak = (textToSpeak: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak.trim());
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    } catch {}
  };

  // Drilldown subword navigation
  const handleDrilldownSubWord = (item: { word: string; pos?: string }) => {
    const cleaned = cleanWord(item.word);
    if (!cleaned) return;
    if (!parentTarget) {
      setParentTarget(activeTarget);
    }
    setInternalTarget({
      word: cleaned,
      cleanWord: cleaned.toLowerCase(),
      pos: item.pos,
      isModuleVocab: false,
      sentenceIndex: activeTarget.sentenceIndex ?? 0,
      sentenceText: sentenceText,
      boundingBox: activeTarget.boundingBox,
    });
  };

  // Return to parent phrase navigation
  const handleReturnToParent = () => {
    if (parentTarget) {
      setInternalTarget(null);
      setParentTarget(null);
    }
  };

  // Computed phrase meanings
  const phraseMeanings: string[] = [];
  if (activeTarget.meaning) {
    phraseMeanings.push(activeTarget.meaning);
  }
  if (dictionaryEntry?.senses) {
    for (const s of dictionaryEntry.senses) {
      if (s.posCode === "phrase" || (s.pos || "").toLowerCase().includes("cụm")) {
        for (const m of s.meanings) {
          if (!phraseMeanings.includes(m)) phraseMeanings.push(m);
        }
      }
    }
  }
  if (phraseMeanings.length === 0 && dictionaryEntry?.contextMeaning) {
    phraseMeanings.push(dictionaryEntry.contextMeaning);
  }
  if (phraseMeanings.length === 0 && phraseTranslation) {
    phraseMeanings.push(phraseTranslation);
  }

  // Save word
  const handleSave = async () => {
    if (!onSaveWord || !activeTarget) return;
    setIsSaving(true);
    try {
      const activeMeaning = isPhraseOrMultiWord
        ? phraseMeanings[0] || activeTarget.meaning || "Đang cập nhật"
        : selectedSenseMeaning ||
          dictionaryEntry?.senses?.[0]?.meanings?.[0] ||
          activeTarget.meaning ||
          "Đang cập nhật";
      const activePos = isPhraseOrMultiWord
        ? "phrase"
        : selectedPos ||
          activeTarget.pos ||
          dictionaryEntry?.senses?.[0]?.posCode ||
          "n";
      const activeIpa = !isPhraseOrMultiWord
        ? activeTarget.ipa || dictionaryEntry?.ipa
        : undefined;

      await onSaveWord({
        word: activeTarget.word.trim(),
        meaning: activeMeaning,
        pos: activePos,
        ipa: activeIpa,
      });
      setIsSaved(true);
    } catch {
      // ignore
    } finally {
      setIsSaving(false);
    }
  };

  // Unsave word
  const handleRemove = async () => {
    if (!onRemoveWord || !activeTarget) return;
    setIsRemoving(true);
    try {
      const idOrWord =
        activeTarget.vocabData?.id || activeTarget.word.trim();
      await onRemoveWord(idOrWord);
      setIsSaved(false);
    } catch {
      // ignore
    } finally {
      setIsRemoving(false);
    }
  };

  // Check saved state
  const isAlreadySaved =
    isSaved ||
    (activeTarget === selectedTarget &&
      selectedTarget?.isModuleVocab &&
      Boolean(
        isPhraseOrMultiWord
          ? true
          : !selectedSenseMeaning ||
            !selectedTarget?.meaning ||
            selectedSenseMeaning.trim().toLowerCase() ===
              (selectedTarget.meaning || "").trim().toLowerCase()
      ));

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Tra cứu từ vựng"
      translate="no"
      className={`notranslate z-50 bg-white border-2 border-[#0B2F64] shadow-2xl rounded-2xl w-[360px] sm:w-[420px] max-w-[95vw] max-h-[calc(100vh-2rem)] flex flex-col text-slate-800 transition-[top,left,transform,opacity] duration-200 animate-in fade-in zoom-in-95 ${
        isPinned
          ? "fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 lg:right-[340px] xl:right-[400px] ring-2 ring-[#0B2F64]/40"
          : popoverPos.isFallback
          ? "fixed bottom-5 left-1/2 -translate-x-1/2 sm:top-1/4 sm:bottom-auto sm:-translate-y-1/2"
          : "fixed"
      }`}
      style={
        !isPinned && !popoverPos.isFallback
          ? {
              top: `${popoverPos.top}px`,
              left: `${popoverPos.left}px`,
            }
          : undefined
      }
    >
      {/* 1. TOP HEADER: Speaker Icon, Word, Pronunciation & Action Controls */}
      <div
        className={`px-4 ${
          isPhraseOrMultiWord ? "py-2.5" : "py-3"
        } flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 rounded-t-xl shrink-0`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <button
            type="button"
            onClick={() => handleSpeak(activeTarget.word)}
            className="p-1 rounded-full text-[#0B2F64] hover:bg-[#0B2F64]/10 transition-colors cursor-pointer shrink-0"
            title="Nghe phát âm"
            aria-label="Nghe phát âm"
          >
            <Volume2 className="w-5 h-5 text-[#0B2F64]" />
          </button>

          <h3
            className={`${
              isPhraseOrMultiWord
                ? "text-base sm:text-lg font-bold"
                : "text-lg sm:text-2xl font-extrabold"
            } text-[#0B2F64] tracking-tight leading-snug break-words max-w-[220px] sm:max-w-[280px]`}
          >
            {activeTarget.word}
          </h3>

          {!isPhraseOrMultiWord && displayIpa && (
            <span className="text-xs text-slate-500 font-mono bg-slate-200/60 px-1.5 py-0.5 rounded">
              /{displayIpa}/
            </span>
          )}

          {isPinned && (
            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#0B2F64] text-white">
              <Pin className="w-2.5 h-2.5 fill-white text-white" />
              Ghim
            </span>
          )}
        </div>

        {/* Action Controls: Save / Unsave (single word only), Pin, Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isPhraseOrMultiWord && (
            isAlreadySaved ? (
              <div className="inline-flex items-center gap-1">
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 bg-[#0B2F64]/10 text-[#0B2F64] border border-[#0B2F64]/20">
                  <Check className="w-3 h-3 text-[#0B2F64]" />
                  <span>Đã lưu</span>
                </span>

                {onRemoveWord && (
                  <button
                    type="button"
                    onClick={handleRemove}
                    disabled={isRemoving}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 text-rose-600 hover:bg-rose-50 border border-rose-200 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                    title="Bỏ lưu khỏi học phần"
                    aria-label="Bỏ lưu"
                  >
                    {isRemoving ? (
                      <Loader2 className="w-3 h-3 animate-spin text-rose-600" />
                    ) : (
                      <>
                        <Trash2 className="w-3 h-3 text-rose-500" />
                        <span>Bỏ lưu</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ) : (
              onSaveWord && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1 bg-[#0B2F64] hover:bg-[#164282] text-white shadow-2xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  title="Lưu từ vào học phần"
                  aria-label="Lưu từ"
                >
                  {isSaving ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Lưu từ</span>
                    </>
                  )}
                </button>
              )
            )
          )}

          {/* Pin Toggle in Navy */}
          <button
            type="button"
            onClick={togglePin}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              isPinned
                ? "bg-[#0B2F64] text-white font-bold"
                : "text-slate-400 hover:bg-slate-100 hover:text-[#0B2F64]"
            }`}
            title={isPinned ? "Bỏ ghim popover" : "Ghim popover cố định"}
            aria-label={isPinned ? "Bỏ ghim popover" : "Ghim popover cố định"}
          >
            {isPinned ? (
              <PinOff className="w-4 h-4" />
            ) : (
              <Pin className="w-4 h-4" />
            )}
          </button>

          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            title="Đóng (Esc)"
            aria-label="Đóng popover"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 1.5 RETURN TO PARENT BANNER (if drilled down to a constituent word) */}
      {parentTarget && (
        <div className="px-3.5 py-1.5 bg-blue-50/90 border-b border-blue-200/80 flex items-center justify-between gap-2 shrink-0 min-w-0">
          <button
            type="button"
            onClick={handleReturnToParent}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2F64] hover:text-[#164282] hover:underline cursor-pointer transition-colors min-w-0 max-w-[calc(100%-85px)] text-left"
            title={`Quay lại cụm: "${parentTarget.word}"`}
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#0B2F64] shrink-0" />
            <span className="truncate">
              Quay lại cụm:{" "}
              <span className="font-bold">
                &ldquo;{parentTarget.word.length > 32 ? parentTarget.word.slice(0, 32) + "..." : parentTarget.word}&rdquo;
              </span>
            </span>
          </button>
          <span className="text-[10px] text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded font-semibold shrink-0 whitespace-nowrap">
            Từ thành phần
          </span>
        </div>
      )}

      {/* 2. BODY CONTENT: Clean Senses / Phrase Meanings */}
      <div className="p-4 space-y-3 flex-1 min-h-0 overflow-y-auto max-h-[46vh]">
        {isLoadingLookup && !dictionaryEntry && !activeTarget.meaning ? (
          <div className="py-2 flex items-center gap-2 text-xs font-medium text-slate-400 animate-pulse">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B2F64]" />
            <span>Đang tra cứu từ điển...</span>
          </div>
        ) : isPhraseOrMultiWord ? (
          /* PHRASE / COLLOCATION DISPLAY */
          <div className="space-y-3 pt-0.5">
            <div className="space-y-1">
              {/* Heading: phrase */}
              <div className="text-sm sm:text-base font-extrabold text-amber-600 tracking-wide lowercase">
                phrase
              </div>

              {/* Phrase Meaning Lines (Pure text, no button, compact) */}
              <div className="space-y-0.5 pl-0.5">
                {phraseMeanings.length > 0 ? (
                  phraseMeanings.map((mItem, mIdx) => (
                    <p
                      key={mIdx}
                      className="text-sm font-medium text-slate-800 leading-snug py-0.5"
                    >
                      {mItem}
                    </p>
                  ))
                ) : (
                  <p className="text-sm text-slate-400 italic py-0.5">
                    Đang tải nghĩa cụm từ...
                  </p>
                )}
              </div>
            </div>

            {/* Subwords pill list for phrase */}
            {subWords.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <span className="text-xs font-semibold text-slate-500">
                  Từ thành phần trong cụm (bấm để xem từ):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {subWords.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleDrilldownSubWord(item)}
                      className="inline-flex items-center gap-1 bg-slate-50 hover:bg-[#0B2F64]/10 hover:border-[#0B2F64]/40 px-2 py-0.5 rounded-md border border-slate-200 text-xs text-slate-800 transition-all cursor-pointer active:scale-95 group"
                      title={`Tra cứu từ "${item.word}"`}
                    >
                      <span className="font-bold text-[#0B2F64] group-hover:underline">
                        {item.word}
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        ({item.pos || "từ"})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : dictionaryEntry?.senses && dictionaryEntry.senses.length > 0 ? (
          /* SINGLE WORD MULTI-SENSE DISPLAY */
          <div className="space-y-2.5 pt-0.5">
            {dictionaryEntry.senses.map((sense, sIdx) => {
              const posLabel = formatFullPos(sense);

              return (
                <div key={sIdx} className="space-y-0.5">
                  {/* Part of Speech Label (verb, noun, adjective...) with increased font size */}
                  <div className="text-sm sm:text-base font-extrabold text-amber-600 tracking-wide lowercase">
                    {posLabel}
                  </div>

                  {/* Senses Rows: Pure Vietnamese Text (compact py-0.5, no button) */}
                  <div className="space-y-0.5 pl-0.5">
                    {sense.meanings.map((meaningItem, mIdx) => (
                      <p
                        key={mIdx}
                        className="text-sm font-medium text-slate-800 leading-snug py-0.5"
                      >
                        {meaningItem}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeTarget.meaning ? (
          <div className="space-y-0.5 pt-0.5">
            {activeTarget.pos && (
              <div className="text-sm sm:text-base font-extrabold text-amber-600 tracking-wide lowercase">
                {activeTarget.pos}
              </div>
            )}
            <p className="text-sm font-medium text-slate-800 leading-snug py-0.5">
              {activeTarget.meaning}
            </p>
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic py-1">
            Chưa có dữ liệu nghĩa tiếng Việt.
          </div>
        )}
      </div>

      {/* 3. FULL SENTENCE IN READING PASSAGE & VIETNAMESE TRANSLATION */}
      {sentenceText && (
        <div className="bg-slate-50/90 border-t border-slate-200/80 p-3.5 space-y-2 rounded-b-xl shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B2F64] uppercase tracking-wider">
              <Languages className="w-3.5 h-3.5 text-[#0B2F64]" />
              <span>Câu trong bài đọc:</span>
            </div>
            <div className="flex items-center gap-2">
              {parentTarget && (
                <button
                  type="button"
                  onClick={handleReturnToParent}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B2F64] hover:underline cursor-pointer transition-colors"
                  title="Trở lại xem cụm và dịch câu ban đầu"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Trở lại cụm ban đầu</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSpeak(sentenceText)}
                className="p-1 rounded hover:bg-slate-200/70 text-slate-500 hover:text-[#0B2F64] transition-colors cursor-pointer"
                title="Nghe phát âm toàn bộ câu"
                aria-label="Nghe toàn bộ câu"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Full English sentence with highlighted target word */}
          <div className="text-xs sm:text-sm text-slate-700 italic leading-relaxed">
            &ldquo;{renderSentenceWithHighlight(sentenceText, activeTarget.word)}&rdquo;
          </div>

          {/* Full Vietnamese Translation */}
          <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs sm:text-sm text-slate-900 font-medium leading-relaxed">
            {isLoadingSentence ? (
              <span className="flex items-center gap-2 text-slate-400 animate-pulse text-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B2F64]" />
                Đang dịch câu sang tiếng Việt...
              </span>
            ) : sentenceTranslation ? (
              sentenceTranslation
            ) : (
              <span className="text-slate-400 italic text-xs">
                Chưa có bản dịch câu.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
