import { Question } from "@/types";

/**
 * Trích xuất nghĩa tiếng Việt từ câu hỏi hoặc giải thích
 */
export const getMeaningFromQuestion = (q: Question): string => {
  if (q.meaning) return q.meaning;
  const match =
    (q.explanation || "").match(/mang nghĩa [\"“”]([^\"“”]+)[\"“”]/i) ||
    (q.explanation || "").match(/nghĩa là [\"“”]([^\"“”]+)[\"“”]/i);
  if (match) return match[1].trim();
  return q.question;
};

/**
 * Trích xuất hoặc lấy câu ví dụ của từ vựng
 */
export const getQuestionDisplayExample = (q?: Question | any): string | null => {
  if (!q) return null;
  if (q.example && typeof q.example === "string" && q.example.trim()) {
    return q.example.trim();
  }
  if (q.explanation && typeof q.explanation === "string") {
    const match = q.explanation.match(/(?:Ví dụ|Example):\s*([^(\.]+[(\.]?)/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return null;
};

/**
 * Trích xuất bản dịch câu ví dụ
 */
export const getQuestionDisplayExampleVi = (q?: Question | any): string | null => {
  if (!q) return null;
  if (q.exampleVi && typeof q.exampleVi === "string" && q.exampleVi.trim()) {
    return q.exampleVi.trim();
  }
  if (q.explanation && typeof q.explanation === "string") {
    const match = q.explanation.match(/(?:\(Dịch|\(Nghĩa|Dịch):\s*([^)]+)\)?/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return null;
};

/**
 * Lấy nội dung lựa chọn không kèm tiền tố A/B/C/D
 */
export const getOptionText = (option?: string): string =>
  (option || "").replace(/^\s*(?:\(?[A-D]\)?)[\.:\)-]\s*/i, "").trim();

/**
 * Tạo câu hoàn chỉnh sau khi điền đáp án đúng vào chỗ trống
 */
export const getCompletedQuestion = (
  q?: Question & { translation?: string },
): string => {
  if (!q?.question) return "";
  const correctAnswer = getOptionText(q.options?.[q.answer]);
  return correctAnswer
    ? q.question.replace(/_{2,}/g, correctAnswer)
    : q.question;
};

/**
 * Lấy bản dịch câu hỏi nếu có
 */
export const getQuestionTranslation = (
  q?: Question & { translation?: string },
): string | null => {
  if (q?.translation && typeof q.translation === "string" && q.translation.trim()) {
    return q.translation.trim();
  }

  const match = (q?.explanation || "").match(
    /(?:^|\n|\s)(?:Dịch(?:\s+nghĩa)?|Translation)\s*[:\-]\s*(.+)$/im,
  );
  return match?.[1]?.trim() || null;
};

/**
 * Lấy giải thích sạch loại bỏ phần dịch
 */
export const getQuestionExplanation = (
  q?: Question & { translation?: string },
): string =>
  (q?.explanation || "")
    .replace(
      /(?:^|\n|\s)(?:Dịch(?:\s+nghĩa)?|Translation)\s*[:\-]\s*.+$/im,
      "",
    )
    .trim();
