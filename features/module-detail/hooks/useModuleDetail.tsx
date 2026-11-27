"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  fetchStudyModuleById,
  updateModulePublicStatus,
  addVocabularyToModule,
  addMultipleVocabulariesToModule,
  updateVocabularyInModule,
  deleteVocabularyFromModule,
  deleteMultipleVocabulariesFromModule,
  addMcQuestionToModule,
  addParsedQuestionsToModule,
  updateMcQuestionInModule,
  deleteMcQuestionFromModule,
  deleteMultipleMcQuestionsFromModule,
  getUserBookmarks,
  toggleSaveModule,
  isModuleSaved
} from "@/services";
import {
  UserStudyModule,
  VocabularyItem,
  McQuestionItem,
  ToeicTest,
  Question,
  StudyMode,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES
} from "@/types";
import { ConfirmModalProps } from "@/components/ConfirmModal";
import { fetchWordIPA } from "@/lib/ipa";
import { getIpaBatch, cleanWordForLookup } from "@/services/ipa.service";
import { translateText } from "@/services/translation.service";
import { AI_SMART_EXAM_PROMPT, AI_BATCH_VOCAB_PROMPT } from "@/lib/prompts";
import { parseRawExamText, parseBatchVocabText } from "../utils/parser";
import { ParsedExamItem, VocabFormData, McFormData } from "../types";

