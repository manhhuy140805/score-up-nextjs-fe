import { Question } from "@/types";
import { getInstantIPA } from "@/lib/ipa";
import { ParseExamResult } from "../types";

export function parseRawExamText(
  raw: string,
  currentTitle?: string,
  currentDesc?: string,
): ParseExamResult {
  if (!raw.trim()) {
    return { questions: [] };
  }

  try {
    let suggestedTitle: string | undefined;
    let suggestedDesc: string | undefined;

    const titleMatch = raw.match(
      /(?:^|\n)\s*Tên\s*(?:đề thi|bài thi)?\s*[:\-]\s*([^\n]+)/i,
    );
    if (titleMatch && (!currentTitle || !currentTitle.trim())) {
      suggestedTitle = titleMatch[1].trim();
    }
    const descMatch = raw.match(/(?:^|\n)\s*Mô tả\s*[:\-]\s*([^\n]+)/i);
    if (descMatch && (!currentDesc || !currentDesc.trim())) {
      suggestedDesc = descMatch[1].trim();
    }

    const questionBlocks = raw
      .split(/(?=(?:^|\n)\s*(?:Câu|\d+[\.\:\)\-]))/i)
      .map((b) => b.trim())
      .filter(Boolean);

    const parsed: Question[] = [];

    questionBlocks.forEach((block, idx) => {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) return;

      let qText = "";
      const options: string[] = [];
      let answerIndex = 0;
      let explanation = "";

      const optALine = lines.find((l) => /^[A|a][\.\)\-\:]\s*/.test(l));
      const optBLine = lines.find((l) => /^[B|b][\.\)\-\:]\s*/.test(l));
      const optCLine = lines.find((l) => /^[C|c][\.\)\-\:]\s*/.test(l));
      const optDLine = lines.find((l) => /^[D|d][\.\)\-\:]\s*/.test(l));

      const ansLine = lines.find((l) =>
        /(?:Đáp án|ĐÁP ÁN|Key|Answer|Ans)[\s\:\-]+([A-D])/i.test(l),
      );
      if (ansLine) {
        const match = ansLine.match(
          /(?:Đáp án|ĐÁP ÁN|Key|Answer|Ans)[\s\:\-]+([A-D])/i,
        );
        if (match) {
          const letter = match[1].toUpperCase();
          answerIndex = ["A", "B", "C", "D"].indexOf(letter);
          if (answerIndex === -1) answerIndex = 0;
        }
      }

      const expLine = lines.find((l) =>
        /(?:Giải thích|GIẢI THÍCH|Explanation|Lý do)[\s\:\-]+/i.test(l),
      );
      if (expLine) {
        explanation = expLine
          .replace(
            /(?:Giải thích|GIẢI THÍCH|Explanation|Lý do)[\s\:\-]+/i,
            "",
          )
          .trim();
      }

      const cleanQ = lines[0]
        .replace(/^(?:Câu\s*\d+[\.\:\)\-]?|\d+[\.\:\)\-])\s*/i, "")
        .trim();
      qText = cleanQ;

      if (optALine)
        options.push(
          `A. ${optALine.replace(/^[A|a][\.\)\-\:]\s*/, "").trim()}`,
        );
      if (optBLine)
        options.push(
          `B. ${optBLine.replace(/^[B|b][\.\)\-\:]\s*/, "").trim()}`,
        );
      if (optCLine)
        options.push(
          `C. ${optCLine.replace(/^[C|c][\.\)\-\:]\s*/, "").trim()}`,
        );
      if (optDLine)
        options.push(
          `D. ${optDLine.replace(/^[D|d][\.\)\-\:]\s*/, "").trim()}`,
        );

      if (qText && options.length >= 2) {
        parsed.push({
          id: idx + 1,
          question: qText,
          options:
            options.length === 4
              ? options
              : [...options, "C. N/A", "D. N/A"].slice(0, 4),
          answer: answerIndex,
          explanation: explanation || "Chưa có lời giải chi tiết.",
          part: 5,
          partName: "Incomplete Sentences",
        });
      }
    });

    if (parsed.length === 0) {
      return {
        questions: [],
        suggestedTitle,
        suggestedDesc,
        error:
          "Không thể nhận diện câu hỏi nào. Vui lòng kiểm tra định dạng A. B. C. D. và Đáp án: [A-D].",
      };
    }

    return {
      questions: parsed,
      suggestedTitle,
      suggestedDesc,
    };
  } catch {
    return {
      questions: [],
      error: "Lỗi cú pháp khi phân tích đề thi.",
    };
  }
}

