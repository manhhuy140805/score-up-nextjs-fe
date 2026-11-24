import { Question, UserAnswers } from "@/types";

export interface FilteredPaletteItem {
  question: Question;
  originalIndex: number;
}

export interface PartStatItem {
  total: number;
  answered: number;
}

/**
 * Phân nhóm mảng câu hỏi theo 7 Part chuẩn TOEIC (Part 1 -> Part 7)
 */
export function groupQuestionsByPart(questions: Question[]): Record<number, Question[]> {
  const grouped: Record<number, Question[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
    7: [],
  };

  if (!Array.isArray(questions)) return grouped;

  questions.forEach((q) => {
    const partNum = q.part && q.part >= 1 && q.part <= 7 ? q.part : 1;
    if (!grouped[partNum]) grouped[partNum] = [];
    grouped[partNum].push(q);
  });

  return grouped;
}

/**
 * Tính số câu đã làm và tổng số câu theo từng Part
 */
export function getPartStats(
  questions: Question[],
  userAnswers: UserAnswers = {}
): Record<number, PartStatItem> {
  const stats: Record<number, PartStatItem> = {
    1: { total: 0, answered: 0 },
    2: { total: 0, answered: 0 },
    3: { total: 0, answered: 0 },
    4: { total: 0, answered: 0 },
    5: { total: 0, answered: 0 },
    6: { total: 0, answered: 0 },
    7: { total: 0, answered: 0 },
  };

  if (!Array.isArray(questions)) return stats;

  questions.forEach((q) => {
    const partNum = q.part && q.part >= 1 && q.part <= 7 ? q.part : 1;
    if (!stats[partNum]) {
      stats[partNum] = { total: 0, answered: 0 };
    }
    stats[partNum].total += 1;

    const ansVal = userAnswers[q.id];
    if (ansVal !== undefined && ansVal !== null && String(ansVal).trim() !== "") {
      stats[partNum].answered += 1;
    }
  });

  return stats;
}

/**
 * Lọc danh sách câu hỏi theo Tab Part (0 = Tất cả câu, 1..7 = Theo Part)
 * Giữ nguyên `originalIndex` trong đề thi để hỗ trợ nhảy trực tiếp tới câu hỏi
 */
export function filterPaletteQuestions(
  questions: Question[],
  activePartTab: number = 0
): FilteredPaletteItem[] {
  if (!Array.isArray(questions)) return [];

  const items: FilteredPaletteItem[] = [];

  questions.forEach((q, idx) => {
    const partNum = q.part && q.part >= 1 && q.part <= 7 ? q.part : 1;
    if (activePartTab === 0 || partNum === activePartTab) {
      items.push({
        question: q,
        originalIndex: idx,
      });
    }
  });

  return items;
}
