import * as XLSX from "xlsx";
import { ParsedVocabItem } from "../types";
import { getInstantIPA } from "../../../lib/ipa";

/**
 * Chuẩn hóa chuỗi văn bản không dấu để so khớp linh hoạt
 */
function toSearchKey(str: unknown): string {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

/**
 * Chuẩn hóa loại từ (n, v, adj, adv)
 */
function normalizePos(rawPos?: string): string {
  if (!rawPos) return "n";
  const clean = toSearchKey(rawPos).replace(/[^a-z]/g, "");
  if (clean.startsWith("adj") || clean === "a") return "adj";
  if (clean.startsWith("adv")) return "adv";
  if (clean.startsWith("v")) return "v";
  return "n";
}

/**
 * Đọc và phân tích file Excel (.xlsx, .xls, .csv) thành danh sách từ vựng ParsedVocabItem[]
 * Hỗ trợ nhận diện thông minh mọi kiểu đặt tên cột ví dụ (Ví dụ, Vi du, Câu ví dụ, Example, Sentence, VD, Ex...)
 */
export async function parseVocabExcelFile(file: File): Promise<ParsedVocabItem[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("File Excel không chứa bất kỳ trang tính (sheet) nào!");
  }

  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  // Chuyển sheet thành ma trận 2 chiều (mảng các hàng)
  const rows: unknown[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
  if (!rows || rows.length === 0) {
    return [];
  }

  // Quét tối đa 5 hàng đầu để tìm hàng tiêu đề chính xác nhất
  let headerRowIdx = -1;
  const maxScan = Math.min(rows.length, 5);

  for (let r = 0; r < maxScan; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;
    const joined = row.map((cell) => toSearchKey(cell)).join(" ");
    const hasWord = /(?:^|\b)(?:tu|word|vocab|term|english)(?:\b|$)/i.test(joined);
    const hasMeaningOrEx = /(?:nghia|meaning|dich|vi\s*du|example|pos|loai)/i.test(joined);
    if (hasWord && hasMeaningOrEx) {
      headerRowIdx = r;
      break;
    }
  }

  let wordCol = -1;
  let posCol = -1;
  let meaningCol = -1;
  let exampleCol = -1;
  let exampleViCol = -1;
  let distractorsCol = -1;
  let ipaCol = -1;

  let startRowIdx = 0;

  if (headerRowIdx !== -1) {
    startRowIdx = headerRowIdx + 1;
    const headerRow = rows[headerRowIdx];

    headerRow.forEach((cell, idx) => {
      const key = toSearchKey(cell);
      if (!key) return;

      // 1. Dịch ví dụ / Nghĩa câu ví dụ (kiểm tra trước 'nghia' để không bị nhận nhầm)
      if (/(?:dich\s*(?:cau|vi\s*du)|nghia\s*vi\s*du|example\s*vi|vietnamese\s*example)/i.test(key)) {
        if (exampleViCol === -1) exampleViCol = idx;
      }
      // 2. Câu ví dụ tiếng Anh (nhận diện mọi biến thể có dấu và không dấu: vi du, cau vi du, example, sentence, sample, vd, ex, eg...)
      else if (/(?:^|\b)(?:vi\s*du|cau\s*vi\s*du|cau\s*mau|examples?|sentences?|samples?|context|vd|ex|eg|cau\s*tieng\s*anh)(?:\b|$)/i.test(key)) {
        if (exampleCol === -1) exampleCol = idx;
      }
      // 3. Từ vựng tiếng Anh
      else if (/(?:tu\s*vung|tu\s*tieng\s*anh|words?|vocabs?|tu\s*moi|terms?|english)(?:\b|$)/i.test(key)) {
        if (wordCol === -1) wordCol = idx;
      }
      // 4. Loại từ
      else if (/(?:^|\b)(?:loai\s*tu|tu\s*loai|part\s*of\s*speech|pos|word\s*type)(?:\b|$)/i.test(key)) {
        if (posCol === -1) posCol = idx;
      }
      // 5. Từ gây nhiễu
      else if (/(?:nhieu|distractors?|tu\s*gay\s*nhieu|dap\s*an\s*nhieu)/i.test(key)) {
        if (distractorsCol === -1) distractorsCol = idx;
      }
      // 6. Phiên âm IPA
      else if (/(?:ipa|phien\s*am|phonetics?|pronunciation)/i.test(key)) {
        if (ipaCol === -1) ipaCol = idx;
      }
      // 7. Định nghĩa / Nghĩa tiếng Việt
      else if (/(?:nghia|dinh\s*nghia|y\s*nghia|meanings?|tieng\s*viet|vietnamese|giai\s*nghia|dich)/i.test(key)) {
        if (meaningCol === -1) meaningCol = idx;
      }
    });
  }

  // Thu thập tổng số cột tối đa từ dữ liệu
  const sampleRows = rows.slice(startRowIdx, startRowIdx + 10);
  const maxCols = Math.max(...sampleRows.map((r) => (r ? r.length : 0)), 0);

  // Fallback cột Từ vựng
  if (wordCol === -1) wordCol = 0;

  // Fallback cột Nghĩa
  if (meaningCol === -1) {
    const sampleVal = toSearchKey(rows[startRowIdx]?.[1] || "");
    if (["n", "v", "adj", "adv", "noun", "verb"].includes(sampleVal)) {
      if (posCol === -1) posCol = 1;
      meaningCol = 2;
    } else {
      meaningCol = 1;
    }
  }

  // Tự động tìm cột Ví Dụ nếu tiêu đề không khớp nhưng bảng còn cột dữ liệu
  if (exampleCol === -1) {
    const assignedCols = new Set([wordCol, posCol, meaningCol, distractorsCol, ipaCol, exampleViCol].filter((c) => c !== -1));
    const unassignedCols: number[] = [];
    for (let c = 0; c < maxCols; c++) {
      if (!assignedCols.has(c)) {
        unassignedCols.push(c);
      }
    }

    if (unassignedCols.length > 0) {
      // Ưu tiên cột có chứa câu (có khoảng cách giữa các từ)
      let bestExCol = unassignedCols[0];
      for (const colIdx of unassignedCols) {
        const hasSentences = sampleRows.some((r) => {
          const val = String(r?.[colIdx] || "").trim();
          return val.includes(" ") && val.length > 5;
        });
        if (hasSentences) {
          bestExCol = colIdx;
          break;
        }
      }
      exampleCol = bestExCol;
      assignedCols.add(exampleCol);

      // Nếu còn cột chưa ánh xạ nữa, gán làm cột dịch câu ví dụ
      const remainingCols = unassignedCols.filter((c) => c !== exampleCol);
      if (exampleViCol === -1 && remainingCols.length > 0) {
        exampleViCol = remainingCols[0];
      }
    }
  }

  const result: ParsedVocabItem[] = [];

  for (let r = startRowIdx; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const word = String(row[wordCol] || "").trim();
    const meaning = meaningCol !== -1 ? String(row[meaningCol] || "").trim() : "";

    // Bỏ qua dòng trống hoặc không có từ vựng và nghĩa
    if (!word || !meaning) continue;

    const rawPos = posCol !== -1 ? String(row[posCol] || "") : "";
    const pos = normalizePos(rawPos);

    const example = exampleCol !== -1 ? String(row[exampleCol] || "").trim() : "";
    const exampleVi = exampleViCol !== -1 ? String(row[exampleViCol] || "").trim() : "";

    let distractors: string[] | undefined = undefined;
    if (distractorsCol !== -1 && row[distractorsCol]) {
      const rawDistractors = String(row[distractorsCol])
        .split(/[,;\n]/)
        .map((d) => d.trim())
        .filter(Boolean);
      if (rawDistractors.length > 0) distractors = rawDistractors;
    }

    const customIpa = ipaCol !== -1 ? String(row[ipaCol] || "").trim() : "";
    const ipa = customIpa || getInstantIPA(word) || undefined;

    result.push({
      word,
      pos,
      meaning,
      example: example || undefined,
      exampleVi: exampleVi || undefined,
      ipa,
      distractors
    });
  }

  return result;
}

/**
 * Tải xuống file Excel mẫu chuẩn (.xlsx) để người dùng dễ dàng nhập liệu
 */
export function downloadVocabExcelTemplate(): void {
  const headers = [
    "Từ vựng (Bắt buộc)",
    "Loại từ (n/v/adj/adv)",
    "Nghĩa tiếng Việt (Bắt buộc)",
    "Câu ví dụ tiếng Anh",
    "Dịch câu ví dụ",
    "Từ gây nhiễu (cách nhau dấu phẩy)"
  ];

  const sampleData = [
    [
      "collaborate",
      "v",
      "cộng tác, hợp tác",
      "We need to collaborate on this project.",
      "Chúng ta cần hợp tác trong dự án này.",
      "collaboration, collaborative, cooperate"
    ],
    [
      "efficient",
      "adj",
      "có hiệu quả, năng suất",
      "The new system is very efficient.",
      "Hệ thống mới hoạt động rất hiệu quả.",
      "efficiency, efficiently, ineffective"
    ],
    [
      "negotiation",
      "n",
      "cuộc đàm phán, thương lượng",
      "The negotiation was successful.",
      "Cuộc đàm phán đã diễn ra thành công.",
      "negotiate, negotiator, agreement"
    ],
    [
      "promptly",
      "adv",
      "ngay lập tức, đúng giờ",
      "Please reply promptly to the email.",
      "Xin vui lòng phản hồi email này ngay lập tức.",
      "prompt, promptness, immediately"
    ]
  ];

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);

  // Thiết lập độ rộng cột (column widths) đẹp mắt
  worksheet["!cols"] = [
    { wch: 22 }, // Từ vựng
    { wch: 20 }, // Loại từ
    { wch: 30 }, // Nghĩa
    { wch: 40 }, // Ví dụ
    { wch: 40 }, // Dịch ví dụ
    { wch: 35 }  // Từ gây nhiễu
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Từ Vựng Mẫu");

  // Xuất file
  XLSX.writeFile(workbook, "ScoreUp_Mau_Nhap_Tu_Vung.xlsx");
}

export interface ParsedExamExcelItem {
  question: string;
  options: [string, string, string, string];
  answer: number; // 0 (A), 1 (B), 2 (C), 3 (D)
  explanation?: string;
  part?: number;
  partName?: string;
}

/**
 * Đọc và phân tích file Excel (.xlsx, .xls, .csv) thành danh sách câu hỏi trắc nghiệm ParsedExamExcelItem[]
 */
export async function parseExamExcelFile(file: File): Promise<ParsedExamExcelItem[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("File Excel không chứa bất kỳ trang tính (sheet) nào!");
  }

  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  const rows: unknown[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
  if (!rows || rows.length === 0) {
    return [];
  }

  // Quét tối đa 5 hàng đầu để tìm hàng tiêu đề
  let headerRowIdx = -1;
  const maxScan = Math.min(rows.length, 5);

  for (let r = 0; r < maxScan; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;
    const joined = row.map((cell) => toSearchKey(cell)).join(" ");
    const hasQuestion = /(?:cau\s*hoi|question|noi\s*dung)/i.test(joined);
    const hasOptionOrAns = /(?:lua\s*chon|option|dap\s*an|answer)/i.test(joined);
    if (hasQuestion || hasOptionOrAns) {
      headerRowIdx = r;
      break;
    }
  }

  let questionCol = -1;
  let optACol = -1;
  let optBCol = -1;
  let optCCol = -1;
  let optDCol = -1;
  let answerCol = -1;
  let explanationCol = -1;
  let partCol = -1;

  let startRowIdx = 0;

  if (headerRowIdx !== -1) {
    startRowIdx = headerRowIdx + 1;
    const headerRow = rows[headerRowIdx];

    headerRow.forEach((cell, idx) => {
      const key = toSearchKey(cell);
      if (!key) return;

      // 0. Part TOEIC (nếu có cột Part)
      if (/^(?:part|phan(?:\s*thi)?)$/i.test(key) || /\bpart\b/i.test(key)) {
        if (partCol === -1) partCol = idx;
      }
      // 1. Đáp án đúng (kiểm tra trước để không trùng lựa chọn A/B/C/D)
      else if (/(?:dap\s*an\s*dung|correct|key|dap\s*an\s*chinh\s*xac)/i.test(key)) {
        if (answerCol === -1) answerCol = idx;
      }
      // 2. Lựa chọn A
      else if (/(?:lua\s*chon\s*a|dap\s*an\s*a|options?\s*a|phuong\s*an\s*a|^a$)/i.test(key)) {
        if (optACol === -1) optACol = idx;
      }
      // 3. Lựa chọn B
      else if (/(?:lua\s*chon\s*b|dap\s*an\s*b|options?\s*b|phuong\s*an\s*b|^b$)/i.test(key)) {
        if (optBCol === -1) optBCol = idx;
      }
      // 4. Lựa chọn C
      else if (/(?:lua\s*chon\s*c|dap\s*an\s*c|options?\s*c|phuong\s*an\s*c|^c$)/i.test(key)) {
        if (optCCol === -1) optCCol = idx;
      }
      // 5. Lựa chọn D
      else if (/(?:lua\s*chon\s*d|dap\s*an\s*d|options?\s*d|phuong\s*an\s*d|^d$)/i.test(key)) {
        if (optDCol === -1) optDCol = idx;
      }
      // 6. Câu hỏi
      else if (/(?:cau\s*hoi|questions?|noi\s*dung)/i.test(key)) {
        if (questionCol === -1) questionCol = idx;
      }
      // 7. Giải thích
      else if (/(?:giai\s*thich|explanations?|dich\s*nghia|notes?)/i.test(key)) {
        if (explanationCol === -1) explanationCol = idx;
      }
      // 8. Nếu chỉ có chữ "Đáp án" (dap an) và chưa gán answerCol
      else if (/(?:^|\b)(?:dap\s*an|answers?)(?:\b|$)/i.test(key)) {
        if (answerCol === -1) answerCol = idx;
      }
    });
  }

  // Fallback nếu không khớp cột: lấy theo thứ tự 0: question, 1: A, 2: B, 3: C, 4: D, 5: Answer, 6: Explanation
  if (questionCol === -1) questionCol = 0;
  if (optACol === -1) optACol = 1;
  if (optBCol === -1) optBCol = 2;
  if (optCCol === -1) optCCol = 3;
  if (optDCol === -1) optDCol = 4;
  if (answerCol === -1) answerCol = 5;
  if (explanationCol === -1) explanationCol = 6;

  const result: ParsedExamExcelItem[] = [];

  for (let r = startRowIdx; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const rawQuestion = String(row[questionCol] ?? "").trim();
    if (!rawQuestion) continue;

    // Bỏ số thứ tự câu nếu có ở đầu
    const cleanQuestion = rawQuestion.replace(/^(?:câu\s*)?\d+[\.\:\-\)]\s*/i, "").trim();

    const rawOptA = String(row[optACol] ?? "").trim().replace(/^[aA][\.\:\-\)]\s*/, "");
    const rawOptB = String(row[optBCol] ?? "").trim().replace(/^[bB][\.\:\-\)]\s*/, "");
    const rawOptC = String(row[optCCol] ?? "").trim().replace(/^[cC][\.\:\-\)]\s*/, "");
    const rawOptD = String(row[optDCol] ?? "").trim().replace(/^[dD][\.\:\-\)]\s*/, "");

    // Cần tối thiểu câu hỏi và 2 lựa chọn đầu
    if (!cleanQuestion || (!rawOptA && !rawOptB)) continue;

    const rawAnswer = String(row[answerCol] ?? "").trim().toUpperCase();
    let answerIndex = 0;
    if (rawAnswer === "B" || rawAnswer === "2" || rawAnswer.startsWith("B.")) answerIndex = 1;
    else if (rawAnswer === "C" || rawAnswer === "3" || rawAnswer.startsWith("C.")) answerIndex = 2;
    else if (rawAnswer === "D" || rawAnswer === "4" || rawAnswer.startsWith("D.")) answerIndex = 3;
    else answerIndex = 0;

    const explanation = String(row[explanationCol] ?? "").trim();

    let parsedPart: number | undefined;
    if (partCol !== -1) {
      const partMatch = String(row[partCol] ?? "").match(/([1-7])/);
      if (partMatch) {
        parsedPart = parseInt(partMatch[1], 10);
      }
    }

    result.push({
      question: cleanQuestion,
      options: [rawOptA, rawOptB, rawOptC, rawOptD],
      answer: answerIndex,
      explanation: explanation || undefined,
      ...(parsedPart ? { part: parsedPart, partName: `Part ${parsedPart}` } : {}),
    });
  }

  return result;
}

