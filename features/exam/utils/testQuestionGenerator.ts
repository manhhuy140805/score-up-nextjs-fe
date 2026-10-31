import { Question, TestConfig } from "@/types";
import { TestSheetQuestion } from "../types";
import { getMeaningFromQuestion } from "./textHelpers";
import {
  generateEnglishDistractors,
  generateVietnameseDistractors,
} from "./distractorGenerator";

function shuffleArray<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickRandomItems<T>(items: T[], count: number): T[] {
  if (count <= 0 || items.length === 0) return [];
  const shuffled = shuffleArray(items);
  return shuffled.slice(0, Math.min(count, items.length));
}

function buildTestMcQuestion(
  q: Question,
  allPool: Question[],
  direction: "vi_en" | "en_vi",
  uniqueId: number,
  itemIndex: number
): TestSheetQuestion {
  const correctWord = q.word || q.question;
  const correctMeaning = getMeaningFromQuestion(q);
  const letters = ["A", "B", "C", "D"];

  if (direction === "vi_en") {
    let pickedDistractors: string[] = [];
    if (q.distractors && q.distractors.length >= 3) {
      pickedDistractors = q.distractors.slice(0, 3);
    } else {
      pickedDistractors = generateEnglishDistractors(
        correctWord,
        q.pos,
        allPool
      );
    }

    const optionsArray = shuffleArray([correctWord, ...pickedDistractors]);
    const answerIndex = optionsArray.findIndex(
      (opt) => opt.toLowerCase() === correctWord.toLowerCase()
    );

    return {
      ...q,
      id: uniqueId,
      displayPrompt: correctMeaning,
      targetWord: correctWord,
      targetMeaning: correctMeaning,
      partLabel: "Trắc nghiệm: Việt - Anh",
      modeDirection: "vi_en",
      options: optionsArray.map((opt, idx) => `${letters[idx]}. ${opt}`),
      rawOptionWords: optionsArray,
      answer: answerIndex >= 0 ? answerIndex : 0,
      explanation: `Từ đúng: "${correctWord}" mang nghĩa "${correctMeaning}".`,
      questionType: "mc",
      itemIndex,
    };
  } else {
    // en_vi
    const pickedDistractors = generateVietnameseDistractors(
      correctMeaning,
      q.pos,
      allPool,
      correctWord,
      q.distractors
    );

    const optionsArray = shuffleArray([correctMeaning, ...pickedDistractors]);
    const answerIndex = optionsArray.findIndex(
      (opt) => opt.toLowerCase() === correctMeaning.toLowerCase()
    );

    return {
      ...q,
      id: uniqueId,
      displayPrompt: correctWord,
      targetWord: correctWord,
      targetMeaning: correctMeaning,
      partLabel: "Trắc nghiệm: Anh - Việt",
      modeDirection: "en_vi",
      options: optionsArray.map((opt, idx) => `${letters[idx]}. ${opt}`),
      rawOptionWords: optionsArray,
      answer: answerIndex >= 0 ? answerIndex : 0,
      explanation: `Từ "${correctWord}" mang nghĩa: "${correctMeaning}".`,
      questionType: "mc",
      itemIndex,
    };
  }
}

function buildTestEssayQuestion(
  q: Question,
  direction: "vi_en" | "en_vi",
  uniqueId: number,
  itemIndex: number
): TestSheetQuestion {
  const correctWord = q.word || q.question;
  const correctMeaning = getMeaningFromQuestion(q);

  if (direction === "vi_en") {
    return {
      ...q,
      id: uniqueId,
      displayPrompt: correctMeaning,
      targetWord: correctWord,
      targetMeaning: correctMeaning,
      expectedAnswer: correctWord,
      partLabel: "Tự luận: Việt - Anh",
      modeDirection: "vi_en",
      options: [],
      answer: 0,
      explanation: `Từ vựng chính xác: "${correctWord}" mang nghĩa "${correctMeaning}".`,
      questionType: "essay",
      itemIndex,
    };
  } else {
    // en_vi
    return {
      ...q,
      id: uniqueId,
      displayPrompt: correctWord,
      targetWord: correctWord,
      targetMeaning: correctMeaning,
      expectedAnswer: correctMeaning,
      partLabel: "Tự luận: Anh - Việt",
      modeDirection: "en_vi",
      options: [],
      answer: 0,
      explanation: `Từ "${correctWord}" mang nghĩa chính xác: "${correctMeaning}".`,
      questionType: "essay",
      itemIndex,
    };
  }
}

/**
 * Sinh danh sách câu hỏi cho bài kiểm tra cuộn dọc toàn diện (Quizlet Test Mode)
 */
export function generateTestQuestions(
  rawQuestions: Question[],
  config: TestConfig
): TestSheetQuestion[] {
  if (!rawQuestions || rawQuestions.length === 0) return [];

  const maxAvailable = rawQuestions.length;
  const mcCount = Math.min(Math.max(0, config.mcCount || 0), maxAvailable);
  const essayCount = Math.min(Math.max(0, config.essayCount || 0), maxAvailable);

  const mcPool = pickRandomItems(rawQuestions, mcCount);
  const essayPool = pickRandomItems(rawQuestions, essayCount);

  // Sinh câu hỏi Trắc nghiệm
  const mcQuestions: TestSheetQuestion[] = mcPool.map((q, idx) => {
    let dir: "vi_en" | "en_vi" = "vi_en";
    if (config.ansLang === "en") {
      dir = "vi_en"; // Trả lời bằng tiếng Anh (nhìn tiếng Việt)
    } else if (config.ansLang === "vi") {
      dir = "en_vi"; // Trả lời bằng tiếng Việt (nhìn tiếng Anh)
    } else {
      dir = idx % 2 === 0 ? "vi_en" : "en_vi";
    }

    // Gán unique numeric ID
    const uniqueId = Number(`${q.id}100${idx + 1}`);
    return buildTestMcQuestion(q, rawQuestions, dir, uniqueId, 0);
  });

  // Sinh câu hỏi Tự luận
  const essayQuestions: TestSheetQuestion[] = essayPool.map((q, idx) => {
    let dir: "vi_en" | "en_vi" = "vi_en";
    if (config.ansLang === "en") {
      dir = "vi_en";
    } else if (config.ansLang === "vi") {
      dir = "en_vi";
    } else {
      dir = idx % 2 === 0 ? "vi_en" : "en_vi";
    }

    const uniqueId = Number(`${q.id}200${idx + 1}`);
    return buildTestEssayQuestion(q, dir, uniqueId, 0);
  });

  // Tổ chức danh sách câu hỏi (Xáo trộn vs Phân nhóm theo phần)
  let orderedQuestions: TestSheetQuestion[] = [];

  if (config.shuffle) {
    orderedQuestions = shuffleArray([...mcQuestions, ...essayQuestions]);
  } else {
    if (mcQuestions.length > 0) {
      mcQuestions[0].sectionTitle = `Phần 1: Câu hỏi trắc nghiệm (${mcQuestions.length} câu)`;
    }
    if (essayQuestions.length > 0) {
      const partNum = mcQuestions.length > 0 ? 2 : 1;
      essayQuestions[0].sectionTitle = `Phần ${partNum}: Câu hỏi tự luận viết (${essayQuestions.length} câu)`;
    }
    orderedQuestions = [...mcQuestions, ...essayQuestions];
  }

  // Đánh số thứ tự liên tục 1 ... N
  return orderedQuestions.map((q, idx) => ({
    ...q,
    itemIndex: idx + 1,
  }));
}
