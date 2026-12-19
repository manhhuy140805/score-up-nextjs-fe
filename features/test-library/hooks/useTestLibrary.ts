"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  fetchAllTestsMetadata,
  getLocalCachedTests,
  fetchAllCategoriesFromFirestore,
  DEFAULT_CATEGORIES,
} from "@/services";
import { DEFAULT_TOEIC_TESTS } from "@/data";
import { ToeicTest, CategoryItem } from "@/types";
import { CategoryTab, UseTestLibraryReturn } from "../types";
import {
  isVocabularyTest,
  isAdminTest,
  filterExamCategories,
  matchesExamCategory,
} from "../utils/filterTests";

const PAGE_SIZE = 9;

export function useTestLibrary(): UseTestLibraryReturn {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");

  const [selectedCategoryOverride, setSelectedCategoryOverride] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQueryState] = useState<string>("");

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
    setCurrentPage(1);
  }, []);

  const currentCategory = useMemo(() => {
    if (selectedCategoryOverride !== null) {
      return selectedCategoryOverride;
    }
    if (!urlCategory || urlCategory.toLowerCase() === "vocabulary") {
      return "all";
    }
    return urlCategory;
  }, [selectedCategoryOverride, urlCategory]);

  const setCurrentCategory = useCallback((category: string) => {
    setSelectedCategoryOverride(category);
    setCurrentPage(1);
  }, []);

  // Khởi tạo state ban đầu đồng nhất giữa SSR và Client để ngăn ngừa lỗi Hydration mismatch
  const [tests, setTests] = useState<ToeicTest[]>(DEFAULT_TOEIC_TESTS);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      // 1. Nạp tức thì từ bộ nhớ đệm client trong async flow sau khi hydration hoàn tất
      const cached = getLocalCachedTests();
      if (cached && cached.length > 0 && isMounted) {
        setTests(cached);
      }

      // 2. Fetch dữ liệu mới nhất từ Backend trong background
      try {
        const [testsData, catsData] = await Promise.all([
          fetchAllTestsMetadata(true),
          fetchAllCategoriesFromFirestore(),
        ]);

        if (!isMounted) return;
        if (testsData) setTests(testsData);
        if (catsData && catsData.length > 0) setCategories(catsData);
      } catch (err) {
        console.warn("Failed to fetch fresh tests, keeping cached data:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Chỉ giữ lại các BỘ ĐỀ THI & CHUYÊN ĐỀ CHÍNH THỨC TỪ ADMIN (loại bỏ từ vựng giao tiếp thuộc /vocabulary và đề người dùng)
  const officialAdminTests = useMemo(() => {
    return tests.filter((t) => {
      if (!isAdminTest(t)) return false;
      const id = (t.id || "").toLowerCase();
      // Loại bỏ các bộ từ vựng (theo moduleType hoặc categoryType) khỏi trang chủ
      if (
        t.moduleType === "vocabulary" ||
        id.startsWith("vocab-") ||
        t.categoryType === "giao-tiep" ||
        t.categoryType === "cong-so" ||
        t.categoryType === "du-lich" ||
        (t.categoryType === "toeic" && id.startsWith("vocab-"))
      ) {
        return false;
      }
      return true;
    });
  }, [tests]);

  // 2. Chỉ hiển thị các danh mục bài thi (loại bỏ tab "Từ vựng TOEIC")
  const examCategories = useMemo(() => {
    return filterExamCategories(categories);
  }, [categories]);

  // 3. Danh sách các Tab danh mục đề thi
  const allCategoryTabs: CategoryTab[] = useMemo(() => {
    return [
      { id: "all", name: "Tất cả đề thi" },
      ...examCategories.map((c) => ({
        id: c.id,
        name: c.name,
      })),
    ];
  }, [examCategories]);

  // 4. Lọc đề thi theo tab danh mục và từ khóa tìm kiếm
  const filteredTests = useMemo(() => {
    return officialAdminTests.filter((t) => {
      const matchesCategory = matchesExamCategory(t, currentCategory, examCategories);
      if (!matchesCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const titleMatch = t.title?.toLowerCase().includes(q);
      const descMatch = t.description?.toLowerCase().includes(q);
      const subtopicMatch = t.subtopic?.toLowerCase().includes(q);
      return Boolean(titleMatch || descMatch || subtopicMatch);
    });
  }, [officialAdminTests, currentCategory, examCategories, searchQuery]);

  // 5. Tính toán phân trang
  const totalPages = Math.max(1, Math.ceil(filteredTests.length / PAGE_SIZE));

  const paginatedTests = useMemo(() => {
    const validPage = Math.min(Math.max(1, currentPage), totalPages);
    const start = (validPage - 1) * PAGE_SIZE;
    return filteredTests.slice(start, start + PAGE_SIZE);
  }, [filteredTests, currentPage, totalPages]);

  return {
    tests: officialAdminTests,
    filteredTests,
    paginatedTests,
    categories: examCategories,
    allCategoryTabs,
    currentCategory,
    setCurrentCategory,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    loading,
  };
}
