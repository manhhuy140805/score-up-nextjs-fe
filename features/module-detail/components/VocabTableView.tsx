"use client";

import React, { useState } from "react";
import IpaBadge from "@/components/IpaBadge";
import { VocabularyItem } from "@/types";
import { speakWord } from "@/lib/ipa";
import { Edit, Trash2, Volume2, Copy, Check } from "lucide-react";

interface VocabTableViewProps {
  vocabs: VocabularyItem[];
  canManage: boolean;
  selectedItemIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onEdit: (vocab: VocabularyItem) => void;
  onDelete: (id: string) => void;
}

export function VocabTableView({
  vocabs,
  canManage,
  selectedItemIds,
  onToggleSelect,
  onEdit,
  onDelete,
}: VocabTableViewProps) {
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);
  const [copiedWord, setCopiedWord] = useState<string | null>(null);

  const handlePlayAudio = (e: React.MouseEvent, word: string) => {
    e.stopPropagation();
    if (word) {
      setSpeakingWord(word);
      speakWord(word);
      setTimeout(() => setSpeakingWord(null), 1200);
    }
  };

  const handleCopyWord = (e: React.MouseEvent, word: string) => {
    e.stopPropagation();
    if (word) {
      navigator.clipboard.writeText(word);
      setCopiedWord(word);
      setTimeout(() => setCopiedWord(null), 1500);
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
    <div className="w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-extrabold text-[11px] uppercase tracking-wider select-none">
              <th className="py-3 px-3.5 w-12 text-center">#</th>
              <th className="py-3 px-4 min-w-[200px]">Thuật ngữ (Word)</th>
              <th className="py-3 px-3 w-20 text-center">Từ loại</th>
              <th className="py-3 px-4 min-w-[220px]">Nghĩa tiếng Việt</th>
              <th className="py-3 px-4 min-w-[280px]">Ví dụ ngữ cảnh</th>
              {canManage && <th className="py-3 px-3.5 w-24 text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {vocabs.map((v, idx) => {
              const isSelected = selectedItemIds.has(v.id);
              const isSpeaking = speakingWord === v.word;
              const isCopied = copiedWord === v.word;

              return (
                <tr
                  key={v.id}
                  className={`group transition-colors duration-100 ${
                    isSelected
                      ? "bg-rose-50/30 hover:bg-rose-50/50"
                      : "hover:bg-slate-50/70"
                  }`}
                >
                  {/* STT & Checkbox */}
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      {canManage ? (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelect(v.id)}
                          className="w-3.5 h-3.5 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600"
                        />
                      ) : null}
                      <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                        {idx + 1}
                      </span>
                    </div>
                  </td>

                  {/* Thuật ngữ & Audio & IPA */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handlePlayAudio(e, v.word)}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer active:scale-90 shrink-0 ${
                          isSpeaking
                            ? "bg-blue-600 text-white animate-pulse"
                            : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[var(--color-primary)]"
                        }`}
                        title="Nghe phát âm"
                      >
                        <Volume2 size={13} />
                      </button>

                      <span className="text-sm font-black text-[var(--color-primary)] tracking-tight">
                        {v.word}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleCopyWord(e, v.word)}
                        className="p-1 rounded text-slate-300 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                        title="Sao chép từ"
                      >
                        {isCopied ? (
                          <Check size={12} className="text-emerald-600" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>

                      <div className="shrink-0">
                        <IpaBadge
                          word={v.word}
                          pos={v.pos}
                          fallbackIpa={v.ipa}
                          size="sm"
                          showAudio={false}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Từ loại */}
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    {v.pos ? (
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600">
                        {v.pos}
                      </span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>

                  {/* Nghĩa tiếng Việt */}
                  <td className="py-3 px-4">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-800 leading-snug">
                      {v.meaning}
                    </span>
                    {v.distractors && v.distractors.length > 0 && (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        <span className="font-semibold text-slate-500">Bẫy:</span>{" "}
                        {v.distractors.join(", ")}
                      </div>
                    )}
                  </td>

                  {/* Ví dụ ngữ cảnh */}
                  <td className="py-3 px-4">
                    {v.example ? (
                      <div className="space-y-0.5 leading-relaxed">
                        <div className="text-slate-700 italic">
                          &ldquo;{renderHighlightedExample(v.example, v.word)}&rdquo;
                        </div>
                        {v.exampleVi && (
                          <div className="text-slate-400 text-[11px] not-italic">
                            {v.exampleVi}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-300 italic">Chưa có ví dụ</span>
                    )}
                  </td>

                  {/* Thao tác (Sửa / Xóa) */}
                  {canManage && (
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => onEdit(v)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:border-[var(--color-primary)] text-slate-600 hover:text-[var(--color-primary)] bg-white transition-colors cursor-pointer shadow-2xs"
                          title="Sửa từ vựng"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(v.id)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:border-rose-300 text-slate-400 hover:text-rose-600 hover:bg-rose-50 bg-white transition-colors cursor-pointer shadow-2xs"
                          title="Xóa từ vựng"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
