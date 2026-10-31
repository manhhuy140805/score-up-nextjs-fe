import assert from "node:assert";
import { generateTestQuestions } from "../testQuestionGenerator";
import { Question } from "@/types";

async function runTests() {
  console.log("Starting testQuestionGenerator tests...");

  // Tạo mock dataset gồm 20 từ vựng
  const mockVocabs: Question[] = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    part: 5,
    partName: "Từ vựng",
    question: `Word ${i + 1}`,
    word: `word${i + 1}`,
    meaning: `nghĩa số ${i + 1}`,
    pos: i % 2 === 0 ? "n" : "v",
    options: [],
    answer: 0,
    explanation: `Giải thích cho từ word${i + 1}`,
    distractors: [`fake1_${i}`, `fake2_${i}`, `fake3_${i}`],
  }));

  // Test 1: Sinh tối đa 20 MC + 20 Essay = 40 câu hỏi từ 20 từ vựng
  {
    const questions = generateTestQuestions(mockVocabs, {
      mcCount: 20,
      essayCount: 20,
      ansLang: "both",
      shuffle: false,
    });

    assert.strictEqual(questions.length, 40, "Must generate exactly 40 questions (20 MC + 20 Essay)");
    const mcQuestions = questions.filter((q) => q.questionType === "mc");
    const essayQuestions = questions.filter((q) => q.questionType === "essay");

    assert.strictEqual(mcQuestions.length, 20, "Must have 20 MC questions");
    assert.strictEqual(essayQuestions.length, 20, "Must have 20 Essay questions");

    // Check unique itemIndex from 1 to 40
    questions.forEach((q, idx) => {
      assert.strictEqual(q.itemIndex, idx + 1, `Question at index ${idx} must have itemIndex ${idx + 1}`);
    });

    // Check unique question IDs
    const idSet = new Set(questions.map((q) => q.id));
    assert.strictEqual(idSet.size, 40, "All 40 questions must have unique IDs");

    // Check section grouping when shuffle is false
    assert.ok(questions[0].sectionTitle, "First question should have sectionTitle for Part 1");
    assert.ok(questions[20].sectionTitle, "21st question should have sectionTitle for Part 2");

    console.log("✓ Test 1 passed: 40 questions generated from 20 vocabulary items");
  }

  // Test 2: Sinh chỉ MC (mcCount = 10, essayCount = 0)
  {
    const questions = generateTestQuestions(mockVocabs, {
      mcCount: 10,
      essayCount: 0,
      ansLang: "vi",
      shuffle: false,
    });

    assert.strictEqual(questions.length, 10, "Must generate exactly 10 MC questions");
    assert.ok(questions.every((q) => q.questionType === "mc"), "All questions must be MC");
    assert.ok(questions.every((q) => q.options && q.options.length === 4), "All MC questions must have 4 options");
    console.log("✓ Test 2 passed: Only MC generation verified");
  }

  // Test 3: Sinh chỉ Essay (mcCount = 0, essayCount = 15)
  {
    const questions = generateTestQuestions(mockVocabs, {
      mcCount: 0,
      essayCount: 15,
      ansLang: "en",
      shuffle: false,
    });

    assert.strictEqual(questions.length, 15, "Must generate exactly 15 Essay questions");
    assert.ok(questions.every((q) => q.questionType === "essay"), "All questions must be Essay");
    assert.ok(questions.every((q) => Boolean(q.expectedAnswer)), "All Essay questions must have expectedAnswer");
    console.log("✓ Test 3 passed: Only Essay generation verified");
  }

  // Test 4: Xáo trộn (shuffle = true)
  {
    const questions = generateTestQuestions(mockVocabs, {
      mcCount: 15,
      essayCount: 15,
      ansLang: "both",
      shuffle: true,
    });

    assert.strictEqual(questions.length, 30, "Must generate 30 questions");
    assert.ok(!questions[0].sectionTitle, "Shuffled questions should not have fixed section titles");
    console.log("✓ Test 4 passed: Shuffled generation verified");
  }

  // Test 5: Review Focus - Học phần nhỏ ($N = 2$)
  {
    const smallVocabs = mockVocabs.slice(0, 2);
    const questions = generateTestQuestions(smallVocabs, {
      mcCount: 2,
      essayCount: 2,
      ansLang: "both",
      shuffle: false,
    });

    assert.strictEqual(questions.length, 4, "Must generate 4 questions for 2 vocabs");
    const mc = questions.filter((q) => q.questionType === "mc");
    mc.forEach((q) => {
      assert.strictEqual(q.options.length, 4, "Each MC question must have 4 options even with small module");
    });
    console.log("✓ Test 5 passed: Small module ($N = 2$) handled without crash or missing options");
  }

  console.log("All testQuestionGenerator tests completed successfully!");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
