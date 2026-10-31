import { Question } from "@/types";
import {
  WordMasteryStage,
  LearnQuestionType,
  LearnQueueItem,
} from "../types";
import {
  generateEnglishDistractors,
  generateVietnameseDistractors,
  TOEIC_WORD_MEANINGS_VI,
} from "@/features/exam/utils/distractorGenerator";

/**
 * Normalizes user input and expected answers by stripping punctuation,
 * collapsing multiple whitespace characters, and converting to lowercase.
 */
export function normalizeAnswer(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Shuffles an array in place using the Fisher-Yates algorithm.
 */
export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Partitions a list of questions into rounds of a specified size.
 * Clamps round size to at least 1 and handles empty or short question sets safely.
 */
export function partitionIntoRounds(
  questions: Question[],
  roundSize: number
): Question[][] {
  if (!questions || questions.length === 0) return [];
  const size = Math.max(1, Math.floor(roundSize || 5));
  const rounds: Question[][] = [];
  for (let i = 0; i < questions.length; i += size) {
    rounds.push(questions.slice(i, i + size));
  }
  return rounds;
}

/**
 * Evaluates whether a user's answer matches the expected answer.
 * - For Multiple Choice: allows exact match or matches after stripping label prefixes (e.g. "A. apple" vs "apple").
 * - For Written: performs case-insensitive, punctuation-stripped matching, and supports slash-separated variants.
 */
export function evaluateAnswer(
  userAnswer: string,
  expectedAnswer: string,
  isMultipleChoice: boolean
): boolean {
  if (userAnswer === undefined || userAnswer === null || expectedAnswer === undefined || expectedAnswer === null) {
    return false;
  }

  const cleanUserRaw = userAnswer.trim();
  const cleanExpectedRaw = expectedAnswer.trim();

  if (isMultipleChoice) {
    if (cleanUserRaw.toLowerCase() === cleanExpectedRaw.toLowerCase()) {
      return true;
    }
    // Strip common option label prefixes such as "A. ", "1. ", "B) "
    const strippedUser = cleanUserRaw.replace(/^[a-d1-4][.)]\s*/i, "").toLowerCase();
    const strippedExpected = cleanExpectedRaw.replace(/^[a-d1-4][.)]\s*/i, "").toLowerCase();
    return strippedUser.length > 0 && strippedUser === strippedExpected;
  }

  // Written answer evaluation
  const normUser = normalizeAnswer(cleanUserRaw);
  if (!normUser) return false;

  // Handle slash-separated acceptable variants, e.g., "color / colour"
  if (cleanExpectedRaw.includes("/")) {
    const variants = cleanExpectedRaw.split("/").map((v) => normalizeAnswer(v));
    if (variants.some((v) => v === normUser)) {
      return true;
    }
  }

  const normExpected = normalizeAnswer(cleanExpectedRaw);
  return normUser === normExpected;
}

/**
 * Calculates the next WordMasteryStage based on the current stage and answer correctness.
 * - Correct: not_studied -> familiar -> mastered
 * - Incorrect: not_studied -> not_studied, familiar -> familiar, mastered -> familiar
 */
export function calculateMasteryTransitions(
  currentStage: WordMasteryStage,
  isCorrect: boolean
): WordMasteryStage {
  if (isCorrect) {
    if (currentStage === "not_studied") return "familiar";
    if (currentStage === "familiar") return "mastered";
    return "mastered";
  } else {
    if (currentStage === "mastered") return "familiar";
    return currentStage;
  }
}

/**
 * Builds a LearnQueueItem from a raw Question, generating distractors if needed.
 * Strictly uses the question's own distractors or pre-defined options.
 * When fallback is needed, uses dictionary/algorithmic generator with an empty pool.
 * Under NO circumstances are distractors drawn from other questions in the study module.
 */
