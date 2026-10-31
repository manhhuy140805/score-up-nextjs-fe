"use client";

import React from "react";
import { CategoryTab } from "../types";

interface CategoryTabsProps {
  tabs: CategoryTab[];
  activeCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export function CategoryTabs({
  tabs,
  activeCategory,
  onSelectCategory,
}: CategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Danh mục đề thi TOEIC"
      className="flex items-center gap-2 sm:gap-3 flex-wrap mb-8 min-h-[44px]"
    >
      {tabs.map((tab) => {
        const isActive = activeCategory === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectCategory(tab.id)}
            className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold tracking-wide transition-all duration-150 cursor-pointer ${
              isActive
                ? "bg-[var(--color-primary)] text-white shadow-md border border-[var(--color-primary)]"
                : "bg-white text-[var(--color-text-main)] border border-slate-200 hover:border-[var(--color-accent)] hover:text-[var(--color-primary)] shadow-2xs"
            }`}
          >
            <span>{tab.name}</span>
          </button>
        );
      })}
    </div>
  );
}
