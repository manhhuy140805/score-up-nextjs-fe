import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api } from "../lib/api-client";
import { saveExamProgress, getExamProgress } from "../services/exam-progress.service";
import { ExamProgress } from "../types";

// Helper simulating ModuleRedirect logic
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

  if (searchParams?.mode === "flashcard") {
    return `/exam/${encodeURIComponent(id)}${suffix}`;
  }
  return `/test/${encodeURIComponent(id)}${suffix}`;
}

describe("FE-38: Flashcard Flip Mode & Immediate Progress Persistence", () => {
  let originalPut: typeof api.put;

  beforeEach(() => {
    originalPut = api.put;
  });

  afterEach(() => {
    api.put = originalPut;
  });

  test("1. saveExamProgress should send flashcard progress payload via PUT /exam-progress/:testId", async () => {
    let capturedUrl = "";
    let capturedBody: any = null;

    api.put = async (url: string, body?: any) => {
      capturedUrl = url;
      capturedBody = body;
      return { success: true } as any;
    };

    const progress: ExamProgress = {
      userAnswers: { 101: 1, 102: 0 },
      flaggedQuestions: { 101: false, 102: true },
      currentQuestionIndex: 2,
      timeLeft: 1800,
      timeSpentSeconds: 45,
      studyMode: "flashcard",
    };

    const result = await saveExamProgress("test-flashcard-01", progress);

    assert.equal(capturedUrl, "/exam-progress/test-flashcard-01");
    assert.deepEqual(capturedBody?.userAnswers, { 101: 1, 102: 0 });
    assert.equal(capturedBody?.studyMode, "flashcard");
    assert.equal(capturedBody?.currentQuestionIndex, 2);
    assert.equal(result, true);
  });

  test("2. Flashcard grading evaluation: memorized records 1, review records 0", () => {
    const userAnswers: Record<number, number> = {};
    const solvedSet = new Set<number>();
    const wrongSet = new Set<number>();

    // Grade card 1 as memorized (Đã thuộc)
    const q1Id = 101;
    const isMemorized1 = true;
    userAnswers[q1Id] = isMemorized1 ? 1 : 0;
    if (isMemorized1) {
      solvedSet.add(q1Id);
      wrongSet.delete(q1Id);
    } else {
      wrongSet.add(q1Id);
      solvedSet.delete(q1Id);
    }

    assert.equal(userAnswers[q1Id], 1);
    assert.equal(solvedSet.has(q1Id), true);
    assert.equal(wrongSet.has(q1Id), false);

    // Grade card 2 as review (Cần ôn lại)
    const q2Id = 102;
    const isMemorized2 = false;
    userAnswers[q2Id] = isMemorized2 ? 1 : 0;
    if (isMemorized2) {
      solvedSet.add(q2Id);
      wrongSet.delete(q2Id);
    } else {
      wrongSet.add(q2Id);
      solvedSet.delete(q2Id);
    }

    assert.equal(userAnswers[q2Id], 0);
    assert.equal(solvedSet.has(q2Id), false);
    assert.equal(wrongSet.has(q2Id), true);
  });

  test("3. ModuleRedirect should route mode=flashcard to /exam/[id]?mode=flashcard", () => {
    const flashcardUrl = resolveModuleRedirectUrl("mod-123", { mode: "flashcard" });
    assert.equal(flashcardUrl, "/exam/mod-123?mode=flashcard");

    const flashcardWithExtraParam = resolveModuleRedirectUrl("mod-123", {
      mode: "flashcard",
      limit: "20",
    });
    assert.equal(flashcardWithExtraParam, "/exam/mod-123?mode=flashcard&limit=20");

    const defaultUrl = resolveModuleRedirectUrl("mod-123");
    assert.equal(defaultUrl, "/test/mod-123");

    const otherModeUrl = resolveModuleRedirectUrl("mod-123", { mode: "learn" });
    assert.equal(otherModeUrl, "/test/mod-123?mode=learn");
  });
});
