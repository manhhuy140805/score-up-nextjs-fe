"use client";

import React from "react";
import { ArrowLeft, BookOpen, Rocket, Bookmark } from "lucide-react";

interface TestDetailHeaderProps {
  title: string;
  questionCount?: number;
  isVocabTest?: boolean;
  onBack: () => void;
  onStartTest: () => void;
  onSaveModule?: () => void;
  isSaved?: boolean;
  isSaving?: boolean;
}

export default function TestDetailHeader({
  title,
  isVocabTest = false,
  onBack,
  onStartTest,
  onSaveModule,
  isSaved = false,
  isSaving = false,
}: TestDetailHeaderProps) {

  return (
    <div className="mb-6 pb-6 border-b border-[rgba(11,47,100,0.08)] space-y-4">
      {/* Top navigation row: Back button & Badge */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[var(--color-primary)] text-xs font-bold transition-all shadow-xs cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Trở về</span>
        </button>

        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          <BookOpen size={13} />
          <span>Chi tiết bài học</span>
        </span>
      </div>

      {/* Title & Action Buttons Hero */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold uppercase text-[var(--color-primary)] tracking-tight leading-snug flex-1 m-0">
          {title}
        </h1>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap self-start sm:self-auto">
          {onSaveModule && (
            <button
              type="button"
              onClick={onSaveModule}
              disabled={isSaving}
              className={`py-2.5 px-4.5 rounded-full border text-xs sm:text-sm font-bold tracking-wide transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
                isSaved
                  ? "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:text-[var(--color-primary)] hover:border-slate-300"
              }`}
            >
              <Bookmark
                size={16}
                className={isSaved ? "text-amber-600 fill-amber-500" : "text-slate-500"}
              />
              <span>{isSaved ? "Đã lưu học phần" : "Lưu học phần"}</span>
            </button>
          )}

          {!isVocabTest && (
            <button
              type="button"
              onClick={onStartTest}
              className="py-2.5 px-5 rounded-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-primary)] font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Rocket size={16} />
              <span>Bắt Đầu Làm Bài</span>
            </button>
          )}

        </div>
      </div>
    </div>
  );
}

