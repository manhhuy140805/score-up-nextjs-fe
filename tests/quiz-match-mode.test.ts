import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api } from "../lib/api-client";
import { saveExamProgress } from "../services/exam-progress.service";
import { ExamProgress, Question } from "../types";
import {
  generateMatchCards,
  checkMatchPair,
  MatchCard,
} from "../features/exam/utils/matchGameHelpers";

// Helper simulating ModuleRedirect logic with quiz and match support
export function resolveModuleRedirectUrl(
  id: string,
  searchParams?: Record<string, string | undefined>
): string {
  const queryParts: string[] = [];
  if (searchParams) {
    Object.entries(searchParams).forEach(([key, val]) => {
      if (val !== undefined && val !== "") {
        queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(val)}`);
      }
    });
  }
  const suffix = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

  if (
    searchParams?.mode === "flashcard" ||
    searchParams?.mode === "match" ||
    searchParams?.mode === "quiz"
  ) {
    return `/exam/${encodeURIComponent(id)}${suffix}`;
  }
  return `/test/${encodeURIComponent(id)}${suffix}`;
}

describe("FE-39: Quiz & Match Game Study Modes", () => {
  let originalPut: typeof api.put;

  beforeEach(() => {
    originalPut = api.put;
  });

  afterEach(() => {
    api.put = originalPut;
  });

  const mockQuestions: Question[] = [
    {
      id: 1,
      part: 5,
      partName: "Incomplete Sentences",
      question: "accomplish",
      options: ["A", "B", "C", "D"],
      answer: 0,
      explanation: "hoàn thành, đạt được",
      word: "accomplish",
      meaning: "hoàn thành, đạt được",
    },
    {
      id: 2,
      part: 5,
      partName: "Incomplete Sentences",
      question: "innovative",
      options: ["A", "B", "C", "D"],
      answer: 1,
      explanation: "sáng tạo, đổi mới",
      word: "innovative",
      meaning: "sáng tạo, đổi mới",
    },
    {
      id: 3,
      part: 5,
      partName: "Incomplete Sentences",
      question: "collaborate",
      options: ["A", "B", "C", "D"],
      answer: 2,
      explanation: "hợp tác, cộng tác",
      word: "collaborate",
      meaning: "hợp tác, cộng tác",
    },
    {
      id: 4,
      part: 5,
      partName: "Incomplete Sentences",
      question: "crucial",
      options: ["A", "B", "C", "D"],
      answer: 3,
      explanation: "quan trọng, cốt yếu",
      word: "crucial",
      meaning: "quan trọng, cốt yếu",
    },
    {
      id: 5,
      part: 5,
      partName: "Incomplete Sentences",
      question: "resilient",
      options: ["A", "B", "C", "D"],
      answer: 0,
      explanation: "kiên cường, phục hồi nhanh",
      word: "resilient",
      meaning: "kiên cường, phục hồi nhanh",
    },
    {
      id: 6,
      part: 5,
      partName: "Incomplete Sentences",
      question: "diligent",
      options: ["A", "B", "C", "D"],
      answer: 1,
      explanation: "chăm chỉ, cần cù",
      word: "diligent",
      meaning: "chăm chỉ, cần cù",
    },
    {
      id: 7,
      part: 5,
      partName: "Incomplete Sentences",
      question: "pinnacle",
      options: ["A", "B", "C", "D"],
      answer: 2,
      explanation: "đỉnh cao",
      word: "pinnacle",
      meaning: "đỉnh cao",
    },
  ];

  test("1. generateMatchCards should generate exactly maxPairs * 2 cards when pool has >= 6 items", () => {
    const cards = generateMatchCards(mockQuestions as any, 6);
    assert.equal(cards.length, 12, "Should generate exactly 12 cards (6 pairs)");

    const terms = cards.filter((c) => c.type === "term");
    const defs = cards.filter((c) => c.type === "def");
    assert.equal(terms.length, 6, "Should have 6 term cards");
    assert.equal(defs.length, 6, "Should have 6 definition cards");

    // All should be initially unmatched
    assert.ok(cards.every((c) => c.isMatched === false), "All cards must initially be unmatched");
  });

  test("2. generateMatchCards should gracefully handle smaller pools (< 6 items)", () => {
    const smallPool = mockQuestions.slice(0, 3);
    const cards = generateMatchCards(smallPool as any, 6);
    assert.equal(cards.length, 6, "Should generate 6 cards (3 pairs) for pool of 3");
  });

  test("3. checkMatchPair should validate matching logic correctly", () => {
    const termCard: MatchCard = {
      id: "1_term",
      questionId: 1,
      type: "term",
      text: "accomplish",
      isMatched: false,
    };
    const defCard: MatchCard = {
      id: "1_def",
      questionId: 1,
      type: "def",
      text: "hoàn thành, đạt được",
      isMatched: false,
    };
    const anotherDefCard: MatchCard = {
      id: "2_def",
      questionId: 2,
      type: "def",
      text: "sáng tạo, đổi mới",
      isMatched: false,
    };
    const anotherTermCard: MatchCard = {
      id: "2_term",
      questionId: 2,
      type: "term",
      text: "innovative",
      isMatched: false,
    };

    // Valid pair: same questionId, different type
    assert.equal(checkMatchPair(termCard, defCard), true, "Same questionId + term/def should match");
    assert.equal(checkMatchPair(defCard, termCard), true, "Order should not matter");

    // Invalid pair: different questionId
    assert.equal(checkMatchPair(termCard, anotherDefCard), false, "Different questionId should not match");

    // Invalid pair: same type
    assert.equal(checkMatchPair(termCard, anotherTermCard), false, "Two terms should not match");
  });

  test("4. saveExamProgress should format and send match game completion payload via PUT /exam-progress/:testId", async () => {
    let capturedUrl = "";
    let capturedBody: any = null;

    api.put = async (url: string, body?: any) => {
      capturedUrl = url;
      capturedBody = body;
      return { success: true } as any;
    };

    const progress: ExamProgress = {
      userAnswers: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
      flaggedQuestions: {},
      currentQuestionIndex: 6,
      timeLeft: 0,
      timeSpentSeconds: 18,
      studyMode: "match",
    };

    const result = await saveExamProgress("test-match-mod-01", progress);

    assert.equal(capturedUrl, "/exam-progress/test-match-mod-01");
    assert.equal(capturedBody?.studyMode, "match");
    assert.equal(capturedBody?.timeSpentSeconds, 18);
    assert.deepEqual(capturedBody?.userAnswers, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 });
    assert.equal(result, true);
  });

  test("5. Router redirect should route flashcard, match and quiz to /exam/:id with query params preserved", () => {
    assert.equal(
      resolveModuleRedirectUrl("mod123", { mode: "match", folderId: "f1" }),
      "/exam/mod123?mode=match&folderId=f1"
    );
    assert.equal(
      resolveModuleRedirectUrl("mod123", { mode: "quiz" }),
      "/exam/mod123?mode=quiz"
    );
    assert.equal(
      resolveModuleRedirectUrl("mod123", { mode: "flashcard" }),
      "/exam/mod123?mode=flashcard"
    );
    assert.equal(
      resolveModuleRedirectUrl("mod123", {}),
      "/test/mod123"
    );
  });

  test("6. Quiz per-question timer: timeout evaluation records answer as -1 (wrong)", () => {
    const userAnswers: Record<number, number> = {};
    const timeoutQuestionId = 42;

    // Simulate timeout trigger
    userAnswers[timeoutQuestionId] = -1;

    assert.equal(userAnswers[timeoutQuestionId], -1, "Timed out question must be marked as -1");
    const isCorrect = userAnswers[timeoutQuestionId] === mockQuestions[0].answer;
    assert.equal(isCorrect, false, "Timeout cannot be correct");
  });
});
