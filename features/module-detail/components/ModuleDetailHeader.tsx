"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Rocket,
  Globe,
  Lock,
  Bookmark,
  Loader2,
  Plus,
  Sparkles
} from "lucide-react";

interface ModuleDetailHeaderProps {
  title: string;
  description?: string;
  authorName?: string;
  isRealExam: boolean;
  totalItems: number;
  vocabsCount: number;
  mcCount: number;
  canManage?: boolean;
  isOwner?: boolean;
  isPublic?: boolean;
  isUpdatingPublic?: boolean;
  onTogglePublic?: () => void;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  onOpenStudyModal: () => void;
  onAddWord?: () => void;
  onBatchWord?: () => void;
  onAddMc?: () => void;
  onMcParser?: () => void;
}

export function ModuleDetailHeader({
  title,
  description,
  authorName,
  isRealExam,
  totalItems,
  vocabsCount,
  mcCount,
  canManage = false,
  isOwner = false,
  isPublic = true,
  isUpdatingPublic = false,
  onTogglePublic,
  isBookmarked = false,
  onToggleBookmark,
  onOpenStudyModal,
  onAddWord,
  onBatchWord,
  onAddMc,
  onMcParser
}: ModuleDetailHeaderProps) {
  const router = useRouter();

  return (
    <div className="mb-6 space-y-3">
      {/* Nút Quay lại */}
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
          <span>Trở về</span>
        </button>
      </div>

      {/* UNIFIED HERO CARD */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-t-0 border-slate-200/90 shadow-2xs">
        {/* Phần trên: Tiêu đề, Mô tả & Thông số */}
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug m-0">
            {title}
          </h1>

          {description && (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2 mb-0">
              {description}
            </p>
          )}

          {/* Dòng thông số tinh gọn */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 mt-2.5">
            <span>
              {isRealExam ? (
                <><strong>{mcCount}</strong> câu hỏi trắc nghiệm</>
              ) : (
                <><strong>{vocabsCount}</strong> từ vựng</>
              )}
            </span>

            {authorName && (
              <>
                <span className="text-slate-300">•</span>
                <span>Tác giả: <strong className="text-slate-700 font-medium">{authorName}</strong></span>
              </>
            )}
          </div>
        </div>

        {/* Phần dưới: Đường phân cách & Thanh thao tác tích hợp */}
        <div className="border-t border-slate-100 mt-5 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Trái: Công cụ quản trị thêm / dán đề */}
          <div className="flex items-center gap-2 flex-wrap">
            {canManage && (
              isRealExam ? (
                <>
                  {onAddMc && (
                    <button
                      type="button"
                      onClick={onAddMc}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                    >
                      <Plus size={14} />
                      <span>Thêm câu hỏi</span>
                    </button>
                  )}
                  {onMcParser && (
                    <button
                      type="button"
                      onClick={onMcParser}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                    >
                      <Sparkles size={13} className="text-amber-500" />
                      <span>Dán đề (Smart Parser)</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  {onAddWord && (
                    <button
                      type="button"
                      onClick={onAddWord}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                    >
                      <Plus size={14} />
                      <span>Thêm từ</span>
                    </button>
                  )}
                  {onBatchWord && (
                    <button
                      type="button"
                      onClick={onBatchWord}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                    >
                      <Sparkles size={13} className="text-amber-500" />
                      <span>Nhập nhiều từ</span>
                    </button>
                  )}
                </>
              )
            )}
          </div>

          {/* Phải: Trạng thái Công khai / Bookmark & Nút Luyện tập */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Chuyển trạng thái Công khai / Riêng tư (Chủ sở hữu) */}
            {isOwner && onTogglePublic && (
              <button
                type="button"
                onClick={onTogglePublic}
                disabled={isUpdatingPublic}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
                  isPublic
                    ? "bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50/50"
                    : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
                }`}
                title={
                  isPublic
                    ? "Đang chia sẻ công khai. Bấm để chuyển sang chế độ riêng tư."
                    : "Đang riêng tư. Bấm để công khai lên cộng đồng."
                }
              >
                {isUpdatingPublic ? (
                  <Loader2 size={13} className="animate-spin text-slate-500" />
                ) : isPublic ? (
                  <Globe size={13} className="text-emerald-600" />
                ) : (
                  <Lock size={13} className="text-slate-500" />
                )}
                <span>{isPublic ? "Công Khai" : "Riêng Tư"}</span>
              </button>
            )}

            {/* Nút Bookmark (Học viên khác) */}
            {!isOwner && onToggleBookmark && (
              <button
                type="button"
                onClick={onToggleBookmark}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  isBookmarked
                    ? "bg-amber-50/60 border-amber-300 text-amber-800 hover:bg-amber-100"
                    : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                }`}
              >
                <Bookmark
                  size={13}
                  className={isBookmarked ? "text-amber-600 fill-amber-500" : "text-slate-400"}
                />
                <span>{isBookmarked ? "Đã lưu" : "Lưu học phần"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}



