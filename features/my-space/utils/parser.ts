import { getInstantIPA } from "../../../lib/ipa";
import { ParsedVocabItem, ParsedExamQuestion } from "../types";

/**
 * Phân tích chuỗi văn bản danh sách từ vựng thành mảng đối tượng từ vựng
 */
export function parseRawVocabText(rawText: string): ParsedVocabItem[] {
  if (!rawText.trim()) return [];

  const lines = rawText.split("\n").filter((l) => l.trim().length > 0);
  const parsedList: ParsedVocabItem[] = [];

  for (const line of lines) {
    if (
      line.startsWith("[") ||
      line.startsWith("---") ||
      line.startsWith("#") ||
      line.startsWith("*") ||
      /^Tên\s*(?:đề thi|bài thi|học phần)?\s*[:\-]/i.test(line) ||
      /^Mô tả\s*[:\-]/i.test(line)
    ) {
      continue;
    }

    // Tách dòng ưu tiên bằng dấu gạch ngang giữa các khoảng trắng ' - ', tab '\t' hoặc gạch đứng '|'
    let parts = line
      .split(/(?:\s+[-–—]\s+)|\t|\|/)
      .map((p) => p.trim())
      .filter(Boolean);

    // Fallback nếu người dùng dùng định dạng khác
    if (parts.length < 2) {
      parts = line
        .split(/[,\t|]|(?:\s+[-–—:]\s+)|(?:\s*:\s*)/)
        .map((p) => p.trim())
        .filter(Boolean);
    }

    if (parts.length >= 2) {
      const w = parts[0];
      let p = "n";
      let m = parts[1];
      let ex = "";
      let exVi = "";
      let distractors: string[] | undefined = undefined;

      if (parts.length >= 3) {
        const possiblePos = parts[1].toLowerCase().replace(/[^a-z]/g, "");
        const isPos = ["n", "v", "adj", "adv", "noun", "verb", "adjective", "adverb"].includes(possiblePos);

        if (isPos) {
          p = possiblePos.startsWith("adj")
            ? "adj"
            : possiblePos.startsWith("adv")
              ? "adv"
              : possiblePos.startsWith("v")
                ? "v"
                : "n";
          m = parts[2];

          if (parts.length >= 6) {
            // Định dạng chuẩn 6 phần (có 3 distractors)
            const parsedDistractors = parts[3]
              .split(/[,;]/)
              .map((d) => d.trim())
              .filter(Boolean);
            if (parsedDistractors.length > 0) {
              distractors = parsedDistractors;
            }
            ex = parts[4] || "";
            exVi = parts.slice(5).join(" - ");
          } else if (parts.length === 5) {
            // Kiểm tra xem phần thứ 3 có phải là danh sách distractors hay câu ví dụ
            const potentialDistractors = parts[3].split(/[,;]/).map((d) => d.trim()).filter(Boolean);
            if (potentialDistractors.length >= 2 && potentialDistractors.every((d) => d.split(" ").length <= 2)) {
              distractors = potentialDistractors;
              ex = parts[4] || "";
            } else {
              ex = parts[3] || "";
              exVi = parts[4] || "";
            }
          } else if (parts.length === 4) {
            ex = parts[3] || "";
          }
        } else {
          // Định dạng không có loại từ: Từ - Nghĩa - Ví dụ - Dịch ví dụ
          m = parts[1];
          ex = parts[2] || "";
          if (parts.length >= 4) {
            exVi = parts.slice(3).join(" - ");
          }
        }
      }
      const instantIpa = getInstantIPA(w) || undefined;
      parsedList.push({
        word: w,
        pos: p,
        meaning: m,
        example: ex,
        exampleVi: exVi,
        ipa: instantIpa,
        distractors
      });
    }
  }

  return parsedList;
}

/**
 * Phân tích chuỗi văn bản đề thi TOEIC (hỗ trợ tag Part 1-7) thành mảng câu hỏi trắc nghiệm
 */
export function parseRawExamQuestions(
  rawText: string,
  defaultPart: number = 5
): ParsedExamQuestion[] {
  if (!rawText.trim()) return [];

  const safeDefaultPart = defaultPart >= 1 && defaultPart <= 7 ? defaultPart : 5;
  let activePart = safeDefaultPart;

  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const parsedQuestions: ParsedExamQuestion[] = [];

  let currentQuestion: {
    question: string;
    options: [string, string, string, string];
    answer: number;
    explanation: string;
    part: number;
    partName: string;
  } | null = null;

  for (const line of lines) {
    if (
      line.startsWith("---") ||
      line.startsWith("===") ||
      /^Tên\s*(?:đề thi|bài thi)?\s*[:\-]/i.test(line) ||
      /^Mô tả\s*[:\-]/i.test(line)
    ) {
      continue;
    }

    const partHeaderMatch = line.match(/^(?:[-=#*\s]*)(?:Part)\s*([1-7])\b/i);
    if (partHeaderMatch && !line.match(/^(?:Câu\s*)?(\d+)[\.\:\-\)]/i)) {
      activePart = parseInt(partHeaderMatch[1], 10);
      continue;
    }

    const qMatch = line.match(/^(?:Câu\s*)?(\d+)[\.\:\-\)]\s*(.+)/i);
    if (qMatch) {
      if (currentQuestion && currentQuestion.question && currentQuestion.options[0] && currentQuestion.options[1]) {
        parsedQuestions.push(currentQuestion);
      }
      currentQuestion = {
        question: qMatch[2].trim(),
        options: ["", "", "", ""],
        answer: 0,
        explanation: "",
        part: activePart,
        partName: `Part ${activePart}`,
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

    const ansMatch = line.match(/^(?:Đáp án|Key|Answer)\s*[:\-]?\s*([A-D])/i);
    if (ansMatch && currentQuestion) {
      currentQuestion.answer = ansMatch[1].toUpperCase().charCodeAt(0) - 65;
      continue;
    }

    const expMatch = line.match(/^(?:Giải thích|Lời giải|Explanation)\s*[:\-]?\s*(.+)/i);
    if (expMatch && currentQuestion) {
      currentQuestion.explanation = expMatch[1].trim();
      continue;
    }

    if (currentQuestion && !currentQuestion.options[0]) {
      currentQuestion.question += " " + line;
    }
  }

  if (currentQuestion && currentQuestion.question && currentQuestion.options[0] && currentQuestion.options[1]) {
    parsedQuestions.push(currentQuestion);
  }

  return parsedQuestions;
}
