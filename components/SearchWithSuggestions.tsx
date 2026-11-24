"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  ArrowUpLeft,
  BookOpen,
  Sparkles,
  Folder,
  Loader2,
  ArrowRight,
} from "lucide-react";
import {
  searchGlobalClassified,
  ClassifiedSearchResults,
  GlobalSearchResultItem,
} from "@/services/search.service";

export interface SearchWithSuggestionsProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
  recommendedKeywords?: string[];
  dataSources?: string[];
  resultCounter?: React.ReactNode;
  className?: string;
  showPills?: boolean;
  inputClassName?: string;
  autoFocus?: boolean;
  compactPills?: boolean;
  enableClassifiedSuggestions?: boolean;
  onSelectItem?: (item: GlobalSearchResultItem) => void;
}

export function SearchWithSuggestions({
  searchQuery,
  onSearchChange,
  placeholder = "Tìm kiếm...",
  recommendedKeywords = [],
  dataSources = [],
  resultCounter,
  className = "",
  showPills = true,
  inputClassName = "",
  autoFocus = false,
  compactPills = false,
  enableClassifiedSuggestions = true,
  onSelectItem,
}: SearchWithSuggestionsProps) {
  const router = useRouter();
  const [inputValue, setInputValue] = useState(searchQuery);
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  if (prevSearchQuery !== searchQuery) {
    setPrevSearchQuery(searchQuery);
    setInputValue(searchQuery);
  }
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [classifiedResults, setClassifiedResults] = useState<ClassifiedSearchResults>({
    tests: [],
    modules: [],
    folders: [],
    totalCount: 0,
  });
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Flatten all navigable items in order: Tests -> Modules -> Folders
  const allNavigableItems = useMemo<GlobalSearchResultItem[]>(() => {
    return [
      ...classifiedResults.tests,
      ...classifiedResults.modules,
      ...classifiedResults.folders,
    ];
  }, [classifiedResults]);

  // Fetch classified suggestions with 300ms debounce
  const fetchSuggestions = useCallback(
    async (query: string) => {
      if (!enableClassifiedSuggestions) return;
      const clean = query.trim();
      if (!clean) {
        setClassifiedResults({ tests: [], modules: [], folders: [], totalCount: 0 });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const results = await searchGlobalClassified(clean);
        setClassifiedResults(results);
      } catch (err) {
        console.warn("Failed to fetch classified suggestions:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [enableClassifiedSuggestions]
  );

  // Handle keystroke with 300ms debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setInputValue(nextVal);
    setIsOpen(true);
    setActiveIndex(-1);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onSearchChange(nextVal.trim());
      fetchSuggestions(nextVal);
    }, 300);
  };

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Suggestions for recommended keywords pool (when typing or empty)
  const keywordSuggestions = useMemo(() => {
    const trimmedInput = inputValue.trim().toLowerCase();
    const allPool = Array.from(
      new Set([...recommendedKeywords, ...dataSources.filter(Boolean)])
    );

    if (!trimmedInput) {
      return recommendedKeywords.slice(0, 6);
    }

    const filtered = allPool.filter((item) =>
      item.toLowerCase().includes(trimmedInput)
    );

    const exactMatch = filtered.some(
      (item) => item.toLowerCase() === trimmedInput
    );
    if (!exactMatch && inputValue.trim().length > 1) {
      return [inputValue.trim(), ...filtered].slice(0, 6);
    }

    return filtered.slice(0, 6);
  }, [inputValue, recommendedKeywords, dataSources]);

  // Commit query to parent
  const handleCommit = (query: string) => {
    const q = query.trim();
    setInputValue(q);
    onSearchChange(q);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  // Select a classified item (Test / Module / Folder)
  const handleSelectItem = (item: GlobalSearchResultItem) => {
    setIsOpen(false);
    setActiveIndex(-1);
    if (onSelectItem) {
      onSelectItem(item);
    } else {
      router.push(item.url);
    }
  };

  // Insert keyword into input without committing
  const handleInsert = (query: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setInputValue(query);
    setIsOpen(true);
    fetchSuggestions(query);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(query.length, query.length);
      }
    }, 10);
  };

  // Clear search input
  const handleClear = () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setInputValue("");
    onSearchChange("");
    setClassifiedResults({ tests: [], modules: [], folders: [], totalCount: 0 });
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (activeIndex >= 0 && activeIndex < allNavigableItems.length) {
      handleSelectItem(allNavigableItems[activeIndex]);
    } else {
      handleCommit(inputValue);
    }
  };

  // Keyboard accessibility: ArrowDown, ArrowUp, Enter, Escape
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (allNavigableItems.length > 0) {
        setActiveIndex((prev) => (prev + 1 >= allNavigableItems.length ? 0 : prev + 1));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (allNavigableItems.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? allNavigableItems.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < allNavigableItems.length) {
        handleSelectItem(allNavigableItems[activeIndex]);
      } else {
        handleCommit(inputValue);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const isSearching = Boolean(searchQuery.trim());
  const hasClassifiedResults = classifiedResults.totalCount > 0;
  const showClassifiedDropdown =
    isOpen &&
    enableClassifiedSuggestions &&
    Boolean(inputValue.trim());

  // Helper index offset for item highlighting
  const testsOffset = 0;
  const modulesOffset = classifiedResults.tests.length;
  const foldersOffset = modulesOffset + classifiedResults.modules.length;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search input field */}
        <div className="relative flex-1 max-w-lg w-full">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <button
              type="submit"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--color-primary)] transition-colors p-1 rounded-lg cursor-pointer"
              title="Tìm kiếm (hoặc nhấn Enter)"
              aria-label="Tìm kiếm"
            >
              {isLoading ? (
                <Loader2 size={16} className="animate-spin text-blue-600" />
              ) : (
                <Search size={16} />
              )}
            </button>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onFocus={() => {
                setIsOpen(true);
                if (inputValue.trim()) fetchSuggestions(inputValue);
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label={placeholder}
              autoComplete="off"
              autoFocus={autoFocus}
              className={`w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-[var(--color-primary)] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-xs ${inputClassName}`}
            />

            {/* Clear keyword button */}
            {inputValue && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full transition-colors cursor-pointer"
                title="Xóa từ khóa"
                aria-label="Xóa từ khóa"
              >
                <X size={15} />
              </button>
            )}
          </form>

          {/* DROPDOWN MENU */}
          {isOpen && (
            <div
              id="search-suggestions-dropdown"
              role="listbox"
              className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-2xl border border-slate-200/90 shadow-xl py-2 z-50 overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100 max-h-[480px] overflow-y-auto"
            >
              {/* 1. CLASSIFIED SUGGESTIONS (FE-59) */}
              {showClassifiedDropdown ? (
                isLoading ? (
                  <div className="py-8 px-4 text-center flex flex-col items-center justify-center gap-2">
                    <Loader2 size={20} className="animate-spin text-blue-600" />
                    <p className="text-xs text-slate-500 font-medium">
                      Đang tìm đề thi, học phần và thư mục...
                    </p>
                  </div>
                ) : hasClassifiedResults ? (
                  <div className="divide-y divide-slate-100">
                    {/* SECTION 1: ĐỀ THI TOEIC (TESTS) */}
                    {classifiedResults.tests.length > 0 && (
                      <div className="py-1">
                        <div className="px-3.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-blue-700">
                            <BookOpen size={13} />
                            <span>Đề thi TOEIC</span>
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-blue-50 text-blue-600">
                            {classifiedResults.tests.length}
                          </span>
                        </div>

                        {classifiedResults.tests.map((item, idx) => {
                          const itemIndex = testsOffset + idx;
                          const isHighlighted = activeIndex === itemIndex;
                          return (
                            <div
                              key={item.id}
                              role="option"
                              aria-selected={isHighlighted}
                              onClick={() => handleSelectItem(item)}
                              onMouseEnter={() => setActiveIndex(itemIndex)}
                              className={`flex items-center justify-between px-3.5 py-2 transition-colors cursor-pointer ${
                                isHighlighted ? "bg-blue-50/80 text-blue-900" : "hover:bg-slate-50 text-slate-800"
                              }`}
                            >
                              <div className="min-w-0 flex-1 pr-2">
                                <p className="text-xs sm:text-sm font-bold truncate">
                                  {item.title}
                                </p>
                                {item.subtitle && (
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {item.subtitle}
                                  </p>
                                )}
                              </div>
                              {item.badge && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* SECTION 2: HỌC PHẦN FLASHCARD (STUDY MODULES) */}
                    {classifiedResults.modules.length > 0 && (
                      <div className="py-1">
                        <div className="px-3.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-amber-700">
                            <Sparkles size={13} />
                            <span>Học phần Flashcard</span>
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-amber-50 text-amber-600">
                            {classifiedResults.modules.length}
                          </span>
                        </div>

                        {classifiedResults.modules.map((item, idx) => {
                          const itemIndex = modulesOffset + idx;
                          const isHighlighted = activeIndex === itemIndex;
                          return (
                            <div
                              key={item.id}
                              role="option"
                              aria-selected={isHighlighted}
                              onClick={() => handleSelectItem(item)}
                              onMouseEnter={() => setActiveIndex(itemIndex)}
                              className={`flex items-center justify-between px-3.5 py-2 transition-colors cursor-pointer ${
                                isHighlighted ? "bg-amber-50/80 text-amber-900" : "hover:bg-slate-50 text-slate-800"
                              }`}
                            >
                              <div className="min-w-0 flex-1 pr-2">
                                <p className="text-xs sm:text-sm font-bold truncate">
                                  {item.title}
                                </p>
                                {item.subtitle && (
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {item.subtitle}
                                  </p>
                                )}
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 shrink-0">
                                Flashcard
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* SECTION 3: THƯ MỤC CHIA SẺ (FOLDERS) */}
                    {classifiedResults.folders.length > 0 && (
                      <div className="py-1">
                        <div className="px-3.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-emerald-700">
                            <Folder size={13} />
                            <span>Thư mục chia sẻ</span>
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-600">
                            {classifiedResults.folders.length}
                          </span>
                        </div>

                        {classifiedResults.folders.map((item, idx) => {
                          const itemIndex = foldersOffset + idx;
                          const isHighlighted = activeIndex === itemIndex;
                          return (
                            <div
                              key={item.id}
                              role="option"
                              aria-selected={isHighlighted}
                              onClick={() => handleSelectItem(item)}
                              onMouseEnter={() => setActiveIndex(itemIndex)}
                              className={`flex items-center justify-between px-3.5 py-2 transition-colors cursor-pointer ${
                                isHighlighted ? "bg-emerald-50/80 text-emerald-900" : "hover:bg-slate-50 text-slate-800"
                              }`}
                            >
                              <div className="min-w-0 flex-1 pr-2">
                                <p className="text-xs sm:text-sm font-bold truncate">
                                  {item.title}
                                </p>
                                {item.subtitle && (
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {item.subtitle}
                                  </p>
                                )}
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 shrink-0">
                                Thư mục
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick commit: View all matching results */}
                    <div
                      onClick={() => handleCommit(inputValue)}
                      className="px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50/60 transition-colors cursor-pointer flex items-center justify-between border-t border-slate-100"
                    >
                      <span>Xem tất cả kết quả cho &quot;{inputValue.trim()}&quot;</span>
                      <ArrowRight size={13} />
                    </div>
                  </div>
                ) : (
                  /* EMPTY RESULT STATE */
                  <div className="py-6 px-4 text-center text-slate-500 text-xs">
                    <p className="font-semibold text-slate-700">
                      Không tìm thấy kết quả phù hợp cho &quot;{inputValue.trim()}&quot;
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Thử tìm với từ khóa ngắn hơn như &quot;ETS&quot;, &quot;Part 5&quot;, hoặc &quot;Từ vựng&quot;.
                    </p>
                  </div>
                )
              ) : (
                /* 2. RECOMMENDED KEYWORDS (WHEN EMPTY OR TYPING) */
                keywordSuggestions.length > 0 && (
                  <div>
                    <div className="px-3.5 py-1 text-[11px] font-bold text-slate-400 tracking-wider">
                      {inputValue.trim() ? "GỢI Ý TỪ KHÓA" : "TỪ KHÓA PHỔ BIẾN"}
                    </div>

                    {keywordSuggestions.map((suggestion) => (
                      <div
                        key={suggestion}
                        role="option"
                        aria-selected={false}
                        onClick={() => handleCommit(suggestion)}
                        className="flex items-center justify-between px-3.5 py-2 hover:bg-slate-50 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <Search
                            size={14}
                            className="text-slate-400 group-hover:text-blue-600 shrink-0"
                          />
                          <span className="text-xs sm:text-sm text-slate-700 group-hover:text-blue-700 truncate font-medium">
                            {suggestion}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleInsert(suggestion, e)}
                          className="p-1 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors shrink-0 ml-2 cursor-pointer"
                          title="Điền vào ô tìm kiếm để gõ tiếp"
                          aria-label={`Điền "${suggestion}" vào ô tìm kiếm để gõ tiếp`}
                        >
                          <ArrowUpLeft size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Counter and Clear Filters */}
        {resultCounter && (
          <div className="flex items-center gap-3 shrink-0">
            {resultCounter}
            {isSearching && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs text-blue-700 hover:text-blue-900 font-bold hover:underline cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        )}
      </div>

      {/* Recommended Keywords Pills Row */}
      {showPills && recommendedKeywords.length > 0 && (
        <div className={`flex items-center gap-1.5 flex-wrap ${compactPills ? "mt-2" : "mt-2.5"}`}>
          <span className="text-xs text-slate-600 font-medium shrink-0">
            Đề xuất:
          </span>
          {recommendedKeywords.map((kw) => {
            const isSelected =
              searchQuery.toLowerCase().trim() === kw.toLowerCase().trim();
            return (
              <button
                key={kw}
                type="button"
                onClick={() => handleCommit(kw)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? "bg-[var(--color-primary)] text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200/90 hover:border-slate-300 hover:text-[var(--color-primary)]"
                }`}
              >
                {kw}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SearchWithSuggestions;
