import { Question, ToeicExamConfig, ToeicTest } from "@/types";
import type { UnifiedStudyData } from "../hooks/useUnifiedTestDetail";

export interface ToeicPartMeta {
  part: number;
  name: string;
  enName: string;
  section: "listening" | "reading";
  defaultCount: number;
}

export const TOEIC_PART_META: ToeicPartMeta[] = [
  { part: 1, name: "Mô tả tranh", enName: "Photographs", section: "listening", defaultCount: 6 },
  { part: 2, name: "Hỏi & Đáp", enName: "Question-Response", section: "listening", defaultCount: 25 },
  { part: 3, name: "Đoạn hội thoại", enName: "Conversations", section: "listening", defaultCount: 39 },
  { part: 4, name: "Bài nói ngắn", enName: "Short Talks", section: "listening", defaultCount: 30 },
  { part: 5, name: "Điền vào câu", enName: "Incomplete Sentences", section: "reading", defaultCount: 30 },
  { part: 6, name: "Điền đoạn văn", enName: "Text Completion", section: "reading", defaultCount: 16 },
  { part: 7, name: "Đọc hiểu đoạn văn", enName: "Reading Comprehension", section: "reading", defaultCount: 54 },
];

export function resolveQuestionPart(part?: number): number {
  return typeof part === "number" && part >= 1 && part <= 7 ? part : 5;
}

export function resolveQuestionPartName(part?: number, partName?: string): string {
  if (partName && partName.trim()) return partName.trim();
  return `Part ${resolveQuestionPart(part)}`;
}

/**
 * Chuẩn hóa danh sách Question[] cho màn hình chi tiết TOEIC (hỗ trợ cả `tests` lẫn `study_modules` loại `real_exam`).
 */
export function buildToeicQuestionsFromUnifiedItem(
  item: Pick<UnifiedStudyData, "source" | "isRealExam" | "mcQuestions" | "rawTestData"> | null | undefined
): Question[] {
  if (!item) return [];

  if (item.rawTestData?.questions && item.rawTestData.questions.length > 0) {
    return item.rawTestData.questions.map((q, idx) => {
      const resolvedPart = resolveQuestionPart(q.part);
      return {
        ...q,
        id: q.id || idx + 1,
        part: resolvedPart,
        partName: resolveQuestionPartName(resolvedPart, q.partName),
      };
    });
  }

  if (item.isRealExam && Array.isArray(item.mcQuestions) && item.mcQuestions.length > 0) {
    return item.mcQuestions.map((q, idx) => {
      const resolvedPart = resolveQuestionPart(q.part);
      return {
        id: idx + 1,
        part: resolvedPart,
        partName: resolveQuestionPartName(resolvedPart, q.partName),
        groupId: q.groupId,
        passage: q.passage,
        passageTitle: q.passageTitle,
        imageUrl: q.imageUrl,
        audioUrl: q.audioUrl,
        transcript: q.transcript ?? null,
        question: q.question,
        options: q.options || [],
        answer: typeof q.answer === "number" ? q.answer : 0,
        explanation: q.explanation || "",
      };
    });
  }

  return [];
}

/**
 * Đếm số lượng câu hỏi theo từng Part 1..7.
 */
export function getPartQuestionCounts(questions: Question[]): Record<number, number> {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  if (!Array.isArray(questions)) return counts;
  for (const q of questions) {
    const p = resolveQuestionPart(q.part);
    counts[p] = (counts[p] || 0) + 1;
  }
  return counts;
}

/**
 * Tìm Part đầu tiên có câu hỏi (> 0) để tự động chọn khi mở trang chi tiết.
 */
export function getDefaultActivePart(questions: Question[]): number {
  const counts = getPartQuestionCounts(questions);
  for (let p = 1; p <= 7; p++) {
    if ((counts[p] || 0) > 0) return p;
  }
  return 1;
}

/**
 * Tính thời lượng gợi ý (phút) cho bài thi TOEIC theo số câu hoặc chuẩn đề.
 */
export function computeDefaultToeicMinutes(
  test: Pick<ToeicTest, "timeLimit" | "questions"> | null | undefined,
  selectedQuestionCount: number,
  isFullTestSelected: boolean
): number {
  const totalCount = test?.questions?.length || 0;
  if (isFullTestSelected) {
    if (test?.timeLimit && test.timeLimit > 0) return test.timeLimit;
    if (totalCount >= 180) return 120;
  }
  if (test?.timeLimit && test.timeLimit > 0 && totalCount > 0 && selectedQuestionCount > 0) {
    const proportional = Math.round((selectedQuestionCount / totalCount) * test.timeLimit);
    return Math.max(5, proportional);
  }
  if (selectedQuestionCount >= 180) return 120;
  return Math.max(5, Math.ceil(Math.max(1, selectedQuestionCount) * 0.75));
}

/**
 * Xây dựng URL điều hướng vào phòng thi `/exam/[id]` từ cấu hình TOEIC thực chiến.
 */