export function buildQueueItem(
  question: Question,
  targetType: LearnQuestionType,
  _allQuestions: Question[] = [],
  promptDirection: "vi_to_en" | "en_to_vi" | "bilingual" = "vi_to_en"
): LearnQueueItem {
  void _allQuestions;
  const englishWord = (question.word || question.targetWord || question.question || "").trim();
  const vietnameseMeaning = (question.meaning || question.question || "").trim();

  // Handle standard exam questions (options present, no dedicated vocab word/meaning)
  if (!question.word && !question.meaning && question.options && question.options.length > 0) {
    const answerIdx = typeof question.answer === "number" ? question.answer : 0;
    const standardAnswer = question.options[answerIdx] || question.options[0] || "";
    return {
      questionId: question.id,
      questionType: targetType,
      prompt: question.question,
      correctAnswer: standardAnswer,
      options: targetType === "mc" ? [...question.options] : undefined,
      pos: question.pos,
      ipa: question.ipa,
      meaning: question.meaning,
      example: question.example,
      exampleVi: question.exampleVi,
    };
  }

  // Determine effective prompt direction
  let effectiveDirection = promptDirection;
  if (englishWord.startsWith("-")) {
    // Với quy tắc đuôi từ loại (hậu tố như -tion, -ance), câu hỏi luôn là đuôi từ và đáp án là loại từ
    effectiveDirection = "en_to_vi";
  } else if (promptDirection === "bilingual") {
    if (targetType === "written") {
      effectiveDirection = "vi_to_en";
    } else {
      effectiveDirection = question.id % 2 === 0 ? "en_to_vi" : "vi_to_en";
    }
  }

  let prompt = "";
  let correctAnswer = "";

  if (effectiveDirection === "en_to_vi") {
    prompt = englishWord;
    correctAnswer = vietnameseMeaning;
  } else {
    prompt = vietnameseMeaning;
    correctAnswer = englishWord;
  }

  let options: string[] | undefined = undefined;

  if (targetType === "mc") {
    // 1. If question already has multiple choices that include correctAnswer, use them directly
    if (
      question.options &&
      question.options.length >= 2 &&
      question.options.some((opt) => evaluateAnswer(opt, correctAnswer, true))
    ) {
      options = shuffleArray([...question.options]);
    } else {
      const distractors: string[] = [];

      // 2. Strictly use the question's own distractors
      if (question.distractors && Array.isArray(question.distractors)) {
        for (const rawDist of question.distractors) {
          const dist = (rawDist || "").trim();
          if (!dist) continue;

          let candidate = dist;
          if (effectiveDirection === "en_to_vi") {
            const lowerDist = dist.toLowerCase();
            if (TOEIC_WORD_MEANINGS_VI[lowerDist]) {
              candidate = TOEIC_WORD_MEANINGS_VI[lowerDist];
            }
          }

          if (
            candidate &&
            candidate.toLowerCase() !== correctAnswer.toLowerCase() &&
            !distractors.some((d) => d.toLowerCase() === candidate.toLowerCase())
          ) {
            distractors.push(candidate);
            if (distractors.length >= 3) break;
          }
        }
      }

      // 3. Fallback: If fewer than 3 distractors, generate algorithmic/dictionary distractors
      // IMPORTANT: DO NOT pull from allQuestions (never borrow words from other questions in the study module)
      if (distractors.length < 3) {
        if (effectiveDirection === "en_to_vi") {
          const generatedVi = generateVietnameseDistractors(
            correctAnswer,
            question.pos,
            [], // Empty pool: strictly avoid picking other vocabulary items from the module
            englishWord,
            question.distractors
          );
          for (const cand of generatedVi) {
            const clean = (cand || "").trim();
            if (
              clean &&
              clean.toLowerCase() !== correctAnswer.toLowerCase() &&
              !distractors.some((d) => d.toLowerCase() === clean.toLowerCase())
            ) {
              distractors.push(clean);
              if (distractors.length >= 3) break;
            }
          }
        } else {
          const generatedEn = generateEnglishDistractors(
            correctAnswer,
            question.pos,
            [] // Empty pool: strictly avoid picking other vocabulary items from the module
          );
          for (const cand of generatedEn) {
            const clean = (cand || "").trim();
            if (
              clean &&
              clean.toLowerCase() !== correctAnswer.toLowerCase() &&
              !distractors.some((d) => d.toLowerCase() === clean.toLowerCase())
            ) {
              distractors.push(clean);
              if (distractors.length >= 3) break;
            }
          }
        }
      }

      // Combine correct answer with distractors and shuffle
      options = shuffleArray([correctAnswer, ...distractors]);
    }
  }

  return {
    questionId: question.id,
    questionType: targetType,
    prompt,
    correctAnswer,
    options,
    pos: question.pos,
    ipa: question.ipa,
    meaning: question.meaning,
    example: question.example,
    exampleVi: question.exampleVi,
  };
}


/**
 * Generates a masked hint like "Acc_______" for vocabulary recall.
 * Shows first few characters (1-3 letters based on length) and masks the rest with underscores.
 */
export function generateMaskedHint(word?: string): string {
  if (!word) return "";
  const clean = word.trim();
  if (!clean) return "";

  const segments = clean.split(/(\s+|-)/);
  return segments
    .map((segment) => {
      if (/^\s+$/.test(segment) || segment === "-") return segment;
      const len = segment.length;
      let visibleCount = 1;
      if (len >= 7) {
        visibleCount = 3;
      } else if (len >= 4) {
        visibleCount = 2;
      }
      visibleCount = Math.min(visibleCount, Math.max(1, len - 1));
      const visiblePart = segment.slice(0, visibleCount);
      const formattedVisible =
        visiblePart.charAt(0).toUpperCase() + visiblePart.slice(1).toLowerCase();
      const maskedPart = "_".repeat(len - visibleCount);
      return formattedVisible + maskedPart;
    })
    .join("");
}
