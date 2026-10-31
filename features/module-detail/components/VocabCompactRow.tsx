"use client";

import React, { useState } from "react";
import IpaBadge from "@/components/IpaBadge";
import { VocabularyItem } from "@/types";
import { speakWord } from "@/lib/ipa";
import { Edit, Trash2, Volume2, Copy, Check, ChevronDown, ChevronUp } from "lucide-react";

interface VocabCompactRowProps {
  vocab: VocabularyItem;
  canManage: boolean;
  isSelected: boolean;
  onToggleSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  index: number;
}

export function VocabCompactRow({
  vocab: v,
  canManage,
  isSelected,
  onToggleSelect,
  onEdit,
  onDelete,
  index,
}: VocabCompactRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const handlePlayAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (v.word) {
      setIsSpeaking(true);
      speakWord(v.word);
      setTimeout(() => setIsSpeaking(false), 1200);
    }
  };

  const handleCopyWord = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (v.word) {
      navigator.clipboard.writeText(v.word);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1500);
    }
  };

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
              className="font-bold text-[var(--color-primary)] not-italic bg-blue-50 px-1 py-0.5 rounded"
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
      className={`group rounded-xl border transition-all duration-150 overflow-hidden bg-white shadow-2xs ${
        isSelected
          ? "border-rose-400 bg-rose-50/20 ring-1.5 ring-rose-300"
          : "border-slate-200/85 hover:border-slate-300"
      }`}
    >
      {/* HEADER ROW (Luôn hiển thị 1 hàng mỏng) */}
      <div
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50/80 transition-colors select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1 flex-wrap sm:flex-nowrap">
          {/* Checkbox */}
          {canManage && (
            <input
              type="checkbox"
              checked={isSelected}
              onClick={(e) => e.stopPropagation()}
              onChange={onToggleSelect}
              className="w-3.5 h-3.5 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600 shrink-0"
            />
          )}

          {/* Index */}
          <span className="text-[11px] font-bold text-slate-400 tabular-nums shrink-0 w-6">
            #{index + 1}
          </span>

          {/* Audio Button */}
          <button
            type="button"
            onClick={handlePlayAudio}
            className={`p-1.5 rounded-lg transition-all cursor-pointer active:scale-90 shrink-0 ${
              isSpeaking
                ? "bg-blue-600 text-white animate-pulse"
                : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[var(--color-primary)]"
            }`}
            title="Nghe phát âm"
          >
            <Volume2 size={13} />
          </button>

          {/* Word & IPA */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-sm font-black text-[var(--color-primary)] tracking-tight">
              {v.word}
            </span>
            <button
              type="button"
              onClick={handleCopyWord}
              className="p-1 rounded text-slate-300 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              title="Sao chép từ"
            >
              {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
            </button>
            <IpaBadge word={v.word} pos={v.pos} fallbackIpa={v.ipa} size="sm" showAudio={false} />
          </div>

          <span className="text-slate-300 text-xs hidden sm:inline">➔</span>

          {/* Meaning (Nghĩa tiếng Việt) */}
          <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
            {v.meaning}
          </span>
        </div>

        {/* Right side: Actions & Chevron */}
        <div className="flex items-center gap-1 shrink-0">
          {canManage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity mr-1"
            >
              <button
                type="button"
                onClick={onEdit}
                className="p-1.5 rounded-lg border border-slate-200 hover:border-[var(--color-primary)] text-slate-600 hover:text-[var(--color-primary)] bg-white transition-colors cursor-pointer shadow-2xs"
                title="Sửa từ vựng"
              >
                <Edit size={12} />
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="p-1.5 rounded-lg border border-slate-200 hover:border-rose-300 text-slate-400 hover:text-rose-600 hover:bg-rose-50 bg-white transition-colors cursor-pointer shadow-2xs"
                title="Xóa từ vựng"
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}

          <div className="p-1 rounded text-slate-400 group-hover:text-slate-700 transition-colors">
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </div>
        </div>
      </div>

      {/* EXPANDED SECTION (Bung chi tiết ví dụ & bẫy trắc nghiệm) */}
      {isExpanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs space-y-2">
          {v.example ? (
            <div className="space-y-1">
              <div className="text-slate-700 italic">
                <span className="not-italic font-bold text-slate-500 text-[11px] uppercase mr-1.5">
                  Ví dụ:
                </span>
                &ldquo;{renderHighlightedExample(v.example, v.word)}&rdquo;
              </div>
              {v.exampleVi && (
                <div className="text-slate-500 text-[11px] not-italic">
                  <span className="font-semibold text-slate-400 mr-1">➔</span>
                  {v.exampleVi}
                </div>
              )}
            </div>
          ) : (
            <div className="text-slate-400 italic">Học phần chưa có câu ví dụ cho từ này.</div>
          )}

          {v.distractors && v.distractors.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1 border-t border-slate-200/50">
              <span className="font-bold text-slate-600">Bẫy trắc nghiệm:</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium">
                {v.distractors.join(", ")}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
