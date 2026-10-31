"use client";

import React from "react";
import { Wrench, Plus, Sparkles, Trash2 } from "lucide-react";

interface TestDetailAdminToolbarProps {
  canManage: boolean;
  isVocabTest: boolean;
  questionCount: number;
  selectedQIds: Set<number>;
  openAddQ: () => void;
  openSmartParser: () => void;
  toggleSelectAll: () => void;
  handleDeleteSelected: () => void;
  clearSelection: () => void;
}

export default function TestDetailAdminToolbar({
  canManage,
  isVocabTest,
  questionCount,
  selectedQIds,
  openAddQ,
  openSmartParser,
  toggleSelectAll,
  handleDeleteSelected,
  clearSelection,
}: TestDetailAdminToolbarProps) {
  if (!canManage) return null;

  return (
    <div className="space-y-3 mb-6">
      {/* ADMIN ACTION TOOLBAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white border border-slate-200/90 rounded-2xl shadow-sm">
        <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[var(--color-primary)]">
          <Wrench size={16} className="text-amber-500" />
          <span>
            Bảng Quản Trị {isVocabTest ? "Từ Vựng" : "Câu Hỏi Đề Thi"}:
          </span>
        </span>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={openAddQ}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-primary)] text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>
              {isVocabTest ? "Thêm 1 Từ Vựng" : "Thêm 1 Câu Hỏi"}
            </span>
          </button>

          <button
            type="button"
            onClick={openSmartParser}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-slate-900 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Sparkles size={14} className="text-amber-300" />
            <span>Nhập Liệu Thông Minh (Smart Parser)</span>
          </button>
        </div>
      </div>

      {/* SELECTION ACTION BAR (KHI CÓ DỮ LIỆU) */}
      {questionCount > 0 && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all ${
            selectedQIds.size > 0
              ? "bg-rose-50/70 border-rose-200"
              : "bg-slate-50/80 border-slate-200/80"
          }`}
        >
          <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={
                selectedQIds.size === questionCount && questionCount > 0
              }
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded text-[var(--color-primary)] cursor-pointer accent-[var(--color-primary)]"
            />
            <span>Chọn tất cả ({questionCount} mục)</span>
          </label>

          {selectedQIds.size > 0 && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-bold text-rose-600">
                Đã chọn: {selectedQIds.size} mục
              </span>

              <button
                type="button"
                onClick={handleDeleteSelected}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Xóa {selectedQIds.size} mục</span>
              </button>

              <button
                type="button"
                onClick={clearSelection}
                className="text-xs text-slate-500 hover:text-slate-700 underline cursor-pointer px-1 py-1"
              >
                Bỏ chọn
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
