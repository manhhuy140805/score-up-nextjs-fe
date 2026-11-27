"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  fetchUserFolders,
  createUserFolder,
  deleteUserFolder,
  fetchUserModules,
  createStudyModule,
  deleteStudyModule,
  addMultipleVocabulariesToModule,
  addParsedQuestionsToModule,
  autoGenerateAndSaveReadingArticle,
  getUserBookmarks,
  toggleSaveFolder,
  toggleSaveModule,
  fetchSavedFolders,
  fetchSavedModules,
  moduleToToeicTest
} from "@/services";
import {
  UserFolder,
  UserStudyModule,
  ToeicTest,
  Question,
  StudyMode,
  UserBookmarks,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES,
  ToeicExamConfig
} from "@/types";
import { buildToeicExamUrl } from "@/features/test-detail/utils/toeicExamHelpers";
import { ConfirmModalProps } from "@/components/ConfirmModal";
import { Trash2 } from "lucide-react";
import { parseRawVocabText, parseRawExamQuestions } from "../utils/parser";
import {
  CreateFolderFormData,
  CreateModuleFormData,
  MySpaceActiveTab,
  MySpaceModuleTypeFilter
} from "../types";

export function useMySpace() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const paramFolderId = searchParams.get("folder");

  // Tab & Filter state
  const [activeTab, setActiveTab] = useState<MySpaceActiveTab>("my-content");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [moduleTypeFilter, setModuleTypeFilter] = useState<MySpaceModuleTypeFilter>("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 9;

  // Personal Content state
  const [folders, setFolders] = useState<UserFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<UserFolder | null>(null);
  const [modules, setModules] = useState<UserStudyModule[]>([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);

  // Saved Content state
  const [savedFolders, setSavedFolders] = useState<Array<UserFolder & { modulesCount: number; questionsCount: number; authorName?: string }>>([]);
  const [savedModules, setSavedModules] = useState<UserStudyModule[]>([]);
  const [loadingSaved, setLoadingSaved] = useState<boolean>(false);
  const [bookmarksState, setBookmarksState] = useState<UserBookmarks>({
    savedFolderIds: [],
    savedModuleIds: [],
    updatedAt: ""
  });

  // Modals state
  const [selectedModalTest, setSelectedModalTest] = useState<ToeicTest | null>(null);
  const [isCountModalOpen, setIsCountModalOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isCreateModuleOpen, setIsCreateModuleOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [confirmModalConfig, setConfirmModalConfig] = useState<ConfirmModalProps | null>(null);

  // Nạp danh sách Thư mục cá nhân
  const loadFolders = useCallback(async () => {
    if (!user) {
      setLoadingFolders(false);
      return;
    }
    setLoadingFolders(true);
    const data = await fetchUserFolders();
    setFolders(data);
    setLoadingFolders(false);

    if (data.length > 0 && paramFolderId) {
      const matchedFolder = data.find((f) => f.id === paramFolderId);
      if (matchedFolder) {
        setSelectedFolder(matchedFolder);
      }
    }
  }, [user, paramFolderId]);

  // Nạp toàn bộ học phần của người dùng
  const loadModules = useCallback(async () => {
    if (!user) {
      setLoadingModules(false);
      return;
    }
    setLoadingModules(true);
    const data = await fetchUserModules();
    setModules(data);
    setLoadingModules(false);
  }, [user]);

  // Reset trang về 1 khi tiêu chí lọc thay đổi (chuẩn React không dùng useEffect)
  const [prevFilterKey, setPrevFilterKey] = useState<string>("");
  const currentFilterKey = `${activeTab}|${searchQuery}|${moduleTypeFilter}|${selectedFolder?.id || ""}`;
  if (prevFilterKey !== currentFilterKey) {
    setPrevFilterKey(currentFilterKey);
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }

  // Khởi tạo nạp dữ liệu khi user xác thực xong
  useEffect(() => {
    if (!authLoading && user) {
      let isMounted = true;
      const init = async () => {
        try {
          const [fData, mData, bData, savedF, savedM] = await Promise.all([
            fetchUserFolders(),
            fetchUserModules(),
            getUserBookmarks(),
            fetchSavedFolders(),
            fetchSavedModules()
          ]);
          if (!isMounted) return;
          setFolders(fData);
          setLoadingFolders(false);
          setModules(mData);
          setLoadingModules(false);
          setBookmarksState(bData);
          setSavedFolders(savedF);
          setSavedModules(savedM);
          setLoadingSaved(false);

          if (fData.length > 0 && paramFolderId) {
            const matched = fData.find((f) => f.id === paramFolderId);
            if (matched) setSelectedFolder(matched);
          }
        } catch (err) {
          console.error("Lỗi khởi tạo Không Gian Cá Nhân:", err);
          if (isMounted) {
            setLoadingFolders(false);
            setLoadingModules(false);
            setLoadingSaved(false);
          }
        }
      };

      init();

      return () => {
        isMounted = false;
      };
    } else if (!authLoading && !user) {
      queueMicrotask(() => {
        setLoadingFolders(false);
        setLoadingModules(false);
        setLoadingSaved(false);
      });
    }
  }, [user, authLoading, paramFolderId]);

  // Nạp lại dữ liệu đã lưu khi người dùng chuyển tab hoặc làm mới
  const loadSavedContent = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const [savedF, savedM] = await Promise.all([
        fetchSavedFolders(),
        fetchSavedModules()
      ]);
      setSavedFolders(savedF);
      setSavedModules(savedM);
    } catch (err) {
      console.error("Lỗi nạp danh sách đã lưu:", err);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  // Reset selectedFolder khi đổi tab
  const handleTabChange = (tab: MySpaceActiveTab) => {
    setActiveTab(tab);
    setSelectedFolder(null);
    setSearchQuery("");
    setModuleTypeFilter("all");
    setCurrentPage(1);
    if (tab === "saved-content") {
      loadSavedContent();
    }
  };

  // Chọn / bỏ chọn thư mục để lọc học phần
  const handleSelectFolder = (folder: UserFolder) => {
    if (selectedFolder?.id === folder.id) {
      setSelectedFolder(null); // click lại lần nữa để bỏ chọn
    } else {
      setSelectedFolder(folder);
    }
  };

  const handleClearSelectedFolder = () => {
    setSelectedFolder(null);
  };

  // Toggle Save Thư mục (Bỏ lưu hoặc Lưu)
  const handleToggleSaveFolder = async (folderId: string) => {
    const isSavedNow = await toggleSaveFolder(folderId);
    setBookmarksState((prev) => ({
      ...prev,
      savedFolderIds: isSavedNow
        ? [...prev.savedFolderIds, folderId]
        : prev.savedFolderIds.filter((id) => id !== folderId)
    }));

    if (!isSavedNow) {
      setSavedFolders((prev) => prev.filter((f) => f.id !== folderId));
      if (selectedFolder?.id === folderId) {
        setSelectedFolder(null);
      }
    }
  };

  // Toggle Save Học phần (Bỏ lưu hoặc Lưu)
  const handleToggleSaveModule = async (moduleId: string) => {
    const isSavedNow = await toggleSaveModule(moduleId);
    setBookmarksState((prev) => ({
      ...prev,
      savedModuleIds: isSavedNow
        ? [...prev.savedModuleIds, moduleId]
        : prev.savedModuleIds.filter((id) => id !== moduleId)
    }));

    if (!isSavedNow) {
      setSavedModules((prev) => prev.filter((m) => m.id !== moduleId));
    }
  };

  // Thao tác Thư mục cá nhân
  const handleCreateFolder = async (data: CreateFolderFormData) => {
    if (!data.name.trim()) return;

    const created = await createUserFolder(
      data.name,
      data.description,
      data.isPublic !== false
    );
    if (created) {
      setIsCreateFolderOpen(false);
      await loadFolders();
      setSelectedFolder(created);
    }
  };

  const handleDeleteFolder = (folderId: string, folderName: string) => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa thư mục?",
      message: `Bạn có chắc chắn muốn xóa thư mục "${folderName}" và toàn bộ học phần bên trong không?`,
      confirmText: "Xóa thư mục",
      cancelText: "Hủy",
      type: "danger",
      icon: <Trash2 size={20} color="#D32F2F" />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        await deleteUserFolder(folderId);
        if (selectedFolder?.id === folderId) {
          setSelectedFolder(null);
        }
        await Promise.all([loadFolders(), loadModules()]);
      }
    });
  };

  // Thao tác Học phần cá nhân
  const handleCreateModule = async (formData: CreateModuleFormData) => {
    if (!formData.title.trim()) return;

    // Nếu chưa chọn folder, lấy folder đầu tiên hoặc tạo folder mặc định
    let targetFolderId = selectedFolder?.id;
    if (!targetFolderId) {
      if (folders.length > 0) {
        targetFolderId = folders[0].id;
      } else {
        const defaultFolder = await createUserFolder("Thư mục của tôi", "Thư mục học tập mặc định");
        if (defaultFolder) {
          targetFolderId = defaultFolder.id;
          await loadFolders();
        }
      }
    }

    if (!targetFolderId) return;

    const allowedModes =
      formData.selectedModes && formData.selectedModes.length > 0
        ? (formData.selectedModes as StudyMode[])
        : formData.moduleType === "real_exam"
          ? ALL_REAL_EXAM_STUDY_MODES
          : ALL_VOCAB_STUDY_MODES;

    const created = await createStudyModule(
      targetFolderId,
      formData.title,
      allowedModes,
      formData.description,
      formData.moduleType,
      formData.isPublic !== false
    );

    if (created) {
      const vocabList =
        formData.parsedVocabList && formData.parsedVocabList.length > 0
          ? formData.parsedVocabList
          : formData.rawText?.trim()
            ? parseRawVocabText(formData.rawText)
            : [];

      if (formData.moduleType === "vocabulary") {
        if (vocabList.length > 0) {
          await addMultipleVocabulariesToModule(created.id, vocabList);
          // Khởi tạo bài đọc hiểu mặc định mức A1-B2 bằng Groq AI
          void autoGenerateAndSaveReadingArticle(
            created.id,
            formData.title,
            vocabList,
            "A1-B2",
            user?.uid
          );
        }
      } else {
        const questionList =
          formData.parsedQuestionList && formData.parsedQuestionList.length > 0
            ? formData.parsedQuestionList
            : formData.rawText?.trim()
              ? parseRawExamQuestions(formData.rawText)
              : [];
        if (questionList.length > 0) {
          await addParsedQuestionsToModule(created.id, questionList);
        }
      }

      setIsCreateModuleOpen(false);
      await loadModules();
      router.push(`/test/${created.id}`);
    }
  };

  const handleDeleteModule = (moduleId: string, moduleTitle: string) => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa học phần?",
      message: `Bạn có chắc chắn muốn xóa học phần "${moduleTitle}" không?`,
      confirmText: "Xóa học phần",
      cancelText: "Hủy",
      type: "danger",
      icon: <Trash2 size={20} color="#D32F2F" />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        await deleteStudyModule(moduleId);
        await loadModules();
      }
    });
  };

  // Mở modal vào học
  const handleOpenStudyModal = (m: UserStudyModule) => {
    const isRealExam =
      m.moduleType === "real_exam" ||
      (m.mcQuestions && m.mcQuestions.length > 0 && (!m.vocabularies || m.vocabularies.length === 0));
    const totalCount = (m.vocabularies?.length || 0) + (m.mcQuestions?.length || 0);

    const mockTest: ToeicTest = isRealExam
      ? moduleToToeicTest(m)
      : {
          id: `custom_module_test_${m.id}`,
          title: m.title,
          description: m.description,
          questions: new Array(totalCount).fill({} as Question),
          categoryType: "vocabulary",
          moduleType: "vocabulary",
          allowedModes:
            m.allowedModes && m.allowedModes.length > 0
              ? m.allowedModes
              : ALL_VOCAB_STUDY_MODES,
        };

    setSelectedModalTest(mockTest);
    setIsCountModalOpen(true);
  };

  const handleConfirmStudy = (
    testId: string,
    limit: number | null,
    studyMode: StudyMode,
    toeicConfig?: ToeicExamConfig & { allAvailableParts?: number[] }
  ) => {
    setIsCountModalOpen(false);
    const mId = testId.replace("custom_module_test_", "");

    if (toeicConfig) {
      router.push(
        buildToeicExamUrl(testId, toeicConfig, {
          allAvailableParts: toeicConfig.allAvailableParts,
          folderId: selectedFolder?.id,
          moduleId: mId,
        })
      );
      return;
    }

    if (studyMode === "meaning_mc_bilingual" || (studyMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(mId)}/learn`);
      return;
    }

    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);
    if (selectedFolder) queryParts.push(`folderId=${selectedFolder.id}`);
    queryParts.push(`moduleId=${mId}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${testId}${queryString}`);
  };

  const openAuthModal = (mode: "login" | "register") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => setIsAuthModalOpen(false);

  const handleTestCardClick = (test: ToeicTest) => {
    setSelectedModalTest(test);
    setIsCountModalOpen(true);
  };

  // --- FILTERING LOGIC ---

  // Danh sách thư mục kèm thống kê số học phần & câu hỏi
  const userFoldersWithStats = useMemo(() => {
    const author = user?.displayName || user?.email?.split("@")[0] || "Cá nhân";
    return folders.map((f) => {
      const folderModules = modules.filter((m) => m.folderId === f.id);
      const questionsCount = folderModules.reduce((sum, m) => {
        return sum + (m.vocabularies?.length || 0) + (m.mcQuestions?.length || 0);
      }, 0);
      return {
        ...f,
        modulesCount: folderModules.length,
        questionsCount,
        authorName: f.authorName || author,
      };
    });
  }, [folders, modules, user]);

  // Danh sách thư mục theo tab hiện tại và từ khóa tìm kiếm
  const currentFolders = activeTab === "my-content" ? userFoldersWithStats : savedFolders;

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentFolders;

    return currentFolders.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.description && f.description.toLowerCase().includes(q))
    );
  }, [currentFolders, searchQuery]);

  // Danh sách học phần theo tab hiện tại, thư mục được chọn, filter loại và từ khóa tìm kiếm
  const currentModules = activeTab === "my-content" ? modules : savedModules;

  // Đếm số lượng học phần theo từng loại dựa trên danh sách hiện tại
  const moduleTypeCounts = useMemo(() => {
    let baseList = currentModules;
    if (selectedFolder) {
      baseList = baseList.filter((m) => m.folderId === selectedFolder.id);
    }
    let vocabulary = 0;
    let real_exam = 0;
    baseList.forEach((m) => {
      const isVocab =
        m.moduleType === "vocabulary" ||
        (m.vocabularies && m.vocabularies.length > 0 && (!m.mcQuestions || m.mcQuestions.length === 0));
      if (isVocab) {
        vocabulary++;
      } else {
        real_exam++;
      }
    });
    return {
      all: baseList.length,
      vocabulary,
      real_exam
    };
  }, [currentModules, selectedFolder]);

  const filteredModules = useMemo(() => {
    let list = currentModules;

    // 1. Lọc theo thư mục được chọn
    if (selectedFolder) {
      list = list.filter((m) => m.folderId === selectedFolder.id);
    }

    // 2. Lọc theo loại học phần
    if (moduleTypeFilter === "vocabulary") {
      list = list.filter(
        (m) =>
          m.moduleType === "vocabulary" ||
          (m.vocabularies && m.vocabularies.length > 0 && (!m.mcQuestions || m.mcQuestions.length === 0))
      );
    } else if (moduleTypeFilter === "real_exam") {
      list = list.filter(
        (m) =>
          m.moduleType === "real_exam" ||
          (m.mcQuestions && m.mcQuestions.length > 0 && (!m.vocabularies || m.vocabularies.length === 0))
      );
    }

    // 3. Lọc theo từ khóa tìm kiếm
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((m) => {
        const matchTitle = m.title.toLowerCase().includes(q);
        const matchDesc = m.description ? m.description.toLowerCase().includes(q) : false;
        const matchVocab = m.vocabularies
          ? m.vocabularies.some(
              (v) =>
                v.word.toLowerCase().includes(q) ||
                v.meaning.toLowerCase().includes(q)
            )
          : false;
        return matchTitle || matchDesc || matchVocab;
      });
    }

    return list;
  }, [currentModules, selectedFolder, moduleTypeFilter, searchQuery]);

  // Phân trang danh sách học phần
  const totalPages = Math.max(1, Math.ceil(filteredModules.length / pageSize));
  const paginatedModules = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredModules.slice(start, start + pageSize);
  }, [filteredModules, currentPage, pageSize]);

  // Chuyển đổi module sang format ToeicTest để tái sử dụng TestGrid / TestCard
  const filteredTests = useMemo(() => {
    return filteredModules.map(moduleToToeicTest);
  }, [filteredModules]);

  const paginatedTests = useMemo(() => {
    return paginatedModules.map(moduleToToeicTest);
  }, [paginatedModules]);

  return {
    user,
    authLoading,
    activeTab,
    handleTabChange,
    searchQuery,
    setSearchQuery,
    moduleTypeFilter,
    setModuleTypeFilter,
    moduleTypeCounts,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize,
    // Dữ liệu cá nhân & đã lưu
    folders,
    savedFolders,
    filteredFolders,
    selectedFolder,
    setSelectedFolder: handleSelectFolder,
    handleSelectFolder,
    handleClearSelectedFolder,
    modules,
    savedModules,
    filteredModules,
    paginatedModules,
    filteredTests,
    paginatedTests,
    handleTestCardClick,
    loadingFolders: activeTab === "my-content" ? loadingFolders : loadingSaved,
    loadingModules: activeTab === "my-content" ? loadingModules : loadingSaved,
    bookmarksState,
    loadSavedContent,
    handleToggleSaveFolder,
    handleToggleSaveModule,
    // Modals & controls
    selectedModalTest,
    isCountModalOpen,
    setIsCountModalOpen,
    isCreateFolderOpen,
    setIsCreateFolderOpen,
    isCreateModuleOpen,
    setIsCreateModuleOpen,
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    confirmModalConfig,
    setConfirmModalConfig,
    // Actions
    handleCreateFolder,
    handleDeleteFolder,
    handleCreateModule,
    handleDeleteModule,
    handleOpenStudyModal,
    handleConfirmStudy
  };
}
