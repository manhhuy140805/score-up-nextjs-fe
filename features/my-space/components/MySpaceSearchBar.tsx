"use client";

import React from "react";
import { SearchWithSuggestions } from "@/components/SearchWithSuggestions";

interface MySpaceSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  foldersCount?: number;
  modulesCount?: number;
  placeholder?: string;
  dataSources?: string[];
}

const DEFAULT_MY_SPACE_KEYWORDS = [
  "Từ vựng",
  "Đề thi",
  "Thư mục",
  "Flashcard",
  "Giao tiếp",
];

export function MySpaceSearchBar({
  searchQuery,
  onSearchChange,
  foldersCount,
  modulesCount,
  placeholder = "Tìm theo tên thư mục, học phần hoặc từ vựng...",
  dataSources = [],
}: MySpaceSearchBarProps) {
  const hasCounts = foldersCount !== undefined || modulesCount !== undefined;
  const isSearching = Boolean(searchQuery.trim());

  const resultCounter = hasCounts ? (
    <span className="text-xs sm:text-sm font-medium text-slate-500" suppressHydrationWarning>
      {isSearching ? "Tìm thấy" : "Hiển thị"}:{" "}
      {foldersCount !== undefined && (
        <>
          <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
            {foldersCount}
          </span>{" "}
          thư mục
        </>
      )}
      {foldersCount !== undefined && modulesCount !== undefined && " • "}
      {modulesCount !== undefined && (
        <>
          <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
            {modulesCount}
          </span>{" "}
          học phần
        </>
      )}
    </span>
  ) : undefined;

  return (
    <div className="mb-8">
      <SearchWithSuggestions
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        placeholder={placeholder}
        recommendedKeywords={DEFAULT_MY_SPACE_KEYWORDS}
        dataSources={dataSources}
        resultCounter={resultCounter}
      />
    </div>
  );
}
