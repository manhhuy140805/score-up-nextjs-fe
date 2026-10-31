"use client";

import React from "react";
import { SearchWithSuggestions } from "@/components/SearchWithSuggestions";

interface ExamSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalCount?: number;
  suggestedKeywords?: string[];
  dataSources?: string[];
}

const DEFAULT_EXAM_KEYWORDS = [
  "Part 5",
  "Part 6",
  "Part 7",
  "Word Form",
  "Ngữ pháp",
  "Câu bị động",
  "Full ETS",
];

export function ExamSearchBar({
  searchQuery,
  onSearchChange,
  totalCount,
  suggestedKeywords = DEFAULT_EXAM_KEYWORDS,
  dataSources = [],
}: ExamSearchBarProps) {
  const isSearching = Boolean(searchQuery.trim());

  const resultCounter =
    totalCount !== undefined ? (
      <span className="text-xs sm:text-sm font-medium text-slate-500" suppressHydrationWarning>
        {isSearching ? "Tìm thấy" : "Hiển thị"}:{" "}
        <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
          {totalCount}
        </span>{" "}
        đề thi
      </span>
    ) : undefined;

  return (
    <div className="mb-8">
      <SearchWithSuggestions
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        placeholder="Tìm kiếm theo tên bộ đề, chuyên đề..."
        recommendedKeywords={suggestedKeywords}
        dataSources={dataSources}
        resultCounter={resultCounter}
      />
    </div>
  );
}
