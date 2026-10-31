"use client";

import React, { useState, useMemo } from "react";
import {
  Check,
  Search,
  X,
  BookOpen,
  Volume2,
  MousePointerClick,
  CheckCircle2
} from "lucide-react";
import type { VocabularyItem } from "@/types";
import { formatPosLabel } from "../utils/textTokenizer";

export interface ReadingSidebarProps {
  vocabs: VocabularyItem[];
  encounteredWordIds: Set<string>;
  onSelectVocab: (vocab: VocabularyItem) => void;
  activeVocabId?: string;
  onCloseMobile?: () => void;
  onToggleWordStatus?: (vocabId: string) => void;
}

export function ReadingSidebar({
  vocabs,
  encounteredWordIds,
  onSelectVocab,
  activeVocabId,
  onCloseMobile,
  onToggleWordStatus
}: ReadingSidebarProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "encountered" | "unencountered">("all");

  // Encountered count
  const encounteredCount = useMemo(() => {
    let count = 0;
    for (const v of vocabs) {
      if (encounteredWordIds.has(v.id)) count++;
    }
    return count;
  }, [vocabs, encounteredWordIds]);

  const unencounteredCount = vocabs.length - encounteredCount;

  const percentage =
    vocabs.length > 0
      ? Math.min(100, Math.round((encounteredCount / vocabs.length) * 100))
      : 0;

  // Filtered vocabulary list
  const filteredVocabs = useMemo(() => {
    let list = vocabs;

    // Filter by tab
    if (filterMode === "encountered") {
      list = list.filter((v) => encounteredWordIds.has(v.id));
    } else if (filterMode === "unencountered") {
      list = list.filter((v) => !encounteredWordIds.has(v.id));
    }

    // Filter by search query
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      list = list.filter(
        (v) =>
          v.word.toLowerCase().includes(term) ||
          v.meaning.toLowerCase().includes(term) ||
          (v.example && v.example.toLowerCase().includes(term))
      );
    }

    return list;
  }, [vocabs, filterMode, searchTerm, encounteredWordIds]);

  // Pronounce word via Web Speech API
  const speakWord = (word: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = "en-US";
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <aside
      translate="no"
      className="notranslate h-full flex flex-col bg-white border-l border-slate-200/90 shadow-2xs select-none"
    >
      {/* 1. SIDEBAR HEADER */}
      <div className="p-4 border-b border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#0B2F64]/10 text-[#0B2F64] border border-[#0B2F64]/15 flex items-center justify-center">
              <BookOpen size={14} />
            </div>
            <h3 className="text-xs font-black uppercase tracking-wider text-[#0B2F64] m-0">
              Từ vựng học phần
            </h3>
            <span className="text-[11px] font-extrabold font-mono px-2 py-0.5 rounded-full bg-[#0B2F64]/10 text-[#0B2F64] border border-[#0B2F64]/15">
              {vocabs.length}
            </span>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Đóng sidebar"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* 2. COMPACT PROGRESS BAR */}
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium text-[11px]">Tiến độ học từ:</span>
            <span className="font-extrabold text-[#0B2F64] font-mono text-xs">
              {encounteredCount} / {vocabs.length}{" "}
              <span className="text-slate-400 font-semibold">({percentage}%)</span>
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0B2F64] to-[#164282] transition-all duration-300 ease-out"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {/* 3. SEARCH INPUT */}
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm từ vựng hoặc nghĩa..."
            className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl border border-slate-200/80 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/15 transition shadow-2xs placeholder:text-slate-400"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* 4. FILTER PILLS (Tất cả / Đã học / Chưa học) */}
        {vocabs.length > 3 && (
          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer ${
                filterMode === "all"
                  ? "bg-[#0B2F64] text-white shadow-2xs"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-600 hover:text-[#0B2F64]"
              }`}
            >
              Tất cả ({vocabs.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("encountered")}
              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer ${
                filterMode === "encountered"
                  ? "bg-[#0B2F64] text-white shadow-2xs"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-600 hover:text-[#0B2F64]"
              }`}
            >
              Đã học ({encounteredCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("unencountered")}
              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer ${
                filterMode === "unencountered"
                  ? "bg-[#0B2F64] text-white shadow-2xs"
                  : "bg-slate-100 hover:bg-slate-200/70 text-slate-600 hover:text-[#0B2F64]"
              }`}
            >
              Chưa học ({unencounteredCount})
            </button>
          </div>
        )}
      </div>

      {/* 5. VOCABULARY ITEMS LIST */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filteredVocabs.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-xs text-slate-400 m-0">
              {searchTerm
                ? "Không tìm thấy từ vựng khớp với tìm kiếm."
                : filterMode === "unencountered"
                ? "Tuyệt vời! Bạn đã học hết tất cả từ vựng trong bài."
                : "Danh sách trống."}
            </p>
            {(searchTerm || filterMode !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setFilterMode("all");
                }}
                className="text-[11px] font-bold text-[#0B2F64] hover:underline cursor-pointer"
              >
                Hiển thị tất cả từ vựng
              </button>
            )}
          </div>
        ) : (
          filteredVocabs.map((vocab) => {
            const isEncountered = encounteredWordIds.has(vocab.id);
            const isActive = activeVocabId === vocab.id;

            return (
              <div
                key={vocab.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectVocab(vocab)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectVocab(vocab);
                  }
                }}
                className={`group w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                  isActive
                    ? "bg-[#0B2F64]/[0.05] border-[#0B2F64] ring-1 ring-[#0B2F64]/25 shadow-xs"
                    : isEncountered
                    ? "bg-white border-slate-200/90 hover:border-[#0B2F64]/40 hover:bg-[#0B2F64]/[0.02] shadow-2xs"
                    : "bg-slate-50/50 border-dashed border-slate-200 hover:border-slate-300 hover:bg-white"
                }`}
                title="Bấm để cuộn đến vị trí xuất hiện trong bài đọc"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  {/* Word title + Audio TTS + POS + IPA */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-xs sm:text-[13px] text-slate-800 group-hover:text-[#0B2F64] transition-colors">
                      {vocab.word}
                    </span>

                    {/* Pronunciation TTS Button */}
                    <button
                      type="button"
                      onClick={(e) => speakWord(vocab.word, e)}
                      className="w-5 h-5 rounded-md text-slate-400 hover:text-[#0B2F64] hover:bg-[#0B2F64]/10 flex items-center justify-center transition-colors cursor-pointer"
                      title={`Nghe phát âm "${vocab.word}"`}
                    >
                      <Volume2 size={12} />
                    </button>

                    {vocab.pos && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200/60">
                        {formatPosLabel(vocab.pos, vocab.word.includes(" "))}
                      </span>
                    )}

                    {vocab.ipa && (
                      <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                        {vocab.ipa.startsWith("/") ? vocab.ipa : `/${vocab.ipa}/`}
                      </span>
                    )}
                  </div>

                  {/* Vietnamese Meaning */}
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-normal m-0">
                    {vocab.meaning}
                  </p>
                </div>

                {/* Status Toggle Button (Tick / Hủy tick - Navy ScoreUp Theme) */}
                <div className="shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWordStatus?.(vocab.id);
                    }}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isEncountered
                        ? "bg-[#0B2F64] hover:bg-[#071F43] active:scale-95 text-white shadow-2xs"
                        : "border border-slate-300 hover:border-[#0B2F64] bg-white hover:bg-[#0B2F64]/5 text-transparent hover:text-[#0B2F64]"
                    }`}
                    title={
                      isEncountered
                        ? "Đã học (Bấm để hủy tick)"
                        : "Chưa học (Bấm để tick đã học)"
                    }
                    aria-label={`Trạng thái học của ${vocab.word}`}
                  >
                    <Check
                      size={12}
                      strokeWidth={3}
                      className={isEncountered ? "opacity-100" : "opacity-0 group-hover:opacity-100"}
                    />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. FOOTER HINT */}
      <div className="px-3 py-2.5 border-t border-slate-100 bg-[#F8FAFC] text-[11px] font-medium text-slate-500 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1 text-slate-600">
          <MousePointerClick size={12} className="text-[#0B2F64] shrink-0" />
          <span>Bấm thẻ để cuộn</span>
        </span>
        <span className="text-slate-300 select-none">•</span>
        <span className="inline-flex items-center gap-1 text-slate-600">
          <Volume2 size={12} className="text-[#0B2F64] shrink-0" />
          <span>Nghe phát âm</span>
        </span>
        <span className="text-slate-300 select-none">•</span>
        <span className="inline-flex items-center gap-1 text-slate-600">
          <CheckCircle2 size={12} className="text-[#0B2F64] shrink-0" />
          <span>Đánh dấu đã học</span>
        </span>
      </div>
    </aside>
  );
}
