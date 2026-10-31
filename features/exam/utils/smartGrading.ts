import { TestSheetQuestion, TestGradingResult, GradedQuestionItem } from "../types";

/**
 * Chuẩn hóa chuỗi văn bản:
 * - trim khoảng trắng hai đầu
 * - chuyển chữ thường
 * - loại bỏ dấu câu thừa ở cuối (như ., ?, !, ", ')
 * - gộp nhiều khoảng trắng liền nhau thành 1 dấu cách
 */
export function normalizeText(str: string): string {
  if (!str) return "";
  return str
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"']+$/g, "")
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Kiểm tra xem câu trả lời tự luận của người dùng có trùng khớp với đáp án mong đợi không.
 * Hỗ trợ đa nghĩa phân tách bằng dấu phẩy, chấm phẩy hoặc dấu gạch chéo.
 */
export function isEssayAnswerCorrect(userTyped: string, expectedAnswer: string): boolean {
  const cleanUser = normalizeText(userTyped);
  if (!cleanUser) return false;

  const cleanExpected = normalizeText(expectedAnswer);
  if (cleanUser === cleanExpected) return true;

  // Tách các biến thể nghĩa phân cách bởi dấu phẩy, chấm phẩy, gạch chéo
  const variants = expectedAnswer
    .split(/[,;/]+/)
    .map((v) => normalizeText(v))
    .filter((v) => v.length > 0);

  if (variants.includes(cleanUser)) {
    return true;
  }

  // So sánh nếu người dùng nhập toàn bộ chuỗi không tính dấu phân cách
  const expectedWithoutPunctuation = cleanExpected
    .replace(/[,;/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleanUser === expectedWithoutPunctuation) {
    return true;
  }

  return false;
}

/**
 * Chấm điểm toàn bộ đề thi Test Sheet (kết hợp cả MC và Essay)
 */
export function gradeTestSubmission(
  questions: TestSheetQuestion[],
  userAnswers: Record<number, string | number>,
  timeSpentSeconds: number
): TestGradingResult {
  const gradedQuestions: GradedQuestionItem[] = [];
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  for (const q of questions) {
    const rawAnswer = userAnswers[q.id];
    const isUnanswered =
      rawAnswer === undefined ||
      rawAnswer === null ||
      (typeof rawAnswer === "string" && rawAnswer.trim() === "");

    if (isUnanswered) {
      unansweredCount++;
      gradedQuestions.push({
        id: q.id,
        isCorrect: false,
        status: "unanswered",
        userAnswer: undefined,
        correctAnswer:
          q.questionType === "essay"
            ? q.expectedAnswer || q.targetWord || q.targetMeaning || ""
            : q.answer,
        explanation: q.explanation || "",
      });
      continue;
    }

    let isCorrect = false;

    if (q.questionType === "essay") {
      const expected = q.expectedAnswer || q.targetWord || q.targetMeaning || "";
      isCorrect = isEssayAnswerCorrect(String(rawAnswer), expected);
      if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }

      gradedQuestions.push({
        id: q.id,
        isCorrect,
        status: isCorrect ? "correct" : "wrong",
        userAnswer: String(rawAnswer).trim(),
        correctAnswer: expected,
        explanation: q.explanation || "",
      });
    } else {
      // Multiple Choice
      const selectedIndex = Number(rawAnswer);
      isCorrect = selectedIndex === q.answer;
      if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }

      gradedQuestions.push({
        id: q.id,
        isCorrect,
        status: isCorrect ? "correct" : "wrong",
        userAnswer: selectedIndex,
        correctAnswer: q.answer,
        explanation: q.explanation || "",
      });
    }
  }

  const totalQuestions = questions.length;
  const scorePercentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    scorePercentage,
    timeSpentSeconds,
    gradedQuestions,
  };
}
