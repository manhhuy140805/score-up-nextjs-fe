import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Settings, X } from "lucide-react";
import { ToeicTest, CategoryItem } from "@/types";

interface EditTestModalProps {
  editingTest: ToeicTest | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  categories: CategoryItem[];
  editTitle: string;
  setEditTitle: (v: string) => void;
  editCategory: string;
  setEditCategory: (v: string) => void;
  editDesc: string;
  setEditDesc: (v: string) => void;
}

export default function EditTestModal({
  editingTest,
  onClose,
  onSubmit,
  categories,
  editTitle,
  setEditTitle,
  editCategory,
  setEditCategory,
  editDesc,
  setEditDesc,
}: EditTestModalProps) {
  useBodyScrollLock(Boolean(editingTest));

  if (!editingTest) return null;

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
              <Settings size={18} strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">
                Sửa Thông Tin Đề Thi
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cập nhật tiêu đề và danh mục bài thi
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
          {/* FIELD 1: TEST TITLE */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Tên bài thi <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="VD: TOEIC Practice Test 01"
              required
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] transition-all shadow-2xs font-medium"
            />
          </div>

          {/* FIELD 2: CATEGORY */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Danh mục
            </label>
            <select
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] transition-all shadow-2xs cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* FIELD 4: DESCRIPTION */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Mô tả bài thi
            </label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Nhập mô tả tóm tắt nội dung bài thi..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] transition-all shadow-2xs resize-none leading-relaxed"
            />
          </div>

          {/* MODAL ACTIONS */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
            >
              Lưu Thay Đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
