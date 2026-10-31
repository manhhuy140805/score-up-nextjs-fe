import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Tag, Settings, X, Check, Loader2 } from "lucide-react";
import { CategoryItem } from "@/types";

interface CategoryModalProps {
  isOpen: boolean;
  editingCategory: CategoryItem | null;
  categoryName: string;
  setCategoryName: (v: string) => void;
  categoryIdCustom: string;
  setCategoryIdCustom: (v: string) => void;
  categoryDesc: string;
  setCategoryDesc: (v: string) => void;
  isSavingCategory: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function CategoryModal({
  isOpen,
  editingCategory,
  categoryName,
  setCategoryName,
  categoryIdCustom,
  setCategoryIdCustom,
  categoryDesc,
  setCategoryDesc,
  isSavingCategory,
  onClose,
  onSubmit,
}: CategoryModalProps) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-lg p-6 sm:p-7 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#0B2F64] border border-slate-200/80 flex items-center justify-center shrink-0">
              {editingCategory ? <Settings size={18} strokeWidth={1.75} /> : <Tag size={18} strokeWidth={1.75} />}
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">
                {editingCategory ? "Sửa Danh Mục" : "Thêm Danh Mục Mới"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {editingCategory
                  ? "Cập nhật tên và mô tả cho danh mục đề thi"
                  : "Khởi tạo danh mục mới cho thư viện đề thi"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X size={18} />
          </button>
        </div>

        {/* MODAL FORM */}
        <form onSubmit={onSubmit} className="space-y-4">
          {/* FIELD 1: CATEGORY NAME */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Tên danh mục <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="VD: ETS TOEIC 2024"
              required
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] transition-all shadow-2xs font-medium"
            />
          </div>

          {/* FIELD 2: SLUG ID */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                Mã định danh (Slug ID)
              </label>
              {editingCategory && (
                <span className="text-[11px] text-slate-400 font-medium">
                  Cố định khi chỉnh sửa
                </span>
              )}
            </div>
            <input
              type="text"
              value={categoryIdCustom}
              onChange={(e) => setCategoryIdCustom(e.target.value)}
              placeholder="VD: ets-toeic-2024"
              disabled={!!editingCategory}
              className={`w-full h-10 px-3.5 rounded-xl border text-sm font-mono transition-all shadow-2xs ${
                editingCategory
                  ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed select-none"
                  : "bg-white text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64]"
              }`}
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Mã ID duy nhất dùng để phân loại đề thi và định tuyến hệ thống.
            </p>
          </div>

          {/* FIELD 3: DESCRIPTION */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Mô tả danh mục
            </label>
            <textarea
              rows={3}
              value={categoryDesc}
              onChange={(e) => setCategoryDesc(e.target.value)}
              placeholder="VD: Trọn bộ đề thi thực chiến TOEIC format chuẩn mới nhất có giải thích chi tiết..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] transition-all shadow-2xs resize-none font-normal leading-relaxed"
            />
          </div>

          {/* MODAL FOOTER BUTTONS */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSavingCategory}
              className="h-10 px-5 rounded-xl bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSavingCategory ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Check size={15} />
              )}
              <span>
                {isSavingCategory
                  ? "Đang lưu..."
                  : editingCategory
                    ? "Lưu Thay Đổi"
                    : "Tạo Danh Mục"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
