"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { CheckCircle2 } from "lucide-react";
import {
  ToeicTest,
  Question,
  StudyMode,
  UserStudyModule,
  VocabularyItem,
  McQuestionItem,
  CategoryItem,
  ReadingArticle,
  ReadingLevel,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES,
  TestConfig,
  ToeicExamConfig,
} from "@/types";
import {
  fetchStudyModuleById,
  addVocabularyToModule,
  updateVocabularyInModule,
  deleteVocabularyFromModule,
  addMultipleVocabulariesToModule,
  addMcQuestionToModule,
  updateMcQuestionInModule,
  deleteMcQuestionFromModule,
  addParsedQuestionsToModule,
  updateModulePublicStatus,
  updateStudyModuleMetadata,
  saveStudyModuleReadingArticle,
  cloneStudyModule,
} from "@/services/module.service";
import {
  parseBatchVocabText,
  parseRawExamText,
} from "@/features/module-detail/utils/parser";
import {
  getUserBookmarks,
  toggleSaveModule,
  isModuleSaved,
} from "@/services/bookmark.service";
import {
  fetchTestById,
  updateToeicTestQuestionsInFirestore,
  updateToeicTestMetadataInFirestore,
  saveToeicTestReadingArticle,
} from "@/services/exam.service";
import { fetchAllCategoriesFromFirestore } from "@/services/category.service";
import { isVocabularyTest } from "@/features/test-library";
import { fetchWordIPA } from "@/lib/ipa";
import { enrichVocabulariesWithIpa } from "@/services/ipa.service";
import { translateText } from "@/services/translation.service";
import { ConfirmModalProps } from "@/components/ConfirmModal";
import { AI_SMART_EXAM_PROMPT, AI_BATCH_VOCAB_PROMPT } from "@/lib/prompts";
import { extractReadingArticlesMap } from "@/features/reading/types";
import { buildToeicExamUrl } from "../utils/toeicExamHelpers";

export interface UnifiedStudyData {
  id: string;
  source: "module" | "test";
  rawId: string;
  title: string;
  description?: string;
  authorName?: string;
  authorId?: string;
  folderId?: string;
  isPublic: boolean;
  isOwner: boolean;
  canManage: boolean;
  isRealExam: boolean;
  isVocab: boolean;
  totalItems: number;
  vocabs: VocabularyItem[];
  mcQuestions: McQuestionItem[];
  allowedModes: StudyMode[];
  readingArticle?: ReadingArticle | null;
  readingArticles?: Partial<Record<ReadingLevel, ReadingArticle>> | null;
  rawTestData?: ToeicTest | null;
  rawModuleData?: UserStudyModule | null;
}

