"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  fetchAllTestsMetadata,
  fetchCategories,
  getLocalCachedTests,
  DEFAULT_CATEGORIES,
} from "@/services";
import {
  fetchCommunityModules,
  moduleToToeicTest,
} from "@/services/module.service";
import { DEFAULT_TOEIC_TESTS, DEFAULT_VOCABULARY_TESTS } from "@/data";
import { ToeicTest, CategoryItem, StudyMode } from "@/types";
import { VocabularyCategoryTab, UseVocabularyReturn } from "../types";
import {
  isSystemVocabularyTest,
  extractVocabularyCategories,
  matchesVocabularyCategory,
} from "../utils/filterVocabulary";

const PAGE_SIZE = 9;

export function useVocabulary(): UseVocabularyReturn {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");

  const [selectedCategoryOverride, setSelectedCategoryOverride] = useState<string | null>(null);
  const [searchQuery, setSearchQueryState] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);

  const currentCategory = useMemo(() => {
    if (selectedCategoryOverride !== null) {
      return selectedCategoryOverride;
    }
    if (!urlCategory) {
      return "all";
    }
    return urlCategory;
  }, [selectedCategoryOverride, urlCategory]);

  const setCurrentCategory = useCallback((category: string) => {
    setSelectedCategoryOverride(category);
    setCurrentPage(1);
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
    setCurrentPage(1);
  }, []);

  // Khởi tạo state ban đầu đồng nhất giữa SSR và Client để ngăn ngừa lỗi Hydration mismatch
  const [tests, setTests] = useState<ToeicTest[]>(DEFAULT_TOEIC_TESTS);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState<boolean>(false);

  const [selectedModalTest, setSelectedModalTest] = useState<ToeicTest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      // 1. Nạp tức thì từ bộ nhớ đệm client trong async flow sau khi hydration hoàn tất
      const cached = getLocalCachedTests();
      if (cached && cached.length > 0 && isMounted) {
        const hasVocab = cached.some(isSystemVocabularyTest);
        setTests(hasVocab ? cached : [...cached, ...DEFAULT_VOCABULARY_TESTS]);
      }

      // 2. Fetch dữ liệu mới nhất từ Backend trong background
      try {
        const [testsData, catsData, communityModules] = await Promise.all([
          fetchAllTestsMetadata(true),
          fetchCategories(),
          fetchCommunityModules(),
        ]);

        if (!isMounted) return;
        if (testsData) {
          // Gộp học phần từ vựng từ BE (study_modules) vào danh sách đề thi,
          // để các học phần hệ thống của admin hiển thị trên trang Từ vựng.
          // fetchAllTestsMetadata đã tự gộp community modules — dedupe theo id.
          const mergedMap = new Map<string, ToeicTest>();
          testsData.forEach((t) => mergedMap.set(t.id, t));
          (communityModules || [])
            .filter((m) => m.isPublic !== false)
            .map((m) => moduleToToeicTest(m))
            .forEach((t) => {
              if (!mergedMap.has(t.id)) mergedMap.set(t.id, t);
            });
          const merged = Array.from(mergedMap.values());
          const hasVocab = merged.some(isSystemVocabularyTest);
          setTests(hasVocab ? merged : [...merged, ...DEFAULT_VOCABULARY_TESTS]);
        }
        if (catsData && catsData.length > 0) setCategories(catsData);
      } catch (err) {
        console.warn("Failed to fetch fresh vocabulary tests, keeping cached data:", err);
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

  // 1. Chỉ giữ lại CÁC HỌC PHẦN TỪ VỰNG CHÍNH THỨC TỪ ADMIN (Học phần hệ thống)
  const systemVocabularyTests = useMemo(() => {
    return tests.filter(isSystemVocabularyTest);
  }, [tests]);

  // 2. Trích xuất danh mục chuyên đề từ vựng
  const vocabCategories = useMemo(() => {
    return extractVocabularyCategories(systemVocabularyTests, categories);
  }, [systemVocabularyTests, categories]);

  // 3. Danh sách các Tab chuyên đề từ vựng
  const allCategoryTabs: VocabularyCategoryTab[] = useMemo(() => {
    return [
      { id: "all", name: "Tất cả học phần" },
      ...vocabCategories.map((c) => ({
        id: c.id,
        name: c.name,
      })),
    ];
  }, [vocabCategories]);

  // 4. Lọc học phần theo tab chuyên đề đang chọn VÀ từ khóa tìm kiếm
  const filteredTests = useMemo(() => {
    let list = systemVocabularyTests.filter((t) =>
      matchesVocabularyCategory(t, currentCategory, vocabCategories)
    );

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((t) => {
        const title = (t.title || "").toLowerCase();
        const desc = (t.description || "").toLowerCase();
        const category = (t.category || "").toLowerCase();
        const subtopic = (t.subtopic || "").toLowerCase();
        const hasMatchingWord = Boolean(
          t.questions &&
          t.questions.some(
            (item) =>
              (item.word && item.word.toLowerCase().includes(q)) ||
              (item.meaning && item.meaning.toLowerCase().includes(q)) ||
              (item.question && item.question.toLowerCase().includes(q))
          )
        );

        return (
          title.includes(q) ||
          desc.includes(q) ||
          category.includes(q) ||
          subtopic.includes(q) ||
          hasMatchingWord
        );
      });
    }

    return list;
  }, [systemVocabularyTests, currentCategory, vocabCategories, searchQuery]);

  // 5. Tính toán phân trang
  const totalPages = Math.max(1, Math.ceil(filteredTests.length / PAGE_SIZE));

  const paginatedTests = useMemo(() => {
    const validPage = Math.min(Math.max(1, currentPage), totalPages);
    const start = (validPage - 1) * PAGE_SIZE;
    return filteredTests.slice(start, start + PAGE_SIZE);
  }, [filteredTests, currentPage, totalPages]);

  // 6. Xử lý khi bấm nút "Bắt đầu" trên card học phần
  const handleTestCardClick = useCallback((test: ToeicTest) => {
    setSelectedModalTest(test);
    setIsModalOpen(true);
  }, []);

  // 7. Xử lý khi xác nhận số lượng câu hỏi và chế độ học trong modal
  const handleConfirmCount = useCallback(
    (testId: string, limit: number | null, studyMode: StudyMode) => {
      setIsModalOpen(false);
      const queryParts = [];
      if (limit) queryParts.push(`limit=${limit}`);
      if (studyMode) queryParts.push(`mode=${studyMode}`);
      if (currentCategory && currentCategory !== "all") {
        queryParts.push(`category=${currentCategory}`);
      }

      const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
      router.push(`/exam/${encodeURIComponent(testId)}${queryString}`);
    },
    [router, currentCategory]
  );

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleResetFilter = useCallback(() => {
    setSelectedCategoryOverride("all");
    setSearchQueryState("");
    setCurrentPage(1);
  }, []);

  return {
    tests: systemVocabularyTests,
    filteredTests,
    paginatedTests,
    categories: vocabCategories,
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
    selectedModalTest,
    isModalOpen,
    handleTestCardClick,
    handleConfirmCount,
    handleCloseModal,
    handleResetFilter,
  };
}
