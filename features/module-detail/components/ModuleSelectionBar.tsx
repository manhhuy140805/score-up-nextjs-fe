import React from "react";
import { Trash2 } from "lucide-react";

interface ModuleSelectionBarProps {
  totalItems: number;
  selectedCount: number;
  isAllSelected: boolean;
  itemLabel: string;
  onToggleSelectAll: () => void;
  onDeleteSelected: () => void;
  onClearSelection: () => void;
}

export function ModuleSelectionBar({
  totalItems,
  selectedCount,
  isAllSelected,
  itemLabel,
  onToggleSelectAll,
  onDeleteSelected,
  onClearSelection
}: ModuleSelectionBarProps) {
  if (totalItems === 0) return null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 p-3 px-4 rounded-xl border transition-all mb-4 ${
        selectedCount > 0
          ? "bg-rose-50/60 border-rose-200 text-rose-900"
          : "bg-white border-slate-200/80 text-slate-700"
      }`}
    >
      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none text-slate-700">
        <input
          type="checkbox"
          checked={isAllSelected}
          onChange={onToggleSelectAll}
          className="w-4 h-4 rounded text-slate-900 focus:ring-slate-500 cursor-pointer accent-slate-800"
        />
        <span>Chọn tất cả ({totalItems} {itemLabel})</span>
      </label>

      {selectedCount > 0 && (
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-rose-700">
            Đã chọn {selectedCount}
          </span>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-all cursor-pointer active:scale-95"
          >
            <Trash2 size={13} />
            <span>Xóa ({selectedCount})</span>
          </button>
          <button
            type="button"
            onClick={onClearSelection}
            className="text-xs text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
          >
            Bỏ chọn
          </button>
        </div>
      )}
    </div>
  );
}

