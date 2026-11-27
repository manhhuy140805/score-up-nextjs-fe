import { Question, ToeicTest, UserAnswers } from "@/types";
import { TOEIC_PART_META } from "@/features/test-detail/utils/toeicExamHelpers";

export interface ToeicExamQueryOptions {
  partParam?: string | null;
  partsParam?: string | null;
  limitParam?: number | null;
  shuffleParam?: string | null;
  timeLimitParam?: string | null;
  isSimulationMode?: boolean;
  isRealExam?: boolean;
}

/**
 * Phân tích danh sách Part cần lọc từ query params `part` và `parts` (hỗ trợ 1..7).
 */
export function parseSelectedPartsParams(
  partParam?: string | null,
  partsParam?: string | null
): number[] {
  const partsSet = new Set<number>();

  if (partsParam && partsParam.trim()) {
    partsParam
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= 7)
      .forEach((n) => partsSet.add(n));
  }

  if (partParam && partParam.trim()) {
    const single = parseInt(partParam.trim(), 10);
    if (!isNaN(single) && single >= 1 && single <= 7) {
      partsSet.add(single);
    }
  }

  return Array.from(partsSet).sort((a, b) => a - b);
}

/**
 * Lọc, sắp xếp theo thứ tự chuẩn Part 1 -> Part 7 (nếu không shuffle), và giới hạn số câu hỏi.
 */
export function prepareExamQuestionPool(
  rawQuestions: Question[],
  options: ToeicExamQueryOptions
): {
  questions: Question[];
  selectedParts: number[];
  shouldShuffle: boolean;
} {
  const selectedParts = parseSelectedPartsParams(options.partParam, options.partsParam);
  let pool = Array.isArray(rawQuestions) ? [...rawQuestions] : [];

  // 1. Lọc theo Part trước khi shuffle & limit
  if (selectedParts.length > 0) {
    pool = pool.filter((q) => {
      const p = typeof q.part === "number" && q.part >= 1 && q.part <= 7 ? q.part : 5;
      return selectedParts.includes(p);
    });
  }

  // 2. Xác định có xáo trộn không:
  // Mặc định FALSE cho Full Test / thi thử chuẩn / đề TOEIC khi không truyền shuffle=true
  let shouldShuffle: boolean;
  if (options.shuffleParam === "true") {
    shouldShuffle = true;
  } else if (options.shuffleParam === "false") {
    shouldShuffle = false;
  } else {
    shouldShuffle = !(options.isSimulationMode || options.isRealExam || selectedParts.length > 0);
  }

  if (shouldShuffle) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
  } else if (options.isSimulationMode || options.isRealExam || selectedParts.length > 0) {
    // Sắp xếp chuẩn theo Part tăng dần (1 -> 7), rồi theo ID tăng dần
    pool.sort((a, b) => {
      const partA = typeof a.part === "number" && a.part >= 1 && a.part <= 7 ? a.part : 5;
      const partB = typeof b.part === "number" && b.part >= 1 && b.part <= 7 ? b.part : 5;
      if (partA !== partB) return partA - partB;
      return (a.id || 0) - (b.id || 0);
    });
  }

  // 3. Áp dụng limit nếu có
  if (options.limitParam && options.limitParam > 0 && options.limitParam < pool.length) {
    pool = pool.slice(0, options.limitParam);
  }

  return { questions: pool, selectedParts, shouldShuffle };
}

/**
 * Tính thời lượng thi (giây) theo ưu tiên:
 * 1) query `timeLimit=<minutes>`
 * 2) `foundTest.timeLimit * 60` khi làm Full Test (không cắt lọc)
 * 3) fallback `Math.max(600, count * 45)`
 */
