import { getInstantIPA } from "../../../lib/ipa";
import { ParsedExamItem, ParsedVocabItem } from "../types";

/**
 * Phân tích cú pháp đề thi TOEIC (hỗ trợ tag Part 1-7) từ văn bản thô
 */
export function parseRawExamText(
  raw: string,
  defaultPart: number = 5
): { items: ParsedExamItem[]; error: string } {
  if (!raw.trim()) {
    return { items: [], error: "" };
  }

  const safeDefaultPart = defaultPart >= 1 && defaultPart <= 7 ? defaultPart : 5;
  let activePart = safeDefaultPart;

  const result: ParsedExamItem[] = [];
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let currentQuestion: {
    question: string;
    options: [string, string, string, string];
    answer: number;
    explanation: string;
    part: number;
  } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Nhận diện tiêu đề Part (ví dụ: "Part 5", "--- PART 7 ---", "Part 6:")
    const partHeaderMatch = line.match(/^(?:[-=#*\s]*)(?:Part)\s*([1-7])\b/i);
    if (partHeaderMatch && !line.match(/^(?:(?:\d+[\.\)]|(?:Câu|Question)\s*\d+))/i)) {
      activePart = parseInt(partHeaderMatch[1], 10);
      continue;
    }

    // Kiểm tra dòng chứa cả 4 lựa chọn A, B, C, D trên cùng 1 hàng
    const multiOptMatch = line.match(
      /(?:\(A\)|A[\.\)])\s*(.+?)\s+(?:\(B\)|B[\.\)])\s*(.+?)\s+(?:\(C\)|C[\.\)])\s*(.+?)\s+(?:\(D\)|D[\.\)])\s*(.+)/i
    );
    if (multiOptMatch) {
      if (!currentQuestion) currentQuestion = { question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
      currentQuestion.options[0] = multiOptMatch[1].trim();
      currentQuestion.options[1] = multiOptMatch[2].trim();
      currentQuestion.options[2] = multiOptMatch[3].trim();
      currentQuestion.options[3] = multiOptMatch[4].trim();
      continue;
    }

    const optAMatch = line.match(/^(?:\(A\)|A[\.\):])\s*(.+)/i);
    const optBMatch = line.match(/^(?:\(B\)|B[\.\):])\s*(.+)/i);
    const optCMatch = line.match(/^(?:\(C\)|C[\.\):])\s*(.+)/i);
    const optDMatch = line.match(/^(?:\(D\)|D[\.\):])\s*(.+)/i);

    if (optAMatch) {
      if (!currentQuestion) currentQuestion = { question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
      currentQuestion.options[0] = optAMatch[1].trim();
      continue;
    }
    if (optBMatch) {
      if (!currentQuestion) currentQuestion = { question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
      currentQuestion.options[1] = optBMatch[1].trim();
      continue;
    }
    if (optCMatch) {
      if (!currentQuestion) currentQuestion = { question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
      currentQuestion.options[2] = optCMatch[1].trim();
      continue;
    }
    if (optDMatch) {
      if (!currentQuestion) currentQuestion = { question: "", options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
      currentQuestion.options[3] = optDMatch[1].trim();
      continue;
    }

    const ansMatch = line.match(/^(?:(?:Answer|Đáp án|Key|Ans|ĐA)\s*[:=-]?\s*([A-D]))/i);
    if (ansMatch) {
      if (currentQuestion) {
        const letter = ansMatch[1].toUpperCase();
        currentQuestion.answer = letter === "A" ? 0 : letter === "B" ? 1 : letter === "C" ? 2 : 3;
      }
      continue;
    }

    const expMatch = line.match(/^(?:(?:Explanation|Giải thích|Lời giải|Note|HD)\s*[:=-]?\s*(.+))/i);
    if (expMatch) {
      if (currentQuestion) {
        currentQuestion.explanation = expMatch[1].trim();
      }
      continue;
    }

    const qStartMatch = line.match(/^(?:(?:\d+[\.\)]|(?:Câu|Question)\s*\d+[:\.]?))\s*(.*)/i);
    if (qStartMatch) {
      if (currentQuestion && currentQuestion.question && currentQuestion.options[0]) {
        result.push({
          question: currentQuestion.question,
          options: [
            `A. ${currentQuestion.options[0]}`,
            `B. ${currentQuestion.options[1] || "N/A"}`,
            `C. ${currentQuestion.options[2] || "N/A"}`,
            `D. ${currentQuestion.options[3] || "N/A"}`
          ],
          answer: currentQuestion.answer,
          explanation: currentQuestion.explanation,
          part: currentQuestion.part,
          partName: `Part ${currentQuestion.part}`,
        });
      }
      currentQuestion = { question: qStartMatch[1]?.trim() || "", options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
      continue;
    }

    if (currentQuestion && !currentQuestion.options[0]) {
      currentQuestion.question = (currentQuestion.question + " " + line).trim();
    } else if (!currentQuestion) {
      currentQuestion = { question: line, options: ["", "", "", ""], answer: 0, explanation: "", part: activePart };
    }
  }

  if (currentQuestion && currentQuestion.question && currentQuestion.options[0]) {
    result.push({
      question: currentQuestion.question,
      options: [
        `A. ${currentQuestion.options[0]}`,
        `B. ${currentQuestion.options[1] || "N/A"}`,
        `C. ${currentQuestion.options[2] || "N/A"}`,
        `D. ${currentQuestion.options[3] || "N/A"}`
      ],
      answer: currentQuestion.answer,
      explanation: currentQuestion.explanation,
      part: currentQuestion.part,
      partName: `Part ${currentQuestion.part}`,
    });
  }

  const error = result.length === 0
    ? "⚠️ Chưa nhận diện được câu hỏi. Hãy đảm bảo có câu hỏi và các đáp án (A), (B), (C), (D)!"
    : "";

  return { items: result, error };
}

/**
 * Phân tích danh sách từ vựng từ văn bản thô
 */
export type VocabDelimiter = "auto" | "tab" | "dash" | "colon";

/**
 * Trích xuất danh sách từ vựng từ văn bản dán hàng loạt
 * Hỗ trợ các ký tự phân cách: Tab (\t), Gạch ngang ( - ), Hai chấm ( : ) hoặc Tự động phát hiện.
 */
export function parseBatchVocabText(
  raw: string,
  delimiter: VocabDelimiter = "auto"
): { items: ParsedVocabItem[]; error: string } {
  if (!raw.trim()) {
    return { items: [], error: "" };
  }

  const lines = raw.split("\n").filter((l) => l.trim().length > 0);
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

    let parts: string[] = [];

    if (delimiter === "tab") {
      parts = line.split("\t").map((p) => p.trim()).filter(Boolean);
    } else if (delimiter === "dash") {
      parts = line.split(/(?:\s+[-–—]\s+)|(?:^[-–—]\s+)/).map((p) => p.trim()).filter(Boolean);
    } else if (delimiter === "colon") {
      parts = line.split(/(?:\s*[:]\s*)/).map((p) => p.trim()).filter(Boolean);
    } else {
      // Auto delimiter detection
      if (line.includes("\t")) {
        parts = line.split("\t").map((p) => p.trim()).filter(Boolean);
      } else if (/(?:\s+[-–—]\s+)/.test(line)) {
        parts = line.split(/(?:\s+[-–—]\s+)|\t|\|/).map((p) => p.trim()).filter(Boolean);
      } else if (line.includes(":") && !line.startsWith("http")) {
        parts = line.split(/(?:\s*[:]\s*)/).map((p) => p.trim()).filter(Boolean);
      } else {
        parts = line.split(/(?:\s+[-–—]\s+)|\t|\|/).map((p) => p.trim()).filter(Boolean);
      }

      if (parts.length < 2) {
        parts = line
          .split(/[,\t|]|(?:\s+[-–—:]\s+)|(?:\s*:\s*)/)
          .map((p) => p.trim())
          .filter(Boolean);
      }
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
        const validPos = ["n", "v", "adj", "adv", "prep", "conj", "phr", "noun", "verb", "adjective", "adverb", "preposition", "conjunction"];
        if (validPos.includes(possiblePos)) {
          p = possiblePos.startsWith("adj")
            ? "adj"
            : possiblePos.startsWith("adv")
              ? "adv"
              : possiblePos.startsWith("v")
                ? "v"
                : possiblePos.startsWith("prep")
                  ? "prep"
                  : possiblePos.startsWith("conj")
                    ? "conj"
                    : "n";
          m = parts[2];

          if (parts.length >= 6) {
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
          // parts[1] is meaning, parts[2] is example
          m = parts[1];
          ex = parts[2] || "";
          exVi = parts.slice(3).join(" - ") || "";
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

  const error = parsedList.length === 0
    ? "⚠️ Không nhận diện được từ vựng nào! Định dạng chuẩn: [Từ] - [Loại từ] - [Nghĩa] (hoặc Tab, Hai chấm)"
    : "";

  return { items: parsedList, error };
}
