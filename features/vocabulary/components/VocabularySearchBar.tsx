"use client";

import React from "react";
import { SearchWithSuggestions } from "@/components/SearchWithSuggestions";

interface VocabularySearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalCount: number;
  dataSources?: string[];
}

const DEFAULT_VOCAB_KEYWORDS = [
  "Giao tiếp",
  "Công sở",
  "TOEIC",
  "Du lịch",
  "Hợp đồng",
  "Phỏng vấn",
  "Email",
];

export function VocabularySearchBar({
  searchQuery,
  onSearchChange,
  totalCount,
  dataSources = [],
}: VocabularySearchBarProps) {
  const isSearching = Boolean(searchQuery.trim());

  const resultCounter = (
    <span className="text-xs sm:text-sm font-medium text-slate-500" suppressHydrationWarning>
      {isSearching ? "Tìm thấy" : "Hiển thị"}:{" "}
      <span className="font-extrabold text-[var(--color-primary)] font-numeric" suppressHydrationWarning>
        {totalCount}
      </span>{" "}
      học phần
    </span>
  );

  return (
    <div className="mb-8">
      <SearchWithSuggestions
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        placeholder="Tìm kiếm học phần từ vựng, chủ điểm..."
        recommendedKeywords={DEFAULT_VOCAB_KEYWORDS}
        dataSources={dataSources}
        resultCounter={resultCounter}
      />
    </div>
  );
}
