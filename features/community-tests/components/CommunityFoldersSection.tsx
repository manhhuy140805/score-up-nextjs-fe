"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, Loader2 } from "lucide-react";
import { CommunityFolderItem } from "../types";
import { CommunityFolderCard } from "./CommunityFolderCard";

interface CommunityFoldersSectionProps {
  folders: CommunityFolderItem[];
  loadingFolders: boolean;
  isFoldersExpanded?: boolean;
  onToggleExpanded?: () => void;
  searchQuery?: string;
  title?: string;
  subtitle?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  action?: React.ReactNode;
}

const INITIAL_BATCH_SIZE = 3;
const LOAD_MORE_BATCH_SIZE = 3;

export function CommunityFoldersSection({
  folders,
  loadingFolders,
  searchQuery = "",
  title,
  subtitle,
  emptyTitle,
  emptyMessage,
  action,
}: CommunityFoldersSectionProps) {
  const isSearching = Boolean(searchQuery.trim());
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Số lượng thư mục hiển thị trên thanh trượt ngang
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Reset về số lượng ban đầu khi từ khóa tìm kiếm thay đổi
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  if (prevSearchQuery !== searchQuery) {
    setPrevSearchQuery(searchQuery);
    setVisibleCount(INITIAL_BATCH_SIZE);
  }

  const visibleFolders = folders.slice(0, visibleCount);
  const hasMore = visibleCount < folders.length;
  const remainingCount = folders.length - visibleCount;

  const handleLoadMore = () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);

    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + LOAD_MORE_BATCH_SIZE, folders.length));
      setIsLoadingMore(false);

      setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollBy({
            left: scrollContainerRef.current.clientWidth * 0.75,
            behavior: "smooth",
          });
        }
      }, 60);
    }, 200);
  };

  const checkScrollability = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
  }, []);

  useEffect(() => {
    checkScrollability();
    window.addEventListener("resize", checkScrollability);
    return () => window.removeEventListener("resize", checkScrollability);
  }, [checkScrollability, visibleFolders, hasMore]);

  // Lăn chuột (mouse wheel) để cuộn ngang và tránh bẫy cuộn dọc
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        return;
      }
      if (e.deltaY === 0) return;

      let delta = e.deltaY;
      if (e.deltaMode === 1) {
        delta *= 28;
      } else if (e.deltaMode === 2) {
        delta *= el.clientWidth;
      }

      const isScrollingRight = delta > 0;
      const isScrollingLeft = delta < 0;
      const maxScrollLeft = el.scrollWidth - el.clientWidth;

      if (isScrollingRight && el.scrollLeft >= maxScrollLeft - 4) return;
      if (isScrollingLeft && el.scrollLeft <= 4) return;

      e.preventDefault();
      el.scrollLeft += delta;
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [visibleFolders, hasMore]);

  const handleScroll = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const scrollAmount = el.clientWidth * 0.8;
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  if (loadingFolders) {
    return (
      <div className="mb-10">
        <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-slate-200/60">
          <div>
            <div className="w-48 h-5 rounded-md bg-slate-200 animate-pulse mb-1.5" />
            <div className="w-64 h-3.5 rounded-md bg-slate-100 animate-pulse" />
          </div>
        </div>
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3].map((i) => (
            <div key={i} className="folder-slider-item flex">
              <div className="w-full min-h-[185px] h-full p-6 rounded-2xl border bg-white border-slate-200/80 shadow-xs flex flex-col justify-between animate-pulse">
                <div>
                  <div className="h-4 w-32 rounded-md bg-slate-200 mb-3" />
                  <div className="h-5 w-3/4 rounded-md bg-slate-200 mb-2" />
                  <div className="h-3.5 w-full rounded-md bg-slate-100 mb-1.5" />
                  <div className="h-3.5 w-4/5 rounded-md bg-slate-100" />
                </div>
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="h-4 w-20 rounded-md bg-slate-200" />
                  <div className="h-4 w-16 rounded-md bg-slate-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Khi không có thư mục nào
  if (folders.length === 0) {
    if (isSearching) {
      return (
        <div className="mb-10 p-5 rounded-2xl bg-white border border-slate-200/80 text-center">
          <p className="text-xs sm:text-sm text-slate-500">
            Không tìm thấy thư mục nào phù hợp với từ khóa{" "}
            <span className="font-semibold text-slate-800">&ldquo;{searchQuery}&rdquo;</span>.
          </p>
        </div>
      );
    }
    if (emptyTitle) {
      return (
        <div className="mb-10">
          <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-slate-200/60">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[var(--color-primary)] tracking-tight">
                {title || "Thư Mục Học Tập"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {subtitle || "Quản lý và sắp xếp các học phần theo từng chủ đề"}
              </p>
            </div>

            {action && (
              <div className="flex items-center shrink-0">
                {action}
              </div>
            )}
          </div>
          <div className="p-8 rounded-2xl bg-white border border-dashed border-slate-200/90 text-center">
            <p className="text-xs sm:text-sm font-bold text-slate-700">{emptyTitle}</p>
            {emptyMessage && <p className="text-xs text-slate-400 mt-1">{emptyMessage}</p>}
          </div>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="mb-10">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-slate-200/60">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-[var(--color-primary)] tracking-tight">
            {isSearching ? "Thư Mục Phù Hợp" : (title || "Thư Mục Học Tập Cộng Đồng")}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isSearching
              ? `Các thư mục phù hợp với từ khóa "${searchQuery}"`
              : (subtitle || "Thư mục do học viên chia sẻ (lăn chuột để cuộn sang phải)")}
          </p>
        </div>

        {/* Nút thao tác & điều khiển cuộn */}
        <div className="flex items-center gap-2.5 shrink-0">
          {action}

          {(visibleFolders.length > 3 || hasMore) && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleScroll("left")}
                disabled={!canScrollLeft}
                className="w-8 h-8 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                title="Trượt sang trái"
                aria-label="Trượt sang trái"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => handleScroll("right")}
                disabled={!canScrollRight}
                className="w-8 h-8 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                title="Trượt sang phải"
                aria-label="Trượt sang phải"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Folders Horizontal Slider */}
      <div
        ref={scrollContainerRef}
        onScroll={checkScrollability}
        className="flex gap-4 overflow-x-auto pb-2 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleFolders.map((folder) => (
          <div
            key={folder.id}
            className="folder-slider-item flex"
          >
            <CommunityFolderCard folder={folder} />
          </div>
        ))}

        {/* Thẻ "Xem thêm" */}
        {hasMore && (
          <div className="folder-slider-item flex">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="group relative flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-slate-300 hover:border-[var(--color-primary)] bg-white hover:bg-slate-50/80 transition-colors duration-150 text-center w-full min-h-[185px] h-full cursor-pointer disabled:opacity-60 shadow-xs"
            >
              {isLoadingMore ? (
                <div className="flex flex-col items-center justify-center gap-2">
                  <Loader2 size={22} className="animate-spin text-[var(--color-primary)]" />
                  <span className="text-xs font-bold text-[var(--color-primary)]">Đang tải thêm...</span>
                </div>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mb-2.5 group-hover:bg-blue-50 group-hover:text-blue-700 transition-colors">
                    <ArrowRight size={18} />
                  </div>
                  <h4 className="text-sm font-extrabold text-[var(--color-primary)] tracking-tight mb-1 group-hover:text-blue-800 transition-colors">
                    Xem Thêm Thư Mục
                  </h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Tải thêm {Math.min(LOAD_MORE_BATCH_SIZE, remainingCount)} thư mục ({remainingCount} còn lại)
                  </p>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