export function resolveExamDurationSeconds(
  test: Pick<ToeicTest, "timeLimit" | "questions"> | null | undefined,
  filteredCount: number,
  options: {
    timeLimitParam?: string | null;
    selectedPartsCount?: number;
    limitParam?: number | null;
  }
): number {
  if (options.timeLimitParam && options.timeLimitParam !== "unlimited") {
    const mins = parseFloat(options.timeLimitParam);
    if (!isNaN(mins) && mins > 0) {
      return Math.round(mins * 60);
    }
  }

  const fullCount = test?.questions?.length || 0;
  const isFullPool =
    (!options.selectedPartsCount || options.selectedPartsCount === 0) &&
    (!options.limitParam || options.limitParam >= fullCount);

  if (isFullPool && test?.timeLimit && test.timeLimit > 0) {
    return Math.round(test.timeLimit * 60);
  }

  return Math.max(600, filteredCount * 45);
}

export interface PartResultBreakdownItem {
  part: number;
  partName: string;
  enName: string;
  section: "listening" | "reading";
  total: number;
  correct: number;
  answered: number;
  accuracyPct: number;
}

/**
 * Thống kê kết quả chi tiết theo từng Part 1..7.
 */
export function computeToeicPartResultBreakdown(
  questions: Question[],
  solvedQuestionIds: Set<number>,
  answers: UserAnswers = {}
): PartResultBreakdownItem[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];

  const buckets: Record<number, { total: number; correct: number; answered: number }> = {};

  for (const q of questions) {
    const partNum = typeof q.part === "number" && q.part >= 1 && q.part <= 7 ? q.part : 5;
    if (!buckets[partNum]) {
      buckets[partNum] = { total: 0, correct: 0, answered: 0 };
    }
    buckets[partNum].total += 1;
    if (solvedQuestionIds.has(q.id)) {
      buckets[partNum].correct += 1;
    }
    if (answers[q.id] !== undefined && answers[q.id] !== null && String(answers[q.id]).trim() !== "") {
      buckets[partNum].answered += 1;
    }
  }

  return TOEIC_PART_META.filter((meta) => (buckets[meta.part]?.total || 0) > 0).map((meta) => {
    const b = buckets[meta.part];
    return {
      part: meta.part,
      partName: `Part ${meta.part}: ${meta.name}`,
      enName: meta.enName,
      section: meta.section,
      total: b.total,
      correct: b.correct,
      answered: b.answered,
      accuracyPct: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
    };
  });
}

/**
 * Quy đổi ước tính điểm Listening (5..495) & Reading (5..495) dựa trên câu hỏi thực tế theo Part 1-4 và Part 5-7.
 */
export function estimateToeicSectionScores(
  questions: Question[],
  solvedQuestionIds: Set<number>
): {
  listeningTotal: number;
  listeningCorrect: number;
  listeningScore: number | null;
  readingTotal: number;
  readingCorrect: number;
  readingScore: number | null;
  estimatedTotalScore: number;
} {
  let listeningTotal = 0;
  let listeningCorrect = 0;
  let readingTotal = 0;
  let readingCorrect = 0;

  for (const q of questions) {
    const p = typeof q.part === "number" && q.part >= 1 && q.part <= 7 ? q.part : 5;
    const isCorrect = solvedQuestionIds.has(q.id);
    if (p <= 4) {
      listeningTotal += 1;
      if (isCorrect) listeningCorrect += 1;
    } else {
      readingTotal += 1;
      if (isCorrect) readingCorrect += 1;
    }
  }

  const listeningScore =
    listeningTotal > 0
      ? Math.min(495, Math.max(5, Math.round(5 + (listeningCorrect / listeningTotal) * 490)))
      : null;

  const readingScore =
    readingTotal > 0
      ? Math.min(495, Math.max(5, Math.round(5 + (readingCorrect / readingTotal) * 490)))
      : null;

  const estimatedTotalScore =
    (listeningScore ?? 0) + (readingScore ?? 0);

  return {
    listeningTotal,
    listeningCorrect,
    listeningScore,
    readingTotal,
    readingCorrect,
    readingScore,
    estimatedTotalScore,
  };
}
