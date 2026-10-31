import React from "react";
import { Plus, Sparkles } from "lucide-react";

interface ModuleToolbarProps {
  isRealExam: boolean;
  onAddWord: () => void;
  onBatchWord: () => void;
  onAddMc: () => void;
  onMcParser: () => void;
}

export function ModuleToolbar({
  isRealExam,
  onAddWord,
  onBatchWord,
  onAddMc,
  onMcParser
}: ModuleToolbarProps) {
  return (
    <div className="bg-white rounded-2xl p-3.5 px-4 sm:px-5 border border-slate-200/80 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <span className="text-xs font-semibold text-slate-700">
        Quản trị {isRealExam ? "câu hỏi" : "từ vựng"}:
      </span>

      <div className="flex items-center gap-2 flex-wrap">
        {isRealExam ? (
          <>
            <button
              type="button"
              onClick={onAddMc}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer active:scale-95"
            >
              <Plus size={14} />
              <span>Thêm câu hỏi</span>
            </button>
            <button
              type="button"
              onClick={onMcParser}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer active:scale-95"
            >
              <Sparkles size={13} className="text-amber-300" />
              <span>Dán đề (Smart Parser)</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onAddWord}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer active:scale-95"
            >
              <Plus size={14} />
              <span>Thêm từ</span>
            </button>
            <button
              type="button"
              onClick={onBatchWord}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer active:scale-95"
            >
              <Sparkles size={13} className="text-amber-300" />
              <span>Nhập nhiều từ</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}


