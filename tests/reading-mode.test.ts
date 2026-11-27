import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  saveStudyModuleReadingArticleApi,
  studyModuleService,
} from "../services/study-module.service";
import { saveStudyModuleReadingArticle } from "../services/module.service";
import type { ReadingArticle, ReadingLevel, Question } from "../types";

export function resolveModuleReadingRedirect(
  id: string,
  query: Record<string, string | undefined>
): string {
  const queryParts: string[] = [];
  Object.entries(query).forEach(([key, val]) => {
    if (val !== undefined && val !== "") {
      queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(val)}`);
    }
  });
  const suffix = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

  if (
    query.mode === "flashcard" ||
    query.mode === "match" ||
    query.mode === "quiz"
  ) {
    return `/exam/${encodeURIComponent(id)}${suffix}`;
  }

  if (query.mode === "reading") {
    return `/test/${encodeURIComponent(id)}/reading${suffix}`;
  }

  return `/test/${encodeURIComponent(id)}${suffix}`;
}

export function gradeReadingComprehension(
  questions: Pick<Question, "id" | "answer">[],
  userAnswers: Record<number, number>
): { score: number; total: number; percentage: number; details: Record<number, boolean> } {
  let score = 0;
  const total = questions.length;
  const details: Record<number, boolean> = {};

  questions.forEach((q) => {
    const selected = userAnswers[q.id];
    const isCorrect = selected !== undefined && selected === q.answer;
    details[q.id] = isCorrect;
    if (isCorrect) score += 1;
  });

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  return { score, total, percentage, details };
}

describe("FE-40: Reading Comprehension Mode - Unit Tests", () => {
  let originalPut: typeof api.put;

  beforeEach(() => {
    originalPut = api.put;
  });

  afterEach(() => {
    api.put = originalPut;
  });

  describe("Task 1 & 2: saveStudyModuleReadingArticleApi (Backend REST API)", () => {
    const sampleArticle: ReadingArticle = {
      title: "Quarterly Financial Overview",
      content: "The corporate revenue increased significantly by 15% this quarter.",
      summary: "Overview of corporate revenue growth in Q3.",
      level: "A1-B2",
      targetWords: ["revenue", "quarterly"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    test("should send PUT request to /study-modules/:id/reading-articles with { level, article } payload matching Backend DTO", async () => {
      let capturedPath = "";
      let capturedBody: any = null;

      api.put = (async (path: string, body: any) => {
        capturedPath = path;
        capturedBody = body;
        return { success: true, data: body };
      }) as any;

      const result = await saveStudyModuleReadingArticleApi("module-123", {
        ...sampleArticle,
        generatedBy: "openrouter",
      }, "B2-C1");

      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/module-123/reading-articles");
      assert.strictEqual(capturedBody.level, "B2-C1");
      assert.strictEqual(capturedBody.readingArticle, undefined);
      assert.ok(capturedBody.article);
      assert.strictEqual(capturedBody.article.title, "Quarterly Financial Overview");
      assert.strictEqual(capturedBody.article.content, sampleArticle.content);
      assert.deepStrictEqual(capturedBody.article.targetWords, ["revenue", "quarterly"]);
      assert.strictEqual(capturedBody.article.summary, sampleArticle.summary);
      assert.strictEqual(capturedBody.article.generatedBy, "openrouter");
      assert.strictEqual(capturedBody.article.level, undefined);
      assert.strictEqual(capturedBody.article.updatedAt, undefined);
    });

    test("should use default level A1-B2 if level is omitted", async () => {
      let capturedBody: any = null;

      api.put = (async (_path: string, body: any) => {
        capturedBody = body;
        return { success: true };
      }) as any;

      const result = await saveStudyModuleReadingArticleApi("module-456", sampleArticle);

      assert.strictEqual(result, true);
      assert.strictEqual(capturedBody.level, "A1-B2");
      assert.strictEqual(capturedBody.readingArticle, undefined);
      assert.strictEqual(capturedBody.article.title, "Quarterly Financial Overview");
    });

    test("should return false immediately when moduleId is blank", async () => {
      let called = false;
      api.put = (async () => {
        called = true;
        return {};
      }) as any;

      const resEmpty = await saveStudyModuleReadingArticleApi("", sampleArticle);
      const resSpaces = await saveStudyModuleReadingArticleApi("   ", sampleArticle);

      assert.strictEqual(resEmpty, false);
      assert.strictEqual(resSpaces, false);
      assert.strictEqual(called, false);
    });

    test("should handle backend AppException gracefully and return false", async () => {
      api.put = (async () => {
        throw new AppException("Internal server error", { status: 500 });
      }) as any;

      const result = await saveStudyModuleReadingArticleApi("module-789", sampleArticle);
      assert.strictEqual(result, false);
    });

    test("studyModuleService object should export saveStudyModuleReadingArticleApi", () => {
      assert.strictEqual(typeof studyModuleService.saveStudyModuleReadingArticleApi, "function");
    });

    test("saveStudyModuleReadingArticle in module.service.ts should delegate to REST API", async () => {
      let capturedPath = "";
      api.put = (async (path: string, _body: any) => {
        capturedPath = path;
        return { success: true };
      }) as any;

      const result = await saveStudyModuleReadingArticle("delegated-id", sampleArticle, "A1-A2");
      assert.strictEqual(result, true);
      assert.strictEqual(capturedPath, "/study-modules/delegated-id/reading-articles");
    });
  });

  describe("Task 3: Reading Comprehension Grading Logic", () => {
    const mockQuestions: Pick<Question, "id" | "answer">[] = [
      { id: 101, answer: 1 }, // B
      { id: 102, answer: 3 }, // D
      { id: 103, answer: 0 }, // A
    ];

    test("should calculate score correctly when all answers are correct", () => {
      const userAnswers = { 101: 1, 102: 3, 103: 0 };
      const res = gradeReadingComprehension(mockQuestions, userAnswers);

      assert.strictEqual(res.score, 3);
      assert.strictEqual(res.total, 3);
      assert.strictEqual(res.percentage, 100);
      assert.deepStrictEqual(res.details, { 101: true, 102: true, 103: true });
    });

    test("should calculate partial score with wrong answers", () => {
      const userAnswers = { 101: 1, 102: 2, 103: 0 }; // 102 chose C instead of D
      const res = gradeReadingComprehension(mockQuestions, userAnswers);

      assert.strictEqual(res.score, 2);
      assert.strictEqual(res.total, 3);
      assert.strictEqual(res.percentage, 67);
      assert.strictEqual(res.details[101], true);
      assert.strictEqual(res.details[102], false);
      assert.strictEqual(res.details[103], true);
    });

    test("should handle unattempted questions as incorrect", () => {
      const userAnswers = { 101: 1 }; // 102 and 103 missing
      const res = gradeReadingComprehension(mockQuestions, userAnswers);

      assert.strictEqual(res.score, 1);
      assert.strictEqual(res.total, 3);
      assert.strictEqual(res.percentage, 33);
      assert.strictEqual(res.details[102], false);
      assert.strictEqual(res.details[103], false);
    });

    test("should handle empty questions array gracefully", () => {
      const res = gradeReadingComprehension([], {});
      assert.strictEqual(res.score, 0);
      assert.strictEqual(res.total, 0);
      assert.strictEqual(res.percentage, 0);
      assert.deepStrictEqual(res.details, {});
    });
  });

  describe("Task 4: Reading Mode Smart Redirect Logic", () => {
    test("should redirect mode=reading to /test/:id/reading", () => {
      const target = resolveModuleReadingRedirect("mod-123", { mode: "reading" });
      assert.strictEqual(target, "/test/mod-123/reading?mode=reading");
    });

    test("should preserve extra query params when redirecting reading mode", () => {
      const target = resolveModuleReadingRedirect("mod-123", {
        mode: "reading",
        folderId: "folder-777",
      });
      assert.ok(target.startsWith("/test/mod-123/reading?"));
      assert.ok(target.includes("mode=reading"));
      assert.ok(target.includes("folderId=folder-777"));
    });

    test("should keep quiz, match, flashcard going to /exam/:id", () => {
      assert.strictEqual(
        resolveModuleReadingRedirect("mod-1", { mode: "flashcard" }),
        "/exam/mod-1?mode=flashcard"
      );
      assert.strictEqual(
        resolveModuleReadingRedirect("mod-1", { mode: "quiz" }),
        "/exam/mod-1?mode=quiz"
      );
      assert.strictEqual(
        resolveModuleReadingRedirect("mod-1", { mode: "match" }),
        "/exam/mod-1?mode=match"
      );
    });

    test("should default to /test/:id when no mode is given", () => {
      assert.strictEqual(resolveModuleReadingRedirect("mod-1", {}), "/test/mod-1");
    });
  });
});
