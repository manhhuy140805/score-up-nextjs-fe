import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  generateDistractorsViaAi,
  aiService,
} from "../services/ai.service";

describe("FE-47: AI Service - Generate Distractors (POST /api/v1/ai/generate-distractors)", () => {
  let originalPost: typeof api.post;

  beforeEach(() => {
    originalPost = api.post;
  });

  afterEach(() => {
    api.post = originalPost;
  });

  describe("1. generateDistractorsViaAi - POST /ai/generate-distractors", () => {
    test("should call POST /ai/generate-distractors with correct payload and return 3 distractors", async () => {
      let requestedUrl = "";
      let capturedPayload: unknown = null;

      api.post = async <T = unknown>(url: string, data?: unknown): Promise<T> => {
        requestedUrl = url;
        capturedPayload = data;
        return {
          distractors: ["collaborative", "collaboration", "corroborate"],
        } as T;
      };

      const result = await generateDistractorsViaAi({
        word: "collaborate",
        partOfSpeech: "v",
        exampleSentence: "We must collaborate closely with the partner team.",
      });

      assert.equal(requestedUrl, "/ai/generate-distractors");
      assert.deepEqual(capturedPayload, {
        word: "collaborate",
        partOfSpeech: "v",
        exampleSentence: "We must collaborate closely with the partner team.",
      });
      assert.equal(result.length, 3);
      assert.deepEqual(result, ["collaborative", "collaboration", "corroborate"]);
    });

    test("should unwrap envelope data { data: { distractors: [...] } }", async () => {
      api.post = async <T = unknown>(): Promise<T> => {
        return {
          data: {
            distractors: ["distractor-A", "distractor-B", "distractor-C"],
          },
        } as T;
      };

      const result = await generateDistractorsViaAi({
        word: "innovative",
        partOfSpeech: "adj",
      });

      assert.equal(result.length, 3);
      assert.deepEqual(result, ["distractor-A", "distractor-B", "distractor-C"]);
    });

    test("should unwrap raw array of strings response", async () => {
      api.post = async <T = unknown>(): Promise<T> => {
        return ["trap1", "trap2", "trap3"] as T;
      };

      const result = await generateDistractorsViaAi({
        word: "negotiate",
      });

      assert.equal(result.length, 3);
      assert.deepEqual(result, ["trap1", "trap2", "trap3"]);
    });

    test("should return empty array immediately when word is empty or whitespace without network call", async () => {
      let networkCalled = false;
      api.post = async <T = unknown>(): Promise<T> => {
        networkCalled = true;
        return { distractors: ["a", "b", "c"] } as T;
      };

      const res1 = await generateDistractorsViaAi({ word: "" });
      const res2 = await generateDistractorsViaAi({ word: "   " });

      assert.deepEqual(res1, []);
      assert.deepEqual(res2, []);
      assert.equal(networkCalled, false);
    });

    test("should fallback gracefully to local generator when backend API throws AppException", async () => {
      api.post = async (): Promise<never> => {
        throw new AppException("AI model quota exceeded", { status: 429 });
      };

      const result = await generateDistractorsViaAi({
        word: "access",
        partOfSpeech: "n",
      });

      // Should not throw and must return non-empty fallback distractors (up to 3)
      assert.ok(Array.isArray(result));
      assert.ok(result.length > 0);
      assert.ok(result.length <= 3);
    });

    test("should backfill to 3 distractors if AI returns fewer than 3 words", async () => {
      api.post = async <T = unknown>(): Promise<T> => {
        return {
          distractors: ["onlyOneWord"],
        } as T;
      };

      const result = await generateDistractorsViaAi({
        word: "expand",
        partOfSpeech: "v",
      });

      assert.equal(result.length, 3);
      assert.ok(result.includes("onlyOneWord"));
    });
  });

  describe("2. aiService object export", () => {
    test("aiService should contain generateDistractorsViaAi function", () => {
      assert.equal(typeof aiService.generateDistractorsViaAi, "function");
    });
  });
});
