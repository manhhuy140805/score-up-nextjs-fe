import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Tag, RefreshCw, Zap, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AI_SMART_EXAM_PROMPT, AI_BATCH_VOCAB_PROMPT } from "@/lib/prompts";
import {
  adminService,
  categoryService,
  notificationService,
  testService,
  SendNotificationPayload,
} from "@/services";
import {
  ToeicTest,
  UserStudyModule,
  UserProfile,
  ExamResultHistory,
  Question,
  ReadingArticle,
  ReadingLevel,
  CategoryItem,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES,
  UserRole,
} from "@/types";
import { ConfirmModalProps } from "@/components/ConfirmModal";
import {
  AdminTab,
  AdminStats,
  DeleteModalData,
  ActionMessage,
} from "../types";
import { parseCurrentRawText } from "../utils/examParser";
import { normalizeUserProfile } from "@/services/auth.service";
import { isAdminTest, isVocabularyTest } from "@/features/test-library/utils/filterTests";

export const tabTitles: Record<AdminTab, string> = {
  overview: "Tổng quan & Chỉ số",
  categories: "Quản lý Danh mục",
  tests: "Kho Đề thi Thư viện",
  vocabulary: "Quản lý Từ vựng Hệ thống",
  modules: "Học phần Người dùng",
  users: "Người dùng & Phân quyền",
  results: "Lịch sử & Kết quả Luyện thi",
};