export function useUnifiedTestDetail(rawParamId: string) {
  const router = useRouter();
  const { user, isAdmin, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<UnifiedStudyData | null>(null);

  // Modals state
  const [confirmModalConfig, setConfirmModalConfig] = useState<ConfirmModalProps | null>(null);
  const [isCountModalOpen, setIsCountModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isCloning, setIsCloning] = useState(false);

  // Management modals
  const [isAddWordOpen, setIsAddWordOpen] = useState(false);
  const [isBatchWordOpen, setIsBatchWordOpen] = useState(false);
  const [isAddMcOpen, setIsAddMcOpen] = useState(false);
  const [isSmartParserOpen, setIsSmartParserOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isReadingModalOpen, setIsReadingModalOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [editingVocab, setEditingVocab] = useState<VocabularyItem | null>(null);
  const [editingMc, setEditingMc] = useState<McQuestionItem | null>(null);

  // Selection state
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());

  // Parser state
  const [rawParserText, setRawParserText] = useState("");
  const [parserError, setParserError] = useState("");
  const [isSmartParsing, setIsSmartParsing] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [parserDefaultPart, setParserDefaultPart] = useState<number>(5);
  const [isUpdatingPublic, setIsUpdatingPublic] = useState(false);

  // Normalize ID
  const cleanModuleId = useMemo(() => {
    return rawParamId.startsWith("custom_module_test_")
      ? rawParamId.replace("custom_module_test_", "")
      : rawParamId;
  }, [rawParamId]);

  const loadSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      loadSeqRef.current += 1;
    };
  }, []);

  // Load Data
  const loadData = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    try {
      // 1. Thử tải từ collection user_modules trước
      const moduleDoc = await fetchStudyModuleById(cleanModuleId);
      if (moduleDoc) {
        const vocabs = moduleDoc.vocabularies || [];
        const mcQuestions = moduleDoc.mcQuestions || [];
        const isReal = moduleDoc.moduleType === "real_exam" || (mcQuestions.length > 0 && vocabs.length === 0);
        const isOwner = Boolean(user && user.uid === moduleDoc.userId);
        // Admin chỉ quản lý đề thi hệ thống, không tác động đến học phần của người dùng
        const canManage = isOwner;

        // Bookmark status
        const bookmarks = await getUserBookmarks();
        setIsSaved(isModuleSaved(moduleDoc.id, bookmarks));

          const byLevel = extractReadingArticlesMap(moduleDoc);
          setData({
            id: moduleDoc.id,
            source: "module",
            rawId: moduleDoc.id,
            title: moduleDoc.title,
            description: moduleDoc.description,
            authorName: moduleDoc.authorName,
            authorId: moduleDoc.userId,
            folderId: moduleDoc.folderId,
            isPublic: moduleDoc.isPublic !== false,
            isOwner,
            canManage,
            isRealExam: isReal,
            isVocab: !isReal,
            totalItems: vocabs.length + mcQuestions.length,
            vocabs,
            mcQuestions,
            allowedModes: moduleDoc.allowedModes || (isReal ? ALL_REAL_EXAM_STUDY_MODES : ALL_VOCAB_STUDY_MODES),
            readingArticle: moduleDoc.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0] || null,
            readingArticles: Object.keys(byLevel).length > 0 ? byLevel : null,
            rawModuleData: moduleDoc,
            rawTestData: null,
          });
        setLoading(false);

        if (!isReal && vocabs.length > 0) {
          void enrichVocabulariesWithIpa(vocabs).then((enrichedVocabs) => {
            if (loadSeqRef.current !== seq || enrichedVocabs === vocabs) return;
            setData((prev) =>
              prev && prev.rawId === moduleDoc.id
                ? { ...prev, vocabs: enrichedVocabs }
                : prev
            );
          });
        }
        return;
      }

      // 2. Thử tải từ collection tests (đề hệ thống hoặc custom test)
      const testDoc = await fetchTestById(rawParamId);
      if (testDoc) {
        const rawQs = testDoc.questions || [];
        const isVocab =
          isVocabularyTest(testDoc) ||
          rawQs.some((q) => Boolean(q.word || q.meaning)) ||
          testDoc.id.includes("wordform") ||
          testDoc.id.includes("suffix-rules") ||
          testDoc.id.includes("special-pos");
        const isReal = !isVocab || testDoc.moduleType === "real_exam";

        const vocabs: VocabularyItem[] = isVocab
          ? rawQs.map((q, idx) => {
              let cleanWord = (q.word || q.question || "").trim();
              let cleanMeaning = (q.meaning || "").trim();
              let cleanPos = q.pos || "n.";

              if (!cleanMeaning && q.options && typeof q.answer === "number" && q.options[q.answer]) {
                cleanMeaning = q.options[q.answer].replace(/^[A-D]\.\s*/, "").trim();
              }

              if ((!cleanPos || cleanPos === "n.") && cleanMeaning) {
                const lowerMeaning = cleanMeaning.toLowerCase();
                if (lowerMeaning.includes("danh từ") || lowerMeaning.includes("noun")) cleanPos = "n.";
                else if (lowerMeaning.includes("động từ") || lowerMeaning.includes("verb")) cleanPos = "v.";
                else if (lowerMeaning.includes("tính từ") || lowerMeaning.includes("adj")) cleanPos = "adj.";
                else if (lowerMeaning.includes("trạng từ") || lowerMeaning.includes("adv")) cleanPos = "adv.";
              }

              let example = q.example || "";
              if (!example && q.explanation) {
                const exMatch = q.explanation.match(/Ví dụ[^:]*:\s*([^.\n]+)/i);
                if (exMatch && exMatch[1]) {
                  example = exMatch[1].trim();
                }
              }

              return {
                id: String(q.id || idx + 1),
                word: cleanWord,
                meaning: cleanMeaning,
                pos: cleanPos,
                ipa: q.ipa || "",
                example,
                exampleVi: q.exampleVi || "",
                distractors: q.distractors || [],
                createdAt: new Date().toISOString(),
              };
            })
          : [];

        const mcQuestions: McQuestionItem[] = (isReal || isVocab)
          ? rawQs
              .filter((q) => q.options && q.options.length > 0)
              .map((q, idx) => {
                const resolvedPart =
                  typeof q.part === "number" && q.part >= 1 && q.part <= 7 ? q.part : 5;
                return {
                  id: String(q.id || idx + 1),
                  question: q.question,
                  options: q.options || [],
                  answer: q.answer,
                  explanation: q.explanation || "",
                  part: resolvedPart,
                  partName: q.partName || `Part ${resolvedPart}`,
                  groupId: q.groupId,
                  passage: q.passage,
                  passageTitle: q.passageTitle,
                  imageUrl: q.imageUrl,
                  audioUrl: q.audioUrl,
                  transcript: q.transcript ?? null,
                  createdAt: new Date().toISOString(),
                };
              })
          : [];

        const isUserTest =
          testDoc.id.startsWith("custom_module_test_") ||
          testDoc.id.startsWith("custom_folder_test_") ||
          Boolean(testDoc.folderId) ||
          Boolean(testDoc.moduleSetId) ||
          testDoc.category === "Từ vựng cá nhân" ||
          Boolean(testDoc.authorId && (testDoc as any).authorRole !== "admin" && (testDoc as any).isAdmin !== true);

        const isOwner = Boolean(user && testDoc.authorId && user.uid === testDoc.authorId);
        // Admin chỉ quản lý đề thi của hệ thống (admin), tuyệt đối không tác động đến đề thi của người dùng
        const canManage = isUserTest ? isOwner : Boolean(isAdmin || isOwner);

        // Bookmark status
        const bookmarks = await getUserBookmarks();
        setIsSaved(isModuleSaved(testDoc.id, bookmarks));

          const byLevel = extractReadingArticlesMap(testDoc);
          setData({
            id: testDoc.id,
            source: "test",
            rawId: testDoc.id,
            title: testDoc.title,
            description: testDoc.description,
            authorName: testDoc.authorName,
            authorId: testDoc.authorId,
            isPublic: true,
            isOwner,
            canManage,
            isRealExam: isReal,
            isVocab,
            totalItems: rawQs.length,
            vocabs,
            mcQuestions,
            allowedModes: testDoc.allowedModes || (isReal ? ALL_REAL_EXAM_STUDY_MODES : ALL_VOCAB_STUDY_MODES),
            readingArticle: testDoc.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0] || null,
            readingArticles: Object.keys(byLevel).length > 0 ? byLevel : null,
            rawTestData: testDoc,
            rawModuleData: null,
          });
        setLoading(false);

        if (isVocab && vocabs.length > 0) {
          void enrichVocabulariesWithIpa(vocabs).then((enrichedVocabs) => {
            if (loadSeqRef.current !== seq || enrichedVocabs === vocabs) return;
            const ipaById = new Map<string, string>();
            enrichedVocabs.forEach((v) => {
              if (v.ipa && v.ipa.trim()) ipaById.set(v.id, v.ipa);
            });
            setData((prev) => {
              if (!prev || prev.rawId !== testDoc.id) return prev;
              return {
                ...prev,
                vocabs: enrichedVocabs,
                rawTestData: prev.rawTestData
                  ? {
                      ...prev.rawTestData,
                      questions: prev.rawTestData.questions.map((q) => {
                        const match = ipaById.get(String(q.id));
                        return match && !q.ipa?.trim() ? { ...q, ipa: match } : q;
                      }),
                    }
                  : prev.rawTestData,
              };
            });
          });
        }
        return;
      }

      setData(null);
    } catch (err) {
      console.error("Error loading unified study item:", err);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [cleanModuleId, rawParamId, user, isAdmin]);

  useEffect(() => {
    void loadData();
    fetchAllCategoriesFromFirestore()
      .then((cats) => setCategories(cats))
      .catch((err) => console.warn("Could not load categories for settings:", err));
  }, [loadData]);

  // STUDY MODAL ACTIONS
  const handleOpenStudyModal = () => {
    setIsCountModalOpen(true);
  };

  const handleOpenStudyModalWithMode = (_initialMode?: StudyMode | "reading" | "learn") => {
    setIsCountModalOpen(true);
  };

  const handleConfirmStudy = (
    _testId: string,
    limit: number | null,
    studyMode: StudyMode,
    toeicConfig?: ToeicExamConfig & { allAvailableParts?: number[] }
  ) => {
    if (!data) return;
    setIsCountModalOpen(false);

    if (toeicConfig) {
      const examTargetId =
        data.source === "module"
          ? `custom_module_test_${data.id}`
          : data.id;
      router.push(
        buildToeicExamUrl(examTargetId, toeicConfig, {
          allAvailableParts: toeicConfig.allAvailableParts,
          folderId: data.folderId,
          moduleId: data.id,
        })
      );
      return;
    }

    if (studyMode === "meaning_mc_bilingual" || (studyMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(data.id)}/learn`);
      return;
    }

    if (studyMode === "test") {
      setIsTestConfigModalOpen(true);
      return;
    }

    const examTargetId =
      data.source === "module"
        ? `custom_module_test_${data.id}`
        : data.id;

    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);
    if (data.folderId) queryParts.push(`folderId=${data.folderId}`);
    queryParts.push(`moduleId=${data.id}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${encodeURIComponent(examTargetId)}${queryString}`);
  };

  const [isTestConfigModalOpen, setIsTestConfigModalOpen] = useState<boolean>(false);

  const handleStartStudyMode = (
    studyMode: StudyMode | "reading" | "learn",
    limit: number | null = null
  ) => {
    if (!data) return;

    if (studyMode === "reading") {
      router.push(`/test/${encodeURIComponent(data.rawId)}/reading`);
      return;
    }

    if (studyMode === "meaning_mc_bilingual" || (studyMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(data.id)}/learn`);
      return;
    }

    if (studyMode === "test") {
      setIsTestConfigModalOpen(true);
      return;
    }

    const examTargetId =
      data.source === "module"
        ? `custom_module_test_${data.id}`
        : data.id;

    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);
    if (data.folderId) queryParts.push(`folderId=${data.folderId}`);
    queryParts.push(`moduleId=${data.id}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${encodeURIComponent(examTargetId)}${queryString}`);
  };

  const handleStartTestMode = (config: TestConfig) => {
    if (!data) return;
    const examTargetId =
      data.source === "module"
        ? `custom_module_test_${data.id}`
        : data.id;

    const queryParts = [
      `mode=test`,
      `mcCount=${config.mcCount}`,
      `essayCount=${config.essayCount}`,
      `ansLang=${config.ansLang}`,
      `shuffle=${config.shuffle}`,
      `moduleId=${data.id}`,
    ];
    if (data.folderId) queryParts.push(`folderId=${data.folderId}`);

    setIsTestConfigModalOpen(false);
    router.push(`/exam/${encodeURIComponent(examTargetId)}?${queryParts.join("&")}`);
  };

  const handleStartToeicConfig = (
    config: ToeicExamConfig,
    allAvailableParts: number[] = []
  ) => {
    if (!data) return;
    const examTargetId =
      data.source === "module"
        ? `custom_module_test_${data.id}`
        : data.id;

    setIsTestConfigModalOpen(false);
    const url = buildToeicExamUrl(examTargetId, config, {
      allAvailableParts,
      folderId: data.folderId,
      moduleId: data.id,
    });
    router.push(url);
  };

  // BOOKMARK & PUBLIC ACTIONS
  const handleToggleBookmark = async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!data) return;
    const nextSaved = await toggleSaveModule(data.id);
    setIsSaved(nextSaved);
  };

  const handleCloneModule = async (folderId?: string) => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!data || isCloning) return;

    setIsCloning(true);
    try {
      const cleanId = data.id.replace(/^custom_module_test_/, "");
      const cloned = await cloneStudyModule(cleanId, {
        folderId,
        title: `${data.title} (Bản sao)`,
      });

      if (cloned && cloned.id) {
        setConfirmModalConfig({
          isOpen: true,
          title: "Sao chép thành công!",
          message: `Đã sao chép "${cloned.title}" về không gian cá nhân của bạn. Bạn có thể tự do học và chỉnh sửa ngay bây giờ.`,
          confirmText: "Đến học phần ngay",
          cancelText: "Ở lại trang này",
          type: "success",
          onConfirm: () => {
            setConfirmModalConfig(null);
            router.push(`/test/${encodeURIComponent(cloned.id)}`);
          },
          onClose: () => setConfirmModalConfig(null),
        });
      }
    } catch (err: any) {
      console.error("Failed to clone module:", err);
      setConfirmModalConfig({
        isOpen: true,
        title: "Không thể sao chép",
        message:
          err?.message ||
          "Đã xảy ra lỗi trong quá trình sao chép học phần. Vui lòng thử lại sau.",
        confirmText: "Đã hiểu",
        type: "danger",
        isAlertOnly: true,
        onClose: () => setConfirmModalConfig(null),
      });
    } finally {
      setIsCloning(false);
    }
  };

  const handleTogglePublicStatus = async () => {
    if (!data || data.source !== "module" || !data.isOwner || isUpdatingPublic) return;
    const nextStatus = !data.isPublic;
    setIsUpdatingPublic(true);
    try {
      const success = await updateModulePublicStatus(data.id, nextStatus);
      if (success) {
        setData((prev) => (prev ? { ...prev, isPublic: nextStatus } : null));
        setConfirmModalConfig({
          isOpen: true,
          title: nextStatus ? "Đã công khai học phần" : "Đã chuyển sang riêng tư",
          message: nextStatus
            ? "Học phần của bạn hiện đã được chia sẻ công khai lên trang Cộng đồng học viên!"
            : "Học phần đã được chuyển về chế độ riêng tư, chỉ bạn có thể nhìn thấy.",
          confirmText: "Đã hiểu",
          type: "success",
          isAlertOnly: true,
          onClose: () => setConfirmModalConfig(null),
        });
      }
    } finally {
      setIsUpdatingPublic(false);
    }
  };

  // SETTINGS MODAL ACTIONS
  const handleSaveSettings = async (payload: {
    title: string;
    description: string;
    isPublic: boolean;
    allowedModes: StudyMode[];
    category?: string;
    folderId?: string;
  }) => {
    if (!data || !data.canManage) return;

    if (data.source === "module") {
      await updateStudyModuleMetadata(data.id, {
        title: payload.title,
        description: payload.description,
        isPublic: payload.isPublic,
        allowedModes: payload.allowedModes,
        folderId: payload.folderId,
      });
    } else if (data.source === "test") {
      await updateToeicTestMetadataInFirestore(data.id, {
        title: payload.title,
        description: payload.description,
        isPublic: payload.isPublic,
        allowedModes: payload.allowedModes,
        category: payload.category,
      });
    }

    setConfirmModalConfig({
      isOpen: true,
      title: "Cập nhật thành công!",
      message: `Đã lưu các thiết lập cho "${payload.title}".`,
      confirmText: "Đã hiểu",
      type: "success",
      isAlertOnly: true,
      onClose: () => setConfirmModalConfig(null),
    });

    await loadData();
  };

  // READING ARTICLE ACTIONS
  const handleSaveReadingArticle = async (
    article: ReadingArticle,
    level?: ReadingLevel
  ): Promise<boolean> => {
    if (!data || !data.canManage) return false;
    const targetLevel: ReadingLevel = level || article.level || "A1-B2";

    try {
      let success = false;
      if (data.source === "module") {
        success = await saveStudyModuleReadingArticle(data.id, article, targetLevel);
      } else if (data.source === "test") {
        success = await saveToeicTestReadingArticle(data.id, article, targetLevel);
      }

      if (success) {
        setConfirmModalConfig({
          isOpen: true,
          title: "Lưu bài đọc thành công!",
          message: "Bài đọc hiểu ngữ cảnh đã được lưu vào học phần.",
          confirmText: "Đã hiểu",
          type: "success",
          isAlertOnly: true,
          onClose: () => setConfirmModalConfig(null),
        });
        await loadData();
        setIsReadingModalOpen(false);
        return true;
      } else {
        setConfirmModalConfig({
          isOpen: true,
          title: "Lưu bài đọc thất bại",
          message: "Đã có lỗi xảy ra khi lưu bài đọc. Vui lòng thử lại sau.",
          confirmText: "Đóng",
          type: "danger",
          isAlertOnly: true,
          onClose: () => setConfirmModalConfig(null),
        });
        return false;
      }
    } catch (err: any) {
      console.error("Error saving reading article:", err);
      setConfirmModalConfig({
        isOpen: true,
        title: "Lỗi hệ thống",
        message: err?.message || "Không thể lưu bài đọc lúc này.",
        confirmText: "Đóng",
        type: "danger",
        isAlertOnly: true,
        onClose: () => setConfirmModalConfig(null),
      });
      return false;
    }
  };

  // VOCABULARY CRUD
  const handleSaveVocab = async (formData: {
    word: string;
    pos: string;
    ipa?: string;
    meaning: string;
    example?: string;
    exampleVi?: string;
    distractors?: string[];
  }) => {
    if (!data || !data.canManage || !formData.word.trim() || !formData.meaning.trim()) return;
    const autoIpa = formData.ipa?.trim() || (await fetchWordIPA(formData.word.trim())) || "";

    let finalExampleVi = formData.exampleVi?.trim() || "";
    if (!finalExampleVi && formData.example?.trim()) {
      try {
        const trans = await translateText(formData.example.trim(), "en", "vi");
        if (trans) {
          finalExampleVi = trans.trim();
        }
      } catch (err) {
        console.warn("Auto-translating example failed:", err);
      }
    }

    if (data.source === "module") {
      if (editingVocab) {
        await updateVocabularyInModule(data.id, editingVocab.id, {
          word: formData.word.trim(),
          pos: formData.pos.trim() || "n.",
          meaning: formData.meaning.trim(),
          example: formData.example?.trim() || "",
          exampleVi: finalExampleVi,
          ipa: autoIpa || editingVocab.ipa || "",
          distractors: formData.distractors || [],
        });
      } else {
        await addVocabularyToModule(data.id, {
          word: formData.word.trim(),
          pos: formData.pos.trim() || "n.",
          meaning: formData.meaning.trim(),
          example: formData.example?.trim() || "",
          exampleVi: finalExampleVi,
          ipa: autoIpa || "",
          distractors: formData.distractors || [],
        });
      }
    } else if (data.source === "test" && data.rawTestData) {
      // Cập nhật vào questions của tests
      const currentQs = [...(data.rawTestData.questions || [])];
      if (editingVocab) {
        const updated = currentQs.map((q) =>
          String(q.id) === editingVocab.id
            ? {
                ...q,
                word: formData.word.trim(),
                question: formData.word.trim(),
                meaning: formData.meaning.trim(),
                pos: formData.pos.trim(),
                ipa: autoIpa || q.ipa || "",
                example: formData.example?.trim() || "",
                exampleVi: finalExampleVi,
                distractors: formData.distractors || [],
              }
            : q
        );
        await updateToeicTestQuestionsInFirestore(data.id, updated);
      } else {
        const nextId = currentQs.length > 0 ? Math.max(...currentQs.map((q) => q.id || 0)) + 1 : 1;
        currentQs.push({
          id: nextId,
          part: 5,
          partName: "Từ vựng / Vocabulary",
          question: formData.word.trim(),
          word: formData.word.trim(),
          meaning: formData.meaning.trim(),
          pos: formData.pos.trim() || "n.",
          ipa: autoIpa || "",
          example: formData.example?.trim() || "",
          exampleVi: finalExampleVi,
          distractors: formData.distractors || [],
          options: ["A. Noun", "B. Verb", "C. Adjective", "D. Adverb"],
          answer: 0,
          explanation: `Từ "${formData.word.trim()}" mang nghĩa "${formData.meaning.trim()}". Loại từ: ${(formData.pos.trim() || "n").toUpperCase()}.${formData.example?.trim() ? ` Ví dụ: ${formData.example.trim()}` : ""}${finalExampleVi ? ` (Dịch: ${finalExampleVi})` : ""}`,
        });
        await updateToeicTestQuestionsInFirestore(data.id, currentQs);
      }
    }

    setEditingVocab(null);
    setIsAddWordOpen(false);
    await loadData();
  };

  const handleDeleteVocab = (vocabId: string) => {
    if (!data || !data.canManage) return;
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa từ vựng?",
      message: "Bạn có chắc chắn muốn xóa từ vựng này khỏi học phần không?",
      confirmText: "Xóa từ",
      cancelText: "Hủy",
      type: "danger",
      icon: "🗑️",
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        if (data.source === "module") {
          await deleteVocabularyFromModule(data.id, vocabId);
        } else if (data.source === "test" && data.rawTestData) {
          const updated = (data.rawTestData.questions || []).filter((q) => String(q.id) !== vocabId);
          await updateToeicTestQuestionsInFirestore(data.id, updated);
        }
        await loadData();
      },
    });
  };

  // MC QUESTION CRUD
  const handleSaveMc = async (formData: {
    question: string;
    options: string[];
    answer: number;
    explanation?: string;
    part?: number;
    partName?: string;
    passageTitle?: string;
    passage?: string;
    imageUrl?: string;
    audioUrl?: string;
  }) => {
    if (!data || !data.canManage || !formData.question.trim()) return;

    const resolvedPart =
      typeof formData.part === "number" && formData.part >= 1 && formData.part <= 7
        ? formData.part
        : editingMc?.part || 5;
    const resolvedPartName = formData.partName?.trim() || `Part ${resolvedPart}`;

    if (data.source === "module") {
      if (editingMc) {
        await updateMcQuestionInModule(data.id, editingMc.id, {
          ...formData,
          part: resolvedPart,
          partName: resolvedPartName,
        });
      } else {
        await addMcQuestionToModule(data.id, {
          ...formData,
          part: resolvedPart,
          partName: resolvedPartName,
        });
      }
    } else if (data.source === "test" && data.rawTestData) {
      const currentQs = [...(data.rawTestData.questions || [])];
      if (editingMc) {
        const updated = currentQs.map((q) =>
          String(q.id) === editingMc.id
            ? {
                ...q,
                part: resolvedPart,
                partName: resolvedPartName,
                question: formData.question,
                options: formData.options,
                answer: formData.answer,
                explanation: formData.explanation || "",
                passageTitle: formData.passageTitle ?? q.passageTitle,
                passage: formData.passage ?? q.passage,
                imageUrl: formData.imageUrl ?? q.imageUrl,
                audioUrl: formData.audioUrl ?? q.audioUrl,
              }
            : q
        );
        await updateToeicTestQuestionsInFirestore(data.id, updated);
      } else {
        const nextId = currentQs.length > 0 ? Math.max(...currentQs.map((q) => q.id || 0)) + 1 : 1;
        currentQs.push({
          id: nextId,
          part: resolvedPart,
          partName: resolvedPartName,
          question: formData.question,
          options: formData.options,
          answer: formData.answer,
          explanation: formData.explanation || "",
          passageTitle: formData.passageTitle,
          passage: formData.passage,
          imageUrl: formData.imageUrl,
          audioUrl: formData.audioUrl,
        });
        await updateToeicTestQuestionsInFirestore(data.id, currentQs);
      }
    }

    setEditingMc(null);
    setIsAddMcOpen(false);
    await loadData();
  };

  const handleDeleteMc = (mcId: string) => {
    if (!data || !data.canManage) return;
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa câu hỏi trắc nghiệm?",
      message: "Bạn có chắc chắn muốn xóa câu hỏi trắc nghiệm này không?",
      confirmText: "Xóa câu hỏi",
      cancelText: "Hủy",
      type: "danger",
      icon: "🗑️",
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        if (data.source === "module") {
          await deleteMcQuestionFromModule(data.id, mcId);
        } else if (data.source === "test" && data.rawTestData) {
          const updated = (data.rawTestData.questions || []).filter((q) => String(q.id) !== mcId);
          await updateToeicTestQuestionsInFirestore(data.id, updated);
        }
        await loadData();
      },
    });
  };

  // BATCH DELETE
  const toggleSelectItem = (id: string) => {
    const next = new Set(selectedItemIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedItemIds(next);
  };

  const toggleSelectAll = () => {
    if (!data) return;
    const allIds = data.isVocab
      ? data.vocabs.map((v) => v.id)
      : data.mcQuestions.map((q) => q.id);

    if (selectedItemIds.size === allIds.length && allIds.length > 0) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(allIds));
    }
  };

  const handleDeleteSelected = () => {
    if (!data || !data.canManage || selectedItemIds.size === 0) return;
    setConfirmModalConfig({
      isOpen: true,
      title: `Xóa ${selectedItemIds.size} mục đã chọn?`,
      message: "Các mục đã chọn sẽ bị xóa vĩnh viễn khỏi học phần này.",
      confirmText: "Xóa tất cả",
      cancelText: "Hủy",
      type: "danger",
      icon: "🗑️",
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        if (data.source === "module") {
          for (const id of Array.from(selectedItemIds)) {
            if (data.isVocab) await deleteVocabularyFromModule(data.id, id);
            else await deleteMcQuestionFromModule(data.id, id);
          }
        } else if (data.source === "test" && data.rawTestData) {
          const updated = (data.rawTestData.questions || []).filter(
            (q) => !selectedItemIds.has(String(q.id))
          );
          await updateToeicTestQuestionsInFirestore(data.id, updated);
        }
        setSelectedItemIds(new Set());
        await loadData();
      },
    });
  };

  // SMART PARSER
  const handleCopyPrompt = () => {
    const promptText = data?.isVocab ? AI_BATCH_VOCAB_PROMPT : AI_SMART_EXAM_PROMPT;
    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleSmartParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawParserText.trim() || !data || !data.canManage || isSmartParsing) return;

    setIsSmartParsing(true);
    try {
      if (data.isVocab) {
        const { items: parsedItems, error } = parseBatchVocabText(rawParserText);
        if (error || parsedItems.length === 0) {
          setParserError(error || "Không nhận diện được từ vựng từ văn bản dán.");
          return;
        }

        const items = await enrichVocabulariesWithIpa(parsedItems);

        if (data.source === "module") {
          await addMultipleVocabulariesToModule(data.id, items);
        } else if (data.source === "test" && data.rawTestData) {
          const currentQs = [...(data.rawTestData.questions || [])];
          const currentMaxId = currentQs.reduce((max, q) => Math.max(max, q.id), 0);
          const posNameMap: Record<string, string> = {
            n: "Noun (Danh từ)",
            v: "Verb (Động từ)",
            adj: "Adjective (Tính từ)",
            adv: "Adverb (Trạng từ)",
          };

          const newQuestions: Question[] = items.map((item, idx) => {
            const pos = item.pos || "n";
            const posLabel = posNameMap[pos] || "Noun (Danh từ)";
            const answerIdx = pos === "v" ? 1 : pos === "adj" ? 2 : pos === "adv" ? 3 : 0;
            return {
              id: currentMaxId + idx + 1,
              part: 5,
              partName: "Từ vựng / Vocabulary",
              word: item.word,
              pos: item.pos,
              meaning: item.meaning,
              example: item.example,
              exampleVi: item.exampleVi,
              distractors: item.distractors || [],
              question: item.word,
              options: [
                "A. Noun (Danh từ)",
                "B. Verb (Động từ)",
                "C. Adjective (Tính từ)",
                "D. Adverb (Trạng từ)",
              ],
              answer: answerIdx,
              explanation: `Từ "${item.word}" có nghĩa là "${item.meaning}". Loại từ: ${posLabel}.${item.example ? ` Ví dụ: ${item.example}` : ""}${item.exampleVi ? ` (Dịch: ${item.exampleVi})` : ""}`,
              ipa: item.ipa || "",
            };
          });
          await updateToeicTestQuestionsInFirestore(data.id, [...currentQs, ...newQuestions]);
        }
      } else {
        const { items, error } = parseRawExamText(rawParserText, parserDefaultPart);
        if (error || items.length === 0) {
          setParserError(error || "Không nhận diện được câu hỏi trắc nghiệm từ văn bản dán.");
          return;
        }

        if (data.source === "module") {
          await addParsedQuestionsToModule(data.id, items);
        } else if (data.source === "test" && data.rawTestData) {
          const currentQs = [...(data.rawTestData.questions || [])];
          const currentMaxId = currentQs.reduce((max, q) => Math.max(max, q.id), 0);

          const newQuestions: Question[] = items.map((item, idx) => {
            const p = item.part && item.part >= 1 && item.part <= 7 ? item.part : parserDefaultPart;
            return {
              id: currentMaxId + idx + 1,
              part: p,
              partName: item.partName || `Part ${p}`,
              question: item.question,
              options: item.options,
              answer: item.answer,
              explanation: item.explanation || "",
            };
          });
          await updateToeicTestQuestionsInFirestore(data.id, [...currentQs, ...newQuestions]);
        }
      }

      setRawParserText("");
      setParserError("");
      setIsSmartParserOpen(false);
      await loadData();
    } finally {
      setIsSmartParsing(false);
    }
  };

  return {
    data,
    loading: loading || authLoading,
    router,
    isOwner: Boolean(data?.isOwner),
    canManage: Boolean(data?.canManage),
    isSaved,
    isCountModalOpen,
    setIsCountModalOpen,
    isTestConfigModalOpen,
    setIsTestConfigModalOpen,
    isSaveModalOpen,
    setIsSaveModalOpen,
    isAuthModalOpen,
    setIsAuthModalOpen,
    confirmModalConfig,
    setConfirmModalConfig,
    isAddWordOpen,
    setIsAddWordOpen,
    isBatchWordOpen,
    setIsBatchWordOpen,
    isAddMcOpen,
    setIsAddMcOpen,
    isSmartParserOpen,
    setIsSmartParserOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isReadingModalOpen,
    setIsReadingModalOpen,
    categories,
    editingVocab,
    setEditingVocab,
    editingMc,
    setEditingMc,
    selectedItemIds,
    setSelectedItemIds,
    rawParserText,
    setRawParserText,
    parserError,
    setParserError,
    isSmartParsing,
    copiedPrompt,
    parserDefaultPart,
    setParserDefaultPart,
    isUpdatingPublic,
    isCloning,
    handleCloneModule,
    loadData,
    handleOpenStudyModal,
    handleOpenStudyModalWithMode,
    handleConfirmStudy,
    handleStartStudyMode,
    handleStartTestMode,
    handleStartToeicConfig,
    handleToggleBookmark,
    handleTogglePublicStatus,
    handleSaveSettings,
    handleSaveReadingArticle,
    handleSaveVocab,
    handleDeleteVocab,
    handleSaveMc,
    handleDeleteMc,
    toggleSelectItem,
    toggleSelectAll,
    handleDeleteSelected,
    handleCopyPrompt,
    handleSmartParse,
  };
}
