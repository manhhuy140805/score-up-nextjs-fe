import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  translationService,
  translateText,
  buildTranslationCacheKey,
  clearTranslationCache,
  TranslateResponse,
} from "../services/translation.service";

// Mock localStorage for Node.js test environment
class MockLocalStorage {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) || null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get length(): number {
    return this.store.size;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] || null;
  }
}

describe("translationService - FE-23 Bilingual Translation", () => {
  let originalPost: typeof api.post;
  const mockStorage = new MockLocalStorage();

  beforeEach(() => {
    originalPost = api.post;
    clearTranslationCache();
    mockStorage.clear();
    (globalThis as any).localStorage = mockStorage;
  });

  afterEach(() => {
    api.post = originalPost;
    clearTranslationCache();
    mockStorage.clear();
  });

  describe("buildTranslationCacheKey", () => {
    test("should normalize from and to into lowercase while preserving text casing", () => {
      const key = buildTranslationCacheKey("  Hello World!  ", "EN", "VI");
      assert.equal(key, "en_vi_Hello World!");
    });

    test("should use default auto and vi when from or to are omitted", () => {
      const key = buildTranslationCacheKey("test");
      assert.equal(key, "auto_vi_test");
    });
  });

  describe("translateText - API, Caching & Validation", () => {
    test("should return empty string immediately for empty or whitespace-only input without API call", async () => {
      let callCount = 0;
      api.post = async () => {
        callCount++;
        return {} as any;
      };

      const res1 = await translateText("");
      const res2 = await translateText("   \n\t  ");

      assert.equal(res1, "");
      assert.equal(res2, "");
      assert.equal(callCount, 0, "No network call should be made for empty text");
    });

    test("should truncate input exceeding 2000 characters before sending to API", async () => {
      const longText = "a".repeat(2500);
      let capturedText = "";

      api.post = (async (url: string, data?: any) => {
        capturedText = data?.text;
        return {
          originalText: data?.text,
          translatedText: "bản dịch dài",
          from: "en",
          to: "vi",
        } as TranslateResponse;
      }) as any;

      const res = await translateText(longText, "en", "vi");
      assert.equal(capturedText.length, 2000, "Should truncate to exactly 2000 chars");
      assert.equal(res, "bản dịch dài");
    });

    test("should call POST /tools/translate on cache miss and return translated text", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      api.post = (async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return {
          originalText: body.text,
          translatedText: "Xin chào thế giới",
          from: "en",
          to: "vi",
        } as TranslateResponse;
      }) as any;

      const result = await translateText("Hello world", "en", "vi");
      assert.equal(capturedUrl, "/tools/translate");
      assert.deepEqual(capturedBody, {
        text: "Hello world",
        from: "en",
        to: "vi",
      });
      assert.equal(result, "Xin chào thế giới");
    });

    test("should return Tier 1 In-Memory cached result on second call (0 network calls)", async () => {
      let callCount = 0;
      api.post = (async (_url: string, body?: any) => {
        callCount++;
        return {
          originalText: body.text,
          translatedText: "Hợp đồng này có giá trị pháp lý.",
          from: "en",
          to: "vi",
        } as TranslateResponse;
      }) as any;

      const first = await translateText("This agreement is binding.", "en", "vi");
      assert.equal(callCount, 1);
      assert.equal(first, "Hợp đồng này có giá trị pháp lý.");

      // Second call
      const second = await translateText("This agreement is binding.", "en", "vi");
      assert.equal(callCount, 1, "Should NOT call API again for cached translation");
      assert.equal(second, "Hợp đồng này có giá trị pháp lý.");
    });

    test("should separate cache keys by language direction (en->vi vs vi->en)", async () => {
      let callCount = 0;
      api.post = (async (_url: string, body?: any) => {
        callCount++;
        if (body.from === "en" && body.to === "vi") {
          return {
            originalText: body.text,
            translatedText: "xin chào",
            from: "en",
            to: "vi",
          } as TranslateResponse;
        } else {
          return {
            originalText: body.text,
            translatedText: "welcome",
            from: "vi",
            to: "en",
          } as TranslateResponse;
        }
      }) as any;

      const enToVi = await translateText("hello", "en", "vi");
      const viToEn = await translateText("hello", "vi", "en");

      assert.equal(callCount, 2, "Different language directions should trigger distinct API calls");
      assert.equal(enToVi, "xin chào");
      assert.equal(viToEn, "welcome");
    });

    test("should retrieve from Tier 2 LocalStorage cache if memory cache is purged", async () => {
      let callCount = 0;
      api.post = (async (_url: string, body?: any) => {
        callCount++;
        return {
          originalText: body.text,
          translatedText: "bản ghi từ bộ nhớ",
          from: "en",
          to: "vi",
        } as TranslateResponse;
      }) as any;

      await translateText("persistent text", "en", "vi");
      assert.equal(callCount, 1);

      // Purge only in-memory cache
      translationService._clearMemoryCacheOnly();

      // Second call should hit LocalStorage cache without calling API
      const result = await translateText("persistent text", "en", "vi");
      assert.equal(callCount, 1, "Should hit LocalStorage cache and avoid API call");
      assert.equal(result, "bản ghi từ bộ nhớ");
    });

    test("should evict expired LocalStorage cache and call API again when TTL expires", async () => {
      let callCount = 0;
      api.post = (async (_url: string, body?: any) => {
        callCount++;
        return {
          originalText: body.text,
          translatedText: `Translation #${callCount}`,
          from: "en",
          to: "vi",
        } as TranslateResponse;
      }) as any;

      // Manually seed expired record in LocalStorage
      const key = "scoreup_trans_v1_en_vi_expired phrase";
      mockStorage.setItem(
        key,
        JSON.stringify({
          translatedText: "Bản dịch cũ đã hết hạn",
          expiresAt: Date.now() - 1000, // Expired 1 second ago
        })
      );

      const res = await translateText("expired phrase", "en", "vi");
      assert.equal(callCount, 1, "Should call API because cached record was expired");
      assert.equal(res, "Translation #1");
    });

    test("should handle backend error gracefully without crashing", async () => {
      api.post = (async () => {
        throw new AppException("API Gateway Error", { status: 500 });
      }) as any;

      const result = await translateText("Error test phrase", "en", "vi");
      // Graceful fallback returns original text or empty string without throw
      assert.ok(typeof result === "string");
      assert.equal(result, "Error test phrase", "Should gracefully fallback to original text on error");
    });
  });
});
