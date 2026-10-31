import * as XLSX from "xlsx";
import { parseExamExcelFile, downloadExamExcelTemplate } from "../features/my-space/utils/excelParser";

async function runTests() {
  console.log("=== Testing parseExamExcelFile & downloadExamExcelTemplate ===");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Test standard Vietnamese headers
  {
    const wb = XLSX.utils.book_new();
    const data = [
      [
        "Câu hỏi (Bắt buộc)",
        "Lựa chọn A (Bắt buộc)",
        "Lựa chọn B (Bắt buộc)",
        "Lựa chọn C (Bắt buộc)",
        "Lựa chọn D (Bắt buộc)",
        "Đáp án đúng (A/B/C/D)",
        "Giải thích chi tiết (Tùy chọn)"
      ],
      [
        "1. The committee decided to ______ the schedule.",
        "A. revise",
        "B. revision",
        "C. revising",
        "D. revised",
        "A",
        "Sau decided to là V nguyên mẫu."
      ],
      [
        "Câu 2: Ms. Clara will arrive ______ noon.",
        "by",
        "on",
        "in",
        "between",
        "1", // 1 mapped to 0 (A)
        "Dùng 'by' chỉ thời hạn."
      ],
      [
        "3) Please contact our office if you have ______ questions.",
        "further",
        "more further",
        "furthest",
        "farthest",
        "A.",
        ""
      ]
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    const buffer = XLSX.write(wb, { type: "array", bookType: "xlsx" });

    // Mock File
    const file = {
      arrayBuffer: async () => buffer,
      name: "test_exam.xlsx"
    } as unknown as File;

    const result = await parseExamExcelFile(file);

    assert(result.length === 3, `Expected 3 questions parsed, got ${result.length}`);
    assert(result[0].question === "The committee decided to ______ the schedule.", `Question prefix stripped properly: "${result[0].question}"`);
    assert(result[0].options[0] === "revise", `Option A prefix stripped: "${result[0].options[0]}"`);
    assert(result[0].answer === 0, `Answer A mapped to 0: ${result[0].answer}`);
    assert(result[0].explanation === "Sau decided to là V nguyên mẫu.", `Explanation captured: "${result[0].explanation}"`);

    assert(result[1].question === "Ms. Clara will arrive ______ noon.", `Question 2 stripped properly: "${result[1].question}"`);
    assert(result[1].answer === 0, `Answer "1" mapped to 0: ${result[1].answer}`);

    assert(result[2].answer === 0, `Answer "A." mapped to 0: ${result[2].answer}`);
    assert(result[2].explanation === undefined, `Empty explanation is undefined`);
  }

  // 2. Test English headers with different order
  {
    const wb = XLSX.utils.book_new();
    const data = [
      ["Question", "Option A", "Option B", "Option C", "Option D", "Correct Answer", "Explanation"],
      [
        "The newly hired manager has ______ experience.",
        "extensive",
        "extensively",
        "extend",
        "extension",
        "C",
        "Test C answer"
      ]
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    const buffer = XLSX.write(wb, { type: "array", bookType: "xlsx" });

    const file = {
      arrayBuffer: async () => buffer,
      name: "test_en.xlsx"
    } as unknown as File;

    const result = await parseExamExcelFile(file);
    assert(result.length === 1, `Expected 1 question parsed from English headers, got ${result.length}`);
    assert(result[0].answer === 2, `Answer "C" mapped to index 2: ${result[0].answer}`);
    assert(result[0].options[1] === "extensively", `Option B matched: "${result[0].options[1]}"`);
  }

  // 3. Test empty file error handling
  {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([]);
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    const buffer = XLSX.write(wb, { type: "array", bookType: "xlsx" });

    const file = {
      arrayBuffer: async () => buffer,
      name: "empty.xlsx"
    } as unknown as File;

    const result = await parseExamExcelFile(file);
    assert(result.length === 0, `Empty sheet returns empty array, got ${result.length}`);
  }

  // 4. Test download template function is defined and callable
  {
    assert(typeof downloadExamExcelTemplate === "function", "downloadExamExcelTemplate is exported as a function");
  }

  console.log(`\n=== RESULTS: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
