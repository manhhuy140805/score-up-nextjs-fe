"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAllTestsMetadata,
  getLocalCachedTests,
  fetchCommunityFolders,
  fetchCommunityModules,
  cloneStudyModule,
  moduleToToeicTest,
  setToMemoryCache,
  updateSingleLocalTest,
} from "@/services";
import { ToeicTest, StudyMode } from "@/types";
import { UseCommunityTestsReturn, CommunityFolderItem, CommunityTypeFilter, CommunityTypeCounts } from "../types";
import {
  isVocabularyTest,
  isUserPublicTest,
} from "@/features/test-library";

const PAGE_SIZE = 9;

export function useCommunityTests(): UseCommunityTestsReturn {
  const router = useRouter();
  const { user } = useAuth();

  const [tests, setTests] = useState<ToeicTest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cloningTestId, setCloningTestId] = useState<string | null>(null);

  // Type Filter State (Tất cả / Từ vựng / Đề thi)
  const [typeFilter, setTypeFilter] = useState<CommunityTypeFilter>("all");

  // Folders State
  const [folders, setFolders] = useState<CommunityFolderItem[]>([]);
  const [loadingFolders, setLoadingFolders] = useState<boolean>(true);
  const [isFoldersExpanded, setIsFoldersExpanded] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedModalTest, setSelectedModalTest] = useState<ToeicTest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  }, []);

  const handleTypeFilterChange = useCallback((filter: CommunityTypeFilter) => {
    setTypeFilter(filter);
    setCurrentPage(1);
  }, []);

  const toggleFoldersExpanded = useCallback(() => {
    setIsFoldersExpanded((prev) => !prev);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      // Đọc bộ nhớ đệm client trong async flow để đồng bộ hydration và tránh cascading renders
      const cached = getLocalCachedTests();
      if (cached && cached.length > 0 && isMounted) {
        const cachedUserTests = cached.filter((t) => isUserPublicTest(t));
        if (cachedUserTests.length > 0) {
          setTests(cachedUserTests);
          setLoading(false);
        }
      }

      try {
        const [testsData, communityModulesData, foldersData] = await Promise.all([
          fetchAllTestsMetadata(true),
          fetchCommunityModules(),
          fetchCommunityFolders(),
        ]);
        if (!isMounted) return;

        // Chuyển đổi các học phần cộng đồng sang ToeicTest
        const moduleTests = (communityModulesData || []).map((m) => moduleToToeicTest(m));

        // Lọc các đề thi do người dùng tạo từ testsData (nếu có)
        const userPublicTests = (testsData || []).filter((t) => isUserPublicTest(t));

        // Hợp nhất danh sách và loại bỏ trùng lặp id
        const combinedMap = new Map<string, ToeicTest>();
        moduleTests.forEach((t) => combinedMap.set(t.id, t));
        userPublicTests.forEach((t) => combinedMap.set(t.id, t));

        const allCommunityTests = Array.from(combinedMap.values());
        setTests(allCommunityTests);
        if (foldersData) setFolders(foldersData);
      } catch (err) {
        console.warn("Failed to fetch fresh community tests, using cached:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
          setLoadingFolders(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Giữ lại tất cả học phần & đề thi do người dùng chia sẻ công khai (loại bỏ đề chính thức của admin)
  const communityTests = useMemo(() => {
    return tests.filter((t) => isUserPublicTest(t));
  }, [tests]);

  // 2. Lọc thư mục theo từ khóa tìm kiếm
  const filteredFolders = useMemo(() => {
    if (!searchQuery.trim()) return folders;
    const q = searchQuery.toLowerCase().trim();

    return folders.filter((f) => {
      const name = (f.name || "").toLowerCase();
      const desc = (f.description || "").toLowerCase();
      const author = (f.authorName || "").toLowerCase();

      return name.includes(q) || desc.includes(q) || author.includes(q);
    });
  }, [folders, searchQuery]);

  // 3. Đếm số lượng theo loại (Tất cả, Từ vựng, Đề thi)
  const typeCounts = useMemo<CommunityTypeCounts>(() => {
    let vocabulary = 0;
    let exam = 0;
    communityTests.forEach((t) => {
      if (isVocabularyTest(t)) {
        vocabulary++;
      } else {
        exam++;
      }
    });
    return {
      all: communityTests.length,
      vocabulary,
      exam,
    };
  }, [communityTests]);

  // 4. Lọc học phần & đề thi theo loại học phần và từ khóa tìm kiếm
  const filteredTests = useMemo(() => {
    let result = communityTests;

    if (typeFilter === "vocabulary") {
      result = result.filter((t) => isVocabularyTest(t));
    } else if (typeFilter === "exam") {
      result = result.filter((t) => !isVocabularyTest(t));
    }

    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase().trim();

    // Nhận diện số lượng từ vựng nếu người dùng gõ số hoặc cụm từ như "50 từ", "20 câu"
    const parsedNum = parseInt(q.replace(/\D/g, ""), 10);
    const hasVocabKeyword = q.includes("từ") || q.includes("câu") || q.includes("vocab");

    return result.filter((t) => {
      const title = (t.title || "").toLowerCase();
      const author = (t.authorName || "").toLowerCase();
      const subtopic = (t.subtopic || "").toLowerCase();
      const lesson = (t.lesson || t.category || "").toLowerCase();
      const typeLabel = isVocabularyTest(t) ? "từ vựng" : "đề thi";

      const questionCount = (t.questions || []).length;
      const matchesVocabCount =
        !isNaN(parsedNum) &&
        parsedNum > 0 &&
        (hasVocabKeyword ? questionCount >= parsedNum : questionCount === parsedNum);

      return (
        title.includes(q) ||
        author.includes(q) ||
        subtopic.includes(q) ||
        lesson.includes(q) ||
        typeLabel.includes(q) ||
        matchesVocabCount
      );
    });
  }, [communityTests, typeFilter, searchQuery]);

  // 3. Tính toán phân trang
  const totalPages = Math.max(1, Math.ceil(filteredTests.length / PAGE_SIZE));

  const paginatedTests = useMemo(() => {
    const validPage = Math.min(Math.max(1, currentPage), totalPages);
    const start = (validPage - 1) * PAGE_SIZE;
    return filteredTests.slice(start, start + PAGE_SIZE);
  }, [filteredTests, currentPage, totalPages]);

  // 4. Xử lý khi bấm nút "Bắt đầu"
  const handleTestCardClick = useCallback(
    (test: ToeicTest) => {
      setSelectedModalTest(test);
      setIsModalOpen(true);
    },
    [],
  );

  // 5. Xử lý khi xác nhận số lượng câu hỏi trong modal
  const handleConfirmCount = useCallback(
    (testId: string, limit: number | null, studyMode: StudyMode) => {
      setIsModalOpen(false);
      const queryParts = [];
      if (limit) queryParts.push(`limit=${limit}`);
      if (studyMode && studyMode !== "pos") queryParts.push(`mode=${studyMode}`);

      if (selectedModalTest) {
        if (selectedModalTest.folderId) {
          queryParts.push(`folderId=${selectedModalTest.folderId}`);
        }
        const mId = testId.replace("custom_module_test_", "");
        queryParts.push(`moduleId=${mId}`);

        // Lưu vào RAM và local cache để trang /exam/[id] nạp tức thì
        setToMemoryCache(`test_${selectedModalTest.id}`, selectedModalTest);
        updateSingleLocalTest(selectedModalTest);
      }

      const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
      router.push(`/exam/${encodeURIComponent(testId)}${queryString}`);
    },
    [router, selectedModalTest],
  );

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleResetFilter = useCallback(() => {
    setTypeFilter("all");
    setSearchQuery("");
    setCurrentPage(1);
  }, []);

  const handleCloneTest = useCallback(
    async (test: ToeicTest) => {
      if (!user) {
        router.push("/auth/login?redirect=/community-tests");
        return;
      }
      if (!test || cloningTestId) return;

      const targetId = test.moduleSetId || test.id.replace(/^custom_module_test_/, "");
      setCloningTestId(test.id);

      try {
        const cloned = await cloneStudyModule(targetId, {
          title: `${test.title} (Bản sao)`,
        });

        if (cloned && cloned.id) {
          router.push(`/test/${encodeURIComponent(cloned.id)}`);
        }
      } catch (err) {
        console.error("Failed to clone community module from card:", err);
      } finally {
        setCloningTestId(null);
      }
    },
    [user, router, cloningTestId]
  );

  return {
    tests: communityTests,
    filteredTests,
    paginatedTests,
    typeFilter,
    setTypeFilter: handleTypeFilterChange,
    typeCounts,
    folders,
    filteredFolders,
    loadingFolders,
    isFoldersExpanded,
    toggleFoldersExpanded,
    searchQuery,
    setSearchQuery: handleSearchChange,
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
    cloningTestId,
    handleCloneTest,
  };
}
