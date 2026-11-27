"use client";

import React from "react";
import {
  Bookmark,
  CheckCircle2,
  GitFork,
  Globe,
  Lock,
  Settings,
  Share2,
  User,
} from "lucide-react";
import type { UnifiedStudyData } from "../hooks/useUnifiedTestDetail";
import { resolveHeroActionVisibility } from "../utils/toeicExamHelpers";

export interface VocabDetailHeaderProps {
  item: UnifiedStudyData;
  displayTitle: string;
  isSaved: boolean;
  isCloning: boolean;
  isUpdatingPublic: boolean;
  isCopiedShare: boolean;
  onToggleBookmark: () => void;
  onCloneModule: () => void;
  onShare: () => void;
  onTogglePublicStatus: () => void;
  onOpenSettings: () => void;
}

export default function VocabDetailHeader({
  item,
  displayTitle,
  isSaved,
  isCloning,
  isUpdatingPublic,
  isCopiedShare,
  onToggleBookmark,
  onCloneModule,
  onShare,
  onTogglePublicStatus,
  onOpenSettings,
}: VocabDetailHeaderProps) {
  const actions = resolveHeroActionVisibility(item);

  const pillBtnBase =
    "inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shadow-2xs active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <header
      aria-label="Thông tin học phần từ vựng"
      className="pb-5 border-b border-slate-100"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* LEFT: Title, brief description & author */}
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight m-0 leading-tight break-words">
            {displayTitle}
          </h1>

          {item.description && (
            <p className="text-xs sm:text-sm text-slate-500 m-0 leading-relaxed max-w-2xl">
              {item.description}
            </p>
          )}

          {item.authorName && (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 pt-0.5">
              <User size={13} className="text-slate-400 shrink-0" />
              <span>
                Tạo bởi:{" "}
                <strong className="font-semibold text-slate-700">
                  {item.authorName}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* RIGHT: Compact horizontal pill actions matching minimalist header */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {actions.showVisibilityToggle && (
            <button
              type="button"
              onClick={onTogglePublicStatus}
              disabled={isUpdatingPublic}
              className={`${pillBtnBase} ${
                item.isPublic
                  ? "bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50/60"
                  : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
              title="Chuyển đổi trạng thái công khai / riêng tư"
            >
              {item.isPublic ? (
                <Globe size={13} className="text-emerald-600 shrink-0" />
              ) : (
                <Lock size={13} className="text-slate-500 shrink-0" />
              )}
              <span>{item.isPublic ? "Công Khai" : "Riêng Tư"}</span>
            </button>
          )}

          {actions.showBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`${pillBtnBase} ${
                isSaved
                  ? "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100/70"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[var(--color-primary)]"
              }`}
            >
              <Bookmark
                size={13}
                className={
                  isSaved
                    ? "fill-amber-500 text-amber-500 shrink-0"
                    : "text-slate-400 shrink-0"
                }
              />
              <span>{isSaved ? "Đã lưu" : "Lưu học phần"}</span>
            </button>
          )}

          {actions.showCloneModule && (
            <button
              type="button"
              onClick={onCloneModule}
              disabled={isCloning}
              className={`${pillBtnBase} bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[var(--color-primary)]`}
              title="Sao chép học phần này về không gian cá nhân của bạn"
            >
              <GitFork size={13} className="text-[#0B2F64] shrink-0" />
              <span>{isCloning ? "Đang sao chép..." : "Sao chép"}</span>
            </button>
          )}

          {actions.showShare && (
            <button
              type="button"
              onClick={onShare}
              className={`${pillBtnBase} ${
                isCopiedShare
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[var(--color-primary)]"
              }`}
              title="Chia sẻ liên kết học phần"
            >
              {isCopiedShare ? (
                <>
                  <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                  <span>Đã chép link</span>
                </>
              ) : (
                <>
                  <Share2 size={13} className="text-slate-400 shrink-0" />
                  <span>Chia sẻ</span>
                </>
              )}
            </button>
          )}

          {actions.showSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className={`${pillBtnBase} bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[var(--color-primary)]`}
              title="Thiết lập học phần"
            >
              <Settings size={13} className="text-slate-500 shrink-0" />
              <span>Thiết lập</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
