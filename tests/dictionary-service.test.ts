import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  dictionaryService,
  cleanLookupWord,
  lookupDictionary,
  playDictionaryAudio,
  clearDictionaryCache,
  getDictionaryMemoryCacheSize,
} from "../services/dictionary.service";
import { BackendDictionaryEntry } from "../lib/dictionary/types";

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

describe("dictionaryService - FE-21 Smart Dictionary Lookup", () => {
  let originalGet: typeof api.get;
  const mockStorage = new MockLocalStorage();

  beforeEach(() => {
    originalGet = api.get;
    clearDictionaryCache();
    mockStorage.clear();
    (globalThis as any).localStorage = mockStorage;
  });

  afterEach(() => {
    api.get = originalGet;
    clearDictionaryCache();
    mockStorage.clear();
  });

  describe("cleanLookupWord", () => {
    test("should trim whitespace and convert to lowercase", () => {
      assert.strictEqual(cleanLookupWord("  Negotiate  "), "negotiate");
    });

    test("should strip outer punctuation symbols", () => {
      assert.strictEqual(cleanLookupWord("!contract?"), "contract");
      assert.strictEqual(cleanLookupWord("(agreement)"), "agreement");
      assert.strictEqual(cleanLookupWord('"schedule"'), "schedule");
    });

    test("should return empty string for null, undefined or empty input", () => {
      assert.strictEqual(cleanLookupWord(""), "");
      assert.strictEqual(cleanLookupWord("   "), "");
      assert.strictEqual(cleanLookupWord(null as any), "");
      assert.strictEqual(cleanLookupWord(undefined as any), "");
    });
  });

  describe("lookupDictionary - API & Caching", () => {
    const mockBackendResponse: BackendDictionaryEntry = {
      word: "negotiate",
      ipa: "/nɪˈɡoʊ.ʃi.eɪt/",
      audio: {
        us: "https://api.dictionary.dev/us/negotiate.mp3",
        uk: "https://api.dictionary.dev/uk/negotiate.mp3",
      },
      senses: [
        {
          pos: "Động từ",
          posCode: "v",
          definitionEn: "To discuss something to reach an agreement",
          definitionVi: "Đàm phán, thương lượng",
          examples: ["They managed to negotiate a better deal."],
          synonyms: ["bargain", "confer"],
        },
      ],
    };

    test("should fetch dictionary entry from backend on cache miss and adapt schema", async () => {
      let calledUrl = "";
      let calledParams: unknown = null;

      api.get = (async (url: string, config?: any) => {
        calledUrl = url;
        calledParams = config?.params;
        return mockBackendResponse;
      }) as unknown as typeof api.get;

      const result = await lookupDictionary("negotiate");

      assert.strictEqual(calledUrl, "/tools/dictionary/lookup");
      assert.deepStrictEqual(calledParams, { word: "negotiate" });
      assert.ok(result);
      assert.strictEqual(result.word, "negotiate");
      assert.strictEqual(result.ipa, "/nɪˈɡoʊ.ʃi.eɪt/");
      assert.strictEqual(result.audio?.us, "https://api.dictionary.dev/us/negotiate.mp3");
      assert.strictEqual(result.senses.length, 1);
      assert.strictEqual(result.senses[0].pos, "Động từ");
      assert.strictEqual(result.senses[0].posCode, "v");
      assert.deepStrictEqual(result.senses[0].meanings, ["Đàm phán, thương lượng"]);
      assert.deepStrictEqual(result.senses[0].examples, ["They managed to negotiate a better deal."]);
      assert.deepStrictEqual(result.senses[0].synonyms, ["bargain", "confer"]);
    });

    test("should return Tier 1 In-Memory cached result on second call (0 network calls)", async () => {
      let callCount = 0;

      api.get = (async () => {
        callCount++;
        return mockBackendResponse;
      }) as unknown as typeof api.get;

      // First call -> hits API
      const first = await lookupDictionary("negotiate");
      assert.strictEqual(callCount, 1);
      assert.ok(first);

      // Second call -> hits Tier 1 Memory cache
      const second = await lookupDictionary("  Negotiate  ");
      assert.strictEqual(callCount, 1); // No new network call
      assert.deepStrictEqual(second?.word, "negotiate");
    });

    test("should retrieve from Tier 2 LocalStorage cache if memory cache is purged", async () => {
      let callCount = 0;

      api.get = (async () => {
        callCount++;
        return mockBackendResponse;
      }) as unknown as typeof api.get;

      // 1. First lookup populates both caches
      await lookupDictionary("negotiate");
      assert.strictEqual(callCount, 1);

      // 2. Clear ONLY in-memory cache
      dictionaryService._clearMemoryCacheOnly();
      assert.strictEqual(getDictionaryMemoryCacheSize(), 0);

      // 3. Second lookup should hit LocalStorage cache without invoking API
      const cached = await lookupDictionary("negotiate");
      assert.strictEqual(callCount, 1);
      assert.strictEqual(cached?.word, "negotiate");
      // Memory cache should now be re-hydrated
      assert.strictEqual(getDictionaryMemoryCacheSize(), 1);
    });

    test("should evict expired LocalStorage cache and call API again when TTL expires", async () => {
      let callCount = 0;

      api.get = (async () => {
        callCount++;
        return mockBackendResponse;
      }) as unknown as typeof api.get;

      // Manually set an expired cache record in LocalStorage
      const expiredRecord = {
        entry: {
          word: "negotiate",
          senses: [{ pos: "v", meanings: ["Đàm phán cũ"] }],
        },
        expiresAt: Date.now() - 1000, // Expired 1 second ago
      };
      mockStorage.setItem("scoreup_dict_v1_negotiate", JSON.stringify(expiredRecord));

      // Lookup should detect expiry, evict it and fetch fresh from API
      const result = await lookupDictionary("negotiate");
      assert.strictEqual(callCount, 1);
      assert.strictEqual(result?.senses[0].meanings[0], "Đàm phán, thương lượng");
    });

    test("should return null gracefully when backend returns 404 or fails", async () => {
      api.get = (async () => {
        throw new AppException("Word not found", { status: 404, code: "NOT_FOUND" });
      }) as unknown as typeof api.get;

      const result = await lookupDictionary("unknownwordxyz");
      assert.strictEqual(result, null);
    });
  });

  describe("playDictionaryAudio - Playback & Fallback", () => {
    test("should play audio via Audio instance when URL is provided", async () => {
      let playedUrl = "";
      let audioPlayCalled = false;

      (globalThis as any).Audio = class MockAudio {
        src: string;
        constructor(url: string) {
          this.src = url;
          playedUrl = url;
        }
        play() {
          audioPlayCalled = true;
          return Promise.resolve();
        }
      };

      await playDictionaryAudio("negotiate", {
        us: "https://example.com/us.mp3",
      });

      assert.strictEqual(playedUrl, "https://example.com/us.mp3");
      assert.strictEqual(audioPlayCalled, true);
    });

    test("should fallback smoothly to window.speechSynthesis when audio play fails or no URL", async () => {
      let speechSpoken = "";

      (globalThis as any).window = {
        speechSynthesis: {
          cancel: () => {},
          speak: (utterance: any) => {
            speechSpoken = utterance.text;
          },
        },
      };
      (globalThis as any).SpeechSynthesisUtterance = class MockSpeechUtterance {
        text: string;
        lang?: string;
        rate?: number;
        constructor(text: string) {
          this.text = text;
        }
      };

      // Case 1: Audio play rejects
      (globalThis as any).Audio = class MockAudioReject {
        play() {
          return Promise.reject(new Error("Autoplay blocked"));
        }
      };

      await playDictionaryAudio("agreement", {
        us: "https://example.com/broken.mp3",
      });
      assert.strictEqual(speechSpoken, "agreement");

      // Case 2: No audio sources provided
      speechSpoken = "";
      await playDictionaryAudio("contract", undefined);
      assert.strictEqual(speechSpoken, "contract");
    });
  });
});
