"use client";

import React from "react";
import { SearchWithSuggestions } from "@/components/SearchWithSuggestions";

interface CommunitySearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  foldersCount?: number;
  testsCount?: number;
  totalCount?: number;
  suggestedKeywords?: string[];
  dataSources?: string[];
}

const DEFAULT_COMMUNITY_KEYWORDS = [
  "Từ vựng",
  "Đề thi",
  "Thư mục",
  "Part 5",
  "Giao tiếp",
  "TOEIC 600",
  "Business",
];

export function CommunitySearchBar({
  searchQuery,
  onSearchChange,
  foldersCount,
  testsCount,
  totalCount,
  suggestedKeywords = DEFAULT_COMMUNITY_KEYWORDS,
  dataSources = [],
}: CommunitySearchBarProps) {
  const hasDualCount = foldersCount !== undefined && testsCount !== undefined;
  const isSearching = Boolean(searchQuery.trim());

  const resultCounter = hasDualCount ? (
    <span className="text-xs sm:text-sm font-medium text-slate-500" suppressHydrationWarning>
      {isSearching ? "Tìm thấy" : "Hiển thị"}:{" "}
      <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
        {foldersCount}
      </span>{" "}
      thư mục
      {" • "}
      <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
        {testsCount}
      </span>{" "}
      học phần
    </span>
  ) : (
    <span className="text-xs sm:text-sm font-medium text-slate-500" suppressHydrationWarning>
      {isSearching ? "Tìm thấy" : "Hiển thị"}:{" "}
      <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
        {totalCount ?? 0}
      </span>{" "}
      kết quả
    </span>
  );

  return (
    <div className="mb-8">
      <SearchWithSuggestions
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        placeholder="Tìm kiếm thư mục, học phần cộng đồng..."
        recommendedKeywords={suggestedKeywords}
        dataSources={dataSources}
        resultCounter={resultCounter}
      />
    </div>
  );
}
