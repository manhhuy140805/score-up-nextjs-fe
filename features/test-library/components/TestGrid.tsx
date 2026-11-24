"use client";

import React from "react";
import { ToeicTest } from "@/types";
import TestCard from "@/components/TestCard";
import Pagination from "@/components/Pagination";
import { Layers } from "lucide-react";

import { isVocabularyTest } from "../utils/filterTests";

interface TestGridProps {
  tests: ToeicTest[];
  loading: boolean;
  onStartClick?: (test: ToeicTest) => void;
  onResetFilter?: () => void;
  emptyTitle?: string;
  emptyMessage?: string;
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  pageSize?: number;
  itemLabel?: string;
  onPageChange?: (page: number) => void;
  variant?: "default" | "community";
  categoryBadge?: (test: ToeicTest) => string;
  onCloneClick?: (test: ToeicTest, e: React.MouseEvent) => void;
  cloningTestId?: string | null;
}

export function TestGrid({
  tests,
  loading,
  onStartClick,
  onResetFilter,
  emptyTitle = "Chưa có bộ đề nào cho chủ đề này",
  emptyMessage = "Vui lòng chọn danh mục khác để tiếp tục luyện tập.",
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel,
  onPageChange,
  variant = "default",
  categoryBadge,
  onCloneClick,
  cloningTestId,
}: TestGridProps) {
  if (loading) {
    const skeletonCount = pageSize ? Math.min(pageSize, 9) : 9;
    return (
      <div className="space-y-6 mb-16">
        <h2 className="sr-only">Đang tải danh sách bài thi</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: skeletonCount }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[190px] animate-pulse"
            >
              <div>
                <div className="h-5 w-4/5 rounded-md bg-slate-200 mb-3" />
                <div className="h-4 w-full rounded-md bg-slate-100 mb-1.5" />
                <div className="h-4 w-2/3 rounded-md bg-slate-100" />
              </div>

              <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="h-4 w-24 rounded-md bg-slate-200" />
                <div className="h-4 w-16 rounded-md bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tests.length === 0) {
    return (
      <div className="col-span-full py-16 px-4 text-center bg-white rounded-2xl border border-slate-200 flex flex-col items-center gap-3 shadow-xs mb-16">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-1">
          <Layers size={24} />
        </div>
        <h2 className="text-lg font-bold text-[var(--color-primary)]">
          {emptyTitle}
        </h2>
        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-md">
          {emptyMessage}
        </p>
        {onResetFilter && (
          <button
            type="button"
            onClick={onResetFilter}
            className="mt-3 px-5 py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-xs sm:text-sm font-bold hover:opacity-90 transition-all shadow-xs cursor-pointer"
          >
            Khám phá tất cả đề thi
          </button>
        )}
      </div>
    );
  }

  const showPagination =
    Boolean(totalPages && totalPages >= 1 && onPageChange && currentPage);

  return (
    <div className="space-y-6 mb-16">
      <h2 className="sr-only">Danh sách bộ đề thi TOEIC</h2>

      {/* GRID CÁC BỘ ĐỀ: 3 CỘT TRÊN DESKTOP */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tests.map((test) => {
          const badge = categoryBadge
            ? categoryBadge(test)
            : variant === "community"
            ? isVocabularyTest(test)
              ? "TỪ VỰNG"
              : "ĐỀ THI"
            : undefined;

          return (
            <TestCard
              key={test.id}
              test={test}
              onStartClick={onStartClick}
              categoryBadge={badge}
              onCloneClick={onCloneClick}
              isCloning={cloningTestId === test.id}
            />
          );
        })}
      </div>

      {/* THANH PHÂN TRANG */}
      {showPagination && currentPage && totalPages && onPageChange && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          itemLabel={itemLabel}
          onPageChange={(page) => {
            onPageChange(page);
            if (typeof window !== "undefined") {
              const libraryElem = document.getElementById("test-library") || document.getElementById("community-tests");
              if (libraryElem) {
                libraryElem.scrollIntoView({ behavior: "smooth" });
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }
          }}
        />
      )}
    </div>
  );
}
