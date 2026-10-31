import assert from "node:assert";
import { isEssayAnswerCorrect, gradeTestSubmission } from "../smartGrading";
import { TestSheetQuestion } from "../../types";

async function runTests() {
  console.log("Starting smartGrading tests...");

  // 1. isEssayAnswerCorrect tests
  {
    // Exact match
    assert.strictEqual(isEssayAnswerCorrect("apple", "apple"), true, "Exact match should be true");

    // Case-insensitive
    assert.strictEqual(isEssayAnswerCorrect("Apple", "apple"), true, "Case-insensitive should match");
    assert.strictEqual(isEssayAnswerCorrect("APPLE", "apple"), true, "All-caps should match");

    // Whitespace trimming & collapsing
    assert.strictEqual(isEssayAnswerCorrect("  apple   pie  ", "apple pie"), true, "Collapsed whitespace should match");

    // Punctuation trimming (trailing dot, quotes)
    assert.strictEqual(isEssayAnswerCorrect("apple.", "apple"), true, "Trailing period should be stripped");

    // Multi-meaning with comma, semicolon, slash
    assert.strictEqual(isEssayAnswerCorrect("đột ngột", "đột ngột, bất ngờ"), true, "First meaning in comma-separated list");
    assert.strictEqual(isEssayAnswerCorrect("bất ngờ", "đột ngột, bất ngờ"), true, "Second meaning in comma-separated list");
    assert.strictEqual(isEssayAnswerCorrect("điều chỉnh", "thích ứng / điều chỉnh; thích nghi"), true, "Meaning separated by slash or semicolon");

    // Negative tests
    assert.strictEqual(isEssayAnswerCorrect("chuối", "táo, lê"), false, "Wrong word should be false");
    assert.strictEqual(isEssayAnswerCorrect("", "táo"), false, "Empty answer should be false");
    assert.strictEqual(isEssayAnswerCorrect("   ", "táo"), false, "Whitespace-only answer should be false");

    console.log("✓ isEssayAnswerCorrect unit tests passed");
  }

  // 2. gradeTestSubmission tests
  {
    const mockQuestions: TestSheetQuestion[] = [
      {
        id: 101,
        part: 5,
        partName: "Trắc nghiệm",
        question: "Từ nào mang nghĩa 'truy cập'?",
        displayPrompt: "truy cập",
        targetWord: "access",
        targetMeaning: "truy cập",
        partLabel: "Trắc nghiệm: Việt - Anh",
        options: ["A. access", "B. adapt", "C. expand", "D. resolve"],
        answer: 0,
        explanation: "access = truy cập",
        questionType: "mc",
        itemIndex: 1,
      },
      {
        id: 102,
        part: 5,
        partName: "Trắc nghiệm",
        question: "Từ nào mang nghĩa 'ngân sách'?",
        displayPrompt: "ngân sách",
        targetWord: "budget",
        targetMeaning: "ngân sách",
        partLabel: "Trắc nghiệm: Việt - Anh",
        options: ["A. policy", "B. budget", "C. contract", "D. invoice"],
        answer: 1,
        explanation: "budget = ngân sách",
        questionType: "mc",
        itemIndex: 2,
      },
      {
        id: 103,
        part: 5,
        partName: "Tự luận",
        question: "Gõ từ tiếng Anh cho nghĩa: 'thích nghi'",
        displayPrompt: "thích nghi",
        targetWord: "adapt",
        targetMeaning: "thích nghi",
        expectedAnswer: "adapt",
        partLabel: "Tự luận: Việt - Anh",
        options: [],
        answer: 0,
        explanation: "adapt = thích nghi",
        questionType: "essay",
        itemIndex: 3,
      },
      {
        id: 104,
        part: 5,
        partName: "Tự luận",
        question: "Gõ nghĩa tiếng Việt cho từ: 'collaborate'",
        displayPrompt: "collaborate",
        targetWord: "collaborate",
        targetMeaning: "hợp tác, cộng tác",
        expectedAnswer: "hợp tác, cộng tác",
        partLabel: "Tự luận: Anh - Việt",
        options: [],
        answer: 0,
        explanation: "collaborate = hợp tác, cộng tác",
        questionType: "essay",
        itemIndex: 4,
      },
    ];

    const userAnswers: Record<number, string | number> = {
      101: 0, // MC correct (selected A)
      102: 2, // MC wrong (selected C instead of B)
      103: "adapt.", // Essay correct (with period)
      // 104 unanswered
    };

    const result = gradeTestSubmission(mockQuestions, userAnswers, 125);

    assert.strictEqual(result.totalQuestions, 4, "Total questions should be 4");
    assert.strictEqual(result.correctCount, 2, "2 correct answers (101 and 103)");
    assert.strictEqual(result.wrongCount, 1, "1 wrong answer (102)");
    assert.strictEqual(result.unansweredCount, 1, "1 unanswered question (104)");
    assert.strictEqual(result.scorePercentage, 50, "50% score percentage");
    assert.strictEqual(result.timeSpentSeconds, 125, "Time spent recorded correctly");

    const graded101 = result.gradedQuestions.find((q) => q.id === 101);
    assert.strictEqual(graded101?.status, "correct");
    assert.strictEqual(graded101?.isCorrect, true);

    const graded102 = result.gradedQuestions.find((q) => q.id === 102);
    assert.strictEqual(graded102?.status, "wrong");
    assert.strictEqual(graded102?.isCorrect, false);

    const graded103 = result.gradedQuestions.find((q) => q.id === 103);
    assert.strictEqual(graded103?.status, "correct");
    assert.strictEqual(graded103?.isCorrect, true);

    const graded104 = result.gradedQuestions.find((q) => q.id === 104);
    assert.strictEqual(graded104?.status, "unanswered");
    assert.strictEqual(graded104?.isCorrect, false);

    console.log("✓ gradeTestSubmission integration tests passed");
  }

  console.log("All smartGrading tests completed successfully!");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
