"use client";

import React from "react";
import { Folder, Bookmark } from "lucide-react";
import { MySpaceActiveTab } from "../types";

interface MySpaceTabNavProps {
  activeTab: MySpaceActiveTab;
  onChangeTab: (tab: MySpaceActiveTab) => void;
  myFoldersCount?: number;
  myModulesCount?: number;
  savedFoldersCount?: number;
  savedModulesCount?: number;
}

export function MySpaceTabNav({
  activeTab,
  onChangeTab,
  myFoldersCount,
  myModulesCount,
  savedFoldersCount,
  savedModulesCount,
}: MySpaceTabNavProps) {
  const myTotal = (myFoldersCount ?? 0) + (myModulesCount ?? 0);
  const savedTotal = (savedFoldersCount ?? 0) + (savedModulesCount ?? 0);
  const showCounts = myFoldersCount !== undefined || savedFoldersCount !== undefined;

  return (
    <div
      role="tablist"
      aria-label="Phân loại không gian cá nhân"
      className="flex items-center gap-6 sm:gap-8 border-b border-slate-200 mb-8 overflow-x-auto"
    >
      {/* TAB CỦA TÔI */}
      <button
        role="tab"
        aria-selected={activeTab === "my-content"}
        type="button"
        onClick={() => onChangeTab("my-content")}
        className={`inline-flex items-center gap-2 pb-3.5 text-sm sm:text-base font-bold transition-all cursor-pointer whitespace-nowrap border-b-2 -mb-px ${
          activeTab === "my-content"
            ? "border-[var(--color-primary)] text-[var(--color-primary)] font-extrabold"
            : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
        }`}
      >
        <Folder
          size={17}
          className={activeTab === "my-content" ? "text-[var(--color-primary)]" : "text-slate-400"}
        />
        <span>Nội dung của tôi</span>
        {showCounts && (
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-semibold font-numeric ${
              activeTab === "my-content"
                ? "bg-blue-50 text-[var(--color-primary)]"
                : "bg-slate-100 text-slate-600"
            }`}
            suppressHydrationWarning
          >
            {myTotal}
          </span>
        )}
      </button>

      {/* TAB ĐÃ LƯU */}
      <button
        role="tab"
        aria-selected={activeTab === "saved-content"}
        type="button"
        onClick={() => onChangeTab("saved-content")}
        className={`inline-flex items-center gap-2 pb-3.5 text-sm sm:text-base font-bold transition-all cursor-pointer whitespace-nowrap border-b-2 -mb-px ${
          activeTab === "saved-content"
            ? "border-[var(--color-primary)] text-[var(--color-primary)] font-extrabold"
            : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
        }`}
      >
        <Bookmark
          size={17}
          className={activeTab === "saved-content" ? "text-[var(--color-primary)]" : "text-slate-400"}
        />
        <span>Nội dung đã lưu</span>
        {showCounts && (
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-semibold font-numeric ${
              activeTab === "saved-content"
                ? "bg-blue-50 text-[var(--color-primary)]"
                : "bg-slate-100 text-slate-600"
            }`}
            suppressHydrationWarning
          >
            {savedTotal}
          </span>
        )}
      </button>
    </div>
  );
}
