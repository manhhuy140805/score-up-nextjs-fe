"use client";

import React, { useState } from "react";
import IpaBadge from "@/components/IpaBadge";
import { VocabularyItem } from "@/types";
import { playDictionaryAudio } from "@/services/dictionary.service";
import { ContextualLookupPopover } from "@/features/reading/components/ContextualLookupPopover";
import { LookupTarget } from "@/features/reading/types";
import { Edit, Trash2, Volume2, Copy, Check } from "lucide-react";

interface VocabCardProps {
  vocab: VocabularyItem;
  canManage: boolean;
  isSelected: boolean;
  onToggleSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  index?: number;
}

export function VocabCard({
  vocab: v,
  canManage,
  isSelected,
  onToggleSelect,
  onEdit,
  onDelete,
  index,
}: VocabCardProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showLookup, setShowLookup] = useState(false);
  const [lookupTarget, setLookupTarget] = useState<LookupTarget | null>(null);

  const handlePlayAudio = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (v.word) {
      setIsSpeaking(true);
      await playDictionaryAudio(v.word);
      setTimeout(() => setIsSpeaking(false), 800);
    }
  };

  const handleWordClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setLookupTarget({
      word: v.word,
      cleanWord: v.word.trim().toLowerCase(),
      pos: v.pos,
      meaning: v.meaning,
      ipa: v.ipa,
      isModuleVocab: true,
      vocabData: v,
      sentenceIndex: 0,
      sentenceText: v.example || "",
      boundingBox: {
        top: rect.top,
        left: rect.left,
        bottom: rect.bottom,
        right: rect.right,
        width: rect.width,
        height: rect.height,
      },
    });
    setShowLookup(true);
  };

  const handleCopyWord = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (v.word) {
      navigator.clipboard.writeText(v.word);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1500);
    }
  };

  // Helper to highlight the target word in the example sentence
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
              className="font-bold text-[var(--color-primary)] not-italic bg-blue-50/80 px-1 py-0.5 rounded"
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
    <div
      className={`group bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-4.5 border transition-all duration-150 shadow-2xs hover:shadow-xs ${
        isSelected
          ? "border-rose-400 bg-rose-50/20 ring-1.5 ring-rose-300"
          : "border-slate-200/85 hover:border-slate-300"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5">
        {/* CỘT TRÁI: THUẬT NGỮ (Term, Audio, IPA, Index) */}
        <div className="sm:w-5/12 lg:w-4/12 shrink-0 space-y-1.5 sm:pr-4 sm:border-r sm:border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            {canManage && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={onToggleSelect}
                className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600 shrink-0"
              />
            )}

            {typeof index === "number" && (
              <span className="text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                #{index + 1}
              </span>
            )}

            {/* NÚT PHÁT ÂM DUY NHẤT */}
            <button
              type="button"
              onClick={handlePlayAudio}
              className={`p-1.5 rounded-lg transition-all cursor-pointer active:scale-90 shrink-0 ${
                isSpeaking
                  ? "bg-blue-600 text-white animate-pulse"
                  : "bg-slate-100/80 text-slate-600 hover:bg-blue-50 hover:text-[var(--color-primary)] border border-slate-200/60 hover:border-blue-200"
              }`}
              title="Nghe phát âm từ vựng"
            >
              <Volume2 size={15} />
            </button>

            {/* TỪ TIẾNG ANH (Click để tra từ điển chi tiết) */}
            <button
              type="button"
              onClick={handleWordClick}
              className="text-base sm:text-lg font-black text-[var(--color-primary)] tracking-tight break-words text-left cursor-pointer hover:underline hover:text-blue-600 transition-colors"
              title="Nhấn để tra từ điển chi tiết"
            >
              {v.word}
            </button>

            {/* SAO CHÉP TỪ */}
            <button
              type="button"
              onClick={handleCopyWord}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title="Sao chép từ vựng"
            >
              {isCopied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
            </button>
          </div>

          {/* PHIÊN ÂM IPA VÀ TỪ LOẠI (ẩn icon loa trong badge để tránh trùng) */}
          <div className="pt-0.5">
            <IpaBadge word={v.word} pos={v.pos} fallbackIpa={v.ipa} size="sm" showAudio={false} />
          </div>
        </div>

        {/* CỘT PHẢI: ĐỊNH NGHĨA & VÍ DỤ NGỮ CẢNH */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* HEADER CỘT PHẢI: NGHĨA TIẾNG VIỆT & NÚT SỬA/XÓA */}
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm sm:text-[15px] font-bold text-slate-800 leading-snug m-0">
              {v.meaning}
            </p>

            {/* NÚT THAO TÁC SỬA / XÓA */}
            {canManage && (
              <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={onEdit}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[var(--color-primary)] text-slate-600 hover:text-[var(--color-primary)] bg-white text-xs font-bold inline-flex items-center gap-1 transition-colors shadow-2xs cursor-pointer"
                  title="Chỉnh sửa từ vựng"
                >
                  <Edit size={12} />
                  <span>Sửa</span>
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="p-1 rounded-lg border border-slate-200 hover:border-rose-300 text-slate-400 hover:text-rose-600 hover:bg-rose-50 bg-white text-xs font-bold inline-flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                  title="Xóa từ vựng"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>

          {/* VÍ DỤ SONG NGỮ VỚI HIGHLIGHT TỪ KHÓA */}
          {v.example && (
            <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-2.5 sm:p-3 text-xs leading-relaxed space-y-1">
              <div className="italic text-slate-700">
                <span className="font-bold not-italic text-slate-500 mr-1.5 text-[11px] uppercase tracking-wider">
                  Ex:
                </span>
                &ldquo;{renderHighlightedExample(v.example, v.word)}&rdquo;
              </div>
              {v.exampleVi && (
                <div className="text-slate-500 text-[11px] not-italic leading-relaxed">
                  <span className="font-semibold text-slate-400 mr-1">➔</span>
                  {v.exampleVi}
                </div>
              )}
            </div>
          )}

          {/* BẪY TRẮC NGHIỆM (NẾU CÓ) */}
          {v.distractors && v.distractors.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-0.5 flex-wrap">
              <span className="font-semibold text-slate-500">Bẫy trắc nghiệm:</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                {v.distractors.join(", ")}
              </span>
            </div>
          )}
        </div>
      </div>
      {/* POPUP TRA TỪ ĐIỂN THÔNG MINH */}
      {showLookup && lookupTarget && (
        <ContextualLookupPopover
          selectedTarget={lookupTarget}
          currentSentence={v.example}
          onClose={() => {
            setShowLookup(false);
            setLookupTarget(null);
          }}
        />
      )}
    </div>
  );
}
