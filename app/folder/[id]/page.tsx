"use client";

import React, { use, useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuestionCountModal from "@/components/QuestionCountModal";
import ConfirmModal, { ConfirmModalProps } from "@/components/ConfirmModal";
import { SearchWithSuggestions } from "@/components/SearchWithSuggestions";
import { useAuth } from "@/context/AuthContext";
import {
  Folder,
  ArrowLeft,
  BookOpen,
  Bookmark,
  Globe,
  Lock,
  BookPlus,
  Loader2,
  AlertTriangle,
  Languages,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  fetchFolderById,
  fetchFolderModules,
  updateFolderPublicStatus,
  updateUserFolder,
  deleteUserFolder,
} from "@/services/folder.service";
import {
  createStudyModule,
  addMultipleVocabulariesToModule,
  addParsedQuestionsToModule,
  autoGenerateAndSaveReadingArticle,
  moduleToToeicTest
} from "@/services/module.service";
import { getUserBookmarks, toggleSaveFolder, isFolderSaved } from "@/services/bookmark.service";
import { CreateModuleModal } from "@/features/my-space/components/CreateModuleModal";
import { CreateFolderModal } from "@/features/my-space/components/CreateFolderModal";
import { CreateModuleFormData, CreateFolderFormData } from "@/features/my-space/types";
import { parseRawVocabText, parseRawExamQuestions } from "@/features/my-space/utils/parser";
import { buildToeicExamUrl } from "@/features/test-detail/utils/toeicExamHelpers";
import { TestGrid } from "@/features/test-library";
import {
  UserFolder,
  UserStudyModule,
  ToeicTest,
  StudyMode,
  ToeicExamConfig,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES
} from "@/types";

function FolderDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const folderId = decodeURIComponent(resolvedParams.id);
  const router = useRouter();
  const { user } = useAuth();

  const [folder, setFolder] = useState<
    (UserFolder & { authorName?: string; modulesCount?: number; questionsCount?: number }) | null
  >(null);
  const [modules, setModules] = useState<UserStudyModule[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Bookmark state
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);

  // Owner action states
  const [isCreateModuleOpen, setIsCreateModuleOpen] = useState<boolean>(false);
  const [isUpdatingPublic, setIsUpdatingPublic] = useState<boolean>(false);
  const [confirmModalConfig, setConfirmModalConfig] = useState<ConfirmModalProps | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 9;

  // QuestionCountModal state
  const [selectedModalTest, setSelectedModalTest] = useState<ToeicTest | null>(null);
  const [isCountModalOpen, setIsCountModalOpen] = useState<boolean>(false);
  const [isEditFolderOpen, setIsEditFolderOpen] = useState<boolean>(false);
  const [isDeletingFolder, setIsDeletingFolder] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      try {
        const [folderData, modulesData, bookmarks] = await Promise.all([
          fetchFolderById(folderId),
          fetchFolderModules(folderId),
          getUserBookmarks()
        ]);

        if (!isMounted) return;
        setFolder(folderData);
        setModules(modulesData);
        setIsBookmarked(isFolderSaved(folderId, bookmarks));
      } catch (err) {
        console.error("Error loading folder detail:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [folderId]);

  // Kiểm tra quyền sở hữu thư mục
  const isOwner = Boolean(
    user && folder && folder.userId && (user.uid === folder.userId || folder.userId === "current_user")
  );

  // Bộ lọc loại học phần (Tất cả / Từ vựng / Đề thi)
  const [typeFilter, setTypeFilter] = useState<"all" | "vocabulary" | "exam">("all");

  const typeCounts = useMemo(() => {
    let vocabulary = 0;
    let exam = 0;
    modules.forEach((m) => {
      const isExam =
        m.moduleType === "real_exam" ||
        (Boolean(m.mcQuestions?.length) && !m.vocabularies?.length);
      if (isExam) exam++;
      else vocabulary++;
    });
    return { all: modules.length, vocabulary, exam };
  }, [modules]);

  // Lọc học phần theo loại và từ khóa tìm kiếm
  const filteredModules = useMemo(() => {
    let list = modules;
    if (typeFilter === "vocabulary") {
      list = list.filter(
        (m) =>
          m.moduleType !== "real_exam" &&
          (Boolean(m.vocabularies?.length) || !m.mcQuestions?.length)
      );
    } else if (typeFilter === "exam") {
      list = list.filter(
        (m) =>
          m.moduleType === "real_exam" ||
          (Boolean(m.mcQuestions?.length) && !m.vocabularies?.length)
      );
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.description && m.description.toLowerCase().includes(q))
    );
  }, [modules, typeFilter, searchQuery]);

  // Reset trang khi đổi từ khóa tìm kiếm
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  if (prevSearchQuery !== searchQuery) {
    setPrevSearchQuery(searchQuery);
    setCurrentPage(1);
  }

  // Chuyển đổi module sang dạng ToeicTest để tái sử dụng TestGrid
  const filteredTests = useMemo(() => {
    return filteredModules.map(moduleToToeicTest);
  }, [filteredModules]);

  const totalPages = Math.ceil(filteredTests.length / pageSize) || 1;
  const paginatedTests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTests.slice(start, start + pageSize);
  }, [filteredTests, currentPage, pageSize]);

  // Tổng số câu hỏi / từ vựng của thư mục
  const totalQuestions = useMemo(() => {
    return modules.reduce((sum, m) => {
      const vCount = m.vocabularies?.length || 0;
      const qCount = m.mcQuestions?.length || 0;
      return sum + vCount + qCount;
    }, 0);
  }, [modules]);

  // Toggle Bookmark
  const handleToggleBookmark = async () => {
    const nextSaved = await toggleSaveFolder(folderId);
    setIsBookmarked(nextSaved);
  };

  // Toggle Public / Private Status cho chủ sở hữu
  const handleTogglePublicStatus = async () => {
    if (!folder || !isOwner || isUpdatingPublic) return;
    const currentStatus = folder.isPublic !== false;
    const nextStatus = !currentStatus;

    setIsUpdatingPublic(true);
    try {
      const success = await updateFolderPublicStatus(folderId, nextStatus);
      if (success) {
        setFolder((prev) => (prev ? { ...prev, isPublic: nextStatus } : null));
        setConfirmModalConfig({
          isOpen: true,
          title: nextStatus ? "Đã công khai thư mục" : "Đã chuyển sang riêng tư",
          message: nextStatus
            ? "Thư mục của bạn đã được chia sẻ công khai lên trang Cộng đồng học viên!"
            : "Thư mục đã chuyển về chế độ riêng tư, chỉ một mình bạn có thể nhìn thấy.",
          confirmText: "Đã hiểu",
          type: "success",
          isAlertOnly: true,
          onClose: () => setConfirmModalConfig(null)
        });
      } else {
        setConfirmModalConfig({
          isOpen: true,
          title: "Thao tác thất bại",
          message: "Không thể cập nhật trạng thái thư mục lúc này. Vui lòng thử lại sau!",
          confirmText: "Đóng",
          type: "danger",
          isAlertOnly: true,
          onClose: () => setConfirmModalConfig(null)
        });
      }
    } catch (err) {
      console.error("Error toggling public status:", err);
    } finally {
      setIsUpdatingPublic(false);
    }
  };

  // Chỉnh sửa thông tin thư mục
  const handleUpdateFolder = async (formData: CreateFolderFormData) => {
    if (!folder) return;
    const success = await updateUserFolder(folderId, {
      name: formData.name,
      description: formData.description,
      isPublic: formData.isPublic,
    });
    if (success) {
      setFolder((prev) =>
        prev
          ? {
              ...prev,
              name: formData.name,
              description: formData.description,
              isPublic: formData.isPublic !== false,
            }
          : null
      );
      setIsEditFolderOpen(false);
    }
  };

  // Xóa thư mục
  const handleDeleteFolder = () => {
    if (!folder || !isOwner) return;
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa thư mục học tập?",
      message: `Bạn có chắc chắn muốn xóa thư mục "${folder.name}" không? Toàn bộ các học phần bên trong cũng sẽ bị gỡ bỏ.`,
      confirmText: "Xóa thư mục",
      cancelText: "Hủy",
      type: "danger",
      icon: <Trash2 size={20} className="text-red-600" />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setIsDeletingFolder(true);
        setConfirmModalConfig(null);
        await deleteUserFolder(folderId);
        router.push("/my-space");
      },
    });
  };

  // Tạo học phần mới cho thư mục này
  const handleCreateModule = async (formData: CreateModuleFormData) => {
    if (!formData.title.trim()) return;

    const allowedModes =
      formData.selectedModes && formData.selectedModes.length > 0
        ? (formData.selectedModes as StudyMode[])
        : formData.moduleType === "real_exam"
          ? ALL_REAL_EXAM_STUDY_MODES
          : ALL_VOCAB_STUDY_MODES;

    const created = await createStudyModule(
      folderId,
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

      // Tải lại danh sách học phần của thư mục
      const updatedModules = await fetchFolderModules(folderId);
      setModules(updatedModules);
      setIsCreateModuleOpen(false);
    }
  };

  // Click vào nút Bắt đầu trên TestCard
  const handleStartTest = (test: ToeicTest) => {
    setSelectedModalTest(test);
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
          folderId,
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
    queryParts.push(`folderId=${folderId}`);
    queryParts.push(`moduleId=${mId}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${testId}${queryString}`);
  };

  if (loading) {
    return (
      <main className="min-h-[75vh] flex flex-col items-center justify-center gap-3 bg-[var(--color-bg-white)] py-20 px-4 text-center">
        <Loader2 size={36} className="animate-spin text-blue-600" />
        <h3 className="text-base font-extrabold text-[var(--color-primary)]">
          Đang tải thư mục học tập...
        </h3>
      </main>
    );
  }

  if (!folder) {
    return (
      <main className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <Folder size={32} />
        </div>
        <h2 className="text-xl font-extrabold text-[var(--color-primary)] mb-2">
          Không tìm thấy thư mục học tập
        </h2>
        <p className="text-sm text-slate-500 mb-6">
          Thư mục này có thể đã bị xóa hoặc không còn tồn tại trên hệ thống.
        </p>
        <Link
          href="/my-space"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs"
        >
          <ArrowLeft size={14} />
          <span>Về Không Gian Cá Nhân</span>
        </Link>
      </main>
    );
  }

  // Nếu thư mục là riêng tư và người xem không phải chủ sở hữu
  if (!isOwner && folder.isPublic === false) {
    return (
      <main className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
          <Lock size={32} />
        </div>
        <h2 className="text-xl font-extrabold text-[var(--color-primary)] mb-2">
          Thư mục đang ở chế độ riêng tư
        </h2>
        <p className="text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
          Tác giả đã chuyển thư mục này sang chế độ riêng tư nên bạn không thể xem nội dung này.
        </p>
        <Link
          href="/community-tests"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs"
        >
          <ArrowLeft size={14} />
          <span>Khám Phá Thư Viện Cộng Đồng</span>
        </Link>
      </main>
    );
  }

  const isFolderPublic = folder.isPublic !== false;

  return (
    <>
      <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
        <section
          id="folder-detail"
          className="py-10 sm:py-14 bg-[var(--color-bg-slate)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            
            {/* Breadcrumb Navigation */}
            <nav aria-label="Đường dẫn trang" className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-500">
              <Link
                href={isOwner ? "/my-space" : "/community-tests"}
                className="inline-flex items-center gap-1.5 hover:text-[var(--color-primary)] transition-colors group"
              >
                <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                <span>{isOwner ? "Không gian cá nhân" : "Thư viện cộng đồng"}</span>
              </Link>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-800 truncate max-w-[200px] sm:max-w-md">
                {folder.name}
              </span>
            </nav>

            {/* Folder Hero Banner - Tinh gọn & Hiện đại */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs mb-8">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                
                {/* Left Info Column */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-blue-50/80 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0 shadow-2xs">
                    <Folder size={24} />
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Folder Title */}
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--color-primary)] tracking-tight leading-snug mb-1.5">
                      {folder.name}
                    </h1>

                    {/* Folder Description */}
                    {folder.description && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl mb-3">
                        {folder.description}
                      </p>
                    )}

                    {/* Meta Info: 1 dòng inline thanh mảnh */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {isOwner ? "Bạn (Chủ sở hữu)" : folder.authorName || "Cộng đồng ScoreUp"}
                      </span>
                      <span>•</span>
                      <span>{modules.length} học phần</span>
                      <span>•</span>
                      <span>{totalQuestions} câu/từ</span>
                      {folder.createdAt && (
                        <>
                          <span>•</span>
                          <span className="text-slate-400">
                            {new Date(folder.createdAt).toLocaleDateString("vi-VN")}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0 sm:self-start">
                  {isOwner ? (
                    <>
                      {/* Nút Chỉnh sửa trạng thái Public */}
                      <button
                        type="button"
                        onClick={handleTogglePublicStatus}
                        disabled={isUpdatingPublic}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
                          isFolderPublic
                            ? "bg-emerald-50/80 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                        }`}
                        title={
                          isFolderPublic
                            ? "Đang chia sẻ công khai. Bấm để chuyển sang chế độ riêng tư."
                            : "Đang riêng tư. Bấm để công khai lên cộng đồng."
                        }
                      >
                        {isUpdatingPublic ? (
                          <Loader2 size={14} className="animate-spin text-slate-500" />
                        ) : isFolderPublic ? (
                          <Globe size={14} className="text-emerald-600" />
                        ) : (
                          <Lock size={14} className="text-slate-500" />
                        )}
                        <span>{isFolderPublic ? "Công Khai" : "Riêng Tư"}</span>
                      </button>

                      {/* Nút Sửa Thư Mục */}
                      <button
                        type="button"
                        onClick={() => setIsEditFolderOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-all cursor-pointer active:scale-95 shadow-2xs"
                        title="Chỉnh sửa tên và mô tả thư mục"
                      >
                        <Pencil size={14} className="text-slate-500" />
                        <span>Sửa</span>
                      </button>

                      {/* Nút Xóa Thư Mục */}
                      <button
                        type="button"
                        onClick={handleDeleteFolder}
                        disabled={isDeletingFolder}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 text-xs sm:text-sm font-semibold transition-all cursor-pointer active:scale-95 shadow-2xs disabled:opacity-50"
                        title="Xóa thư mục này"
                      >
                        <Trash2 size={14} className="text-rose-600" />
                        <span>Xóa</span>
                      </button>

                      {/* Nút Thêm Học Phần */}
                      <button
                        type="button"
                        onClick={() => setIsCreateModuleOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-95"
                      >
                        <BookPlus size={15} />
                        <span>Thêm Học Phần</span>
                      </button>
                    </>
                  ) : (
                    /* Nút Bookmark cho người dùng khác */
                    <button
                      type="button"
                      onClick={handleToggleBookmark}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer active:scale-95 ${
                        isBookmarked
                          ? "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                      }`}
                    >
                      <Bookmark
                        size={15}
                        className={isBookmarked ? "text-amber-600 fill-amber-500" : "text-slate-400"}
                      />
                      <span>{isBookmarked ? "Đã Lưu Thư Mục" : "Lưu Thư Mục"}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Thanh Toolbar tích hợp: Bộ lọc phân loại & Ô tìm kiếm trên 1 hàng */}
            {modules.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200/80">
                {/* Bộ lọc phân loại: Tất cả | Từ vựng | Đề thi */}
                <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("all");
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      typeFilter === "all"
                        ? "bg-white text-[var(--color-primary)] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tất cả ({typeCounts.all})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("vocabulary");
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      typeFilter === "vocabulary"
                        ? "bg-white text-emerald-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Languages size={12} className={typeFilter === "vocabulary" ? "text-emerald-600" : "text-slate-400"} />
                    <span>Từ vựng ({typeCounts.vocabulary})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("exam");
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      typeFilter === "exam"
                        ? "bg-white text-blue-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <BookOpen size={12} className={typeFilter === "exam" ? "text-blue-600" : "text-slate-400"} />
                    <span>Đề thi ({typeCounts.exam})</span>
                  </button>
                </div>

                {/* Ô tìm kiếm học phần */}
                <div className="w-full sm:w-64 sm:max-w-xs">
                  <SearchWithSuggestions
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    placeholder="Tìm học phần..."
                    showPills={false}
                    dataSources={modules.map((m) => m.title)}
                  />
                </div>
              </div>
            )}

            {/* Danh Sách Học Phần - Tái sử dụng TestGrid */}
            <TestGrid
              tests={paginatedTests}
              loading={loading}
              variant="community"
              emptyTitle={
                searchQuery
                  ? `Không tìm thấy học phần phù hợp với "${searchQuery}"`
                  : isOwner
                  ? "Thư mục của bạn chưa có học phần nào"
                  : "Thư mục này chưa có học phần nào"
              }
              emptyMessage={
                searchQuery
                  ? "Thử tìm kiếm với từ khóa khác như tên học phần hoặc nội dung câu hỏi."
                  : isOwner
                  ? "Hãy bấm nút 'Thêm Học Phần' ở phía trên để bắt đầu thêm nội dung học tập!"
                  : "Chưa có học phần nào được thêm vào thư mục này."
              }
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredTests.length}
              pageSize={pageSize}
              itemLabel="học phần"
              onPageChange={setCurrentPage}
              onStartClick={handleStartTest}
            />

          </div>
        </section>
      </main>

      {/* Modal Chỉnh Sửa Thư Mục */}
      {isEditFolderOpen && folder && (
        <CreateFolderModal
          isOpen={isEditFolderOpen}
          onClose={() => setIsEditFolderOpen(false)}
          onSubmit={handleUpdateFolder}
          initialData={folder}
          mode="edit"
        />
      )}

      {/* Modal Tạo Học Phần Mới */}
      <CreateModuleModal
        isOpen={isCreateModuleOpen}
        onClose={() => setIsCreateModuleOpen(false)}
        onSubmit={handleCreateModule}
        onShowAlert={(title, message) => {
          setConfirmModalConfig({
            isOpen: true,
            title,
            message,
            confirmText: "Đã hiểu",
            type: "warning",
            icon: <AlertTriangle size={20} color="#D97706" />,
            isAlertOnly: true,
            onClose: () => setConfirmModalConfig(null)
          });
        }}
      />

      {/* Modal Chọn Số Câu & Chế Độ Luyện Thi */}
      <QuestionCountModal
        test={selectedModalTest}
        isOpen={isCountModalOpen}
        onClose={() => setIsCountModalOpen(false)}
        onConfirm={handleConfirmStudy}
      />

      {/* Modal Thông Báo / Xác Nhận */}
      {confirmModalConfig && <ConfirmModal {...confirmModalConfig} />}
    </>
  );
}

export default function FolderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <>
      <Navbar />
      <Suspense
        fallback={
          <div className="min-h-[75vh] flex flex-col items-center justify-center gap-3">
            <Loader2 size={36} className="animate-spin text-[var(--color-primary)]" />
            <p className="text-sm font-bold text-slate-600">Đang tải thư mục...</p>
          </div>
        }
      >
        <FolderDetailContent params={params} />
      </Suspense>
      <Footer />
    </>
  );
}
