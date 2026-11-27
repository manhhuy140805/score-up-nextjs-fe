import React from "react";
import { McQuestionItem } from "@/types";
import { Check, Lightbulb, Edit, Trash2 } from "lucide-react";

interface McQuestionCardProps {
  question: McQuestionItem;
  index: number;
  canManage: boolean;
  isSelected: boolean;
  onToggleSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function McQuestionCard({
  question: q,
  index,
  canManage,
  isSelected,
  onToggleSelect,
  onEdit,
  onDelete
}: McQuestionCardProps) {
  return (
    <div
      className={`bg-white rounded-2xl p-5 sm:p-6 border transition-all duration-200 shadow-2xs space-y-3.5 ${
        isSelected
          ? "border-rose-400 bg-rose-50/20 ring-2 ring-rose-200"
          : "border-slate-200/90 hover:border-slate-300"
      }`}
    >
      {/* 1. HEADER CÂU HỎI: Checkbox + Số thứ tự câu hỏi + Nút quản trị (Sửa / Xóa) */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {canManage && (
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onToggleSelect}
              className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600 shrink-0"
            />
          )}
          <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--color-primary)] text-white shadow-xs">
            CÂU HỎI {index + 1}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              (q.part || 5) <= 4
                ? "bg-sky-100 text-sky-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {q.partName || `Part ${q.part || 5}`}
          </span>
        </div>

        {/* NÚT SỬA / XÓA */}
        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[var(--color-primary)] text-slate-700 hover:text-[var(--color-primary)] bg-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              title="Chỉnh sửa câu hỏi"
            >
              <Edit size={13} />
              <span>Sửa</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-lg border border-rose-200 hover:border-rose-400 text-rose-600 hover:bg-rose-50 bg-white text-xs font-bold inline-flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
              title="Xóa câu hỏi"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {/* 2. NỘI DUNG CÂU HỎI */}
      <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-relaxed m-0">
        {q.question}
      </h3>

      {/* 3. DANH SÁCH LỰA CHỌN (A, B, C, D) */}
      {q.options && q.options.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-0.5">
          {q.options.map((opt, oIdx) => {
            const isCorrect = oIdx === q.answer;

            return (
              <div
                key={oIdx}
                className={`px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-xs sm:text-sm transition-all ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-50/80 text-emerald-950 font-bold shadow-xs"
                    : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100/60"
                }`}
              >
                <span className="truncate">{opt}</span>
                {isCorrect && (
                  <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Check size={13} className="text-emerald-700 stroke-[2.5]" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. GIẢI THÍCH / LỜI GIẢI NẾU CÓ */}
      {q.explanation && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
          <Lightbulb size={17} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-slate-900 font-bold mr-1.5">
              Lời giải:
            </strong>
            <span>{q.explanation}</span>
          </div>
        </div>
      )}
    </div>
  );
}



