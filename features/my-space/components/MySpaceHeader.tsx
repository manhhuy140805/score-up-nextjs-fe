"use client";

import React from "react";
import { FolderPlus, BookPlus } from "lucide-react";

interface MySpaceHeaderProps {
  onOpenCreateFolder?: () => void;
  onOpenCreateModule?: () => void;
  hasSelectedFolder?: boolean;
}

export function MySpaceHeader({
  onOpenCreateFolder,
  onOpenCreateModule,
}: MySpaceHeaderProps = {}) {
  const hasActions = Boolean(onOpenCreateFolder || onOpenCreateModule);

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-[rgba(11,47,100,0.08)]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-primary)] tracking-tight">
          Không Gian Cá Nhân
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] max-w-xl leading-relaxed mt-2">
          Quản lý các thư mục học tập, học phần tự biên soạn và nội dung bạn đã lưu từ cộng đồng để ôn luyện theo lộ trình riêng.
        </p>
      </div>

      {hasActions && (
        <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-auto">
          {onOpenCreateFolder && (
            <button
              type="button"
              onClick={onOpenCreateFolder}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold shadow-2xs hover:border-slate-400 transition-all cursor-pointer active:scale-95"
            >
              <FolderPlus size={15} className="text-slate-500" />
              <span>Thư mục mới</span>
            </button>
          )}

          {onOpenCreateModule && (
            <button
              type="button"
              onClick={onOpenCreateModule}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <BookPlus size={15} />
              <span>Học phần mới</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
