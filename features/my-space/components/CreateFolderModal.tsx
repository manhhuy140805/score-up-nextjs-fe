"use client";

import React, { useState, useEffect } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { FolderPlus, FolderEdit, X, Check, Globe, Lock } from "lucide-react";
import { CreateFolderFormData } from "../types";
import { UserFolder } from "@/types";

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateFolderFormData) => void;
  initialData?: UserFolder | null;
  mode?: "create" | "edit";
}

export function CreateFolderModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  mode = "create",
}: CreateFolderModalProps) {
  useBodyScrollLock(isOpen);

  const isEdit = mode === "edit";
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  useEffect(() => {
    if (isOpen) {
      if (initialData && isEdit) {
        setName(initialData.name || "");
        setDescription(initialData.description || "");
        setIsPublic(initialData.isPublic !== false);
      } else {
        setName("");
        setDescription("");
        setIsPublic(true);
      }
    }
  }, [isOpen, initialData, isEdit]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), description: description.trim(), isPublic });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xl w-full max-w-md overflow-hidden animate-smoothFade text-slate-800 flex flex-col my-8"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folder-modal-title"
      >
        {/* HEADER */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[var(--color-primary)] border border-blue-100/80 flex items-center justify-center shrink-0">
              {isEdit ? <FolderEdit size={18} /> : <FolderPlus size={18} />}
            </div>
            <div>
              <h2
                id="folder-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 tracking-tight m-0"
              >
                {isEdit ? "Chỉnh Sửa Thư Mục" : "Tạo Thư Mục Mới"}
              </h2>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                {isEdit
                  ? "Cập nhật thông tin và quyền riêng tư của thư mục"
                  : "Gom nhóm và phân loại các học phần theo từng chủ đề"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên thư mục <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ví dụ: TOEIC 600+, ETS 2024, Từ vựng..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mô tả ngắn <span className="text-slate-400 font-normal">(tùy chọn)</span>
            </label>
            <input
              type="text"
              placeholder="Mô tả mục đích hoặc chủ đề của thư mục này..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phạm vi chia sẻ
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`h-[42px] px-2.5 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer select-none ${
                  isPublic
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Globe size={14} className="shrink-0" />
                <span>Công khai</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`h-[42px] px-2.5 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer select-none ${
                  !isPublic
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Lock size={14} className="shrink-0" />
                <span>Riêng tư</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 m-0 min-h-[32px] flex items-center leading-tight">
              {isPublic
                ? "Mọi người trên nền tảng có thể tìm thấy và lưu thư mục này."
                : "Chỉ bạn mới có thể truy cập vào thư mục này."}
            </p>
          </div>
        </form>

        {/* FOOTER */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-800 font-semibold text-xs sm:text-sm transition-all cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white font-bold text-xs sm:text-sm shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Check size={16} />
            <span>{isEdit ? "Lưu Thay Đổi" : "Tạo Thư Mục"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
