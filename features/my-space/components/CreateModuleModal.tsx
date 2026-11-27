"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  X,
  Check,
  Copy,
  Globe,
  Lock,
  Download,
  Upload,
  Trash2,
  Plus,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Search,
  ChevronDown,
  ChevronUp,
  Wand2,
  BookOpen,
  CheckSquare,
  Sparkles
} from "lucide-react";
import ConfirmModal, { ConfirmModalProps } from "@/components/ConfirmModal";
import { AI_SMART_EXAM_PROMPT, AI_BATCH_VOCAB_PROMPT } from "@/lib/prompts";
import { ALL_VOCAB_STUDY_MODES, ALL_REAL_EXAM_STUDY_MODES } from "@/types";
import { TOEIC_PART_META } from "@/features/test-detail/utils/toeicExamHelpers";
import { ModuleType, CreateModuleFormData, ParsedVocabItem, ParsedExamQuestion } from "../types";
import { parseRawVocabText, parseRawExamQuestions } from "../utils/parser";
import {
  parseVocabExcelFile,
  downloadVocabExcelTemplate,
  parseExamExcelFile,
  downloadExamExcelTemplate,
  ParsedExamExcelItem
} from "../utils/excelParser";
import { getInstantIPA } from "../../../lib/ipa";
import { generateHybridDistractors } from "@/features/exam/services/hybridDistractorService";

interface CreateModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateModuleFormData) => void;
  onShowAlert: (title: string, message: string) => void;
}

interface EditableVocabItem {
  id: string;
  word: string;
  pos: string;
  meaning: string;
  example: string;
  exampleVi?: string;
  ipa?: string;
  distractors?: string[];
}

interface EditableExamItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  answer: number; // 0 (A), 1 (B), 2 (C), 3 (D)
  explanation?: string;
  part: number;
}

