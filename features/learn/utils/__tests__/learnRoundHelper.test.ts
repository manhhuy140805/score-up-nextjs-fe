import assert from "node:assert";
import {
  partitionIntoRounds,
  evaluateAnswer,
  calculateMasteryTransitions,
  buildQueueItem,
  generateMaskedHint,
} from "../learnRoundHelper";
import { Question } from "@/types";

async function runTests() {
  console.log("Starting learnRoundHelper tests...");

  // 1. Partition into rounds
  const mockQuestions = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    word: `word_${i + 1}`,
    meaning: `meaning_${i + 1}`,
    options: [],
    question: `word_${i + 1}`,
    answer: 0,
    explanation: "",
    part: 5,
    partName: "Vocab",
  })) as Question[];

  const rounds = partitionIntoRounds(mockQuestions, 5);
  assert.strictEqual(rounds.length, 3, "12 items with roundSize 5 should produce 3 rounds");
  assert.strictEqual(rounds[0].length, 5);
  assert.strictEqual(rounds[1].length, 5);
  assert.strictEqual(rounds[2].length, 2);

  // Small / Empty sets edge cases
  assert.deepStrictEqual(partitionIntoRounds([], 5), []);
  const clampedRound = partitionIntoRounds(mockQuestions.slice(0, 2), 5);
  assert.strictEqual(clampedRound.length, 1);
  assert.strictEqual(clampedRound[0].length, 2);

  // 2. Answer evaluation
  assert.strictEqual(evaluateAnswer("Apple", "apple", false), true, "Case-insensitive written");
  assert.strictEqual(evaluateAnswer("  apple. ", "apple", false), true, "Punctuation & whitespace stripped");
  assert.strictEqual(evaluateAnswer("banana", "apple", false), false, "Wrong answer rejected");
  assert.strictEqual(evaluateAnswer("1", "1", true), true, "MC exact match");
  assert.strictEqual(evaluateAnswer("A. Apple", "apple", true), true, "MC label stripped match");
  assert.strictEqual(evaluateAnswer("theatre", "theatre / theater", false), true, "Slash separated variants");

  // 3. Mastery transitions
  assert.strictEqual(calculateMasteryTransitions("not_studied", true), "familiar");
  assert.strictEqual(calculateMasteryTransitions("familiar", true), "mastered");
  assert.strictEqual(calculateMasteryTransitions("not_studied", false), "not_studied");
  assert.strictEqual(calculateMasteryTransitions("familiar", false), "familiar");
  assert.strictEqual(calculateMasteryTransitions("mastered", true), "mastered");
  assert.strictEqual(calculateMasteryTransitions("mastered", false), "familiar");

  // 4. buildQueueItem - Multiple Choice
  const mcItem = buildQueueItem(mockQuestions[0], "mc", mockQuestions);
  assert.strictEqual(mcItem.questionId, 1);
  assert.strictEqual(mcItem.questionType, "mc");
  assert.strictEqual(mcItem.correctAnswer, "word_1");
  assert.strictEqual(mcItem.prompt, "meaning_1");
  assert.ok(Array.isArray(mcItem.options), "MC item must have options array");
  assert.strictEqual(mcItem.options.length, 4, "MC item must have 4 options");
  assert.ok(mcItem.options.includes("word_1"), "Options must include correct answer");

  // 5. buildQueueItem - Written
  const writtenItem = buildQueueItem(mockQuestions[0], "written", mockQuestions);
  assert.strictEqual(writtenItem.questionId, 1);
  assert.strictEqual(writtenItem.questionType, "written");
  assert.strictEqual(writtenItem.correctAnswer, "word_1");
  assert.strictEqual(writtenItem.prompt, "meaning_1");
  assert.strictEqual(writtenItem.options, undefined, "Written item should not have options");

  // 6. buildQueueItem - Distractors from question.distractors vs fallback
  const questionWithDistractors: Question = {
    id: 99,
    part: 5,
    partName: "Vocab",
    question: "abandon",
    word: "abandon",
    meaning: "từ bỏ",
    options: [],
    answer: 0,
    explanation: "",
    distractors: ["desert", "leave", "quit"],
  };
  const itemWithDistractors = buildQueueItem(questionWithDistractors, "mc", [questionWithDistractors]);
  assert.strictEqual(itemWithDistractors.options?.length, 4);
  assert.ok(itemWithDistractors.options.includes("abandon"));
  assert.ok(itemWithDistractors.options.includes("desert"));

  // 7. Strictly use question.distractors and NEVER borrow from allQuestions
  const moduleQuestions: Question[] = [
    {
      id: 1,
      part: 5,
      partName: "Vocab",
      question: "-ive",
      word: "-ive",
      meaning: "adj",
      options: [],
      answer: 0,
      explanation: "",
      distractors: ["interj", "verb", "conj"],
    },
    {
      id: 2,
      part: 5,
      partName: "Vocab",
      question: "financial",
      word: "financial",
      meaning: "thuộc tài chính",
      options: [],
      answer: 0,
      explanation: "",
      distractors: ["fiscal", "monetary", "commercial"],
    },
    {
      id: 3,
      part: 5,
      partName: "Vocab",
      question: "employee",
      word: "employee",
      meaning: "nhân viên",
      options: [],
      answer: 0,
      explanation: "",
      distractors: ["employer", "employment", "staff"],
    },
  ];

  // Test en_to_vi direction
  const enViItem = buildQueueItem(moduleQuestions[0], "mc", moduleQuestions, "en_to_vi");
  assert.strictEqual(enViItem.correctAnswer, "adj");
  assert.strictEqual(enViItem.prompt, "-ive");
  assert.strictEqual(enViItem.options?.length, 4);
  // Must contain question's answer and its own distractors
  assert.ok(enViItem.options.includes("adj"));
  assert.ok(enViItem.options.includes("interj"));
  assert.ok(enViItem.options.includes("verb"));
  assert.ok(enViItem.options.includes("conj"));
  // Must NOT contain words or meanings from question 2 or question 3!
  assert.strictEqual(enViItem.options.includes("thuộc tài chính"), false);
  assert.strictEqual(enViItem.options.includes("financial"), false);
  assert.strictEqual(enViItem.options.includes("nhân viên"), false);
  assert.strictEqual(enViItem.options.includes("employee"), false);

  // Test vi_to_en direction
  const viEnItem = buildQueueItem(moduleQuestions[1], "mc", moduleQuestions, "vi_to_en");
  assert.strictEqual(viEnItem.correctAnswer, "financial");
  assert.strictEqual(viEnItem.prompt, "thuộc tài chính");
  assert.strictEqual(viEnItem.options?.length, 4);
  assert.ok(viEnItem.options.includes("financial"));
  assert.ok(viEnItem.options.includes("fiscal"));
  assert.ok(viEnItem.options.includes("monetary"));
  assert.ok(viEnItem.options.includes("commercial"));
  // Must NOT borrow from question 1 or question 3
  assert.strictEqual(viEnItem.options.includes("-ive"), false);
  assert.strictEqual(viEnItem.options.includes("adj"), false);
  assert.strictEqual(viEnItem.options.includes("employee"), false);

  // 8. Pre-existing options direct usage
  const mcWithExistingOptions: Question = {
    id: 101,
    part: 5,
    partName: "Vocab",
    question: "Choose the correct word",
    word: "happy",
    meaning: "vui vẻ",
    options: ["happy", "sad", "angry", "tired"],
    answer: 0,
    explanation: "",
  };
  const itemWithExisting = buildQueueItem(mcWithExistingOptions, "mc", moduleQuestions, "vi_to_en");
  assert.strictEqual(itemWithExisting.options?.length, 4);
  assert.ok(itemWithExisting.options.includes("happy"));
  assert.ok(itemWithExisting.options.includes("sad"));

  // 9. Partial distractors (fewer than 3) supplemented via generator without touching allQuestions
  const partialDistractorQuestion: Question = {
    id: 102,
    part: 5,
    partName: "Vocab",
    question: "access",
    word: "access",
    meaning: "truy cập",
    options: [],
    answer: 0,
    explanation: "",
    distractors: ["custom_distractor_1"],
  };
  const itemPartial = buildQueueItem(partialDistractorQuestion, "mc", moduleQuestions, "vi_to_en");
  assert.strictEqual(itemPartial.options?.length, 4);
  assert.ok(itemPartial.options.includes("access"));
  assert.ok(itemPartial.options.includes("custom_distractor_1"));
  // Must NOT include other module words
  assert.strictEqual(itemPartial.options.includes("-ive"), false);
  assert.strictEqual(itemPartial.options.includes("financial"), false);
  assert.strictEqual(itemPartial.options.includes("employee"), false);

  // 10. Mid-session reconfiguration of queue items
  // Simulate active question in MC vi_to_en
  const activeQuestion = mockQuestions[0]; // word_1, meaning_1
  const initialItem = buildQueueItem(activeQuestion, "mc", mockQuestions, "vi_to_en");
  assert.strictEqual(initialItem.questionType, "mc");
  assert.strictEqual(initialItem.prompt, "meaning_1");
  assert.strictEqual(initialItem.correctAnswer, "word_1");

  // User dynamically changes format to written_only and direction to en_to_vi
  const reconfiguredItem = buildQueueItem(activeQuestion, "written", mockQuestions, "en_to_vi");
  assert.strictEqual(reconfiguredItem.questionType, "written");
  assert.strictEqual(reconfiguredItem.prompt, "word_1");
  assert.strictEqual(reconfiguredItem.correctAnswer, "meaning_1");
  assert.strictEqual(reconfiguredItem.options, undefined, "Written mode must not have options");

  // 11. Masked hint generation
  assert.strictEqual(generateMaskedHint("accomplish"), "Acc_______", "10-letter word reveals 3 letters + 7 underscores");
  assert.strictEqual(generateMaskedHint("access"), "Ac____", "6-letter word reveals 2 letters + 4 underscores");
  assert.strictEqual(generateMaskedHint("abandon"), "Aba____", "7-letter word reveals 3 letters + 4 underscores");
  assert.strictEqual(generateMaskedHint("book"), "Bo__", "4-letter word reveals 2 letters + 2 underscores");
  assert.strictEqual(generateMaskedHint("cat"), "C__", "3-letter word reveals 1 letter + 2 underscores");
  assert.strictEqual(generateMaskedHint(""), "");

  console.log("All learnRoundHelper tests passed!");
}

runTests();
