"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Languages,
  ArrowRightLeft,
  Copy,
  Check,
  Volume2,
  X,
  Loader2,
  Trash2,
} from "lucide-react";
import { translateText, MAX_TRANSLATE_LENGTH } from "@/services/translation.service";
import { playSpeechAudio, stopSpeechAudio } from "@/features/exam/utils/speech";

export interface QuickTranslateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialText?: string;
  initialFrom?: "en" | "vi" | "auto";
  initialTo?: "vi" | "en";
}

export function QuickTranslateModal({
  isOpen,
  onClose,
  initialText = "",
  initialFrom = "en",
  initialTo = "vi",
}: QuickTranslateModalProps) {
  const [fromLang, setFromLang] = useState<"en" | "vi" | "auto">(initialFrom);
  const [toLang, setToLang] = useState<"vi" | "en">(initialTo);
  const [inputText, setInputText] = useState<string>(initialText);
  const [translatedText, setTranslatedText] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync initial props when opened and stop active speech when closed/unmounted
  useEffect(() => {
    if (isOpen) {
      if (initialText) {
        setInputText(initialText);
      }
      setFromLang(initialFrom);
      setToLang(initialTo);
      setTimeout(() => textareaRef.current?.focus(), 50);
    } else {
      stopSpeechAudio();
    }
    return () => {
      stopSpeechAudio();
    };
  }, [isOpen, initialText, initialFrom, initialTo]);

  // Escape key listener to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced translation effect (500ms delay with subscription guard)
  useEffect(() => {
    if (!isOpen) return;

    const trimmed = inputText.trim();
    if (!trimmed) {
      setTranslatedText("");
      setIsLoading(false);
      return;
    }

    let isSubscribed = true;
    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await translateText(trimmed, fromLang, toLang);
        if (isSubscribed) {
          setTranslatedText(result);
        }
      } catch {
        if (isSubscribed) {
          setTranslatedText("");
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    }, 500);

    return () => {
      isSubscribed = false;
      clearTimeout(timer);
    };
  }, [inputText, fromLang, toLang, isOpen]);

  // Language swap handler
  const handleSwapLanguages = () => {
    const nextFrom: "en" | "vi" = toLang;
    const nextTo: "vi" | "en" = fromLang === "vi" ? "en" : "vi";

    setFromLang(nextFrom);
    setToLang(nextTo);

    // Swap texts if translation exists
    if (translatedText.trim()) {
      setInputText(translatedText.trim());
      setTranslatedText("");
    }
  };

  // Copy to clipboard with safety guard
  const handleCopy = async () => {
    if (!translatedText.trim()) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(translatedText);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      }
    } catch {
      // Fallback or ignore clipboard permissions error
    }
  };

  // Text-to-speech handler
  const handleSpeak = (text: string, lang: string) => {
    if (!text.trim()) return;
    playSpeechAudio(text, lang === "vi" ? "vi-VN" : "en-US", 0.95);
  };

  if (!isOpen) return null;

  const currentLength = inputText.length;
  const isOverLimit = currentLength > MAX_TRANSLATE_LENGTH;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-translate-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2 text-slate-800">
            <div className="w-8 h-8 rounded-lg bg-[#0B2F64]/10 text-[#0B2F64] flex items-center justify-center">
              <Languages className="w-4 h-4" />
            </div>
            <div>
              <h3 id="quick-translate-title" className="text-base font-bold text-slate-900 leading-tight">
                Dịch thuật song ngữ
              </h3>
              <p className="text-xs text-slate-500">Tra cứu nhanh Anh ⇄ Việt</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="Đóng hộp thoại"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Selector & Swap Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-slate-100/70 border-b border-slate-200/80 text-xs font-semibold">
          <span className="text-[#0B2F64] bg-white px-2.5 py-1 rounded-md border border-slate-200/80 shadow-2xs">
            {fromLang === "vi" ? "Tiếng Việt (VI)" : fromLang === "auto" ? "Tự động phát hiện" : "Tiếng Anh (EN)"}
          </span>

          <button
            type="button"
            onClick={handleSwapLanguages}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-[#0B2F64]/10 text-slate-700 hover:text-[#0B2F64] border border-slate-200 transition-all cursor-pointer shadow-2xs active:scale-95"
            title="Đảo chiều dịch ngôn ngữ"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#0B2F64]" />
            <span className="text-[11px]">Đảo chiều</span>
          </button>

          <span className="text-[#0B2F64] bg-white px-2.5 py-1 rounded-md border border-slate-200/80 shadow-2xs">
            {toLang === "vi" ? "Tiếng Việt (VI)" : "Tiếng Anh (EN)"}
          </span>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Source Text Area */}
          <div className="relative rounded-xl border border-slate-200 bg-white focus-within:border-[#0B2F64] focus-within:ring-2 focus-within:ring-[#0B2F64]/20 transition-all">
            <textarea
              ref={textareaRef}
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value.slice(0, MAX_TRANSLATE_LENGTH))}
              placeholder="Nhập câu, đoạn văn bản cần dịch..."
              className="w-full p-3.5 text-sm text-slate-800 placeholder-slate-400 bg-transparent resize-none border-none outline-none leading-relaxed"
            />

            <div className="flex items-center justify-between px-3.5 pb-2 text-[11px] text-slate-400 border-t border-slate-100/60 pt-1.5">
              <div className="flex items-center gap-2">
                {inputText.trim() && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSpeak(inputText, fromLang === "vi" ? "vi" : "en")}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0B2F64] transition-colors cursor-pointer"
                      title="Nghe văn bản gốc"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Đọc</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputText("")}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                      title="Xóa trắng văn bản"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  </>
                )}
              </div>

              <span className={isOverLimit ? "text-red-500 font-bold" : ""}>
                {currentLength}/{MAX_TRANSLATE_LENGTH}
              </span>
            </div>
          </div>

          {/* Translation Output Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 min-h-[110px] flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Bản dịch ({toLang === "vi" ? "Tiếng Việt" : "Tiếng Anh"}):
              </span>

              {isLoading ? (
                <div className="flex items-center gap-2 py-3 text-xs font-medium text-slate-400 animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B2F64]" />
                  <span>Đang dịch văn bản...</span>
                </div>
              ) : translatedText ? (
                <p className="text-sm text-slate-900 font-medium leading-relaxed whitespace-pre-wrap select-text">
                  {translatedText}
                </p>
              ) : (
                <p className="text-sm text-slate-400 italic py-2">
                  {inputText.trim() ? "Đang cập nhật bản dịch..." : "Bản dịch sẽ xuất hiện ở đây sau khi bạn nhập nội dung."}
                </p>
              )}
            </div>

            {/* Bottom Actions for Translation */}
            {translatedText && !isLoading && (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60 mt-2">
                <button
                  type="button"
                  onClick={() => handleSpeak(translatedText, toLang)}
                  className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-[#0B2F64] px-2.5 py-1 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer"
                  title="Nghe phát âm bản dịch"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-[#0B2F64] px-2.5 py-1 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer"
                  title="Sao chép bản dịch"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600 font-medium">Đã sao chép!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default QuickTranslateModal;
