"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  itemLabel?: string;
  hideOnSinglePage?: boolean;
  alwaysShow?: boolean;
  onPageChange: (page: number) => void;
  className?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = "bộ đề",
  hideOnSinglePage = false,
  alwaysShow = false,
  onPageChange,
  className = "",
}: PaginationProps) {
  if (totalPages <= 0) return null;
  if (hideOnSinglePage && totalPages <= 1) return null;
  if (totalPages <= 1 && !alwaysShow) return null;

  // Tính danh sách các trang cần hiển thị (ví dụ 1, 2, ..., 5)
  const getPageNumbers = () => {
    if (totalPages <= 1) return [1];
    const delta = 1; // số trang hiển thị 2 bên currentPage
    const range: number[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, "...");
    } else {
      rangeWithDots.push(1);
    }

    range.forEach((i) => rangeWithDots.push(i));

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push("...", totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  };

  const pages = getPageNumbers();

  const handlePrev = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const startItem = pageSize ? (currentPage - 1) * pageSize + 1 : undefined;
  const endItem =
    pageSize && totalItems
      ? Math.min(currentPage * pageSize, totalItems)
      : undefined;

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 pb-2 border-t border-slate-200/80 ${className}`}
    >
      {/* THÔNG TIN TỔNG SỐ */}
      <div className="text-xs sm:text-sm font-semibold text-slate-500">
        {totalItems !== undefined && startItem !== undefined && endItem !== undefined ? (
          <>
            Hiển thị{" "}
            <span className="font-extrabold text-[var(--color-primary)]">
              {startItem}-{endItem}
            </span>{" "}
            trên tổng số{" "}
            <span className="font-extrabold text-[var(--color-primary)] font-numeric">
              {totalItems}
            </span>{" "}
            {itemLabel}
          </>
        ) : (
          <>
            Trang{" "}
            <span className="font-extrabold text-[var(--color-primary)]">
              {currentPage}
            </span>{" "}
            / {totalPages}
          </>
        )}
      </div>

      {/* DANH SÁCH NÚT PHÂN TRANG */}
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {/* Nút Trước */}
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentPage === 1}
          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            currentPage === 1
              ? "opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200"
              : "bg-white text-slate-700 hover:bg-slate-100 hover:text-[var(--color-primary)] border border-slate-200 cursor-pointer shadow-xs"
          }`}
          aria-label="Trang trước"
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Trước</span>
        </button>

        {/* Các số trang */}
        {pages.map((p, idx) => {
          if (p === "...") {
            return (
              <span
                key={`dots-${idx}`}
                className="w-9 h-9 flex items-center justify-center text-slate-400 text-xs font-bold"
              >
                ...
              </span>
            );
          }

          const pageNum = p as number;
          const isActive = pageNum === currentPage;

          return (
            <button
              key={`page-${pageNum}`}
              type="button"
              onClick={() => onPageChange(pageNum)}
              className={`w-9 h-9 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center justify-center ${
                isActive
                  ? "bg-[var(--color-primary)] text-white shadow-sm border border-[var(--color-primary)]"
                  : "bg-white text-slate-700 hover:bg-slate-100 hover:text-[var(--color-primary)] border border-slate-200 shadow-xs"
              }`}
              aria-label={`Trang ${pageNum}`}
              aria-current={isActive ? "page" : undefined}
            >
              {pageNum}
            </button>
          );
        })}

        {/* Nút Sau */}
        <button
          type="button"
          onClick={handleNext}
          disabled={currentPage >= totalPages || totalPages <= 1}
          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            currentPage >= totalPages || totalPages <= 1
              ? "opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200"
              : "bg-white text-slate-700 hover:bg-slate-100 hover:text-[var(--color-primary)] border border-slate-200 cursor-pointer shadow-xs"
          }`}
          aria-label="Trang sau"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
