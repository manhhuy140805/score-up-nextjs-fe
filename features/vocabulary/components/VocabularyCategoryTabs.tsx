"use client";

import React from "react";
import { VocabularyCategoryTab } from "../types";

interface VocabularyCategoryTabsProps {
  tabs: VocabularyCategoryTab[];
  activeCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export function VocabularyCategoryTabs({
  tabs,
  activeCategory,
  onSelectCategory,
}: VocabularyCategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Danh mục học phần từ vựng"
      className="flex items-center gap-2 sm:gap-2.5 flex-wrap mb-8"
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
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold tracking-normal transition-colors duration-150 cursor-pointer ${
              isActive
                ? "bg-[var(--color-primary)] text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200/90 hover:border-slate-300 hover:text-[var(--color-primary)]"
            }`}
          >
            <span>{tab.name}</span>
          </button>
        );
      })}
    </div>
  );
}
