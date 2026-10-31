import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Trash2, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchTestById,
  updateToeicTestQuestionsInFirestore,
} from "@/lib/storage";
import { ConfirmModalProps } from "@/components/ConfirmModal";
import { getInstantIPA, fetchWordIPA } from "@/lib/ipa";
import { ToeicTest, Question, StudyMode, UserStudyModule } from "@/types";


export function useTestDetail(testId: string) {
  const router = useRouter();
  const { user, isAdmin, loading: authLoading } = useAuth();

  const [testData, setTestData] = useState<ToeicTest | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Custom Confirm/Alert Modal
  const [confirmModalConfig, setConfirmModalConfig] =
    useState<ConfirmModalProps | null>(null);

  // Modal chọn số câu & chế độ
  const [isCountModalOpen, setIsCountModalOpen] = useState(false);

  // Form Sửa câu hỏi
  const [editingQ, setEditingQ] = useState<Question | null>(null);
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [qAnswer, setQAnswer] = useState<number>(0);
  const [qExplanation, setQExplanation] = useState("");
  const [qWord, setQWord] = useState("");
  const [qPos, setQPos] = useState("");
  const [qMeaning, setQMeaning] = useState("");
  const [qExample, setQExample] = useState("");
  const [qExampleVi, setQExampleVi] = useState("");

  // Smart Parser state
  const [isSmartParserOpen, setIsSmartParserOpen] = useState(false);
  const [rawParserText, setRawParserText] = useState("");
  const [parserError, setParserError] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Batch Selection state (Admin)
  const [selectedQIds, setSelectedQIds] = useState<Set<number>>(new Set());

  // Save Module state
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const canManage = isAdmin;

  const handleOpenSaveModal = () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsSaveModalOpen(true);
  };

  const handleSaveSuccess = (savedModule: UserStudyModule) => {
    setIsSaved(true);
    setConfirmModalConfig({
      isOpen: true,
      title: "Lưu học phần thành công! 🎉",
      message: `Đề thi "${savedModule.title}" đã được lưu thành công vào Không gian cá nhân của bạn. Bạn có muốn chuyển đến Không gian cá nhân để ôn tập ngay không?`,
      confirmText: "Đến Không gian cá nhân",
      cancelText: "Ở lại trang này",
      type: "info",
      icon: <CheckCircle2 size={22} className="text-emerald-500" />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: () => {
        setConfirmModalConfig(null);
        router.push(`/my-space?folder=${savedModule.folderId}`);
      },
    });
  };


  // Nạp dữ liệu đề thi
  const loadTest = React.useCallback(async () => {
    setLoading(true);
    const data = await fetchTestById(testId);
    setTestData(data || null);
    setLoading(false);
  }, [testId]);

  useEffect(() => {
    let isSubscribed = true;
    fetchTestById(testId)
      .then((data) => {
        if (isSubscribed) {
          setTestData(data || null);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Error loading test:", err);
        if (isSubscribed) {
          setLoading(false);
        }
      });

    return () => {
      isSubscribed = false;
    };
  }, [testId]);



  // Xóa câu hỏi trong đề thi thư viện (chỉ admin)
  const handleDeleteQuestion = (questionId?: number) => {
    if (!canManage || !testData || !testData.questions) return;

    const targetQ = testData.questions.find((q) => q.id === questionId);
    const qSummary = targetQ
      ? `"${targetQ.question.substring(0, 40)}..."`
      : "câu hỏi này";

    setConfirmModalConfig({
      isOpen: true,
      title: "Xóa câu hỏi khỏi Thư viện?",
      message: `Bạn có chắc chắn muốn xóa ${qSummary} khỏi đề thi không? Hành động này sẽ cập nhật trực tiếp lên hệ thống.`,
      confirmText: "Xóa câu hỏi",
      cancelText: "Hủy",
      type: "danger",
      icon: <Trash2 size={20} color="#D32F2F" />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        const updatedQuestions = (testData.questions || []).filter(
          (q) => q.id !== questionId,
        );
        await updateToeicTestQuestionsInFirestore(testId, updatedQuestions);
        setTestData({ ...testData, questions: updatedQuestions });
        setSelectedQIds((prev) => {
          const next = new Set(prev);
          if (questionId !== undefined) next.delete(questionId);
          return next;
        });
      },
    });
  };

  // Xóa hàng loạt câu hỏi đã chọn (Admin)
  const handleDeleteSelected = () => {
    if (
      !canManage ||
      !testData ||
      !testData.questions ||
      selectedQIds.size === 0
    )
      return;

    setConfirmModalConfig({
      isOpen: true,
      title: `Xóa ${selectedQIds.size} mục đã chọn khỏi đề thi?`,
      message: `Bạn có chắc chắn muốn xóa ${selectedQIds.size} câu hỏi/từ vựng đã chọn khỏi đề thi "${testData.title}" không? Hành động này sẽ cập nhật trực tiếp lên hệ thống.`,
      confirmText: `Xóa ${selectedQIds.size} mục`,
      cancelText: "Hủy",
      type: "danger",
      icon: <Trash2 size={20} color="#D32F2F" />,
      onClose: () => setConfirmModalConfig(null),
      onConfirm: async () => {
        setConfirmModalConfig(null);
        const updatedQuestions = (testData.questions || []).filter(
          (q) => !selectedQIds.has(q.id),
        );
        await updateToeicTestQuestionsInFirestore(testId, updatedQuestions);
        setTestData({ ...testData, questions: updatedQuestions });
        setSelectedQIds(new Set());
      },
    });
  };

  const toggleSelectQ = (id: number) => {
    const next = new Set(selectedQIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedQIds(next);
  };

  const toggleSelectAll = () => {
    if (!testData?.questions) return;
    if (selectedQIds.size === testData.questions.length) {
      setSelectedQIds(new Set());
    } else {
      setSelectedQIds(new Set(testData.questions.map((q) => q.id)));
    }
  };

  // Mở modal sửa câu hỏi
  const openEditQ = (q: Question) => {
    setEditingQ(q);
    setQText(q.question);
    setOptA(q.options[0] || "");
    setOptB(q.options[1] || "");
    setOptC(q.options[2] || "");
    setOptD(q.options[3] || "");
    setQAnswer(q.answer);
    setQExplanation(q.explanation || "");
    setQWord(q.word || "");
    setQPos(q.pos || "");
    setQMeaning(q.meaning || "");
    setQExample(q.example || "");
    setQExampleVi(q.exampleVi || "");
  };

  const openAddQ = () => {
    const nextId = (testData?.questions?.length || 0) + 1;
    const newQ: Question = {
      id: nextId,
      part: 5,
      partName: "Incomplete Sentences",
      question: "",
      options: ["", "", "", ""],
      answer: 0,
      explanation: "",
    };
    setEditingQ(newQ);
    setQText("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setQAnswer(0);
    setQExplanation("");
    setQWord("");
    setQPos("n");
    setQMeaning("");
    setQExample("");
    setQExampleVi("");
  };

  // Lưu câu hỏi sau khi sửa hoặc thêm
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQ || !testData) return;

    const isVocabItem = Boolean(qWord.trim() || qMeaning.trim());
    let autoIpa = undefined;
    if (qWord.trim()) {
      autoIpa =
        (await fetchWordIPA(qWord.trim())) ||
        getInstantIPA(qWord.trim()) ||
        undefined;
    }

    const newOptions = isVocabItem
      ? [
          "A. Noun (Danh từ)",
          "B. Verb (Động từ)",
          "C. Adjective (Tính từ)",
          "D. Adverb (Trạng từ)",
        ]
      : [optA.trim(), optB.trim(), optC.trim(), optD.trim()].filter(Boolean);

    const questionObj: Question = {
      id: editingQ.id,
      part: 5,
      partName: isVocabItem
        ? "Vocabulary / Word Form"
        : "Incomplete Sentences",
      question: isVocabItem ? qWord.trim() : qText.trim(),
      options: newOptions,
      answer: qAnswer,
      explanation: qExplanation.trim(),
      word: qWord.trim() || undefined,
      pos: qPos.trim() || undefined,
      meaning: qMeaning.trim() || undefined,
      example: qExample.trim() || undefined,
      exampleVi: qExampleVi.trim() || undefined,
      ipa: autoIpa || editingQ.ipa,
    };

    const exists = (testData.questions || []).some(
      (q) => q.id === editingQ.id,
    );
    let updatedQuestions: Question[] = [];

    if (exists) {
      updatedQuestions = (testData.questions || []).map((q) =>
        q.id === editingQ.id ? questionObj : q,
      );
    } else {
      updatedQuestions = [...(testData.questions || []), questionObj];
    }

    await updateToeicTestQuestionsInFirestore(testId, updatedQuestions);
    setTestData({ ...testData, questions: updatedQuestions });
    setEditingQ(null);
  };

  // Xử lý Smart Parser trong test-detail
  const handleSmartParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawParserText.trim() || !testData) return;

    const isVocabTest =
      testData.categoryType === "word-form" ||
      testData.moduleType === "vocabulary";
    const newQuestions: Question[] = [];
    const currentMaxId = (testData.questions || []).reduce(
      (max, q) => Math.max(max, q.id),
      0,
    );

    if (isVocabTest) {
      const lines = rawParserText
        .split("\n")
        .filter((l) => l.trim().length > 0);
      lines.forEach((line, idx) => {
        if (
          line.startsWith("[") ||
          line.startsWith("---") ||
          line.startsWith("#") ||
          line.startsWith("*") ||
          /^Tên\s*[:\-]/i.test(line) ||
          /^Mô tả\s*[:\-]/i.test(line)
        ) {
          return;
        }

        const parts = line
          .split(/[,\t|]|(?:\s+[-–—:]\s+)|(?:\s*:\s*)/)
          .map((p) => p.trim())
          .filter(Boolean);
        if (parts.length >= 2) {
          const word = parts[0];
          let pos = "n";
          let meaning = parts[1];
          let example = "";
          let exampleVi = "";

          if (parts.length >= 3) {
            const possiblePos = parts[1]
              .toLowerCase()
              .replace(/[^a-z]/g, "");
            if (
              [
                "n",
                "v",
                "adj",
                "adv",
                "noun",
                "verb",
                "adjective",
                "adverb",
              ].includes(possiblePos)
            ) {
              pos = possiblePos.startsWith("adj")
                ? "adj"
                : possiblePos.startsWith("adv")
                  ? "adv"
                  : possiblePos.startsWith("v")
                    ? "v"
                    : "n";
              meaning = parts[2];
              example = parts[3] || "";
              exampleVi = parts.slice(4).join(" - ");
            } else {
              meaning = parts.slice(1).join(", ");
            }
          }

          const posNameMap: Record<string, string> = {
            n: "Noun (Danh từ)",
            v: "Verb (Động từ)",
            adj: "Adjective (Tính từ)",
            adv: "Adverb (Trạng từ)",
          };
          const posLabel = posNameMap[pos] || "Noun (Danh từ)";
          const answerIdx =
            pos === "v" ? 1 : pos === "adj" ? 2 : pos === "adv" ? 3 : 0;
          const instantIpa = getInstantIPA(word);

          newQuestions.push({
            id: currentMaxId + idx + 1,
            part: 5,
            partName: "Vocabulary / Word Form",
            word,
            pos,
            meaning,
            example: example.trim() || undefined,
            exampleVi: exampleVi.trim() || undefined,
            question: word,
            options: [
              "A. Noun (Danh từ)",
              "B. Verb (Động từ)",
              "C. Adjective (Tính từ)",
              "D. Adverb (Trạng từ)",
            ],
            answer: answerIdx,
            explanation: `Từ "${word}" có nghĩa là "${meaning}". Loại từ: ${posLabel}.${example ? ` Ví dụ: ${example}` : ""}${exampleVi ? ` (Dịch: ${exampleVi})` : ""}`,
            ipa: instantIpa || undefined,
          });
        }
      });
    } else {
      const lines = rawParserText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      let currentQuestion: {
        question: string;
        options: [string, string, string, string];
        answer: number;
        explanation: string;
      } | null = null;

      for (const line of lines) {
        if (
          line.startsWith("---") ||
          line.startsWith("===") ||
          /^Tên\s*[:\-]/i.test(line) ||
          /^Mô tả\s*[:\-]/i.test(line)
        ) {
          continue;
        }

        const qMatch = line.match(/^(?:Câu\s*)?(\d+)[\.\:\-\)]\s*(.+)/i);
        if (qMatch) {
          if (
            currentQuestion &&
            currentQuestion.question &&
            currentQuestion.options[0] &&
            currentQuestion.options[1]
          ) {
            newQuestions.push({
              id: currentMaxId + newQuestions.length + 1,
              part: 5,
              partName: "Incomplete Sentences",
              question: currentQuestion.question,
              options: currentQuestion.options,
              answer: currentQuestion.answer,
              explanation: currentQuestion.explanation,
            });
          }
          currentQuestion = {
            question: qMatch[2].trim(),
            options: ["", "", "", ""],
            answer: 0,
            explanation: "",
          };
          continue;
        }

        const optMatch = line.match(/^([A-D])[\.\:\-\)]\s*(.+)/i);
        if (optMatch && currentQuestion) {
          const letter = optMatch[1].toUpperCase();
          const text = optMatch[2].trim();
          const optIndex = letter.charCodeAt(0) - 65;
          if (optIndex >= 0 && optIndex < 4) {
            currentQuestion.options[optIndex] = `${letter}. ${text}`;
          }
          continue;
        }

        const ansMatch = line.match(
          /^(?:Đáp án|Key|Answer)\s*[:\-]?\s*([A-D])/i,
        );
        if (ansMatch && currentQuestion) {
          currentQuestion.answer =
            ansMatch[1].toUpperCase().charCodeAt(0) - 65;
          continue;
        }

        const expMatch = line.match(
          /^(?:Giải thích|Lời giải|Explanation)\s*[:\-]?\s*(.+)/i,
        );
        if (expMatch && currentQuestion) {
          currentQuestion.explanation = expMatch[1].trim();
          continue;
        }

        if (currentQuestion && !currentQuestion.options[0]) {
          currentQuestion.question += " " + line;
        }
      }

      if (
        currentQuestion &&
        currentQuestion.question &&
        currentQuestion.options[0] &&
        currentQuestion.options[1]
      ) {
        newQuestions.push({
          id: currentMaxId + newQuestions.length + 1,
          part: 5,
          partName: "Incomplete Sentences",
          question: currentQuestion.question,
          options: currentQuestion.options,
          answer: currentQuestion.answer,
          explanation: currentQuestion.explanation,
        });
      }
    }

    if (newQuestions.length === 0) {
      setParserError(
        "⚠️ Không nhận diện được nội dung! Vui lòng kiểm tra lại định dạng hoặc bấm Sao chép Prompt AI.",
      );
      return;
    }

    const updatedQuestions = [
      ...(testData.questions || []),
      ...newQuestions,
    ];
    await updateToeicTestQuestionsInFirestore(testId, updatedQuestions);
    setTestData({ ...testData, questions: updatedQuestions });
    setRawParserText("");
    setParserError("");
    setIsSmartParserOpen(false);
  };

  // Bắt đầu làm bài thi
  const handleConfirmStudy = (
    selectedTestId: string,
    limit: number | null,
    studyMode: StudyMode,
  ) => {
    setIsCountModalOpen(false);
    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);

    const queryString =
      queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${encodeURIComponent(testId)}${queryString}`);
  };

  const handleStartStudyMode = (studyMode: StudyMode, limit: number | null = null) => {
    if (!testData) return;

    if (studyMode === "meaning_mc_bilingual" || (studyMode as string) === "learn") {
      router.push(`/test/${encodeURIComponent(testId)}/learn`);
      return;
    }

    const queryParts = [];
    if (limit) queryParts.push(`limit=${limit}`);
    if (studyMode) queryParts.push(`mode=${studyMode}`);

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    router.push(`/exam/${encodeURIComponent(testId)}${queryString}`);
  };

  const handleOpenStudyModalWithMode = (preselectedMode?: StudyMode) => {
    if (!testData) return;
    if (preselectedMode) {
      setTestData({
        ...testData,
        allowedModes: [preselectedMode],
      });
    }
    setIsCountModalOpen(true);
  };

  return {
    router,
    handleStartStudyMode,
    handleOpenStudyModalWithMode,
    user,
    isAdmin,
    authLoading,
    canManage,
    testData,
    loading,
    confirmModalConfig,
    setConfirmModalConfig,
    isCountModalOpen,
    setIsCountModalOpen,
    editingQ,
    setEditingQ,
    qText,
    setQText,
    optA,
    setOptA,
    optB,
    setOptB,
    optC,
    setOptC,
    optD,
    setOptD,
    qAnswer,
    setQAnswer,
    qExplanation,
    setQExplanation,
    qWord,
    setQWord,
    qPos,
    setQPos,
    qMeaning,
    setQMeaning,
    qExample,
    setQExample,
    qExampleVi,
    setQExampleVi,
    isSmartParserOpen,
    setIsSmartParserOpen,
    rawParserText,
    setRawParserText,
    parserError,
    setParserError,
    copiedPrompt,
    setCopiedPrompt,
    selectedQIds,
    setSelectedQIds,
    toggleSelectQ,
    toggleSelectAll,
    handleDeleteQuestion,
    handleDeleteSelected,
    openEditQ,
    openAddQ,
    handleSaveQuestion,
    handleSmartParse,
    handleConfirmStudy,
    loadTest,
    isSaveModalOpen,
    setIsSaveModalOpen,
    isAuthModalOpen,
    setIsAuthModalOpen,
    isSaved,
    handleOpenSaveModal,
    handleSaveSuccess,
  };
}

