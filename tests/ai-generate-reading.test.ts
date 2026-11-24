import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import { generateReadingArticleApi, autoGenerateReadingArticleForModuleApi, aiService, GenerateReadingPayload } from "../services/ai.service";
import { autoGenerateAndSaveReadingArticle } from "../services/module.service";

describe("FE-48: AI Generator - Sinh Bài đọc Hiểu TOEIC (Reading Article)", () => {
  let originalPost: typeof api.post, originalPut: typeof api.put;
  beforeEach(() => { originalPost = api.post; originalPut = api.put; });
  afterEach(() => { api.post = originalPost; api.put = originalPut; });

  describe("1. POST /api/v1/ai/generate-reading - generateReadingArticleApi", () => {
    const payload: GenerateReadingPayload = {
      topic: "Corporate Relocation",
      level: "A1-B2",
      vocabs: [{ word: "relocate" }, { word: "renovation" }, { word: "accommodate" }],
      userId: "u123",
    };

    test("should send POST to /ai/generate-reading with normalized payload and return ReadingArticle", async () => {
      let capPath = "", capBody: any = null;
      api.post = (async (path: string, body: any) => {
        capPath = path; capBody = body;
        return { success: true, data: { title: "HQ Expansion", content: "We will relocate soon.", targetWords: ["relocate"], level: "A1-B2" } };
      }) as any;

      const res = await generateReadingArticleApi(payload);
      assert.ok(res);
      assert.strictEqual(capPath, "/ai/generate-reading");
      assert.strictEqual(capBody.topic, "Corporate Relocation");
      assert.strictEqual(res.title, "HQ Expansion");
      assert.deepStrictEqual(res.targetWords, ["relocate"]);
    });

    test("should handle envelope format with { article: ... }", async () => {
      api.post = (async () => ({ success: true, article: { title: "Notice", content: "Renovation rules.", targetWords: ["renovation"] } })) as any;
      const res = await generateReadingArticleApi({ vocabs: [{ word: "renovation" }] });
      assert.ok(res);
      assert.strictEqual(res.title, "Notice");
      assert.strictEqual(res.content, "Renovation rules.");
    });

    test("should support string array vocabs and trim words", async () => {
      let capBody: any = null;
      api.post = (async (_p: string, b: any) => { capBody = b; return { title: "T", content: "C", targetWords: ["w1"] }; }) as any;
      const res = await generateReadingArticleApi({ vocabs: ["  w1  ", "  w2  ", ""] });
      assert.ok(res);
      assert.strictEqual(capBody.vocabs.length, 2);
      assert.strictEqual(capBody.vocabs[0].word, "w1");
    });

    test("should return null when backend returns empty content or invalid payload", async () => {
      api.post = (async () => ({ success: true, data: { title: "E", content: "" } })) as any;
      const res = await generateReadingArticleApi(payload);
      assert.strictEqual(res, null);
    });

    test("should return null gracefully when API throws AppException", async () => {
      api.post = (async () => { throw new AppException("Overloaded", { status: 503 }); }) as any;
      const res = await generateReadingArticleApi(payload);
      assert.strictEqual(res, null);
    });
  });

  describe("2. POST /api/v1/study-modules/:id/reading-articles/auto-generate", () => {
    test("should send POST to /study-modules/:id/reading-articles/auto-generate and return article", async () => {
      let capPath = "", capBody: any = null;
      api.post = (async (path: string, body: any) => {
        capPath = path; capBody = body;
        return { success: true, data: { title: "Auto Title", content: "Auto Content", targetWords: ["m1"], level: "A1-B2" } };
      }) as any;

      const res = await autoGenerateReadingArticleForModuleApi("mod-auto-1", { topic: "Client", level: "A1-B2", vocabs: [{ word: "m1" }] });
      assert.ok(res);
      assert.strictEqual(capPath, "/study-modules/mod-auto-1/reading-articles/auto-generate");
      assert.strictEqual(capBody.topic, "Client");
      assert.strictEqual(res.title, "Auto Title");
    });

    test("should URL-encode moduleId and return null immediately if moduleId is blank", async () => {
      let called = false, capPath = "";
      api.post = (async (p: string) => { called = true; capPath = p; return { title: "Ok", content: "C" }; }) as any;

      const resBlank = await autoGenerateReadingArticleForModuleApi("   ");
      assert.strictEqual(resBlank, null);
      assert.strictEqual(called, false);

      await autoGenerateReadingArticleForModuleApi("module space #48");
      assert.strictEqual(capPath, "/study-modules/module%20space%20%2348/reading-articles/auto-generate");
    });

    test("should return null gracefully when auto-generate API returns error", async () => {
      api.post = (async () => { throw new AppException("Not found", { status: 404 }); }) as any;
      const res = await autoGenerateReadingArticleForModuleApi("mod-404");
      assert.strictEqual(res, null);
    });
  });

  describe("3. autoGenerateAndSaveReadingArticle in module.service", () => {
    test("should use autoGenerateReadingArticleForModuleApi as primary flow", async () => {
      let autoCalled = false;
      api.post = (async (path: string) => {
        if (path.includes("/reading-articles/auto-generate")) {
          autoCalled = true;
          return { title: "Direct Title", content: "Direct Content", targetWords: ["p1"], level: "A1-B2" };
        }
        return null;
      }) as any;

      const article = await autoGenerateAndSaveReadingArticle("mod-99", "Retail", [{ word: "p1", meaning: "m" }], "A1-B2");
      assert.ok(article);
      assert.strictEqual(autoCalled, true);
      assert.strictEqual(article.title, "Direct Title");
    });

    test("should fallback to generateReadingArticleApi + saveStudyModuleReadingArticle when auto-generate endpoint is unavailable", async () => {
      let genCalled = false, putSaved = false;
      api.post = (async (path: string) => {
        if (path.includes("/reading-articles/auto-generate")) throw new AppException("404", { status: 404 });
        if (path === "/ai/generate-reading") {
          genCalled = true;
          return { title: "Fallback Title", content: "Fallback Content", targetWords: ["f1"], level: "B2-C1" };
        }
        return null;
      }) as any;

      api.put = (async (path: string, body: any) => {
        if (path === "/study-modules/mod-fb/reading-articles") {
          putSaved = true;
          assert.strictEqual(body.level, "B2-C1");
          return { success: true };
        }
        return null;
      }) as any;

      const article = await autoGenerateAndSaveReadingArticle("mod-fb", "Deadlines", [{ word: "f1", meaning: "m" }], "B2-C1");
      assert.ok(article);
      assert.strictEqual(genCalled, true);
      assert.strictEqual(putSaved, true);
      assert.strictEqual(article.title, "Fallback Title");
    });

    test("should return null immediately when vocabs list is empty", async () => {
      let called = false;
      api.post = (async () => { called = true; return {}; }) as any;
      const res = await autoGenerateAndSaveReadingArticle("mod-1", "Topic", []);
      assert.strictEqual(res, null);
      assert.strictEqual(called, false);
    });
  });

  describe("4. Service namespace exports consistency", () => {
    test("aiService should export generateReadingArticleApi and autoGenerateReadingArticleForModuleApi", () => {
      assert.strictEqual(typeof aiService.generateReadingArticleApi, "function");
      assert.strictEqual(typeof aiService.autoGenerateReadingArticleForModuleApi, "function");
      assert.strictEqual(typeof aiService.generateReading, "function");
      assert.strictEqual(typeof aiService.autoGenerateReadingArticle, "function");
    });
  });
});