export function useModuleDetail(moduleId: string) {
  const router = useRouter();
  const { user, isAdmin } = useAuth();

  const [studyModule, setStudyModule] = useState<UserStudyModule | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals state
  const [selectedModalTest, setSelectedModalTest] = useState<ToeicTest | null>(null);
  const [isCountModalOpen, setIsCountModalOpen] = useState(false);
  const [isAddWordOpen, setIsAddWordOpen] = useState(false);
  const [isBatchWordOpen, setIsBatchWordOpen] = useState(false);
  const [isMcParserOpen, setIsMcParserOpen] = useState(false);
  const [confirmModalConfig, setConfirmModalConfig] = useState<ConfirmModalProps | null>(null);

  // Editing items
  const [editingVocab, setEditingVocab] = useState<VocabularyItem | null>(null);
  const [editingMc, setEditingMc] = useState<McQuestionItem | null>(null);

  // Batch Selection
  const [selectedVocabIds, setSelectedVocabIds] = useState<Set<string>>(new Set());
  const [selectedMcIds, setSelectedMcIds] = useState<Set<string>>(new Set());

  // Parser text states
  const [batchText, setBatchText] = useState("");
  const [batchError, setBatchError] = useState("");
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false);
  const [rawExamText, setRawExamText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<ParsedExamItem[]>([]);
  const [parserError, setParserError] = useState("");
  const [copiedExamPrompt, setCopiedExamPrompt] = useState(false);
  const [copiedVocabPrompt, setCopiedVocabPrompt] = useState(false);

  // Trạng thái Public & Bookmark
  const [isUpdatingPublic, setIsUpdatingPublic] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    getUserBookmarks().then((bm) => {
      setIsBookmarked(isModuleSaved(moduleId, bm));
    });
  }, [moduleId]);

  const handleToggleBookmark = async () => {
    const nextSaved = await toggleSaveModule(moduleId);
    setIsBookmarked(nextSaved);
  };

  const loadModuleData = useCallback(async () => {
    const data = await fetchStudyModuleById(moduleId);
    setStudyModule(data);
    setLoading(false);
  }, [moduleId]);

  useEffect(() => {
    let isMounted = true;
    fetchStudyModuleById(moduleId).then((data) => {
      if (isMounted) {
        setStudyModule(data);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [moduleId]);

  const isOwner = Boolean(user && studyModule && user.uid === studyModule.userId);
  const canManage = isOwner;

  const handleTogglePublicStatus = async () => {
    if (!studyModule || !isOwner || isUpdatingPublic) return;
    const currentStatus = studyModule.isPublic !== false;
    const nextStatus = !currentStatus;

    setIsUpdatingPublic(true);
    try {
      const success = await updateModulePublicStatus(moduleId, nextStatus);
      if (success) {
        setStudyModule((prev) => (prev ? { ...prev, isPublic: nextStatus } : null));
        setConfirmModalConfig({
          isOpen: true,
          title: nextStatus ? "Đã công khai học phần" : "Đã chuyển sang riêng tư",
          message: nextStatus
            ? "Học phần của bạn hiện đã được chia sẻ công khai lên trang Cộng đồng học viên!"
            : "Học phần đã được chuyển về chế độ riêng tư, chỉ bạn có thể nhìn thấy.",
          confirmText: "Đã hiểu",
          type: "success",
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

  // Copy prompts
  const handleCopyExamPrompt = () => {
    navigator.clipboard.writeText(AI_SMART_EXAM_PROMPT);
    setCopiedExamPrompt(true);
    setTimeout(() => setCopiedExamPrompt(false), 2500);
  };

  const handleCopyVocabPrompt = () => {
    navigator.clipboard.writeText(AI_BATCH_VOCAB_PROMPT);
    setCopiedVocabPrompt(true);
    setTimeout(() => setCopiedVocabPrompt(false), 2500);
  };

  // Vocab Handlers
  const handleSaveVocab = async (formData: VocabFormData) => {
    if (!formData.word.trim() || !formData.meaning.trim()) return;

    const autoIpa = (await fetchWordIPA(formData.word.trim())) || "";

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

    if (editingVocab) {
      await updateVocabularyInModule(moduleId, editingVocab.id, {
        word: formData.word.trim(),
        pos: formData.pos.trim() || "n.",
        meaning: formData.meaning.trim(),
        example: formData.example?.trim() || "",
        exampleVi: finalExampleVi,
        ipa: autoIpa || editingVocab.ipa || "",
        distractors: formData.distractors || []
      });
    } else {
      await addVocabularyToModule(moduleId, {
        word: formData.word.trim(),
        pos: formData.pos.trim() || "n.",
        meaning: formData.meaning.trim(),
        example: formData.example?.trim() || "",
        exampleVi: finalExampleVi,
        ipa: autoIpa || "",
        distractors: formData.distractors || []
      });
    }

    setEditingVocab(null);
    setIsAddWordOpen(false);
    await loadModuleData();
  };

  const openAddVocab = () => {
    setEditingVocab(null);
    setIsAddWordOpen(true);
  };

  const openEditVocab = (v: VocabularyItem) => {
    setEditingVocab(v);
    setIsAddWordOpen(true);
  };

  const handleDeleteVocab = (vocabId: string, vocabWord?: string) => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa từ vựng?",
      message: `Bạn có chắc chắn muốn xóa từ vựng "${vocabWord || "này"}" khỏi học phần không?`,
      confirmText: "Xóa từ",
      cancelText: "Hủy",
      type: "danger",
      icon: "🗑️",
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        await deleteVocabularyFromModule(moduleId, vocabId);
        await loadModuleData();
      }
    });
  };

  // MC Handlers
  const handleSaveMc = async (formData: McFormData) => {
    if (!editingMc || !formData.question.trim() || !formData.optA.trim() || !formData.optB.trim()) return;

    const options = [
      `A. ${formData.optA.replace(/^A\.\s*/i, "")}`,
      `B. ${formData.optB.replace(/^B\.\s*/i, "")}`,
      `C. ${formData.optC.replace(/^C\.\s*/i, "") || "N/A"}`,
      `D. ${formData.optD.replace(/^D\.\s*/i, "") || "N/A"}`
    ];

    const resolvedPart =
      typeof formData.part === "number" && formData.part >= 1 && formData.part <= 7
        ? formData.part
        : editingMc.part || 5;
    const resolvedPartName = formData.partName?.trim() || `Part ${resolvedPart}`;

    if (editingMc.id === "new") {
      await addMcQuestionToModule(moduleId, {
        question: formData.question.trim(),
        options,
        answer: formData.answer,
        explanation: formData.explanation?.trim() || "",
        part: resolvedPart,
        partName: resolvedPartName,
        passageTitle: formData.passageTitle,
        passage: formData.passage,
        imageUrl: formData.imageUrl,
        audioUrl: formData.audioUrl,
      });
    } else {
      await updateMcQuestionInModule(moduleId, editingMc.id, {
        question: formData.question.trim(),
        options,
        answer: formData.answer,
        explanation: formData.explanation?.trim() || "",
        part: resolvedPart,
        partName: resolvedPartName,
        passageTitle: formData.passageTitle,
        passage: formData.passage,
        imageUrl: formData.imageUrl,
        audioUrl: formData.audioUrl,
      });
    }

    setEditingMc(null);
    await loadModuleData();
  };

  const openAddMc = () => {
    setEditingMc({
      id: "new",
      question: "",
      options: ["", "", "", ""],
      answer: 0,
      explanation: "",
      createdAt: new Date().toISOString()
    });
  };

  const openEditMc = (q: McQuestionItem) => {
    setEditingMc(q);
  };

  const handleDeleteMc = (mcId: string) => {
    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa câu hỏi trắc nghiệm?",
      message: "Bạn có chắc chắn muốn xóa câu hỏi trắc nghiệm này khỏi học phần không?",
      confirmText: "Xóa câu hỏi",
      cancelText: "Hủy",
      type: "danger",
      icon: "🗑️",
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        await deleteMcQuestionFromModule(moduleId, mcId);
        await loadModuleData();
      }
    });
  };

  // Selection Handlers
  const toggleSelectVocab = (id: string) => {
    const next = new Set(selectedVocabIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedVocabIds(next);
  };

  const toggleSelectMc = (id: string) => {
    const next = new Set(selectedMcIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedMcIds(next);
  };

  const toggleSelectAll = (allVocabs: VocabularyItem[], allMcs: McQuestionItem[]) => {
    const isAll = (allVocabs.length > 0 ? selectedVocabIds.size === allVocabs.length : true) &&
                  (allMcs.length > 0 ? selectedMcIds.size === allMcs.length : true) &&
                  (allVocabs.length + allMcs.length > 0);

    if (isAll) {
      setSelectedVocabIds(new Set());
      setSelectedMcIds(new Set());
    } else {
      setSelectedVocabIds(new Set(allVocabs.map((v) => v.id)));
      setSelectedMcIds(new Set(allMcs.map((q) => q.id)));
    }
  };

  const clearSelection = () => {
    setSelectedVocabIds(new Set());
    setSelectedMcIds(new Set());
  };

  const handleDeleteSelected = () => {
    const totalSelected = selectedVocabIds.size + selectedMcIds.size;
    if (totalSelected === 0) return;

    setConfirmModalConfig({
      isOpen: true,
      title: `Xóa ${totalSelected} mục đã chọn?`,
      message: `Bạn có chắc chắn muốn xóa ${totalSelected} mục khỏi học phần "${studyModule?.title}" không? Hành động này sẽ cập nhật trực tiếp lên hệ thống.`,
      confirmText: `Xóa ${totalSelected} mục`,
      cancelText: "Hủy",
      type: "danger",
      icon: "🗑️",
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        if (selectedVocabIds.size > 0) {
          await deleteMultipleVocabulariesFromModule(moduleId, Array.from(selectedVocabIds));
        }
        if (selectedMcIds.size > 0) {
          await deleteMultipleMcQuestionsFromModule(moduleId, Array.from(selectedMcIds));
        }
        setSelectedVocabIds(new Set());
        setSelectedMcIds(new Set());
        await loadModuleData();
      }
    });
  };

  // Parser Handlers
  const handleExamTextChange = (raw: string) => {
    setRawExamText(raw);
    const { items, error } = parseRawExamText(raw);
    setParsedPreview(items);
    setParserError(error);
  };

  const handleSaveParsedExam = async () => {
    if (!studyModule || parsedPreview.length === 0) return;
    const success = await addParsedQuestionsToModule(studyModule.id, parsedPreview);
    if (success) {
      setRawExamText("");
      setParsedPreview([]);
      setIsMcParserOpen(false);
      await loadModuleData();
    }
  };

  const handleBatchVocabSubmit = async (text: string) => {
    if (!text.trim() || isBatchSubmitting) return;
    const { items, error } = parseBatchVocabText(text);
    if (error || items.length === 0) {
      setBatchError(error || "Không nhận diện được từ vựng.");
      return;
    }

    setIsBatchSubmitting(true);
    try {
      // Tự động tra cứu IPA hàng loạt cho các từ vựng chưa có
      const wordsToFetch = items.filter((it) => !it.ipa).map((it) => it.word);
      if (wordsToFetch.length > 0) {
        try {
          const ipaMap = await getIpaBatch(wordsToFetch);
          items.forEach((it) => {
            if (!it.ipa) {
              const clean = cleanWordForLookup(it.word);
              if (ipaMap[clean]) {
                it.ipa = ipaMap[clean] || undefined;
              }
            }
          });
        } catch (err) {
          console.warn("Auto-fetching batch IPA failed, continuing save:", err);
        }
      }

      await addMultipleVocabulariesToModule(moduleId, items);
      setBatchText("");
      setBatchError("");
      setIsBatchWordOpen(false);
      await loadModuleData();
    } catch {
      setBatchError("Đã xảy ra lỗi khi lưu từ vựng vào học phần.");
    } finally {
      setIsBatchSubmitting(false);
    }
  };

  // Study Modal Handlers
  const handleOpenStudyModal = () => {
    if (!studyModule) return;
    const isRealExam = studyModule.moduleType === "real_exam" || (studyModule.mcQuestions && studyModule.mcQuestions.length > 0 && (!studyModule.vocabularies || studyModule.vocabularies.length === 0));
    const totalCount = (studyModule.vocabularies?.length || 0) + (studyModule.mcQuestions?.length || 0);

    const mockTest: ToeicTest = {
      id: `custom_module_test_${studyModule.id}`,
      title: studyModule.title,
      description: studyModule.description,
      questions: new Array(totalCount).fill({} as unknown as Question),
      categoryType: isRealExam ? "part5-mc" : "vocabulary",
      moduleType: isRealExam ? "real_exam" : "vocabulary",
      allowedModes:
        studyModule.allowedModes && studyModule.allowedModes.length > 0
          ? studyModule.allowedModes
          : isRealExam
            ? ALL_REAL_EXAM_STUDY_MODES
            : ALL_VOCAB_STUDY_MODES,
    };

    setSelectedModalTest(mockTest);
    setIsCountModalOpen(true);
  };

  const handleConfirmStudy = (testId: string, limit: number | null, studyMode: StudyMode) => {
    setIsCountModalOpen(false);
    if (studyMode === "meaning_mc_bilingual" || (studyMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(moduleId)}/learn`);
      return;
    }
    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);
    if (studyModule?.folderId) queryParts.push(`folderId=${studyModule.folderId}`);
    queryParts.push(`moduleId=${moduleId}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${testId}${queryString}`);
  };

  const handleStartStudyMode = (studyMode: StudyMode, limit: number | null = null) => {
    if (!studyModule) return;

    if (studyMode === "meaning_mc_bilingual" || (studyMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(studyModule.id)}/learn`);
      return;
    }

    const testId = `custom_module_test_${studyModule.id}`;
    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);
    if (studyModule.folderId) queryParts.push(`folderId=${studyModule.folderId}`);
    queryParts.push(`moduleId=${studyModule.id}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${testId}${queryString}`);
  };

  const handleOpenStudyModalWithMode = (preselectedMode?: StudyMode) => {
    if (!studyModule) return;
    const isReal =
      studyModule.moduleType === "real_exam" ||
      (studyModule.mcQuestions && studyModule.mcQuestions.length > 0 && (!studyModule.vocabularies || studyModule.vocabularies.length === 0));
    const count = (studyModule.vocabularies?.length || 0) + (studyModule.mcQuestions?.length || 0);

    const mockTest: ToeicTest = {
      id: `custom_module_test_${studyModule.id}`,
      title: studyModule.title,
      description: studyModule.description,
      questions: new Array(count).fill({} as unknown as Question),
      categoryType: isReal ? "part5-mc" : "vocabulary",
      moduleType: isReal ? "real_exam" : "vocabulary",
      allowedModes: preselectedMode
        ? [preselectedMode]
        : studyModule.allowedModes && studyModule.allowedModes.length > 0
          ? studyModule.allowedModes
          : isReal
            ? ALL_REAL_EXAM_STUDY_MODES
            : ALL_VOCAB_STUDY_MODES,
    };

    setSelectedModalTest(mockTest);
    setIsCountModalOpen(true);
  };

  const vocabs = studyModule?.vocabularies || [];
  const mcQuestions = studyModule?.mcQuestions || [];
  const totalItems = vocabs.length + mcQuestions.length;
  const isRealExam =
    studyModule?.moduleType === "real_exam" ||
    (mcQuestions.length > 0 && vocabs.length === 0);

  return {
    studyModule,
    loading,
    canManage,
    isAdmin,
    vocabs,
    mcQuestions,
    totalItems,
    isRealExam,
    // Modals
    selectedModalTest,
    isCountModalOpen,
    setIsCountModalOpen,
    isAddWordOpen,
    setIsAddWordOpen,
    isBatchWordOpen,
    setIsBatchWordOpen,
    isMcParserOpen,
    setIsMcParserOpen,
    confirmModalConfig,
    setConfirmModalConfig,
    // Edit items
    editingVocab,
    editingMc,
    setEditingMc,
    // Selection
    selectedVocabIds,
    selectedMcIds,
    toggleSelectVocab,
    toggleSelectMc,
    toggleSelectAll,
    clearSelection,
    handleDeleteSelected,
    // Vocab actions
    handleSaveVocab,
    openAddVocab,
    openEditVocab,
    handleDeleteVocab,
    // MC actions
    handleSaveMc,
    openAddMc,
    openEditMc,
    handleDeleteMc,
    // Parser
    batchText,
    setBatchText,
    batchError,
    setBatchError,
    isBatchSubmitting,
    rawExamText,
    parsedPreview,
    parserError,
    handleExamTextChange,
    handleSaveParsedExam,
    handleBatchVocabSubmit,
    // Prompts
    copiedExamPrompt,
    copiedVocabPrompt,
    handleCopyExamPrompt,
    handleCopyVocabPrompt,
    // Study
    handleOpenStudyModal,
    handleConfirmStudy,
    handleStartStudyMode,
    handleOpenStudyModalWithMode,
    // Public & Bookmark
    isUpdatingPublic,
    handleTogglePublicStatus,
    isBookmarked,
    handleToggleBookmark,
    isOwner: Boolean(user && studyModule && user.uid === studyModule.userId)
  };
}
