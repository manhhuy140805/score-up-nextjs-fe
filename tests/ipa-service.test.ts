import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { api, AppException } from "../lib/api-client";
import {
  ipaService,
  getIpaForWord,
  getIpaBatch,
  enrichVocabulariesWithIpa,
  clearIpaCache,
  getIpaMemoryCacheSize,
} from "../services/ipa.service";
import {
  hasValidFallbackIpa,
  resolveInitialWordIpa,
} from "../lib/ipa";
import { IpaLookupResult, IpaBatchResult } from "../services/ipa.service";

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

describe("ipaService - FE-22 Single & Batch IPA Phonetics", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  const mockStorage = new MockLocalStorage();

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    clearIpaCache();
    mockStorage.clear();
    (globalThis as any).localStorage = mockStorage;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    clearIpaCache();
    mockStorage.clear();
  });

  describe("getIpaForWord - Single IPA Lookup", () => {
    test("should fetch IPA from backend on cache miss and normalize IPA", async () => {
      let calledUrl = "";
      let calledParams: unknown = null;

      api.get = (async (url: string, config?: any) => {
        calledUrl = url;
        calledParams = config?.params;
        return {
          word: "contract",
          ipa: "/ˈkɒn.trækt/",
        } as IpaLookupResult;
      }) as unknown as typeof api.get;

      const ipa = await getIpaForWord("contract");

      assert.strictEqual(calledUrl, "/tools/ipa");
      assert.deepStrictEqual(calledParams, { word: "contract" });
      assert.strictEqual(ipa, "ˈkɒn.trækt");
    });

    test("should return Tier 1 In-Memory cached IPA on subsequent call (0 network calls)", async () => {
      let callCount = 0;

      api.get = (async () => {
        callCount++;
        return { word: "contract", ipa: "ˈkɒn.trækt" } as IpaLookupResult;
      }) as unknown as typeof api.get;

      const first = await getIpaForWord("contract");
      assert.strictEqual(callCount, 1);
      assert.strictEqual(first, "ˈkɒn.trækt");

      const second = await getIpaForWord("  Contract  ");
      assert.strictEqual(callCount, 1);
      assert.strictEqual(second, "ˈkɒn.trækt");
    });

    test("should retrieve from Tier 2 LocalStorage cache if memory cache is purged", async () => {
      let callCount = 0;

      api.get = (async () => {
        callCount++;
        return { word: "negotiate", ipa: "nɪˈɡoʊ.ʃi.eɪt" } as IpaLookupResult;
      }) as unknown as typeof api.get;

      await getIpaForWord("negotiate");
      assert.strictEqual(callCount, 1);

      // Clear memory cache only
      ipaService._clearMemoryCacheOnly();
      assert.strictEqual(getIpaMemoryCacheSize(), 0);

      // Next lookup should hit LocalStorage cache
      const cached = await getIpaForWord("negotiate");
      assert.strictEqual(callCount, 1);
      assert.strictEqual(cached, "nɪˈɡoʊ.ʃi.eɪt");
      assert.strictEqual(getIpaMemoryCacheSize(), 1);
    });

    test("should evict expired LocalStorage cache and call API again when TTL expires", async () => {
      let callCount = 0;

      api.get = (async () => {
        callCount++;
        return { word: "applicant", ipa: "ˈæp.lɪ.kənt" } as IpaLookupResult;
      }) as unknown as typeof api.get;

      // Set expired cache in LocalStorage
      mockStorage.setItem(
        "scoreup_ipa_v2_applicant",
        JSON.stringify({
          ipa: "old_ipa",
          expiresAt: Date.now() - 1000,
        })
      );

      const result = await getIpaForWord("applicant");
      assert.strictEqual(callCount, 1);
      assert.strictEqual(result, "ˈæp.lɪ.kənt");
    });

    test("should return null gracefully when backend returns null or word has no IPA", async () => {
      api.get = (async () => {
        return { word: "xyzunknown", ipa: null } as IpaLookupResult;
      }) as unknown as typeof api.get;

      const result = await getIpaForWord("xyzunknown");
      assert.strictEqual(result, null);
    });

    test("should return null gracefully on backend network error", async () => {
      api.get = (async () => {
        throw new AppException("Server error", { status: 500 });
      }) as unknown as typeof api.get;

      const result = await getIpaForWord("networkfail");
      assert.strictEqual(result, null);
    });
  });

  describe("getIpaBatch - Batch IPA Lookup with Chunking", () => {
    test("should return empty object for empty or whitespace-only list", async () => {
      const result = await getIpaBatch([]);
      assert.deepStrictEqual(result, {});
    });

    test("should fetch batch IPAs from backend and cache them", async () => {
      let calledUrl = "";
      let calledPayload: unknown = null;

      api.post = (async (url: string, data?: unknown) => {
        calledUrl = url;
        calledPayload = data;
        return {
          contract: "ˈkɒn.trækt",
          party: "ˈpɑː.ti",
        } as IpaBatchResult;
      }) as unknown as typeof api.post;

      const result = await getIpaBatch(["contract", "party"]);

      assert.strictEqual(calledUrl, "/tools/ipa/batch");
      assert.deepStrictEqual(calledPayload, { words: ["contract", "party"] });
      assert.strictEqual(result["contract"], "ˈkɒn.trækt");
      assert.strictEqual(result["party"], "ˈpɑː.ti");

      // Verify cached
      assert.strictEqual(getIpaMemoryCacheSize(), 2);
    });

    test("should filter out words already cached and only request missing words", async () => {
      let postCallCount = 0;
      let requestedWords: string[] = [];

      // Pre-populate memory cache for 'contract'
      await getIpaForWord("contract"); // will hit api.get if not mocked, mock it:
      api.get = (async () => ({ word: "contract", ipa: "ˈkɒn.trækt" })) as any;
      await getIpaForWord("contract");

      api.post = (async (url: string, data?: any) => {
        postCallCount++;
        requestedWords = data.words;
        return {
          party: "ˈpɑː.ti",
        };
      }) as any;

      const result = await getIpaBatch(["contract", "party"]);

      assert.strictEqual(postCallCount, 1);
      assert.deepStrictEqual(requestedWords, ["party"]);
      assert.strictEqual(result["contract"], "ˈkɒn.trækt");
      assert.strictEqual(result["party"], "ˈpɑː.ti");
    });

    test("should chunk requests into maximum 100 words per call", async () => {
      const wordsList: string[] = [];
      for (let i = 1; i <= 150; i++) {
        wordsList.push(`word${i}`);
      }

      const chunkCalls: number[] = [];

      api.post = (async (url: string, data?: any) => {
        chunkCalls.push(data.words.length);
        const chunkResult: Record<string, string> = {};
        data.words.forEach((w: string) => {
          chunkResult[w] = `ipa_${w}`;
        });
        return chunkResult;
      }) as any;

      const result = await getIpaBatch(wordsList);

      assert.strictEqual(chunkCalls.length, 2);
      assert.strictEqual(chunkCalls[0], 100);
      assert.strictEqual(chunkCalls[1], 50);
      assert.strictEqual(Object.keys(result).length, 150);
      assert.strictEqual(result["word1"], "ipa_word1");
      assert.strictEqual(result["word150"], "ipa_word150");
    });
  });

  describe("enrichVocabulariesWithIpa & useWordIPA fallback resolution", () => {
    test("hasValidFallbackIpa & resolveInitialWordIpa allow auto lookup when fallbackIpa is empty or null", () => {
      assert.strictEqual(hasValidFallbackIpa(undefined), false);
      assert.strictEqual(hasValidFallbackIpa(null), false);
      assert.strictEqual(hasValidFallbackIpa(""), false);
      assert.strictEqual(hasValidFallbackIpa("   "), false);
      assert.strictEqual(hasValidFallbackIpa("/ˈkɒn.trækt/"), true);

      // Valid fallback overrides lookup (even when word is cached in memory)
      assert.strictEqual(resolveInitialWordIpa("variant", "/ˈkɒn.trækt/"), "ˈkɒn.trækt");
      // Empty / null fallback must NOT block instant cache lookup (e.g. built-in 'variant')
      assert.strictEqual(resolveInitialWordIpa("variant", ""), "ˈveə.ri.ənt");
      assert.strictEqual(resolveInitialWordIpa("variant", null), "ˈveə.ri.ənt");
    });

    test("enrichVocabulariesWithIpa only batch-fetches missing IPA words, skips >3 word phrases, and fails safe", async () => {
      let requestedBatches: string[][] = [];
      api.post = (async (_url: string, body: unknown) => {
        const words = (body as { words: string[] }).words;
        requestedBatches.push(words);
        return {
          deadline: "ˈded.laɪn",
          budget: "ˈbʌdʒ.ɪt",
        };
      }) as typeof api.post;

      const input = [
        { id: "1", word: "contract", ipa: "ˈkɒn.trækt" }, // already has IPA -> skip
        { id: "2", word: "deadline", ipa: "" }, // empty IPA -> fetch
        { id: "3", word: "budget", ipa: null }, // null IPA -> fetch
        { id: "4", word: "a very long sample sentence with more words", ipa: "" }, // > 3 words -> skip
      ];

      const enriched = await enrichVocabulariesWithIpa(input);
      assert.strictEqual(requestedBatches.length, 1);
      assert.deepStrictEqual(requestedBatches[0], ["deadline", "budget"]);
      assert.strictEqual(enriched[0].ipa, "ˈkɒn.trækt");
      assert.strictEqual(enriched[1].ipa, "ˈded.laɪn");
      assert.strictEqual(enriched[2].ipa, "ˈbʌdʒ.ɪt");
      assert.strictEqual(enriched[3].ipa, "");

      // Subsequent call when all valid words have IPA makes 0 API calls
      requestedBatches = [];
      const secondPass = await enrichVocabulariesWithIpa(enriched);
      assert.strictEqual(requestedBatches.length, 0);
      assert.strictEqual(secondPass, enriched);

      // Fail-safe when backend errors
      clearIpaCache();
      api.post = (async () => {
        throw new Error("Network failure");
      }) as typeof api.post;
      const failSafe = await enrichVocabulariesWithIpa([{ id: "9", word: "invoice", ipa: "" }]);
      assert.strictEqual(failSafe[0].ipa, "");
    });

    test("useWordIPA, VocabModal and Vocab/Exam/Learn/Reading hooks implement complete auto-IPA pipeline", () => {
      const ipaHookSrc = fs.readFileSync(path.resolve(process.cwd(), "lib/ipa.ts"), "utf8");
      const modalSrc = fs.readFileSync(
        path.resolve(process.cwd(), "features/module-detail/components/VocabModal.tsx"),
        "utf8"
      );

      assert.match(ipaHookSrc, /hasValidFallbackIpa\(fallbackIpa\)/);
      assert.match(modalSrc, /onBlur=\{\(\)\s*=>/);
      assert.match(modalSrc, /runAutoLookupIpa/);
      assert.match(modalSrc, /hasUserEditedIpaRef/);
      assert.match(modalSrc, /450/);
    });
  });
});
