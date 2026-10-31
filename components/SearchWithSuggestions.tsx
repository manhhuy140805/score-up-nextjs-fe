"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, ArrowUpLeft } from "lucide-react";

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
}: SearchWithSuggestionsProps) {
  const [inputValue, setInputValue] = useState(searchQuery);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Đồng bộ giá trị khi searchQuery từ bên ngoài thay đổi (ví dụ bấm nút reset)
  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  // Đóng dropdown gợi ý khi click ra ngoài
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Tổng hợp danh sách gợi ý từ khóa thông minh
  const suggestions = useMemo(() => {
    const trimmedInput = inputValue.trim().toLowerCase();
    const allPool = Array.from(
      new Set([...recommendedKeywords, ...dataSources.filter(Boolean)])
    );

    if (!trimmedInput) {
      return recommendedKeywords.slice(0, 7);
    }

    const filtered = allPool.filter((item) =>
      item.toLowerCase().includes(trimmedInput)
    );

    const exactMatch = filtered.some(
      (item) => item.toLowerCase() === trimmedInput
    );
    if (!exactMatch && inputValue.trim().length > 1) {
      return [inputValue.trim(), ...filtered].slice(0, 8);
    }

    return filtered.slice(0, 8);
  }, [inputValue, recommendedKeywords, dataSources]);

  // Thực hiện lọc dữ liệu (khi nhấn Enter, nút Tìm hoặc click từ khóa)
  const handleCommit = (query: string) => {
    const q = query.trim();
    setInputValue(q);
    onSearchChange(q);
    setIsOpen(false);
  };

  // Điền từ khóa vào ô tìm kiếm để người dùng gõ tiếp mà KHÔNG kích hoạt lọc dữ liệu
  const handleInsert = (query: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setInputValue(query);
    setIsOpen(true);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(query.length, query.length);
      }
    }, 10);
  };

  // Xóa trắng ô tìm kiếm và đặt lại bộ lọc
  const handleClear = () => {
    setInputValue("");
    onSearchChange("");
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleCommit(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCommit(inputValue);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const isSearching = Boolean(searchQuery.trim());

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Khung nhập tìm kiếm */}
        <div className="relative flex-1 max-w-lg">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            {/* Nút kính lúp tìm kiếm có sẵn */}
            <button
              type="submit"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--color-primary)] transition-colors p-1 rounded-lg cursor-pointer"
              title="Tìm kiếm (hoặc nhấn Enter)"
              aria-label="Tìm kiếm"
            >
              <Search size={16} />
            </button>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label={placeholder}
              autoComplete="off"
              autoFocus={autoFocus}
              className={`w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-[var(--color-primary)] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-xs ${inputClassName}`}
            />

            {/* Nút xóa nhanh từ khóa bên phải */}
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

          {/* Dropdown gợi ý từ khóa */}
          {isOpen && suggestions.length > 0 && (
            <div
              id="search-suggestions-list"
              role="listbox"
              className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-2xl border border-slate-200/90 shadow-lg py-2 z-40 overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100"
            >
              <div className="px-3.5 py-1 text-[11px] font-bold text-slate-400 tracking-wider">
                {inputValue.trim() ? "GỢI Ý TỪ KHÓA" : "TỪ KHÓA PHỔ BIẾN"}
              </div>

              {suggestions.map((suggestion) => (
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

                  {/* Nút nhập vào box để tiếp tục gõ mà không kích hoạt lọc */}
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
          )}
        </div>

        {/* Counter và Nút Xóa bộ lọc */}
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

      {/* Hàng nhãn từ khóa đề xuất nhanh */}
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