export function useAdminDashboard() {
  const { user, isAdmin, loading: authLoading } = useAuth();

  // Sidebar & Tab States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState<boolean>(true);
  const [actionMessage, setActionMessage] = useState<ActionMessage | null>(null);

  // Data States
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [tests, setTests] = useState<ToeicTest[]>([]);
  const [modules, setModules] = useState<UserStudyModule[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [results, setResults] = useState<ExamResultHistory[]>([]);
  const [serverStats, setServerStats] = useState<AdminStats | null>(null);

  // Search & Filter States
  const [categorySearch, setCategorySearch] = useState("");
  const [testSearch, setTestSearch] = useState("");
  const [testCategoryFilter, setTestCategoryFilter] = useState("all");
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabCategoryFilter, setVocabCategoryFilter] = useState("all");
  const [moduleSearch, setModuleSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [resultSearch, setResultSearch] = useState("");

  // Modal: Category Create/Edit
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDesc, setCategoryDesc] = useState("");
  const [categoryIdCustom, setCategoryIdCustom] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Modal: Category Migration & Delete
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<CategoryItem | null>(null);
  const [isMigratingCategory, setIsMigratingCategory] = useState(false);

  // Modal: Create New Test
  const [isCreateTestOpen, setIsCreateTestOpen] = useState(false);
  const [newTestTitle, setNewTestTitle] = useState("");
  const [newTestDesc, setNewTestDesc] = useState("");
  const [newTestCategory, setNewTestCategory] = useState("Ngữ pháp TOEIC");
  const [newTestType, setNewTestType] = useState<"vocabulary" | "real_exam">("real_exam");
  const [newTestRawText, setNewTestRawText] = useState("");
  const [parsedPreviewQuestions, setParsedPreviewQuestions] = useState<Question[]>([]);
  const [parserError, setParserError] = useState("");
  const [isCreatingTest, setIsCreatingTest] = useState(false);
  const [copiedExamPrompt, setCopiedExamPrompt] = useState(false);

  // Modal: Edit Test Metadata
  const [editingTest, setEditingTest] = useState<ToeicTest | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCategory, setEditCategory] = useState("");

  // Modal: Confirm Delete
  const [deleteModalData, setDeleteModalData] = useState<DeleteModalData | null>(null);

  // Custom Confirm Modal State
  const [confirmModalConfig, setConfirmModalConfig] = useState<ConfirmModalProps | null>(null);

  // Notification Toast Helper
  const showNotification = (
    type: "success" | "error" | "info",
    text: string,
  ) => {
    setActionMessage({ type, text });
    setTimeout(() => {
      setActionMessage(null);
    }, 4500);
  };

  // Load All Admin Data via Backend REST API
  const loadAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const dashboard = await adminService.getDashboard();

      const [
        userList,
        categoryList,
        testList,
        moduleList,
        resultList,
      ] = await Promise.all([
        dashboard.users && dashboard.users.length > 0
          ? Promise.resolve(dashboard.users)
          : adminService.getUsers().catch(() => []),
        dashboard.categories && dashboard.categories.length > 0
          ? Promise.resolve(dashboard.categories)
          : categoryService.fetchCategories().catch(() => []),
        dashboard.tests && dashboard.tests.length > 0
          ? Promise.resolve(dashboard.tests)
          : testService.fetchAllTestsMetadata(true).catch(() => []),
        dashboard.modules && dashboard.modules.length > 0
          ? Promise.resolve(dashboard.modules)
          : adminService.getStudyModules({ limit: 100 }).catch(() => []),
        dashboard.results && dashboard.results.length > 0
          ? Promise.resolve(dashboard.results)
          : adminService.getExamResults(100).catch(() => []),
      ]);

      setCategories(categoryList);
      setTests(testList);
      setModules(moduleList);
      // Role từ BE trả về dạng { id: '1' } — chuẩn hóa về 'admin' | 'teacher' | 'user'
      setUsers(
        (Array.isArray(userList) ? userList : []).map(normalizeUserProfile)
      );
      setResults(resultList);
      setServerStats(dashboard.stats || null);

      if (categoryList.length > 0) {
        setNewTestCategory(categoryList[0].name);
      }
    } catch (err) {
      console.error("Lỗi khi tải dữ liệu quản trị:", err);
      showNotification("error", "Không thể tải dữ liệu quản trị từ Backend");
    } finally {
      setLoading(false);
    }
  }, []);

  // Tải mới riêng danh sách Đề thi & Bộ từ vựng hệ thống
  const refreshTests = useCallback(async () => {
    try {
      const fetchedTests = await testService.fetchAllTestsMetadata(true);
      setTests(fetchedTests);
    } catch (err) {
      console.error("Lỗi khi tải danh sách đề thi:", err);
    }
  }, []);

  // Tải mới riêng danh sách kết quả khảo thí (FE-18)
  const refreshExamResults = useCallback(async (limit = 100) => {
    try {
      const data = await adminService.getExamResults(limit);
      setResults(data);
    } catch (err) {
      console.error("Lỗi khi tải kết quả khảo thí:", err);
    }
  }, []);

  // Tải mới riêng danh sách học phần công khai (FE-18)
  const refreshStudyModules = useCallback(async () => {
    try {
      const data = await adminService.getStudyModules();
      setModules(data);
    } catch (err) {
      console.error("Lỗi khi tải danh sách học phần:", err);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      Promise.resolve().then(() => {
        loadAdminData();
      });
    }
  }, [user, isAdmin, authLoading, loadAdminData]);

  // Handle Copy Prompt
  const handleCopyExamPrompt = () => {
    const promptToCopy =
      newTestType === "vocabulary"
        ? AI_BATCH_VOCAB_PROMPT
        : AI_SMART_EXAM_PROMPT;
    navigator.clipboard.writeText(promptToCopy);
    setCopiedExamPrompt(true);
    showNotification(
      "success",
      newTestType === "vocabulary"
        ? "Đã sao chép Prompt AI cho Từ vựng! Hãy dán vào ChatGPT / Gemini để chuyển đổi danh sách từ vựng."
        : "Đã sao chép Prompt AI cho Đề thi trắc nghiệm! Hãy dán vào ChatGPT / Gemini để chuyển đổi đề thi.",
    );
    setTimeout(() => setCopiedExamPrompt(false), 2500);
  };

  // Handle Parser Preview
  const handleTestParsePreview = () => {
    setParserError("");
    const res = parseCurrentRawText(
      newTestRawText,
      newTestType,
      newTestTitle,
      newTestDesc,
    );

    if (res.suggestedTitle && !newTestTitle.trim()) {
      setNewTestTitle(res.suggestedTitle);
    }
    if (res.suggestedDesc && !newTestDesc.trim()) {
      setNewTestDesc(res.suggestedDesc);
    }
    if (res.error) {
      setParserError(res.error);
    }
    setParsedPreviewQuestions(res.questions);
    return res.questions;
  };

  // CATEGORY OPERATIONS
  const openCreateCategoryModal = () => {
    setEditingCategory(null);
    setCategoryName("");
    setCategoryDesc("");
    setCategoryIdCustom("");
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setCategoryName(cat.name);
    setCategoryDesc(cat.description || "");
    setCategoryIdCustom(cat.id);
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      showNotification("error", "Vui lòng nhập tên danh mục!");
      return;
    }

    setIsSavingCategory(true);
    try {
      if (editingCategory) {
        // Update
        const ok = await categoryService.updateCategory(editingCategory.id, {
          name: categoryName.trim(),
          description: categoryDesc.trim(),
        });
        if (ok) {
          setCategories((prev) =>
            prev.map((c) =>
              c.id === editingCategory.id
                ? { ...c, name: categoryName.trim(), description: categoryDesc.trim() }
                : c
            )
          );
          showNotification(
            "success",
            `Đã cập nhật danh mục "${categoryName}"!`,
          );
          setIsCategoryModalOpen(false);
          await loadAdminData();
        } else {
          showNotification("error", "Không thể cập nhật danh mục!");
        }
      } else {
        // Create
        const created = await categoryService.createCategory({
          name: categoryName.trim(),
          description: categoryDesc.trim(),
          id: categoryIdCustom.trim() || undefined,
        });
        if (created) {
          setCategories((prev) => [...prev, created]);
          showNotification("success", `Đã tạo danh mục mới "${categoryName}"!`);
          setIsCategoryModalOpen(false);
          await loadAdminData();
        } else {
          showNotification("error", "Không thể tạo danh mục!");
        }
      }
    } catch {
      showNotification("error", "Lỗi khi lưu danh mục!");
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleSyncDefaultCategories = () => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Nạp danh mục chuẩn?",
      message:
        "Bạn có muốn đồng bộ 6 danh mục TOEIC mặc định (Word Form, Ngữ pháp, Bị động, Đuôi từ, Từ vựng, Full Test) lên máy chủ Backend không?",
      confirmText: "Đồng bộ ngay",
      cancelText: "Hủy bỏ",
      type: "info",
      icon: <Tag size={24} />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        setLoading(true);
        try {
          const res = await categoryService.syncDefaultCategories();
          showNotification(
            "success",
            `Đã đồng bộ ${res.success} danh mục mặc định lên Backend!`,
          );
          await loadAdminData();
        } catch {
          showNotification("error", "Lỗi khi đồng bộ danh mục!");
        } finally {
          setLoading(false);
        }
      },
    });
  };

  // Request Category Deletion: check if category has linked tests
  const requestDeleteCategory = (cat: CategoryItem) => {
    const affected = tests.filter(
      (t) =>
        (t.category || "").toLowerCase() === cat.name.toLowerCase() ||
        (t.categoryType || "").toLowerCase() === cat.id.toLowerCase()
    );

    if (affected.length === 0) {
      // 0 linked tests -> standard simple delete modal
      setDeleteModalData({
        type: "category",
        id: cat.id,
        title: cat.name,
      });
    } else {
      // Has linked tests -> open DeleteCategoryModal with migration options
      setDeleteCategoryTarget(cat);
    }
  };

  // Handle Category Migration & Deletion
  const handleConfirmCategoryMigration = async (options: {
    mode: "existing" | "new";
    targetCategoryId?: string;
    newCategoryName?: string;
    newCategoryDesc?: string;
  }) => {
    if (!deleteCategoryTarget) return;
    setIsMigratingCategory(true);

    try {
      let destCategory: CategoryItem | null = null;

      if (options.mode === "new") {
        if (!options.newCategoryName?.trim()) {
          showNotification("error", "Vui lòng nhập tên cho danh mục mới!");
          setIsMigratingCategory(false);
          return;
        }

        const created = await categoryService.createCategory({
          name: options.newCategoryName.trim(),
          description: options.newCategoryDesc?.trim() || "",
        });

        if (!created) {
          showNotification("error", "Không thể tạo danh mục mới!");
          setIsMigratingCategory(false);
          return;
        }
        destCategory = created;
      } else {
        destCategory =
          categories.find((c) => c.id === options.targetCategoryId) || null;
        if (!destCategory) {
          showNotification("error", "Danh mục đích không tồn tại!");
          setIsMigratingCategory(false);
          return;
        }
      }

      // Find all affected tests
      const affected = tests.filter(
        (t) =>
          (t.category || "").toLowerCase() ===
            deleteCategoryTarget.name.toLowerCase() ||
          (t.categoryType || "").toLowerCase() ===
            deleteCategoryTarget.id.toLowerCase()
      );

      // Migrate tests in parallel
      if (affected.length > 0) {
        await Promise.all(
          affected.map((t) =>
            adminService.updateTestMetadata(t.id, {
              category: destCategory!.name,
              categoryType: destCategory!.id,
            })
          )
        );
      }

      // Delete old category
      const deleted = await categoryService.deleteCategory(deleteCategoryTarget.id);
      if (deleted) {
        setCategories((prev) => prev.filter((c) => c.id !== deleteCategoryTarget.id));
        showNotification(
          "success",
          `Đã xóa danh mục "${deleteCategoryTarget.name}" và chuyển ${affected.length} bài thi sang "${destCategory.name}"!`
        );
        setDeleteCategoryTarget(null);
        await loadAdminData();
      } else {
        showNotification("error", "Lỗi khi xóa danh mục cũ!");
      }
    } catch (err) {
      console.error("Error migrating and deleting category:", err);
      showNotification("error", "Có lỗi xảy ra trong quá trình xử lý!");
    } finally {
      setIsMigratingCategory(false);
    }
  };

  const deleteCategoryAffectedTestsCount = useMemo(() => {
    if (!deleteCategoryTarget) return 0;
    return tests.filter(
      (t) =>
        (t.category || "").toLowerCase() ===
          deleteCategoryTarget.name.toLowerCase() ||
        (t.categoryType || "").toLowerCase() ===
          deleteCategoryTarget.id.toLowerCase()
    ).length;
  }, [deleteCategoryTarget, tests]);

  const availableCategoriesForMigration = useMemo(() => {
    if (!deleteCategoryTarget) return categories;
    return categories.filter((c) => c.id !== deleteCategoryTarget.id);
  }, [categories, deleteCategoryTarget]);

  // Submit Create New Test
  const handleCreateTestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestTitle.trim()) {
      showNotification("error", "Vui lòng nhập tên bài thi!");
      return;
    }

    let parsedQuestions = parsedPreviewQuestions;
    if (parsedQuestions.length === 0) {
      const res = parseCurrentRawText(
        newTestRawText,
        newTestType,
        newTestTitle,
        newTestDesc,
      );
      parsedQuestions = res.questions;
    }

    if (parsedQuestions.length === 0) {
      showNotification(
        "error",
        newTestType === "vocabulary"
          ? "Bài thi từ vựng cần có ít nhất 1 từ hợp lệ!"
          : "Bài thi cần có ít nhất 1 câu hỏi hợp lệ!",
      );
      return;
    }

    setIsCreatingTest(true);
    try {
      const newTestPayload: Omit<ToeicTest, "id"> = {
        title: newTestTitle.trim(),
        description:
          newTestDesc.trim() ||
          `Bộ đề ${newTestCategory} gồm ${parsedQuestions.length} câu hỏi.`,
        category: newTestCategory,
        categoryType: newTestType === "real_exam" ? "part5-mc" : "vocabulary",
        moduleType: newTestType,
        allowedModes:
          newTestType === "real_exam"
            ? ALL_REAL_EXAM_STUDY_MODES
            : ALL_VOCAB_STUDY_MODES,
        questions: parsedQuestions,
      };

      const created = await adminService.createTest(newTestPayload);
      if (created) {
        showNotification(
          "success",
          `Đã tạo thành công bài thi "${newTestTitle}" (${parsedQuestions.length} câu)!`,
        );
        setIsCreateTestOpen(false);
        setNewTestTitle("");
        setNewTestDesc("");
        setNewTestRawText("");
        setParsedPreviewQuestions([]);
        await refreshTests();
      } else {
        showNotification("error", "Không thể tạo bài thi lên máy chủ!");
      }
    } catch {
      showNotification("error", "Lỗi khi tạo đề thi mới!");
    } finally {
      setIsCreatingTest(false);
    }
  };

  // Sync Default Tests
  const handleSyncDefaultTests = () => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Đồng bộ Đề mẫu?",
      message:
        "Bạn có chắc chắn muốn đồng bộ lại 4 bộ đề mặc định lên máy chủ Backend không?",
      confirmText: "Bắt đầu Đồng bộ",
      cancelText: "Hủy bỏ",
      type: "warning",
      icon: <RefreshCw size={24} />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        setLoading(true);
        try {
          const res = await adminService.syncDefaultTests();
          showNotification(
            "success",
            `Đã đồng bộ thành công ${res.success} đề mặc định lên Backend!`,
          );
          await loadAdminData();
        } catch {
          showNotification("error", "Lỗi khi đồng bộ đề thi mặc định!");
        } finally {
          setLoading(false);
        }
      },
    });
  };

  // Sync All Vocabulary IPA In System
  const handleSyncAllIpa = () => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Cập nhật IPA Toàn bộ?",
      message:
        "Hệ thống sẽ tự động quét toàn bộ Học phần & Đề thi trên hệ thống để tra cứu và cập nhật phiên âm chuẩn quốc tế (IPA) cho các từ vựng chưa có. Bạn có muốn bắt đầu không?",
      confirmText: "Bắt đầu Cập nhật",
      cancelText: "Hủy bỏ",
      type: "info",
      icon: <Zap size={24} />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        setLoading(true);
        showNotification(
          "info",
          "Đang quét và cập nhật phiên âm IPA từ các từ điển quốc tế...",
        );
        try {
          const res = await adminService.syncVocabularyIpa();
          showNotification(
            "success",
            `Đã cập nhật IPA thành công cho ${res.updatedVocabsCount} từ vựng (${res.updatedModules} học phần & ${res.updatedTests} đề thi)!`,
          );
          await loadAdminData();
        } catch {
          showNotification(
            "error",
            "Lỗi khi cập nhật IPA cho toàn bộ từ vựng!",
          );
        } finally {
          setLoading(false);
        }
      },
    });
  };

  // Open Edit Metadata Modal
  const openEditTestModal = (t: ToeicTest) => {
    if (!isAdminTest(t)) {
      showNotification(
        "error",
        "Admin chỉ quản lý đề thi hệ thống, không được tác động đến đề thi của người dùng!",
      );
      return;
    }
    setEditingTest(t);
    setEditTitle(t.title);
    setEditDesc(t.description || "");
    setEditCategory(t.category || "Ngữ pháp TOEIC");
  };

  // Save Edit Metadata
  const handleSaveEditTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTest || !editTitle.trim() || !isAdminTest(editingTest)) return;

    const ok = await adminService.updateTestMetadata(editingTest.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      category: editCategory,
    });

    if (ok) {
      showNotification(
        "success",
        `Đã cập nhật thông tin bài thi "${editTitle}"!`,
      );
      setEditingTest(null);
      await refreshTests();
    } else {
      showNotification("error", "Không thể cập nhật bài thi!");
    }
  };

  // Handle Delete Confirmation
  const executeDelete = async () => {
    if (!deleteModalData) return;
    const { type, id, title } = deleteModalData;
    setDeleteModalData(null);

    if (type === "category") {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      const ok = await categoryService.deleteCategory(id);
      if (ok) {
        showNotification("success", `Đã xóa danh mục "${title}"!`);
        loadAdminData();
      } else {
        showNotification("error", "Không thể xóa danh mục!");
        await loadAdminData();
      }
    } else if (type === "test" || type === "vocabulary") {
      const targetTest = tests.find((t) => t.id === id);
      if (targetTest && !isAdminTest(targetTest)) {
        showNotification(
          "error",
          "Admin chỉ quản lý nội dung hệ thống, không được xóa dữ liệu của người dùng!",
        );
        return;
      }
      const ok = await adminService.deleteTest(id);
      if (ok) {
        showNotification(
          "success",
          `Đã xóa ${type === "vocabulary" ? "bộ từ vựng" : "bài thi"} "${title}"!`,
        );
        await refreshTests();
      } else {
        showNotification(
          "error",
          `Không thể xóa ${type === "vocabulary" ? "bộ từ vựng" : "bài thi"}!`,
        );
      }
    } else if (type === "module") {
      showNotification(
        "error",
        "Admin không được tác động hoặc xóa học phần của người dùng!",
      );
      return;
    }
  };

  // Update Questions in Admin Test (FE-20)
  const handleUpdateTestQuestions = async (testId: string, questions: Question[]) => {
    try {
      const ok = await adminService.updateTestQuestions(testId, questions);
      if (ok) {
        showNotification("success", "Đã cập nhật danh sách câu hỏi đề thi!");
        await refreshTests();
      }
      return ok;
    } catch {
      showNotification("error", "Lỗi khi cập nhật câu hỏi đề thi!");
      return false;
    }
  };

  // Update Reading Passage in Admin Test (FE-20)
  const handleUpdateTestReading = async (
    testId: string,
    reading: ReadingArticle | Record<string, unknown>,
    level?: ReadingLevel
  ) => {
    try {
      const ok = await adminService.updateTestReading(testId, reading, level);
      if (ok) {
        showNotification("success", "Đã cập nhật bài đọc hiểu đề thi!");
        await refreshTests();
      }
      return ok;
    } catch {
      showNotification("error", "Lỗi khi cập nhật bài đọc hiểu!");
      return false;
    }
  };

  // Handle User Role Change
  const handleUpdateUserRole = (targetUser: UserProfile, newRole: UserRole) => {
    if (targetUser.role === newRole) return;

    const roleNameMap: Record<UserRole, string> = {
      admin: "Quản trị viên (Admin)",
      teacher: "Giáo viên (Teacher)",
      user: "Học viên (User)",
    };

    setConfirmModalConfig({
      isOpen: true,
      title: "Thay đổi vai trò tài khoản",
      message: `Chuyển vai trò của tài khoản "${targetUser.displayName}" sang ${roleNameMap[newRole]}?`,
      confirmText: "Xác nhận",
      cancelText: "Hủy bỏ",
      type: newRole === "admin" ? "warning" : "info",
      icon: <User size={24} />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        const ok = await adminService.updateUserRole(targetUser.uid, newRole);
        if (ok) {
          showNotification(
            "success",
            `Đã chuyển vai trò của ${targetUser.displayName} thành ${roleNameMap[newRole]}!`,
          );
          setUsers((prev) =>
            prev.map((u) => (u.uid === targetUser.uid ? { ...u, role: newRole } : u))
          );
          loadAdminData();
        } else {
          showNotification("error", "Không thể cập nhật quyền người dùng!");
        }
      },
    });
  };

  const handleSaveUserRole = async (targetUser: UserProfile, newRole: UserRole): Promise<boolean> => {
    const roleNameMap: Record<UserRole, string> = {
      admin: "Quản trị viên (Admin)",
      teacher: "Giáo viên (Teacher)",
      user: "Học viên (User)",
    };

    const ok = await adminService.updateUserRole(targetUser.uid, newRole);
    if (ok) {
      showNotification(
        "success",
        `Đã phân quyền tài khoản ${targetUser.displayName} thành ${roleNameMap[newRole]}!`,
      );
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, role: newRole } : u))
      );
      loadAdminData();
      return true;
    } else {
      showNotification("error", "Không thể cập nhật quyền người dùng!");
      return false;
    }
  };

  const handleToggleUserRole = (targetUser: UserProfile) => {
    const nextRole: UserRole = targetUser.role === "admin" ? "user" : "admin";
    handleUpdateUserRole(targetUser, nextRole);
  };

  const handleLockUser = async (targetUser: UserProfile, reason: string): Promise<boolean> => {
    const ok = await adminService.lockUser(targetUser.uid, reason);
    if (ok) {
      showNotification(
        "success",
        `Đã khóa tài khoản của ${targetUser.displayName || targetUser.username}!`,
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === targetUser.uid
            ? {
                ...u,
                isLocked: true,
                lockReason: reason,
                lockedAt: new Date().toISOString(),
                lockedBy: user?.uid,
              }
            : u
        )
      );
      loadAdminData();
      return true;
    } else {
      showNotification("error", "Không thể khóa tài khoản người dùng!");
      return false;
    }
  };

  const handleUnlockUser = async (targetUser: UserProfile): Promise<boolean> => {
    const ok = await adminService.unlockUser(targetUser.uid);
    if (ok) {
      showNotification(
        "success",
        `Đã mở khóa tài khoản cho ${targetUser.displayName || targetUser.username}!`,
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === targetUser.uid
            ? {
                ...u,
                isLocked: false,
                lockReason: undefined,
                lockedAt: undefined,
                lockedBy: undefined,
              }
            : u
        )
      );
      loadAdminData();
      return true;
    } else {
      showNotification("error", "Không thể mở khóa tài khoản người dùng!");
      return false;
    }
  };

  const handleSendNotification = async (payload: SendNotificationPayload): Promise<boolean> => {
    const ok = await notificationService.sendNotification({
      ...payload,
      senderId: user?.uid,
      senderName: user?.displayName || "Ban Quản trị ScoreUp",
    });
    if (ok) {
      showNotification(
        "success",
        payload.userId === "all"
          ? "Đã gửi thông báo đến toàn bộ học viên thành công!"
          : `Đã gửi thông báo đến ${payload.targetUserName || "học viên"}!`,
      );
      return true;
    } else {
      showNotification("error", "Không thể gửi thông báo!");
      return false;
    }
  };

  // 1. Phân biệt rõ Đề thi TOEIC (Exam) và Bộ từ vựng hệ thống (Vocabulary)
  const examTests = useMemo(() => {
    return tests.filter((t) => isAdminTest(t) && !isVocabularyTest(t));
  }, [tests]);

  const vocabularyTests = useMemo(() => {
    return tests.filter((t) => isAdminTest(t) && isVocabularyTest(t));
  }, [tests]);

  // Computed Stats (merged with Backend REST API dashboard stats)
  const stats: AdminStats = useMemo(() => {
    const totalCategoriesCount =
      serverStats?.totalCategoriesCount ?? categories.length;
    const totalTestsCount = serverStats?.totalTestsCount ?? examTests.length;
    const totalVocabCount =
      serverStats?.totalVocabCount ?? vocabularyTests.length;
    const totalQuestionsCount =
      serverStats?.totalQuestionsCount ??
      examTests.reduce(
        (acc, t) => acc + (t.questions?.length || t.totalQuestions || 0),
        0
      );
    const totalUsersCount = serverStats?.totalUsersCount ?? users.length;
    const totalModulesCount =
      serverStats?.totalModulesCount ?? modules.length;
    const totalSubmissions = serverStats?.totalSubmissions ?? results.length;

    const avgAccuracy =
      serverStats?.avgAccuracy ??
      (results.length > 0
        ? Math.round(
            results.reduce((acc, r) => acc + (r.accuracyPct || 0), 0) /
              results.length,
          )
        : 0);

    return {
      totalCategoriesCount,
      totalTestsCount,
      totalVocabCount,
      totalQuestionsCount,
      totalUsersCount,
      totalModulesCount,
      totalSubmissions,
      avgAccuracy,
    };
  }, [
    serverStats,
    categories,
    examTests,
    vocabularyTests,
    users,
    results,
    modules,
  ]);

  // Filtered Lists
  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      return (
        c.name.toLowerCase().includes(categorySearch.toLowerCase()) ||
        c.id.toLowerCase().includes(categorySearch.toLowerCase()) ||
        (c.description || "")
          .toLowerCase()
          .includes(categorySearch.toLowerCase())
      );
    });
  }, [categories, categorySearch]);

  // Lọc riêng Đề thi TOEIC thực chiến
  const filteredTests = useMemo(() => {
    return examTests.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(testSearch.toLowerCase()) ||
        (t.category || "").toLowerCase().includes(testSearch.toLowerCase()) ||
        t.id.toLowerCase().includes(testSearch.toLowerCase());
      const matchCat =
        testCategoryFilter === "all" ||
        (t.category || "").toLowerCase() === testCategoryFilter.toLowerCase();
      return matchSearch && matchCat;
    });
  }, [examTests, testSearch, testCategoryFilter]);

  // Lọc riêng Bộ từ vựng hệ thống
  const filteredVocabTests = useMemo(() => {
    return vocabularyTests.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(vocabSearch.toLowerCase()) ||
        (t.category || "").toLowerCase().includes(vocabSearch.toLowerCase()) ||
        t.id.toLowerCase().includes(vocabSearch.toLowerCase());
      const matchCat =
        vocabCategoryFilter === "all" ||
        (t.category || "").toLowerCase() === vocabCategoryFilter.toLowerCase();
      return matchSearch && matchCat;
    });
  }, [vocabularyTests, vocabSearch, vocabCategoryFilter]);

  const openCreateExamModal = () => {
    setNewTestType("real_exam");
    setNewTestTitle("");
    setNewTestDesc("");
    setNewTestRawText("");
    setParsedPreviewQuestions([]);
    setIsCreateTestOpen(true);
  };

  const openCreateVocabModal = () => {
    setNewTestType("vocabulary");
    setNewTestTitle("");
    setNewTestDesc("");
    setNewTestRawText("");
    setParsedPreviewQuestions([]);
    setIsCreateTestOpen(true);
  };

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      return (
        m.title.toLowerCase().includes(moduleSearch.toLowerCase()) ||
        (m.authorName || "")
          .toLowerCase()
          .includes(moduleSearch.toLowerCase()) ||
        (m.userId || "").toLowerCase().includes(moduleSearch.toLowerCase())
      );
    });
  }, [modules, moduleSearch]);

  const filteredUsers = useMemo(() => {
    // BE có thể trả displayName/username = null (user seed, social login)
    const needle = userSearch.toLowerCase();
    return users.filter((u) => {
      return (
        (u.displayName || "").toLowerCase().includes(needle) ||
        (u.username || "").toLowerCase().includes(needle) ||
        (u.email || "").toLowerCase().includes(needle) ||
        (u.uid || "").toLowerCase().includes(needle)
      );
    });
  }, [users, userSearch]);

  const filteredResults = useMemo(() => {
    return results.filter((r) => {
      return (
        r.testTitle.toLowerCase().includes(resultSearch.toLowerCase()) ||
        (r.testId || "").toLowerCase().includes(resultSearch.toLowerCase()) ||
        (r.id || "").toLowerCase().includes(resultSearch.toLowerCase())
      );
    });
  }, [results, resultSearch]);

  return {
    // Auth & Navigation
    user,
    isAdmin,
    authLoading,
    isSidebarOpen,
    setIsSidebarOpen,
    activeTab,
    setActiveTab,
    loading,
    actionMessage,
    setActionMessage,
    showNotification,
    loadAdminData,
    refreshTests,
    refreshExamResults,
    refreshStudyModules,

    // Data lists
    categories,
    tests,
    modules,
    users,
    results,

    // Stats & Filtered data
    stats,
    filteredCategories,
    filteredTests,
    filteredModules,
    filteredUsers,
    filteredResults,

    // Search filters
    categorySearch,
    setCategorySearch,
    testSearch,
    setTestSearch,
    testCategoryFilter,
    setTestCategoryFilter,
    moduleSearch,
    setModuleSearch,
    userSearch,
    setUserSearch,
    resultSearch,
    setResultSearch,

    // Category modal
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    editingCategory,
    categoryName,
    setCategoryName,
    categoryDesc,
    setCategoryDesc,
    categoryIdCustom,
    setCategoryIdCustom,
    isSavingCategory,
    openCreateCategoryModal,
    openEditCategoryModal,
    handleSaveCategorySubmit,
    handleSyncDefaultCategories,

    // Category Migration & Delete
    deleteCategoryTarget,
    setDeleteCategoryTarget,
    isMigratingCategory,
    deleteCategoryAffectedTestsCount,
    availableCategoriesForMigration,
    requestDeleteCategory,
    handleConfirmCategoryMigration,

    // Exam & Vocabulary Separation
    examTests,
    vocabularyTests,
    vocabSearch,
    setVocabSearch,
    vocabCategoryFilter,
    setVocabCategoryFilter,
    filteredVocabTests,
    openCreateExamModal,
    openCreateVocabModal,

    // Create Test modal
    isCreateTestOpen,
    setIsCreateTestOpen,
    newTestTitle,
    setNewTestTitle,
    newTestDesc,
    setNewTestDesc,
    newTestCategory,
    setNewTestCategory,
    newTestType,
    setNewTestType,
    newTestRawText,
    setNewTestRawText,
    parsedPreviewQuestions,
    setParsedPreviewQuestions,
    parserError,
    isCreatingTest,
    copiedExamPrompt,
    handleCopyExamPrompt,
    handleTestParsePreview,
    handleCreateTestSubmit,
    handleSyncDefaultTests,
    handleSyncAllIpa,

    // Edit Test modal
    editingTest,
    setEditingTest,
    editTitle,
    setEditTitle,
    editDesc,
    setEditDesc,
    editCategory,
    setEditCategory,
    openEditTestModal,
    handleSaveEditTest,

    // Delete modal
    deleteModalData,
    setDeleteModalData,
    executeDelete,

    // Test questions & reading updates (FE-20)
    handleUpdateTestQuestions,
    handleUpdateTestReading,

    // Confirm modal & roles
    confirmModalConfig,
    setConfirmModalConfig,
    handleToggleUserRole,
    handleUpdateUserRole,
    handleSaveUserRole,
    handleLockUser,
    handleUnlockUser,
    handleSendNotification,
  };
}