export function buildToeicExamUrl(
  targetId: string,
  config: ToeicExamConfig,
  options?: {
    allAvailableParts?: number[];
    folderId?: string;
    moduleId?: string;
  }
): string {
  const params = new URLSearchParams();
  params.set("mode", config.mode);

  const available = options?.allAvailableParts || [];
  const selected = config.selectedParts.filter((p) => p >= 1 && p <= 7);
  const isFullSelected =
    selected.length === 0 ||
    (available.length > 0 &&
      available.every((p) => selected.includes(p)) &&
      selected.length === available.length);

  if (!isFullSelected && selected.length > 0) {
    if (selected.length === 1) {
      params.set("part", String(selected[0]));
    } else {
      params.set("parts", [...selected].sort((a, b) => a - b).join(","));
    }
  }

  if (config.questionLimit && config.questionLimit > 0) {
    params.set("limit", String(config.questionLimit));
  }

  if (config.mode === "simulation") {
    if (config.timeLimitMinutes && config.timeLimitMinutes > 0) {
      params.set("timeLimit", String(config.timeLimitMinutes));
    }
  } else {
    params.set(
      "timeLimit",
      config.timeLimitMinutes && config.timeLimitMinutes > 0
        ? String(config.timeLimitMinutes)
        : "unlimited"
    );
  }

  params.set("shuffle", config.shuffle ? "true" : "false");

  if (options?.folderId) params.set("folderId", options.folderId);
  if (options?.moduleId) params.set("moduleId", options.moduleId);

  return `/exam/${encodeURIComponent(targetId)}?${params.toString()}`;
}

export interface ToeicHeroMetadata {
  isFullTest: boolean;
  availableParts: number[];
  listeningCount: number;
  readingCount: number;
  partSummaryLabel: string;
  categoryBadgeLabel: string;
  formatBadgeLabel: string | null;
}

/**
 * Chuẩn hóa nhãn phạm vi bài thi (Full Test vs theo Part) để Hero Banner không gắn nhầm nhãn Full Test cho đề 1 Part.
 */
export function resolveToeicHeroMetadata(params: {
  totalQuestions: number;
  partCounts: Record<number, number>;
  category?: string;
}): ToeicHeroMetadata {
  const { totalQuestions, partCounts, category } = params;
  const availableParts = [1, 2, 3, 4, 5, 6, 7].filter((p) => (partCounts[p] || 0) > 0);
  const listeningCount =
    (partCounts[1] || 0) + (partCounts[2] || 0) + (partCounts[3] || 0) + (partCounts[4] || 0);
  const readingCount = (partCounts[5] || 0) + (partCounts[6] || 0) + (partCounts[7] || 0);

  const isFullTest =
    totalQuestions >= 150 ||
    (listeningCount > 0 && readingCount > 0 && availableParts.length >= 4);

  let partSummaryLabel = "TOEIC";
  if (availableParts.length === 1) {
    partSummaryLabel = `Part ${availableParts[0]}`;
  } else if (availableParts.length > 1) {
    const first = availableParts[0];
    const last = availableParts[availableParts.length - 1];
    const isContiguous = last - first + 1 === availableParts.length;
    partSummaryLabel = isContiguous ? `Part ${first}–${last}` : `Part ${availableParts.join(", ")}`;
  }

  const rawCategory = (category || "").trim();
  const categoryClaimsFull = /\bfull\s*test\b/i.test(rawCategory);

  let categoryBadgeLabel = "TOEIC Full Test";
  if (!isFullTest) {
    if (
      rawCategory &&
      !categoryClaimsFull &&
      /part\s*\d|chuyên đề|luyện đề/i.test(rawCategory)
    ) {
      categoryBadgeLabel = rawCategory;
    } else if (availableParts.length === 1) {
      categoryBadgeLabel = `Luyện đề Part ${availableParts[0]}`;
    } else if (availableParts.length > 1) {
      categoryBadgeLabel = `Luyện đề ${partSummaryLabel}`;
    } else if (rawCategory && !categoryClaimsFull) {
      categoryBadgeLabel = rawCategory;
    } else {
      categoryBadgeLabel = "Luyện đề TOEIC";
    }
  }

  let formatBadgeLabel: string | null = null;
  if (isFullTest || (listeningCount > 0 && readingCount > 0)) {
    formatBadgeLabel = "Listening & Reading";
  } else if (listeningCount > 0) {
    formatBadgeLabel = "Listening";
  } else if (readingCount > 0) {
    formatBadgeLabel = "Reading";
  }

  return {
    isFullTest,
    availableParts,
    listeningCount,
    readingCount,
    partSummaryLabel,
    categoryBadgeLabel,
    formatBadgeLabel,
  };
}

export interface HeroActionVisibility {
  showBookmark: boolean;
  showSaveToModule: boolean;
  showCloneModule: boolean;
  showShare: boolean;
  showVisibilityToggle: boolean;
  showSettings: boolean;
}

/**
 * Xác định bộ nút thao tác phụ duy nhất cho Hero Banner (loại trừ trùng lặp Lưu thành học phần vs Sao chép).
 */
export function resolveHeroActionVisibility(
  item: Pick<UnifiedStudyData, "source" | "isOwner" | "canManage">
): HeroActionVisibility {
  return {
    showBookmark: true,
    showSaveToModule: item.source === "test",
    showCloneModule: item.source === "module" && !item.isOwner,
    showShare: true,
    showVisibilityToggle: item.source === "module" && item.isOwner,
    showSettings: Boolean(item.canManage),
  };
}