export function CreateModuleModal({
  isOpen,
  onClose,
  onSubmit,
  onShowAlert
}: CreateModuleModalProps) {
  useBodyScrollLock(isOpen);

  // Modal expand state (Rộng rãi hơn để dễ dàng chỉnh sửa bảng từ vựng)
  const [isExpanded, setIsExpanded] = useState(false);

  // Form states
  const [moduleType, setModuleType] = useState<ModuleType>("vocabulary");
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDesc, setModuleDesc] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  // 3 Content Ingestion Methods: "manual" | "smart_ai" | "excel"
  const [contentMethod, setContentMethod] = useState<"manual" | "smart_ai" | "excel">("manual");

  // Mode 1 (Vocab): Manual rows state (Có thể chỉnh sửa)
  const [manualRows, setManualRows] = useState<EditableVocabItem[]>([
    { id: "row_1", word: "", pos: "n", meaning: "", example: "" },
    { id: "row_2", word: "", pos: "n", meaning: "", example: "" }
  ]);
  const [selectedManualIds, setSelectedManualIds] = useState<Set<string>>(new Set());
  const [manualSearchQuery, setManualSearchQuery] = useState("");

  // Mode 1 (Exam): Manual rows state (Soạn câu hỏi trắc nghiệm trực tiếp)
  const [defaultExamPart, setDefaultExamPart] = useState<number>(5);
  const [manualExamRows, setManualExamRows] = useState<EditableExamItem[]>([
    { id: "exam_row_1", question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: 5 }
  ]);
  const [selectedManualExamIds, setSelectedManualExamIds] = useState<Set<string>>(new Set());
  const [manualExamSearchQuery, setManualExamSearchQuery] = useState("");

  // Mode 2: AI smart text state
  const [moduleRawText, setModuleRawText] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Mode 3: Excel upload state (Nạp dữ liệu vào Master List)
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelParsedVocab, setExcelParsedVocab] = useState<ParsedVocabItem[]>([]);
  const [excelParsedExam, setExcelParsedExam] = useState<ParsedExamExcelItem[]>([]);
  const [excelLoading, setExcelLoading] = useState(false);
  const [excelError, setExcelError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleResetExcel = () => {
    setExcelFile(null);
    setExcelParsedVocab([]);
    setExcelParsedExam([]);
    setExcelError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Confirm modal state
  const [confirmConfig, setConfirmConfig] = useState<ConfirmModalProps | null>(null);

  // Distractors expandable rows & loading state
  const [expandedDistractorRowIds, setExpandedDistractorRowIds] = useState<Set<string>>(new Set());
  const [generatingDistractorRowIds, setGeneratingDistractorRowIds] = useState<Set<string>>(new Set());

  // Kiểm tra danh sách thẻ chính có đang trống hay không (chỉ chứa các ô trắng khởi tạo)
  const isMasterVocabEmpty = useMemo(() => {
    return !manualRows.some((r) => r.word.trim() || r.meaning.trim() || (r.example && r.example.trim()));
  }, [manualRows]);

  const isMasterExamEmpty = useMemo(() => {
    return !manualExamRows.some(
      (q) => q.question.trim() || q.options.some((opt) => opt.trim()) || (q.explanation && q.explanation.trim())
    );
  }, [manualExamRows]);

  const isCurrentMasterEmpty = moduleType === "vocabulary" ? isMasterVocabEmpty : isMasterExamEmpty;

  // Reset toàn bộ form state
  const resetFormState = useCallback(() => {
    setModuleTitle("");
    setModuleDesc("");
    setModuleRawText("");
    setModuleType("vocabulary");
    setContentMethod("manual");
    setManualRows([
      { id: "row_1", word: "", pos: "n", meaning: "", example: "" },
      { id: "row_2", word: "", pos: "n", meaning: "", example: "" }
    ]);
    setManualExamRows([
      { id: "exam_row_1", question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: 5 }
    ]);
    setDefaultExamPart(5);
    setSelectedManualIds(new Set());
    setSelectedManualExamIds(new Set());
    setManualSearchQuery("");
    setManualExamSearchQuery("");
    handleResetExcel();
    setIsPublic(true);
  }, []);

  // Kiểm tra xem người dùng đã nhập nội dung từ vựng / câu hỏi hay chưa
  const hasEnteredVocab = useMemo(() => {
    if (moduleRawText.trim().length > 0) return true;
    if (excelFile !== null || excelParsedVocab.length > 0 || excelParsedExam.length > 0) return true;
    const hasManualVocabData = manualRows.some(
      (r) =>
        r.word.trim() !== "" ||
        r.meaning.trim() !== "" ||
        (r.example && r.example.trim() !== "") ||
        (r.distractors && r.distractors.some((d) => d.trim() !== ""))
    );
    if (hasManualVocabData) return true;
    const hasManualExamData = manualExamRows.some(
      (r) =>
        r.question.trim() !== "" ||
        r.options.some((opt) => opt.trim() !== "") ||
        (r.explanation && r.explanation.trim() !== "")
    );
    if (hasManualExamData) return true;
    return false;
  }, [moduleRawText, excelFile, excelParsedVocab, excelParsedExam, manualRows, manualExamRows]);

  // Kiểm tra có bất kỳ dữ liệu nào đã nhập (gồm cả Tiêu đề, Mô tả)
  const hasUnsavedChanges = useMemo(() => {
    if (moduleTitle.trim().length > 0 || moduleDesc.trim().length > 0) return true;
    return hasEnteredVocab;
  }, [moduleTitle, moduleDesc, hasEnteredVocab]);

  const handleRequestClose = useCallback(() => {
    if (hasUnsavedChanges) {
      setConfirmConfig({
        isOpen: true,
        title: "Hủy tạo học phần?",
        message: (
          <div className="space-y-1.5 text-slate-600 text-sm">
            <p className="m-0">
              Bạn có dữ liệu từ vựng chưa được lưu. Nếu đóng biểu mẫu bây giờ, toàn bộ nội dung bạn vừa nhập sẽ bị mất.
            </p>
            <p className="m-0 text-xs text-slate-500">
              Bạn có chắc chắn muốn rời khỏi biểu mẫu không?
            </p>
          </div>
        ),
        confirmText: "Đóng biểu mẫu",
        cancelText: "Tiếp tục soạn",
        type: "danger",
        icon: <AlertTriangle size={20} color="#DC2626" />,
        onClose: () => setConfirmConfig(null),
        onConfirm: () => {
          setConfirmConfig(null);
          resetFormState();
          onClose();
        }
      });
      return;
    }

    onClose();
  }, [hasUnsavedChanges, resetFormState, onClose]);

  // Listen to Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmConfig) return;
        handleRequestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, confirmConfig, handleRequestClose]);

  // Đếm số lượng từ vựng / câu hỏi hợp lệ trong danh sách thẻ chính (Master List)
  const masterCount = useMemo(() => {
    if (moduleType === "vocabulary") {
      return manualRows.filter((r) => r.word.trim() && r.meaning.trim()).length;
    } else {
      return manualExamRows.filter(
        (q) => q.question.trim() && q.options[0]?.trim() && q.options[1]?.trim()
      ).length;
    }
  }, [moduleType, manualRows, manualExamRows]);

  // Đếm số lượng nhận diện được từ ô dán văn bản
  const textDetectedCount = useMemo(() => {
    if (!moduleRawText.trim()) return 0;
    if (moduleType === "vocabulary") {
      return parseRawVocabText(moduleRawText).length;
    } else {
      return parseRawExamQuestions(moduleRawText, defaultExamPart).length;
    }
  }, [moduleType, moduleRawText, defaultExamPart]);

  // Đếm số lượng nhận diện được từ file Excel
  const excelDetectedCount = useMemo(() => {
    return moduleType === "vocabulary" ? excelParsedVocab.length : excelParsedExam.length;
  }, [moduleType, excelParsedVocab, excelParsedExam]);

  // Detected count hiển thị ở footer / header: ưu tiên Master List
  const detectedCount = masterCount;

  // Lọc tìm kiếm trong danh sách thủ công từ vựng
  const filteredManualList = useMemo(() => {
    if (!manualSearchQuery.trim()) return manualRows;
    const q = manualSearchQuery.toLowerCase().trim();
    return manualRows.filter(
      (item) =>
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        (item.example && item.example.toLowerCase().includes(q))
    );
  }, [manualRows, manualSearchQuery]);

  // Lọc tìm kiếm trong danh sách thủ công đề thi
  const filteredManualExamList = useMemo(() => {
    if (!manualExamSearchQuery.trim()) return manualExamRows;
    const q = manualExamSearchQuery.toLowerCase().trim();
    return manualExamRows.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.options.some((opt) => opt.toLowerCase().includes(q)) ||
        (item.explanation && item.explanation.toLowerCase().includes(q))
    );
  }, [manualExamRows, manualExamSearchQuery]);

  // Trạng thái chọn tất cả của bảng thủ công từ vựng
  const isAllManualSelected = useMemo(() => {
    if (filteredManualList.length === 0) return false;
    return filteredManualList.every((item) => selectedManualIds.has(item.id));
  }, [filteredManualList, selectedManualIds]);

  // Trạng thái chọn tất cả của bảng thủ công đề thi
  const isAllManualExamSelected = useMemo(() => {
    if (filteredManualExamList.length === 0) return false;
    return filteredManualExamList.every((item) => selectedManualExamIds.has(item.id));
  }, [filteredManualExamList, selectedManualExamIds]);

  if (!isOpen) return null;

  const handleTypeChange = (targetType: ModuleType) => {
    if (targetType === moduleType) return;

    if (hasEnteredVocab) {
      setConfirmConfig({
        isOpen: true,
        title:
          targetType === "real_exam"
            ? "Chuyển sang Đề thi trắc nghiệm?"
            : "Chuyển sang Học phần từ vựng?",
        message: (
          <div className="space-y-1.5 text-slate-600 text-sm">
            <p className="m-0">
              Bạn đã nhập dữ liệu cho{" "}
              <strong className="text-slate-800">
                {moduleType === "vocabulary" ? "học phần từ vựng" : "đề thi trắc nghiệm"}
              </strong>
              .
            </p>
            <p className="m-0 text-xs text-slate-500">
              Khi chuyển đổi loại, danh sách hiện tại sẽ được làm mới để chuyển sang định dạng mới. Bạn có chắc chắn muốn tiếp tục?
            </p>
          </div>
        ),
        confirmText: "Tiếp tục chuyển",
        cancelText: "Ở lại",
        type: "warning",
        icon: <AlertTriangle size={20} color="#D97706" />,
        onClose: () => setConfirmConfig(null),
        onConfirm: () => {
          setConfirmConfig(null);
          setModuleType(targetType);
          setModuleRawText("");
          setManualRows([
            { id: "row_1", word: "", pos: "n", meaning: "", example: "" },
            { id: "row_2", word: "", pos: "n", meaning: "", example: "" }
          ]);
          setManualExamRows([
            { id: "exam_row_1", question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: 5 }
          ]);
          setSelectedManualIds(new Set());
          setSelectedManualExamIds(new Set());
          setManualSearchQuery("");
          setManualExamSearchQuery("");
          handleResetExcel();
        }
      });
      return;
    }

    setModuleType(targetType);
  };

  const handleCopyPrompt = () => {
    const promptText =
      moduleType === "vocabulary" ? AI_BATCH_VOCAB_PROMPT : AI_SMART_EXAM_PROMPT;
    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  // Nạp dữ liệu từ Dán văn bản vào danh sách chính (hỗ trợ Nạp tiếp nối hoặc Thay thế)
  const handleApplyAiText = (mode: "append" | "replace") => {
    if (!moduleRawText.trim()) return;

    if (moduleType === "vocabulary") {
      const parsed = parseRawVocabText(moduleRawText);
      if (parsed.length === 0) {
        onShowAlert("Không nhận diện được từ vựng", "Vui lòng kiểm tra lại định dạng trước khi nạp vào danh sách thẻ!");
        return;
      }
      const newRows: EditableVocabItem[] = parsed.map((item, idx) => ({
        id: `ai_row_${Date.now()}_${idx}`,
        word: item.word,
        pos: item.pos || "n",
        meaning: item.meaning,
        example: item.example || "",
        exampleVi: item.exampleVi,
        ipa: item.ipa,
        distractors: item.distractors
      }));

      if (mode === "append") {
        setManualRows((prev) => {
          const filteredPrev = prev.filter(
            (r) => r.word.trim() || r.meaning.trim() || (r.example && r.example.trim())
          );
          return filteredPrev.length > 0 ? [...filteredPrev, ...newRows] : newRows;
        });
      } else {
        setManualRows(newRows);
      }
      setSelectedManualIds(new Set());
      setModuleRawText("");
      setContentMethod("manual");
    } else {
      const parsed = parseRawExamQuestions(moduleRawText, defaultExamPart);
      if (parsed.length === 0) {
        onShowAlert("Không nhận diện được câu hỏi", "Vui lòng kiểm tra lại định dạng trước khi nạp vào danh sách câu hỏi!");
        return;
      }
      const newRows: EditableExamItem[] = parsed.map((item, idx) => {
        const rawOptions = (item.options || []).map((opt) => opt.replace(/^[a-dA-D][\.\:\-\)]\s*/, ""));
        while (rawOptions.length < 4) rawOptions.push("");
        return {
          id: `ai_exam_row_${Date.now()}_${idx}`,
          question: item.question,
          options: [rawOptions[0], rawOptions[1], rawOptions[2], rawOptions[3]],
          answer: item.answer >= 0 && item.answer < 4 ? item.answer : 0,
          explanation: item.explanation || "",
          part: item.part && item.part >= 1 && item.part <= 7 ? item.part : defaultExamPart,
        };
      });

      if (mode === "append") {
        setManualExamRows((prev) => {
          const filteredPrev = prev.filter(
            (q) =>
              q.question.trim() ||
              q.options.some((opt) => opt.trim()) ||
              (q.explanation && q.explanation.trim())
          );
          return filteredPrev.length > 0 ? [...filteredPrev, ...newRows] : newRows;
        });
      } else {
        setManualExamRows(newRows);
      }
      setSelectedManualExamIds(new Set());
      setModuleRawText("");
      setContentMethod("manual");
    }
  };

  // Manual rows handlers (Từ vựng)
  const handleAddManualRow = (count = 1) => {
    const additions: EditableVocabItem[] = Array.from({ length: count }).map((_, i) => ({
      id: `row_${Date.now()}_${Math.random()}_${i}`,
      word: "",
      pos: "n",
      meaning: "",
      example: ""
    }));
    setManualRows((prev) => [...prev, ...additions]);
  };

  const handleUpdateManualRow = (id: string, field: keyof EditableVocabItem, value: string) => {
    setManualRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleToggleSelectManual = (id: string) => {
    setSelectedManualIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAllManual = () => {
    if (isAllManualSelected) {
      setSelectedManualIds((prev) => {
        const next = new Set(prev);
        filteredManualList.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      setSelectedManualIds((prev) => {
        const next = new Set(prev);
        filteredManualList.forEach((r) => next.add(r.id));
        return next;
      });
    }
  };

  const handleDeleteSelectedManual = () => {
    if (selectedManualIds.size === 0) return;
    setManualRows((prev) => {
      const remaining = prev.filter((row) => !selectedManualIds.has(row.id));
      return remaining.length > 0
        ? remaining
        : [
            { id: `row_${Date.now()}_1`, word: "", pos: "n", meaning: "", example: "" },
            { id: `row_${Date.now()}_2`, word: "", pos: "n", meaning: "", example: "" }
          ];
    });
    setSelectedManualIds(new Set());
  };

  const handleRemoveManualRow = (id: string) => {
    setSelectedManualIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (manualRows.length <= 1) {
      setManualRows([{ id: `row_${Date.now()}`, word: "", pos: "n", meaning: "", example: "" }]);
      return;
    }
    setManualRows((prev) => prev.filter((row) => row.id !== id));
  };

  // Manual exam rows handlers (Đề thi trắc nghiệm)
  const handleAddManualExamRow = (count = 1) => {
    const additions: EditableExamItem[] = Array.from({ length: count }).map((_, i) => ({
      id: `exam_row_${Date.now()}_${Math.random()}_${i}`,
      question: "",
      options: ["", "", "", ""],
      answer: 0,
      explanation: "",
      part: defaultExamPart,
    }));
    setManualExamRows((prev) => [...prev, ...additions]);
  };

  const handleUpdateManualExamPart = (id: string, part: number) => {
    setManualExamRows((prev) =>
      prev.map((item) => (item.id === id ? { ...item, part } : item))
    );
  };

  const handleUpdateManualExamQuestion = (id: string, question: string) => {
    setManualExamRows((prev) =>
      prev.map((item) => (item.id === id ? { ...item, question } : item))
    );
  };

  const handleUpdateManualExamOption = (id: string, optIndex: number, value: string) => {
    setManualExamRows((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextOptions = [...item.options] as [string, string, string, string];
        nextOptions[optIndex] = value;
        return { ...item, options: nextOptions };
      })
    );
  };

  const handleUpdateManualExamAnswer = (id: string, answer: number) => {
    setManualExamRows((prev) =>
      prev.map((item) => (item.id === id ? { ...item, answer } : item))
    );
  };

  const handleUpdateManualExamExplanation = (id: string, explanation: string) => {
    setManualExamRows((prev) =>
      prev.map((item) => (item.id === id ? { ...item, explanation } : item))
    );
  };

  const handleToggleSelectManualExam = (id: string) => {
    setSelectedManualExamIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAllManualExam = () => {
    if (isAllManualExamSelected) {
      setSelectedManualExamIds((prev) => {
        const next = new Set(prev);
        filteredManualExamList.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      setSelectedManualExamIds((prev) => {
        const next = new Set(prev);
        filteredManualExamList.forEach((r) => next.add(r.id));
        return next;
      });
    }
  };

  const handleDeleteSelectedManualExam = () => {
    if (selectedManualExamIds.size === 0) return;
    setManualExamRows((prev) => {
      const remaining = prev.filter((row) => !selectedManualExamIds.has(row.id));
      return remaining.length > 0
        ? remaining
        : [{ id: `exam_row_${Date.now()}`, question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: defaultExamPart }];
    });
    setSelectedManualExamIds(new Set());
  };

  const handleRemoveManualExamRow = (id: string) => {
    setSelectedManualExamIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (manualExamRows.length <= 1) {
      setManualExamRows([{ id: `exam_row_${Date.now()}`, question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: defaultExamPart }]);
      return;
    }
    setManualExamRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleToggleExpandDistractor = (id: string) => {
    setExpandedDistractorRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleUpdateManualDistractor = (id: string, index: number, value: string) => {
    setManualRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const current = [...(row.distractors || ["", "", ""])];
        while (current.length < 3) current.push("");
        current[index] = value;
        return { ...row, distractors: current };
      })
    );
  };

  const handleGenerateDistractorsForCard = async (id: string) => {
    const card = manualRows.find((r) => r.id === id);
    if (!card || !card.word.trim()) {
      onShowAlert("Thiếu từ vựng", "Vui lòng nhập từ tiếng Anh trước khi sinh đáp án nhiễu!");
      return;
    }

    setGeneratingDistractorRowIds((prev) => new Set(prev).add(id));
    try {
      const siblingWords = manualRows
        .filter((r) => r.id !== id && r.word.trim())
        .map((r) => r.word.trim());

      const res = await generateHybridDistractors({
        word: card.word.trim(),
        pos: card.pos,
        meaning: card.meaning.trim(),
        siblingWords,
      });

      if (res.distractors && res.distractors.length > 0) {
        setManualRows((prev) =>
          prev.map((r) => (r.id === id ? { ...r, distractors: res.distractors } : r))
        );
        setExpandedDistractorRowIds((prev) => new Set(prev).add(id));
      }
    } catch (err) {
      console.error("Error generating distractors for manual card:", err);
    } finally {
      setGeneratingDistractorRowIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Xử lý chọn và đọc file Excel (Từ vựng hoặc Đề thi)
  const handleExcelFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExcelFile(file);
    setExcelLoading(true);
    setExcelError(null);
    setExcelParsedVocab([]);
    setExcelParsedExam([]);

    try {
      if (moduleType === "vocabulary") {
        const parsed = await parseVocabExcelFile(file);
        if (parsed.length === 0) {
          setExcelError("Không tìm thấy từ vựng hợp lệ nào trong file! Vui lòng kiểm tra lại định dạng.");
        } else {
          setExcelParsedVocab(parsed);
        }
      } else {
        const parsed = await parseExamExcelFile(file);
        if (parsed.length === 0) {
          setExcelError(
            "Không tìm thấy câu hỏi trắc nghiệm hợp lệ nào trong file! Vui lòng kiểm tra lại cấu trúc các cột."
          );
        } else {
          setExcelParsedExam(parsed);
        }
      }
    } catch (err: unknown) {
      console.error("Excel parse error:", err);
      const message =
        err instanceof Error
          ? err.message
          : "Không thể đọc file Excel. Vui lòng tải file mẫu chuẩn và thử lại!";
      setExcelError(message);
    } finally {
      setExcelLoading(false);
    }
  };

  // Nạp dữ liệu Excel đã parse vào danh sách Master List (Nạp tiếp nối hoặc Thay thế)
  const handleApplyExcelData = (mode: "append" | "replace") => {
    if (moduleType === "vocabulary") {
      if (excelParsedVocab.length === 0) return;
      const newItems: EditableVocabItem[] = excelParsedVocab.map((item, idx) => ({
        id: `excel_row_${Date.now()}_${idx}`,
        word: item.word,
        pos: item.pos || "n",
        meaning: item.meaning,
        example: item.example || "",
        exampleVi: item.exampleVi,
        ipa: item.ipa,
        distractors: item.distractors
      }));

      if (mode === "append") {
        setManualRows((prev) => {
          const filteredPrev = prev.filter(
            (r) => r.word.trim() || r.meaning.trim() || (r.example && r.example.trim())
          );
          return filteredPrev.length > 0 ? [...filteredPrev, ...newItems] : newItems;
        });
      } else {
        setManualRows(newItems);
      }
      setSelectedManualIds(new Set());
      handleResetExcel();
      setContentMethod("manual");
    } else {
      if (excelParsedExam.length === 0) return;
      const newItems: EditableExamItem[] = excelParsedExam.map((item, idx) => ({
        id: `excel_exam_row_${Date.now()}_${idx}`,
        question: item.question,
        options: [...item.options] as [string, string, string, string],
        answer: item.answer >= 0 && item.answer < 4 ? item.answer : 0,
        explanation: item.explanation || "",
        part: item.part && item.part >= 1 && item.part <= 7 ? item.part : defaultExamPart,
      }));

      if (mode === "append") {
        setManualExamRows((prev) => {
          const filteredPrev = prev.filter(
            (q) =>
              q.question.trim() ||
              q.options.some((opt) => opt.trim()) ||
              (q.explanation && q.explanation.trim())
          );
          return filteredPrev.length > 0 ? [...filteredPrev, ...newItems] : newItems;
        });
      } else {
        setManualExamRows(newItems);
      }
      setSelectedManualExamIds(new Set());
      handleResetExcel();
      setContentMethod("manual");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleTitle.trim()) {
      onShowAlert("Thiếu tên học phần", "Vui lòng nhập tên cho học phần của bạn!");
      return;
    }

    let parsedVocabList: ParsedVocabItem[] | undefined = undefined;
    let parsedQuestionList: ParsedExamQuestion[] | undefined = undefined;
    let rawText = "";

    if (moduleType === "vocabulary") {
      const validManualRows = manualRows.filter((r) => r.word.trim() && r.meaning.trim());

      // Fallback: nếu danh sách chính trống nhưng có văn bản chưa nạp ở tab AI
      if (validManualRows.length === 0 && moduleRawText.trim()) {
        const parsed = parseRawVocabText(moduleRawText.trim());
        if (parsed.length > 0) {
          parsedVocabList = parsed;
          rawText = moduleRawText.trim();
        }
      } else if (validManualRows.length > 0) {
        parsedVocabList = validManualRows.map((r) => ({
          word: r.word.trim(),
          pos: r.pos,
          meaning: r.meaning.trim(),
          example: r.example.trim() || undefined,
          exampleVi: r.exampleVi,
          distractors:
            r.distractors && r.distractors.map((d) => d.trim()).filter(Boolean).length > 0
              ? r.distractors.map((d) => d.trim()).filter(Boolean)
              : undefined,
          ipa: r.ipa || getInstantIPA(r.word.trim()) || undefined
        }));
        rawText = parsedVocabList
          .map((v) => `${v.word} - ${v.pos} - ${v.meaning} - ${v.example || ""}`)
          .join("\n");
      }
    } else {
      const validRows = manualExamRows.filter(
        (q) => q.question.trim() && q.options[0]?.trim() && q.options[1]?.trim()
      );

      // Fallback: nếu danh sách chính trống nhưng có văn bản câu hỏi chưa nạp ở tab AI
      if (validRows.length === 0 && moduleRawText.trim()) {
        const parsed = parseRawExamQuestions(moduleRawText.trim(), defaultExamPart);
        if (parsed.length > 0) {
          parsedQuestionList = parsed;
          rawText = moduleRawText.trim();
        }
      } else if (validRows.length > 0) {
        const letters = ["A", "B", "C", "D"];
        parsedQuestionList = validRows.map((q) => {
          const resolvedPart = q.part >= 1 && q.part <= 7 ? q.part : 5;
          return {
            question: q.question.trim(),
            options: q.options.map((opt, i) => {
              const cleanOpt = opt.trim().replace(/^[a-dA-D][\.\:\-\)]\s*/, "");
              return `${letters[i]}. ${cleanOpt}`;
            }),
            answer: q.answer >= 0 && q.answer < 4 ? q.answer : 0,
            explanation: q.explanation?.trim() || undefined,
            part: resolvedPart,
            partName: `Part ${resolvedPart}`,
          };
        });
        rawText = validRows
          .map((q, idx) => {
            const optLines = q.options
              .map((opt, i) => {
                const cleanOpt = opt.trim().replace(/^[a-dA-D][\.\:\-\)]\s*/, "");
                return `${letters[i]}. ${cleanOpt}`;
              })
              .join("\n");
            const ansLetter = letters[q.answer] || "A";
            const expLine = q.explanation?.trim() ? `\nGiải thích: ${q.explanation.trim()}` : "";
            return `${idx + 1}. ${q.question.trim()}\n${optLines}\nĐáp án: ${ansLetter}${expLine}`;
          })
          .join("\n\n");
      }
    }

    onSubmit({
      title: moduleTitle.trim(),
      description: moduleDesc.trim(),
      moduleType,
      selectedModes:
        moduleType === "real_exam"
          ? ALL_REAL_EXAM_STUDY_MODES
          : ALL_VOCAB_STUDY_MODES,
      rawText,
      parsedVocabList,
      parsedQuestionList,
      isPublic
    });

    // Reset form states
    resetFormState();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleRequestClose();
        }}
      >
      <div
        className={`bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full ${
          isExpanded ? "max-w-[98vw] h-[96vh]" : "max-w-6xl h-[90vh] sm:h-[92vh]"
        } flex flex-col overflow-hidden animate-smoothFade text-slate-800 transition-all duration-200`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* ROW 1: DYNAMIC BRANDED HEADER */}
        <div
          className={`px-5 sm:px-6 py-3 border-b transition-colors duration-300 flex items-center justify-between shrink-0 ${
            moduleType === "vocabulary"
              ? "bg-[#0B2F64] border-[#071F43]/40 text-white"
              : "bg-gradient-to-r from-[#FFB800] via-[#FFBE1A] to-[#FFA700] border-[#E5A600] text-[#071F43]"
          }`}
        >
          {/* Left: Icon Badge + Dynamic Title + Subtitle */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors shadow-2xs ${
                moduleType === "vocabulary"
                  ? "bg-white/10 text-white border border-white/20"
                  : "bg-white/40 text-[#071F43] border border-white/60"
              }`}
            >
              {moduleType === "vocabulary" ? (
                <BookOpen size={19} className="text-white" />
              ) : (
                <CheckSquare size={19} className="text-[#071F43]" />
              )}
            </div>

            <div className="min-w-0">
              <h2
                id="modal-title"
                className={`text-sm sm:text-base md:text-lg font-bold m-0 leading-tight tracking-tight truncate ${
                  moduleType === "vocabulary" ? "text-white" : "text-[#071F43]"
                }`}
              >
                {moduleType === "vocabulary" ? "Tạo học phần từ vựng" : "Tạo đề thi trắc nghiệm"}
              </h2>
              <p
                className={`text-xs m-0 mt-0.5 hidden md:block truncate ${
                  moduleType === "vocabulary" ? "text-blue-200/90" : "text-[#071F43]/85 font-medium"
                }`}
              >
                {moduleType === "vocabulary"
                  ? "Soạn flashcard từ vựng, loại từ, nghĩa tiếng Việt và đáp án bẫy"
                  : "Soạn câu hỏi trắc nghiệm 4 lựa chọn kèm đáp án đúng và lời giải"}
              </p>
            </div>
          </div>

          {/* Right: Switcher & Modal controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Switch loại: Từ vựng / Trắc nghiệm (Dạng Chữ & Gạch chân tối giản) */}
            <div
              role="tablist"
              aria-label="Loại học phần"
              className="flex items-center gap-2 sm:gap-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={moduleType === "vocabulary"}
                onClick={() => handleTypeChange("vocabulary")}
                className={`pb-1 pt-0.5 px-1 text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer border-b-2 select-none ${
                  moduleType === "vocabulary"
                    ? "text-white font-bold border-[#FFB800]"
                    : "text-[#071F43]/70 hover:text-[#071F43] border-transparent hover:border-[#071F43]/40"
                }`}
              >
                <BookOpen
                  size={14}
                  className={`shrink-0 transition-colors ${
                    moduleType === "vocabulary"
                      ? "text-[#FFB800]"
                      : "text-[#071F43]/70"
                  }`}
                />
                <span>Từ vựng</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={moduleType === "real_exam"}
                onClick={() => handleTypeChange("real_exam")}
                className={`pb-1 pt-0.5 px-1 text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer border-b-2 select-none ${
                  moduleType === "real_exam"
                    ? "text-[#071F43] font-bold border-[#071F43]"
                    : "text-blue-100/75 hover:text-white border-transparent hover:border-white/40"
                }`}
              >
                <CheckSquare
                  size={14}
                  className={`shrink-0 transition-colors ${
                    moduleType === "real_exam"
                      ? "text-[#071F43]"
                      : "text-blue-100/70"
                  }`}
                />
                <span>Trắc nghiệm</span>
              </button>
            </div>

            {/* Controls: Toàn màn hình + Đóng */}
            <div
              className={`flex items-center gap-1 border-l pl-2 sm:pl-3 transition-colors ${
                moduleType === "vocabulary" ? "border-white/20" : "border-[#071F43]/20"
              }`}
            >
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  moduleType === "vocabulary"
                    ? "text-white/80 hover:text-white hover:bg-white/15 active:bg-white/20"
                    : "text-[#071F43]/80 hover:text-[#071F43] hover:bg-[#071F43]/10 active:bg-[#071F43]/20"
                }`}
                title={isExpanded ? "Thu gọn" : "Toàn màn hình"}
                aria-label={isExpanded ? "Thu gọn" : "Toàn màn hình"}
              >
                {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button
                type="button"
                onClick={handleRequestClose}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  moduleType === "vocabulary"
                    ? "text-white/80 hover:text-white hover:bg-white/15 active:bg-white/20"
                    : "text-[#071F43]/80 hover:text-[#071F43] hover:bg-[#071F43]/10 active:bg-[#071F43]/20"
                }`}
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* ROW 2: THÔNG TIN HỌC PHẦN (Tiêu đề, Mô tả, Quyền riêng tư) */}
        <div className="px-5 sm:px-6 py-2.5 bg-white border-b border-slate-200/80 flex items-center gap-3 shrink-0">
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              required
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              placeholder={
                moduleType === "vocabulary"
                  ? "Nhập tên học phần..."
                  : "Nhập tên đề thi trắc nghiệm..."
              }
              className="w-full px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white text-slate-900 transition-colors"
            />
          </div>

          <div className="hidden md:block w-72">
            <input
              type="text"
              value={moduleDesc}
              onChange={(e) => setModuleDesc(e.target.value)}
              placeholder="Thêm mô tả ngắn (tùy chọn)..."
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white text-slate-700 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsPublic(!isPublic)}
            className={`w-[104px] h-[32px] px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 select-none ${
              isPublic
                ? "border-emerald-200/90 bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-800"
                : "border-amber-200/90 bg-amber-50/70 hover:bg-amber-100/70 text-amber-800"
            }`}
            title={isPublic ? "Ai cũng có thể xem học phần này" : "Chỉ mình bạn xem được học phần này"}
          >
            {isPublic ? (
              <Globe size={13} className="text-emerald-600 shrink-0" />
            ) : (
              <Lock size={13} className="text-amber-600 shrink-0" />
            )}
            <span className="w-[56px] text-left whitespace-nowrap">{isPublic ? "Công khai" : "Riêng tư"}</span>
          </button>
        </div>

        {/* ROW 3: WORKSPACE TOOLBAR (Tabs phương thức & Thanh thao tác) */}
        <div className="px-5 sm:px-6 py-2 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          {/* Tabs phương thức nhập */}
          <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg text-xs font-medium shrink-0">
            <button
              type="button"
              onClick={() => setContentMethod("manual")}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                contentMethod === "manual"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>{moduleType === "vocabulary" ? "Danh sách thẻ" : "Danh sách câu hỏi"}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  contentMethod === "manual"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-slate-200/80 text-slate-600"
                }`}
              >
                {masterCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setContentMethod("smart_ai")}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                contentMethod === "smart_ai"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Dán văn bản</span>
              {textDetectedCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                  {textDetectedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setContentMethod("excel")}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                contentMethod === "excel"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>File Excel</span>
              {excelDetectedCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                  {excelDetectedCount}
                </span>
              )}
            </button>
          </div>

          {/* Contextual actions */}
          {contentMethod === "manual" && moduleType === "vocabulary" && (
            <div className="flex items-center gap-2 flex-wrap">
              {manualRows.length > 4 && (
                <div className="relative w-36 sm:w-40">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={manualSearchQuery}
                    onChange={(e) => setManualSearchQuery(e.target.value)}
                    placeholder="Tìm từ vựng..."
                    className="w-full pl-7 pr-2 py-1 text-xs rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              )}

              {filteredManualList.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleSelectAllManual}
                  className="text-xs font-medium px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                >
                  {isAllManualSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                </button>
              )}

              {selectedManualIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteSelectedManual}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>
                    {selectedManualIds.size === manualRows.length
                      ? `Xóa tất cả (${selectedManualIds.size})`
                      : `Xóa đã chọn (${selectedManualIds.size})`}
                  </span>
                </button>
              )}

              {/* Nút thêm thẻ gộp gọn gàng (+ Thêm thẻ | +5) */}
              <div className="inline-flex items-stretch rounded-md shadow-2xs overflow-hidden bg-[var(--color-primary)] text-white text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleAddManualRow(1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 hover:bg-blue-900 transition-colors cursor-pointer"
                  title="Thêm 1 thẻ mới"
                >
                  <Plus size={13} />
                  <span>Thêm thẻ</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddManualRow(5)}
                  className="px-2 py-1 hover:bg-blue-900 border-l border-white/20 transition-colors cursor-pointer text-[11px] font-bold"
                  title="Thêm nhanh 5 thẻ trống"
                >
                  +5
                </button>
              </div>
            </div>
          )}

          {contentMethod === "manual" && moduleType === "real_exam" && (
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={defaultExamPart}
                onChange={(e) => setDefaultExamPart(Number(e.target.value))}
                className="px-2 py-1 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                title="Part mặc định khi thêm câu hỏi"
              >
                {TOEIC_PART_META.map((meta) => (
                  <option key={meta.part} value={meta.part}>
                    Mặc định: Part {meta.part}
                  </option>
                ))}
              </select>
              {manualExamRows.length > 4 && (
                <div className="relative w-36 sm:w-40">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={manualExamSearchQuery}
                    onChange={(e) => setManualExamSearchQuery(e.target.value)}
                    placeholder="Tìm câu hỏi..."
                    className="w-full pl-7 pr-2 py-1 text-xs rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              )}

              {filteredManualExamList.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleSelectAllManualExam}
                  className="text-xs font-medium px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                >
                  {isAllManualExamSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                </button>
              )}

              {selectedManualExamIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteSelectedManualExam}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>
                    {selectedManualExamIds.size === manualExamRows.length
                      ? `Xóa tất cả (${selectedManualExamIds.size})`
                      : `Xóa đã chọn (${selectedManualExamIds.size})`}
                  </span>
                </button>
              )}

              {/* Nút thêm câu hỏi gộp gọn gàng (+ Thêm câu | +5) */}
              <div className="inline-flex items-stretch rounded-md shadow-2xs overflow-hidden bg-[#FFB800] text-[#071F43] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleAddManualExamRow(1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 hover:bg-[#E5A600] transition-colors cursor-pointer"
                  title="Thêm 1 câu hỏi mới"
                >
                  <Plus size={13} />
                  <span>Thêm câu hỏi</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddManualExamRow(5)}
                  className="px-2 py-1 hover:bg-[#E5A600] border-l border-[#071F43]/20 transition-colors cursor-pointer text-[11px] font-bold"
                  title="Thêm nhanh 5 câu hỏi trống"
                >
                  +5
                </button>
              </div>
            </div>
          )}

          {contentMethod === "smart_ai" && (
            <div className="flex items-center gap-2 flex-wrap">
              {moduleType === "real_exam" && (
                <select
                  value={defaultExamPart}
                  onChange={(e) => setDefaultExamPart(Number(e.target.value))}
                  className="px-2 py-1 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                  title="Part mặc định cho câu hỏi dán vào"
                >
                  {TOEIC_PART_META.map((meta) => (
                    <option key={meta.part} value={meta.part}>
                      Mặc định: Part {meta.part}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors cursor-pointer"
              >
                {copiedPrompt ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                <span>{copiedPrompt ? "Đã sao chép prompt" : "Sao chép prompt mẫu"}</span>
              </button>
            </div>
          )}

          {contentMethod === "excel" && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (moduleType === "vocabulary") downloadVocabExcelTemplate();
                  else downloadExamExcelTemplate();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors cursor-pointer shadow-2xs"
              >
                <Download size={12} className="text-slate-500" />
                <span>Tải file Excel mẫu</span>
              </button>
            </div>
          )}
        </div>

        {/* ROW 4: WORKSPACE CONTAINER */}
        <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 bg-slate-50/50 overflow-hidden">
          {/* CHẾ ĐỘ 1: THỦ CÔNG */}
          {contentMethod === "manual" &&
            (moduleType === "vocabulary" ? (
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
                {filteredManualList.map((row, idx) => (
                  <div
                    key={row.id}
                    className={`bg-white rounded-xl border transition-all p-3.5 shadow-2xs ${
                      selectedManualIds.has(row.id)
                        ? "border-blue-400 ring-2 ring-blue-500/10 bg-blue-50/20"
                        : "border-slate-200 hover:border-slate-300 hover:shadow-xs"
                    }`}
                  >
                    {/* Card Header: STT, Checkbox, Nút Xóa */}
                    <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-100">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={selectedManualIds.has(row.id)}
                          onChange={() => handleToggleSelectManual(row.id)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                        />
                        <span className="text-xs font-bold text-slate-500">
                          Thẻ #{idx + 1}
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemoveManualRow(row.id)}
                        className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                        title="Xóa thẻ này"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {/* Card Body: Hàng 1 (Từ vựng + Loại từ | Nghĩa tiếng Việt) & Hàng 2 (Câu ví dụ) */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={row.word}
                            onChange={(e) => handleUpdateManualRow(row.id, "word", e.target.value)}
                            placeholder="Từ tiếng Anh *"
                            className="flex-1 px-2.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 bg-white placeholder:font-normal placeholder:text-slate-400 transition-all"
                          />
                          <select
                            value={row.pos}
                            onChange={(e) => handleUpdateManualRow(row.id, "pos", e.target.value)}
                            className="w-14 px-1 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-center cursor-pointer transition-all"
                            title="Từ loại"
                          >
                            <option value="n">n</option>
                            <option value="v">v</option>
                            <option value="adj">adj</option>
                            <option value="adv">adv</option>
                          </select>
                        </div>

                        <div>
                          <input
                            type="text"
                            value={row.meaning}
                            onChange={(e) => handleUpdateManualRow(row.id, "meaning", e.target.value)}
                            placeholder="Nghĩa tiếng Việt *"
                            className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 bg-white placeholder:font-normal placeholder:text-slate-400 transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={row.example}
                          onChange={(e) => handleUpdateManualRow(row.id, "example", e.target.value)}
                          placeholder="Câu ví dụ minh họa (tùy chọn)..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-600 bg-white placeholder:text-slate-400 transition-all"
                        />
                      </div>

                      {/* Row 3: Hàng đáp án nhiễu (Thu gọn / Mở rộng) */}
                      {!expandedDistractorRowIds.has(row.id) ? (
                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => handleToggleExpandDistractor(row.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition-colors cursor-pointer group"
                          >
                            <ChevronDown size={13} className="text-slate-400 group-hover:text-blue-500 transition-transform" />
                            {row.distractors && row.distractors.some((d) => d.trim()) ? (
                              <span className="text-slate-600">
                                <span className="font-semibold text-blue-600">Đáp án nhiễu: </span>
                                {row.distractors.filter((d) => d.trim()).join(", ")}
                              </span>
                            ) : (
                              <span className="text-slate-400 group-hover:text-blue-600">+ Thêm đáp án nhiễu (tùy chọn)</span>
                            )}
                          </button>

                          {(!row.distractors || !row.distractors.some((d) => d.trim())) && (
                            <button
                              type="button"
                              onClick={() => handleGenerateDistractorsForCard(row.id)}
                              disabled={generatingDistractorRowIds.has(row.id) || !row.word.trim()}
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 hover:text-indigo-700 bg-white hover:bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200 hover:border-slate-300 shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed group"
                              title="Tự động gợi ý 3 từ bẫy phù hợp"
                            >
                              {generatingDistractorRowIds.has(row.id) ? (
                                <Loader2 size={11} className="animate-spin text-indigo-600" />
                              ) : (
                                <Wand2 size={11} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
                              )}
                              <span>{generatingDistractorRowIds.has(row.id) ? "Đang gợi ý..." : "Gợi ý từ bẫy"}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="pt-1.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => handleToggleExpandDistractor(row.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-600 cursor-pointer"
                            >
                              <ChevronUp size={13} className="text-slate-400" />
                              <span>Đáp án nhiễu trắc nghiệm (3 từ bẫy):</span>
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleGenerateDistractorsForCard(row.id)}
                                disabled={generatingDistractorRowIds.has(row.id) || !row.word.trim()}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-indigo-700 bg-white hover:bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200 hover:border-slate-300 shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed group"
                                title="Tự động gợi ý 3 từ bẫy phù hợp"
                              >
                                {generatingDistractorRowIds.has(row.id) ? (
                                  <Loader2 size={12} className="animate-spin text-indigo-600" />
                                ) : (
                                  <Wand2 size={12} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                )}
                                <span>{generatingDistractorRowIds.has(row.id) ? "Đang gợi ý..." : "Gợi ý từ bẫy"}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleExpandDistractor(row.id)}
                                className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                Thu gọn
                              </button>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {[0, 1, 2].map((distractorIdx) => (
                                <div key={distractorIdx} className="space-y-1">
                                  <label className="text-[11px] font-medium text-slate-500">
                                    Nhiễu {distractorIdx + 1}
                                  </label>
                                  <input
                                    type="text"
                                    value={(row.distractors && row.distractors[distractorIdx]) || ""}
                                    onChange={(e) => handleUpdateManualDistractor(row.id, distractorIdx, e.target.value)}
                                    placeholder={`Từ bẫy ${distractorIdx + 1}...`}
                                    className="w-full px-2 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 placeholder:text-slate-400"
                                  />
                                </div>
                              ))}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1.5 mb-0">
                              Mẹo: Các từ cùng loại từ, nhìn hao hao hoặc dễ gây nhầm lẫn trong TOEIC giúp câu hỏi trắc nghiệm thử thách hơn.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => handleAddManualRow(1)}
                  className="w-full py-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 text-slate-500 hover:text-blue-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus size={16} />
                  <span>Thêm thẻ mới</span>
                </button>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
                {filteredManualExamList.map((item, idx) => {
                  const optLetters = ["A", "B", "C", "D"] as const;
                  const currentAnsLetter = optLetters[item.answer] || "A";
                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-xl border transition-all p-3.5 shadow-2xs ${
                        selectedManualExamIds.has(item.id)
                          ? "border-amber-400 ring-2 ring-amber-500/10 bg-amber-50/20"
                          : "border-slate-200 hover:border-slate-300 hover:shadow-xs"
                      }`}
                    >
                      {/* Card Header: STT, Checkbox, Đáp án badge, Nút Xóa */}
                      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-100">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={selectedManualExamIds.has(item.id)}
                            onChange={() => handleToggleSelectManualExam(item.id)}
                            className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer accent-amber-600"
                          />
                          <span className="text-xs font-bold text-slate-600">
                            Câu hỏi #{idx + 1}
                          </span>
                        </label>

                        <div className="flex items-center gap-2">
                          <select
                            value={item.part || 5}
                            onChange={(e) => handleUpdateManualExamPart(item.id, Number(e.target.value))}
                            className="px-2 py-0.5 text-[11px] font-bold rounded-md border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                            title="Chọn Part TOEIC cho câu hỏi này"
                          >
                            {TOEIC_PART_META.map((meta) => (
                              <option key={meta.part} value={meta.part}>
                                Part {meta.part}: {meta.name}
                              </option>
                            ))}
                          </select>

                          <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            Đáp án đúng: <span className="font-bold">{currentAnsLetter}</span>
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRemoveManualExamRow(item.id)}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                            title="Xóa câu hỏi này"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Card Body: Câu hỏi, 4 lựa chọn, Giải thích */}
                      <div className="space-y-2.5">
                        {/* Nội dung câu hỏi */}
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 mb-1 flex items-center justify-between">
                            <span>Nội dung câu hỏi <span className="text-red-500">*</span></span>
                            <span className="text-[10px] text-slate-400 font-normal">Dùng dấu ______ cho chỗ trống</span>
                          </label>
                          <textarea
                            value={item.question}
                            onChange={(e) => handleUpdateManualExamQuestion(item.id, e.target.value)}
                            placeholder="Nhập câu hỏi trắc nghiệm (ví dụ: The marketing department decided to ______ the product launch)..."
                            rows={2}
                            className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-900 bg-white placeholder:font-normal placeholder:text-slate-400 transition-all resize-none"
                          />
                        </div>

                        {/* 4 Lựa chọn A, B, C, D */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-600">
                              4 lựa chọn & Đáp án đúng <span className="text-red-500">*</span>
                            </label>
                            <span className="text-[10px] text-slate-400">
                              (Bấm vào nút A / B / C / D để chọn đáp án đúng)
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {optLetters.map((letter, optIdx) => {
                              const isCorrect = item.answer === optIdx;
                              return (
                                <div
                                  key={letter}
                                  className={`flex items-center gap-1.5 p-1 rounded-lg border transition-all ${
                                    isCorrect
                                      ? "border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-500/20"
                                      : "border-slate-200 bg-white hover:border-slate-300"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateManualExamAnswer(item.id, optIdx)}
                                    className={`w-7 h-7 rounded-md text-xs font-bold shrink-0 flex items-center justify-center transition-all cursor-pointer ${
                                      isCorrect
                                        ? "bg-emerald-600 text-white shadow-2xs"
                                        : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                                    }`}
                                    title={`Chọn ${letter} làm đáp án đúng`}
                                  >
                                    {letter}
                                  </button>
                                  <input
                                    type="text"
                                    value={item.options[optIdx]}
                                    onChange={(e) => handleUpdateManualExamOption(item.id, optIdx, e.target.value)}
                                    placeholder={`Lựa chọn ${letter} *`}
                                    className="flex-1 px-2 py-1 text-xs font-medium bg-transparent border-0 focus:outline-none text-slate-800 placeholder:text-slate-400 placeholder:font-normal"
                                  />
                                  {isCorrect && (
                                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded mr-1 shrink-0">
                                      Đúng
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Giải thích chi tiết */}
                        <div>
                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">
                            Giải thích chi tiết (tùy chọn)
                          </label>
                          <input
                            type="text"
                            value={item.explanation || ""}
                            onChange={(e) => handleUpdateManualExamExplanation(item.id, e.target.value)}
                            placeholder="Giải thích vì sao chọn đáp án này hoặc dịch nghĩa câu hỏi..."
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-700 bg-white placeholder:text-slate-400 transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddManualExamRow(1)}
                    className="flex-1 py-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-amber-400 hover:bg-amber-50/30 text-slate-500 hover:text-amber-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus size={16} />
                    <span>Thêm câu hỏi mới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddManualExamRow(5)}
                    className="px-4 py-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-amber-400 hover:bg-amber-50/30 text-slate-500 hover:text-amber-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
                    title="Thêm nhanh 5 câu hỏi trống"
                  >
                    <span>+ 5 câu</span>
                  </button>
                </div>
              </div>
            ))}

          {/* CHẾ ĐỘ 2: DÁN VĂN BẢN */}
          {contentMethod === "smart_ai" && (
            <div className="flex-1 min-h-0 flex flex-col">
              {/* Action Banner */}
              <div className="p-3 mb-2 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3 flex-wrap shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-blue-600 shrink-0" />
                  <span className="text-xs font-medium text-slate-700">
                    {textDetectedCount > 0 ? (
                      <span>
                        Đã nhận diện <strong className="text-slate-900">{textDetectedCount}</strong>{" "}
                        {moduleType === "vocabulary" ? "từ vựng" : "câu hỏi"}
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        Dán danh sách vào khung bên dưới để tự động bóc tách và nạp vào danh sách thẻ
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {textDetectedCount > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplyAiText("append")}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg shadow-2xs transition-all cursor-pointer ${
                          moduleType === "vocabulary"
                            ? "bg-blue-600 hover:bg-blue-700 text-white"
                            : "bg-[#FFB800] hover:bg-[#E5A600] text-[#071F43]"
                        }`}
                      >
                        <Plus size={14} />
                        <span>
                          {isCurrentMasterEmpty
                            ? `Nạp vào danh sách (${textDetectedCount})`
                            : `+ Nạp tiếp vào danh sách (${textDetectedCount})`}
                        </span>
                      </button>

                      {!isCurrentMasterEmpty && (
                        <button
                          type="button"
                          onClick={() => handleApplyAiText("replace")}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                          title="Thay thế toàn bộ danh sách thẻ hiện tại bằng nội dung vừa dán"
                        >
                          Thay thế danh sách
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <textarea
                value={moduleRawText}
                onChange={(e) => setModuleRawText(e.target.value)}
                placeholder={
                  moduleType === "vocabulary"
                    ? "Dán danh sách từ vựng vào đây theo định dạng:\ncollaborate - v - cộng tác, hợp tác - We need to collaborate.\nefficient - adj - có hiệu quả - It makes work efficient."
                    : "1. The manager decided to ______ the meeting.\nA. postpone\nB. postponement\nC. postponing\nD. postponed\nĐáp án: A\nGiải thích: Sau to là động từ nguyên mẫu."
                }
                className="flex-1 min-h-0 w-full p-4 text-xs sm:text-sm font-mono bg-white rounded-xl border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all shadow-2xs leading-relaxed resize-none"
              />
            </div>
          )}

          {/* CHẾ ĐỘ 3: FILE EXCEL */}
          {contentMethod === "excel" && (
            <div className="flex-1 min-h-0 flex flex-col">
              <input
                type="file"
                ref={fileInputRef}
                accept=".xlsx, .xls, .csv"
                onChange={handleExcelFileSelect}
                className="hidden"
              />

              {!excelFile ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex-1 flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl cursor-pointer transition-all text-center bg-white group ${
                    moduleType === "vocabulary"
                      ? "border-slate-300 hover:border-blue-500 hover:bg-blue-50/20"
                      : "border-slate-300 hover:border-amber-500 hover:bg-amber-50/20"
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-105 transition-transform ${
                      moduleType === "vocabulary"
                        ? "bg-blue-50 text-[var(--color-primary)]"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <Upload size={26} />
                  </div>
                  <span
                    className={`text-sm font-bold text-slate-800 transition-colors ${
                      moduleType === "vocabulary" ? "group-hover:text-blue-700" : "group-hover:text-amber-700"
                    }`}
                  >
                    {moduleType === "vocabulary"
                      ? "Kéo thả hoặc bấm vào đây để chọn file Excel từ vựng"
                      : "Kéo thả hoặc bấm vào đây để chọn file Excel đề thi"}
                  </span>
                  <p className="text-xs text-slate-500 mt-1.5 max-w-sm m-0">
                    {moduleType === "vocabulary"
                      ? "Hỗ trợ file .xlsx, .xls hoặc .csv chứa cột từ, loại từ, nghĩa và ví dụ"
                      : "Hỗ trợ file .xlsx, .xls hoặc .csv gồm các cột Câu hỏi, 4 lựa chọn (A, B, C, D), Đáp án đúng và Giải thích"}
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (moduleType === "vocabulary") {
                          downloadVocabExcelTemplate();
                        } else {
                          downloadExamExcelTemplate();
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download size={13} className="text-slate-500" />
                      <span>Tải file Excel mẫu chuẩn (.xlsx)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col justify-start">
                  {excelLoading && (
                    <div className="flex items-center justify-center gap-2.5 p-8 text-sm text-blue-700 bg-white rounded-2xl border border-blue-100 shadow-2xs">
                      <Loader2 size={18} className="animate-spin text-blue-600" />
                      <span>Đang đọc và phân tích file Excel...</span>
                    </div>
                  )}

                  {excelError && (
                    <div className="p-5 text-sm text-amber-900 bg-amber-50 rounded-2xl border border-amber-200 shadow-2xs space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle size={18} className="shrink-0 text-amber-600 mt-0.5" />
                        <div>
                          <p className="font-semibold text-amber-900 m-0">Không thể phân tích file Excel</p>
                          <p className="text-xs text-amber-800 m-0 mt-1">{excelError}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleResetExcel}
                          className="px-3 py-1 text-xs font-semibold rounded-lg bg-amber-200/80 hover:bg-amber-200 text-amber-900 transition-colors cursor-pointer"
                        >
                          Chọn file khác
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (moduleType === "vocabulary") downloadVocabExcelTemplate();
                            else downloadExamExcelTemplate();
                          }}
                          className="px-3 py-1 text-xs font-medium rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-50 transition-colors cursor-pointer"
                        >
                          Tải file mẫu chuẩn
                        </button>
                      </div>
                    </div>
                  )}

                  {!excelLoading && !excelError && excelDetectedCount > 0 && (
                    <div className="flex-1 min-h-0 flex flex-col gap-3">
                      {/* Header Thao tác nạp */}
                      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-4 flex-wrap shrink-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                            <Check size={20} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-800 truncate">{excelFile.name}</span>
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 shrink-0">
                                {excelDetectedCount} {moduleType === "vocabulary" ? "từ vựng" : "câu hỏi"} hợp lệ
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 m-0 mt-0.5">
                              {!isCurrentMasterEmpty
                                ? `Danh sách chính đang có ${masterCount} thẻ. Bạn có thể nạp tiếp vào danh sách hoặc thay thế.`
                                : "Dữ liệu đã sẵn sàng để đưa vào danh sách thẻ chỉnh sửa."}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleResetExcel}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                          >
                            Đổi file
                          </button>

                          <button
                            type="button"
                            onClick={() => handleApplyExcelData("append")}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg shadow-2xs transition-all cursor-pointer ${
                              moduleType === "vocabulary"
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-[#FFB800] hover:bg-[#E5A600] text-[#071F43]"
                            }`}
                          >
                            <Plus size={14} />
                            <span>
                              {isCurrentMasterEmpty
                                ? `Nạp vào danh sách (${excelDetectedCount})`
                                : `+ Nạp tiếp vào danh sách (${excelDetectedCount})`}
                            </span>
                          </button>

                          {!isCurrentMasterEmpty && (
                            <button
                              type="button"
                              onClick={() => handleApplyExcelData("replace")}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                              title="Xóa danh sách hiện tại và thay thế bằng dữ liệu từ file Excel này"
                            >
                              Thay thế danh sách
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Xem trước một vài dòng đầu */}
                      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col shadow-2xs">
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between shrink-0">
                          <span className="text-xs font-semibold text-slate-600">
                            Xem trước dữ liệu nhận diện (hiển thị tối đa 5 {moduleType === "vocabulary" ? "từ" : "câu"})
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Bấm &ldquo;+ Nạp tiếp vào danh sách&rdquo; để xem và chỉnh sửa toàn bộ
                          </span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                          {moduleType === "vocabulary" ? (
                            excelParsedVocab.slice(0, 5).map((item, idx) => (
                              <div
                                key={idx}
                                className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 flex items-start gap-2.5"
                              >
                                <span className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-500 font-bold flex items-center justify-center shrink-0 text-[11px]">
                                  {idx + 1}
                                </span>
                                <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div>
                                    <span className="font-bold text-slate-900">{item.word}</span>
                                    {item.pos && (
                                      <span className="ml-1 text-[11px] text-slate-500 italic">({item.pos})</span>
                                    )}
                                  </div>
                                  <div className="text-slate-700 truncate">{item.meaning}</div>
                                  <div className="text-slate-500 italic truncate">{item.example || "—"}</div>
                                </div>
                              </div>
                            ))
                          ) : (
                            excelParsedExam.slice(0, 5).map((item, idx) => {
                              const letters = ["A", "B", "C", "D"];
                              return (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 space-y-1.5"
                                >
                                  <div className="flex items-start gap-2">
                                    <span className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-500 font-bold flex items-center justify-center shrink-0 text-[11px]">
                                      {idx + 1}
                                    </span>
                                    <span className="font-semibold text-slate-900 flex-1">{item.question}</span>
                                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-1.5 py-0.5 rounded">
                                      Đáp án: {letters[item.answer]}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pl-8">
                                    {item.options.map((opt, i) => (
                                      <span
                                        key={i}
                                        className={`px-2 py-0.5 rounded text-[11px] truncate ${
                                          i === item.answer
                                            ? "bg-emerald-50 text-emerald-800 font-bold border border-emerald-200"
                                            : "text-slate-600 bg-white border border-slate-100"
                                        }`}
                                      >
                                        {letters[i]}. {opt}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ROW 5: MODAL FOOTER */}
        <div className="px-5 sm:px-6 py-2.5 bg-white border-t border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            {detectedCount > 0 ? (
              <span className="font-medium text-slate-700">
                Đã sẵn sàng {detectedCount} {moduleType === "vocabulary" ? "từ vựng" : "câu hỏi"}
              </span>
            ) : (
              <span>
                {moduleType === "vocabulary"
                  ? "Nhập từ vựng hoặc tạo học phần trống để bổ sung sau"
                  : "Soạn câu hỏi hoặc tạo đề thi để bổ sung nội dung sau"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRequestClose}
              className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium text-xs sm:text-sm transition-colors cursor-pointer"
            >
              Hủy
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              className={`px-4 py-1.5 rounded-lg font-bold text-xs sm:text-sm shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer ${
                moduleType === "vocabulary"
                  ? "bg-[#0B2F64] hover:bg-[#071F43] text-white"
                  : "bg-[#FFB800] hover:bg-[#E5A600] text-[#071F43]"
              }`}
            >
              <span>
                {moduleType === "vocabulary"
                  ? detectedCount > 0
                    ? `Tạo học phần (${detectedCount} từ)`
                    : "Tạo học phần từ vựng"
                  : detectedCount > 0
                    ? `Tạo đề thi (${detectedCount} câu)`
                    : "Tạo đề thi trắc nghiệm"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    {confirmConfig && <ConfirmModal {...confirmConfig} />}
  </>
  );
}