export function parseRawVocabText(
  raw: string,
  currentTitle?: string,
  currentDesc?: string,
): ParseExamResult {
  if (!raw.trim()) {
    return { questions: [] };
  }

  try {
    let suggestedTitle: string | undefined;
    let suggestedDesc: string | undefined;

    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    const parsed: Question[] = [];

    lines.forEach((line, idx) => {
      // Skip header comments, markdown sections, or metadata lines
      if (
        line.startsWith("[") ||
        line.startsWith("---") ||
        line.startsWith("#") ||
        line.startsWith("*") ||
        /^Tên\s*(?:đề thi|bài thi|học phần)?\s*[:\-]/i.test(line) ||
        /^Mô tả\s*[:\-]/i.test(line)
      ) {
        const titleMatch = line.match(
          /^Tên\s*(?:đề thi|bài thi|học phần)?\s*[:\-]\s*(.+)/i,
        );
        if (titleMatch && (!currentTitle || !currentTitle.trim())) {
          suggestedTitle = titleMatch[1].trim();
        }
        const descMatch = line.match(/^Mô tả\s*[:\-]\s*(.+)/i);
        if (descMatch && (!currentDesc || !currentDesc.trim())) {
          suggestedDesc = descMatch[1].trim();
        }
        return;
      }

      const parts = line
        .split(/[,\t|]|(?:\s+[-–—:]\s+)|(?:\s*:\s*)/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        const word = parts[0];
        let pos = "n";
        let meaning = parts[1];
        let example = "";
        let exampleVi = "";

        if (parts.length >= 3) {
          const possiblePos = parts[1].toLowerCase().replace(/[^a-z]/g, "");
          if (
            [
              "n",
              "v",
              "adj",
              "adv",
              "noun",
              "verb",
              "adjective",
              "adverb",
            ].includes(possiblePos)
          ) {
            pos = possiblePos.startsWith("adj")
              ? "adj"
              : possiblePos.startsWith("adv")
                ? "adv"
                : possiblePos.startsWith("v")
                  ? "v"
                  : "n";
            meaning = parts[2];
            example = parts[3] || "";
            exampleVi = parts.slice(4).join(" - ");
          } else {
            meaning = parts.slice(1).join(", ");
          }
        }

        const posNameMap: Record<string, string> = {
          n: "Noun (Danh từ)",
          v: "Verb (Động từ)",
          adj: "Adjective (Tính từ)",
          adv: "Adverb (Trạng từ)",
        };
        const posLabel = posNameMap[pos] || "Noun (Danh từ)";
        const answerIdx =
          pos === "v" ? 1 : pos === "adj" ? 2 : pos === "adv" ? 3 : 0;
        const instantIpa = getInstantIPA(word);

        const qItem: Question = {
          id: idx + 1,
          part: 5,
          partName: "Vocabulary / Word Form",
          word,
          pos,
          meaning,
          question: word,
          options: [
            "A. Noun (Danh từ)",
            "B. Verb (Động từ)",
            "C. Adjective (Tính từ)",
            "D. Adverb (Trạng từ)",
          ],
          answer: answerIdx,
          explanation: `Từ "${word}" có nghĩa là "${meaning}". Loại từ: ${posLabel}.${example ? ` Ví dụ: ${example}` : ""}${exampleVi ? ` (Dịch: ${exampleVi})` : ""}`,
        };

        if (example && example.trim()) {
          qItem.example = example.trim();
        }
        if (exampleVi && exampleVi.trim()) {
          qItem.exampleVi = exampleVi.trim();
        }

        if (instantIpa) {
          qItem.ipa = instantIpa;
        }

        parsed.push(qItem);
      }
    });

    if (parsed.length === 0) {
      return {
        questions: [],
        suggestedTitle,
        suggestedDesc,
        error:
          "Không thể nhận diện từ vựng nào. Vui lòng nhập theo định dạng: [từ] - [loại từ: n/v/adj/adv] - [nghĩa] - [ví dụ] - [dịch ví dụ].",
      };
    }

    return {
      questions: parsed,
      suggestedTitle,
      suggestedDesc,
    };
  } catch {
    return {
      questions: [],
      error: "Lỗi cú pháp khi phân tích danh sách từ vựng.",
    };
  }
}

export function parseCurrentRawText(
  raw: string,
  type: "real_exam" | "vocabulary",
  currentTitle?: string,
  currentDesc?: string,
): ParseExamResult {
  if (type === "vocabulary") {
    return parseRawVocabText(raw, currentTitle, currentDesc);
  }
  return parseRawExamText(raw, currentTitle, currentDesc);
}
