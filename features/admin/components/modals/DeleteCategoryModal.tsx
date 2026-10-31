import React, { useState, useEffect } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  AlertTriangle,
  ArrowRight,
  Folder,
  Plus,
  Loader2,
  X,
  Trash2,
} from "lucide-react";
import { CategoryItem } from "@/types";

export interface DeleteCategoryMigrationOptions {
  mode: "existing" | "new";
  targetCategoryId?: string;
  newCategoryName?: string;
  newCategoryDesc?: string;
}

interface DeleteCategoryModalProps {
  isOpen: boolean;
  category: CategoryItem | null;
  affectedTestsCount: number;
  availableCategories: CategoryItem[];
  isMigrating: boolean;
  onClose: () => void;
  onConfirm: (options: DeleteCategoryMigrationOptions) => Promise<void> | void;
}

export default function DeleteCategoryModal({
  isOpen,
  category,
  affectedTestsCount,
  availableCategories,
  isMigrating,
  onClose,
  onConfirm,
}: DeleteCategoryModalProps) {
  useBodyScrollLock(isOpen);

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [targetCategoryId, setTargetCategoryId] = useState<string>("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Reset local state when modal opens or category changes
  useEffect(() => {
    if (isOpen) {
      if (availableCategories.length > 0) {
        setMode("existing");
        setTargetCategoryId(availableCategories[0]?.id || "");
      } else {
        setMode("new");
        setTargetCategoryId("");
      }
      setNewCategoryName("");
      setNewCategoryDesc("");
      setErrorMessage("");
    }
  }, [isOpen, category, availableCategories]);

  if (!isOpen || !category) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (mode === "existing") {
      if (!targetCategoryId) {
        setErrorMessage("Vui lòng chọn danh mục thay thế để chuyển dữ liệu.");
        return;
      }
      await onConfirm({
        mode: "existing",
        targetCategoryId,
      });
    } else {
      if (!newCategoryName.trim()) {
        setErrorMessage("Vui lòng nhập tên cho danh mục mới.");
        return;
      }
      await onConfirm({
        mode: "new",
        newCategoryName: newCategoryName.trim(),
        newCategoryDesc: newCategoryDesc.trim(),
      });
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={isMigrating ? undefined : onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-lg p-6 sm:p-7 animate-in zoom-in-95 duration-150 relative text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
              <Trash2 size={19} />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">
                Xóa Danh Mục & Chuyển Dữ Liệu
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cần di chuyển bài thi sang danh mục khác trước khi hoàn tất xóa
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isMigrating}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* CONTEXT CALLOUT NOTICE */}
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-3 mb-4">
          <AlertTriangle size={17} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-700 leading-relaxed">
            Danh mục <strong className="font-semibold text-slate-900">&ldquo;{category.name}&rdquo;</strong> hiện đang có{" "}
            <strong className="font-bold text-amber-800">{affectedTestsCount} bài thi / học phần</strong> liên kết. Hãy chọn danh mục mới bên dưới để tiếp nhận dữ liệu.
          </p>
        </div>

        {/* ERROR MESSAGE */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* OPTIONS SELECTION */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Phương án xử lý:
            </label>

            {/* OPTION 1: CHOOSE EXISTING */}
            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                mode === "existing"
                  ? "border-[#0B2F64] bg-slate-50 ring-1 ring-[#0B2F64]/30"
                  : "border-slate-200 hover:bg-slate-50"
              } ${availableCategories.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <input
                type="radio"
                name="migrationMode"
                value="existing"
                checked={mode === "existing"}
                disabled={availableCategories.length === 0 || isMigrating}
                onChange={() => {
                  setMode("existing");
                  setErrorMessage("");
                }}
                className="mt-0.5 text-[#0B2F64] focus:ring-[#0B2F64]"
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Folder size={14} className="text-[#0B2F64] shrink-0" />
                  <span>Chuyển sang danh mục có sẵn</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Chọn một danh mục hiện có trong hệ thống để tiếp nhận các bài thi.
                </p>

                {mode === "existing" && (
                  <div className="mt-3">
                    {availableCategories.length > 0 ? (
                      <select
                        value={targetCategoryId}
                        onChange={(e) => setTargetCategoryId(e.target.value)}
                        disabled={isMigrating}
                        className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-slate-900 font-medium cursor-pointer"
                      >
                        {availableCategories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name} ({cat.id})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs text-amber-600 italic">
                        Không còn danh mục nào khác. Vui lòng chọn &quot;Tạo danh mục mới trực tiếp&quot;.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </label>

            {/* OPTION 2: CREATE NEW */}
            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                mode === "new"
                  ? "border-[#0B2F64] bg-slate-50 ring-1 ring-[#0B2F64]/30"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="migrationMode"
                value="new"
                checked={mode === "new"}
                disabled={isMigrating}
                onChange={() => {
                  setMode("new");
                  setErrorMessage("");
                }}
                className="mt-0.5 text-[#0B2F64] focus:ring-[#0B2F64]"
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Plus size={14} className="text-[#0B2F64] shrink-0" />
                  <span>Tạo mới danh mục trực tiếp</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Khởi tạo một danh mục mới ngay bây giờ và chuyển các bài thi vào đó.
                </p>

                {mode === "new" && (
                  <div className="mt-3 space-y-2.5">
                    <div>
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        disabled={isMigrating}
                        placeholder="Nhập tên danh mục mới (VD: Hacker TOEIC 2024)..."
                        className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-slate-900 placeholder:text-slate-400"
                        autoFocus
                      />
                    </div>
                    <div>
                      <textarea
                        value={newCategoryDesc}
                        onChange={(e) => setNewCategoryDesc(e.target.value)}
                        disabled={isMigrating}
                        placeholder="Mô tả danh mục (tùy chọn)..."
                        rows={2}
                        className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-slate-900 placeholder:text-slate-400 resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </label>
          </div>

          {/* ACTIONS */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isMigrating}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isMigrating}
              className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-60"
            >
              {isMigrating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Đang xử lý chuyển & xóa...</span>
                </>
              ) : (
                <>
                  <ArrowRight size={14} />
                  <span>Chuyển & Xóa Danh Mục</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
