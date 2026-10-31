import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { AlertTriangle, Trash2 } from "lucide-react";
import { DeleteModalData } from "../../types";

interface DeleteConfirmModalProps {
  deleteModalData: DeleteModalData | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteConfirmModal({
  deleteModalData,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  useBodyScrollLock(Boolean(deleteModalData));

  if (!deleteModalData) return null;

  const itemTypeName =
    deleteModalData.type === "category"
      ? "danh mục"
      : deleteModalData.type === "test"
        ? "bài thi"
        : "học phần";

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-md p-6 sm:p-7 text-center animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* WARNING ICON */}
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={24} strokeWidth={2} />
        </div>

        {/* TITLE */}
        <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-2">
          Xác nhận xóa {itemTypeName}?
        </h3>

        {/* MESSAGE */}
        <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
          Bạn có chắc chắn muốn xóa &ldquo;
          <strong className="text-slate-900 font-semibold">{deleteModalData.title}</strong>
          &rdquo;? Hành động này sẽ xóa dữ liệu vĩnh viễn và không thể hoàn tác.
        </p>

        {/* ACTIONS */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <Trash2 size={14} />
            <span>Xóa Vĩnh Viễn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