/**
 * Tải xuống file Excel mẫu chuẩn (.xlsx) cho Đề thi trắc nghiệm TOEIC Part 5
 */
export function downloadExamExcelTemplate(): void {
  const headers = [
    "Câu hỏi (Bắt buộc)",
    "Lựa chọn A (Bắt buộc)",
    "Lựa chọn B (Bắt buộc)",
    "Lựa chọn C (Bắt buộc)",
    "Lựa chọn D (Bắt buộc)",
    "Đáp án đúng (A/B/C/D)",
    "Giải thích chi tiết (Tùy chọn)"
  ];

  const sampleData = [
    [
      "The marketing department decided to ______ the product launch until next month.",
      "postpone",
      "postponement",
      "postponing",
      "postponed",
      "A",
      "Sau động từ 'decided to' là một động từ nguyên mẫu (V-bare): postpone. Chọn A."
    ],
    [
      "All employees are required to submit their expense reports ______ Friday at 5 PM.",
      "by",
      "at",
      "for",
      "between",
      "A",
      "Giới từ 'by' được dùng để chỉ thời hạn muộn nhất là trước thời điểm nói (chậm nhất vào thứ Sáu lúc 5 giờ chiều). Chọn A."
    ],
    [
      "Ms. Davies was praised for handling the customer complaints ______ and professionally.",
      "efficiency",
      "efficient",
      "efficiently",
      "efficiencies",
      "C",
      "Liên từ 'and' nối hai thành phần tương đương. Phía sau là trạng từ 'professionally', nên vị trí trống cần một trạng từ: efficiently. Chọn C."
    ]
  ];

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);

  // Căn chỉnh độ rộng cột đẹp mắt
  worksheet["!cols"] = [
    { wch: 65 }, // Câu hỏi
    { wch: 22 }, // Lựa chọn A
    { wch: 22 }, // Lựa chọn B
    { wch: 22 }, // Lựa chọn C
    { wch: 22 }, // Lựa chọn D
    { wch: 22 }, // Đáp án đúng
    { wch: 65 }  // Giải thích chi tiết
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Đề Thi Trắc Nghiệm Mẫu");

  // Xuất file
  XLSX.writeFile(workbook, "ScoreUp_Mau_De_Thi_Trac_Nghiem.xlsx");
}
