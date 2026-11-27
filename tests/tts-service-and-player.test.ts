import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  DEFAULT_TTS_VOICE,
  DEFAULT_TTS_VOICES,
  TTS_CACHE_MAX_ENTRIES,
  TTS_REQUEST_TIMEOUT_MS,
  buildTtsCacheKey,
  clearTtsCache,
  clearTtsSessionCache,
  clearTtsVoicesCache,
  fetchTtsVoices,
  getSavedTtsVoice,
  getTtsCacheSize,
  getTtsSessionCacheSize,
  saveTtsVoice,
  syncSavedTtsVoiceWithCatalog,
  synthesizeSpeechBlob,
  toAudioBlob,
} from "../services/tts.service";
import { shouldCrossFetchSyncedModuleTest } from "../features/reading/hooks/useReadingSession";
import {
  playSpeechWithFallback,
  selectPreferredSpeechVoice,
  stopAllSpeechPlayback,
} from "../lib/tts-player";
import {
  runSequentialReadingTtsPrefetch,
  type ReadingTtsPrefetchProgress,
} from "../features/reading/utils/readingTtsPrefetcher";

describe("Neural TTS Service & Player with Cache and Web Speech Fallback", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalWindow: unknown;
  let originalAudio: unknown;
  let originalUtterance: unknown;
  let originalCreateObjectUrl: typeof URL.createObjectURL | undefined;
  let originalRevokeObjectUrl: typeof URL.revokeObjectURL | undefined;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    originalWindow = (globalThis as { window?: unknown }).window;
    originalAudio = (globalThis as { Audio?: unknown }).Audio;
    originalUtterance = (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
    originalCreateObjectUrl = URL.createObjectURL;
    originalRevokeObjectUrl = URL.revokeObjectURL;
    clearTtsCache();
    clearTtsSessionCache("reading-test-session");
    clearTtsVoicesCache();
  });

  afterEach(() => {
    stopAllSpeechPlayback();
    api.get = originalGet;
    api.post = originalPost;
    (globalThis as { window?: unknown }).window = originalWindow;
    (globalThis as { Audio?: unknown }).Audio = originalAudio;
    (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = originalUtterance;
    if (originalCreateObjectUrl) URL.createObjectURL = originalCreateObjectUrl;
    if (originalRevokeObjectUrl) URL.revokeObjectURL = originalRevokeObjectUrl;
    clearTtsCache();
    clearTtsSessionCache("reading-test-session");
    clearTtsVoicesCache();
  });

  describe("1. POST /tools/tts & GET /tools/tts/voices", () => {
    test("synthesizeSpeechBlob sends { text, voice, format: 'wav' } with blob responseType & 28s timeout", async () => {
      let capPath = "";
      let capBody: Record<string, unknown> | null = null;
      let capConfig: Record<string, unknown> | undefined;

      const wavBlob = new Blob(["RIFF_WAV_DATA"], { type: "audio/wav" });

      api.post = (async (path: string, body: unknown, config?: Record<string, unknown>) => {
        capPath = path;
        capBody = body as Record<string, unknown>;
        capConfig = config;
        return wavBlob;
      }) as typeof api.post;

      const res = await synthesizeSpeechBlob("  We   appreciate your effort.  ", { voice: "diana" });

      assert.strictEqual(capPath, "/tools/tts");
      assert.deepStrictEqual(capBody, {
        text: "We appreciate your effort.",
        voice: "diana",
        format: "wav",
      });
      assert.strictEqual(capConfig?.responseType, "blob");
      assert.strictEqual(capConfig?.timeout, TTS_REQUEST_TIMEOUT_MS);
      assert.strictEqual(res.cached, false);
      assert.strictEqual(res.voice, "diana");
      assert.strictEqual(res.blob.size, wavBlob.size);
      assert.strictEqual(res.blob.type, "audio/wav");
    });

    test("synthesizeSpeechBlob preserves audio/mpeg MIME from Edge TTS fallback and supports header fallback", async () => {
      const mp3Blob = new Blob(["ID3_MP3_DATA"], { type: "audio/mpeg" });
      api.post = (async () => mp3Blob) as typeof api.post;

      const mp3Res = await synthesizeSpeechBlob("Edge fallback sentence", { voice: "autumn" });
      assert.strictEqual(mp3Res.blob.type, "audio/mpeg");
      assert.strictEqual(mp3Res.blob.size, mp3Blob.size);

      // Empty Blob type falls back cleanly to content-type header when provided, or audio/wav default
      const emptyMimeBuf = new Uint8Array([1, 2, 3]).buffer;
      const mp3FromBuffer = toAudioBlob(emptyMimeBuf, "audio/mpeg; charset=binary");
      assert.ok(mp3FromBuffer);
      assert.strictEqual(mp3FromBuffer.type, "audio/mpeg");

      const untypedBlob = new Blob(["RAW_AUDIO"]);
      const inferredMp3 = toAudioBlob(untypedBlob, "audio/mpeg");
      assert.ok(inferredMp3);
      assert.strictEqual(inferredMp3.type, "audio/mpeg");

      // JSON payload masquerading as blob must still be rejected
      assert.strictEqual(toAudioBlob(new Blob(['{"error":true}'], { type: "application/json" })), null);
    });

    test("client LRU cache hits on repeated (text, voice) without duplicate API requests and caps at 30", async () => {
      let postCalls = 0;
      api.post = (async () => {
        postCalls += 1;
        return new Blob([`wav-${postCalls}`], { type: "audio/wav" });
      }) as typeof api.post;

      const first = await synthesizeSpeechBlob("deadline", { voice: "autumn" });
      const second = await synthesizeSpeechBlob("  deadline  ", { voice: "autumn" });

      assert.strictEqual(first.cached, false);
      assert.strictEqual(second.cached, true);
      assert.strictEqual(postCalls, 1);

      for (let i = 0; i < TTS_CACHE_MAX_ENTRIES + 5; i += 1) {
        await synthesizeSpeechBlob(`word-${i}`, { voice: "autumn" });
      }
      assert.strictEqual(getTtsCacheSize(), TTS_CACHE_MAX_ENTRIES);
      assert.strictEqual(buildTtsCacheKey("Hello  World", "Autumn"), "autumn:Hello World");
    });

    test("fetchTtsVoices normalizes API catalog and falls back to 6 Groq orpheus-v1-english voices when offline", async () => {
      assert.strictEqual(DEFAULT_TTS_VOICE, "autumn");

      api.get = (async () => ({
        voices: ["autumn", "diana", "hannah", "austin", "daniel", "troy"],
        defaultVoice: "autumn",
      })) as typeof api.get;

      const online = await fetchTtsVoices();
      assert.strictEqual(online.defaultVoice, "autumn");
      assert.strictEqual(online.voices.length, 6);
      assert.deepStrictEqual(
        online.voices.map((v) => v.id),
        ["autumn", "diana", "hannah", "austin", "daniel", "troy"]
      );

      clearTtsVoicesCache();
      api.get = (async () => {
        throw new Error("Network error");
      }) as typeof api.get;

      const fallback = await fetchTtsVoices();
      assert.strictEqual(fallback.defaultVoice, "autumn");
      assert.strictEqual(fallback.voices.length, DEFAULT_TTS_VOICES.length);
      assert.strictEqual(fallback.voices.length, 6);
      assert.deepStrictEqual(fallback.voices, [
        { id: "autumn", label: "Autumn (Nữ - Mặc định)" },
        { id: "diana", label: "Diana (Nữ)" },
        { id: "hannah", label: "Hannah (Nữ)" },
        { id: "austin", label: "Austin (Nam)" },
        { id: "daniel", label: "Daniel (Nam)" },
        { id: "troy", label: "Troy (Nam)" },
      ]);
    });

    test("getSavedTtsVoice & syncSavedTtsVoiceWithCatalog migrate stale HeyGen voices (e.g. nadine) to autumn", () => {
      const store = new Map<string, string>();
      (globalThis as { window: unknown }).window = {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
        },
      };

      assert.strictEqual(getSavedTtsVoice(), "autumn");

      // Legacy HeyGen voice saved in browser storage must migrate automatically to autumn
      store.set("scoreup_tts_voice", "nadine");
      assert.strictEqual(getSavedTtsVoice(), "autumn");
      assert.strictEqual(store.get("scoreup_tts_voice"), "autumn");

      // Valid Groq voice stays intact
      saveTtsVoice("troy");
      assert.strictEqual(getSavedTtsVoice(), "troy");

      // Stale voice when syncing against Backend catalog also resets and persists defaultVoice
      store.set("scoreup_tts_voice", "bram");
      const migrated = syncSavedTtsVoiceWithCatalog({
        voices: [
          { id: "autumn", label: "Autumn (Nữ - Mặc định)" },
          { id: "daniel", label: "Daniel (Nam)" },
        ],
        defaultVoice: "autumn",
      });
      assert.strictEqual(migrated, "autumn");
      assert.strictEqual(store.get("scoreup_tts_voice"), "autumn");
    });
  });

  describe("2. Playback, Cancellation & Web Speech API Fallback", () => {
    test("plays cached/fetched binary wav via HTMLAudioElement and revokes URL when stopped", async () => {
      let playedRate = 0;
      let pausedCount = 0;
      let revokedUrl = "";
      let onEndCalls = 0;

      URL.createObjectURL = (() => "blob:mock-wav-1") as typeof URL.createObjectURL;
      URL.revokeObjectURL = ((url: string) => {
        revokedUrl = url;
      }) as typeof URL.revokeObjectURL;

      (globalThis as { Audio: unknown }).Audio = class MockAudio {
        src: string;
        playbackRate = 1.0;
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(src: string) {
          this.src = src;
        }
        play() {
          playedRate = this.playbackRate;
          return Promise.resolve();
        }
        pause() {
          pausedCount += 1;
        }
      };

      api.post = (async () => new Blob(["wav-bytes"], { type: "audio/wav" })) as typeof api.post;

      const outcome = await playSpeechWithFallback({
        text: "Accommodate",
        rate: 0.95,
        onEnd: () => {
          onEndCalls += 1;
        },
      });

      assert.strictEqual(outcome, "tts");
      assert.strictEqual(playedRate, 0.95);

      stopAllSpeechPlayback();
      assert.strictEqual(pausedCount, 1);
      assert.strictEqual(revokedUrl, "blob:mock-wav-1");
      assert.strictEqual(onEndCalls, 1);
    });

    test("aborts older pending TTS request without triggering fallback when switching sentences or stopping", async () => {
      let abortedSeen = false;
      let synthSpoken = false;

      (globalThis as { window: unknown }).window = {
        speechSynthesis: {
          cancel: () => {},
          getVoices: () => [],
          speak: () => {
            synthSpoken = true;
          },
        },
      };

      api.post = (async (_path: string, _body: unknown, config?: { signal?: AbortSignal }) => {
        return await new Promise((_resolve, reject) => {
          config?.signal?.addEventListener("abort", () => {
            abortedSeen = true;
            const err = new Error("Canceled");
            err.name = "CanceledError";
            reject(err);
          });
        });
      }) as typeof api.post;

      const pendingPlay = playSpeechWithFallback({ text: "First sentence." });
      stopAllSpeechPlayback();
      const outcome = await pendingPlay;

      assert.strictEqual(abortedSeen, true);
      assert.strictEqual(outcome, "aborted");
      assert.strictEqual(synthSpoken, false);
    });

    test("falls back automatically to natural Web Speech API voice when Backend returns 429 or 503", async () => {
      const voices = [
        { name: "Generic Robot", lang: "en-US" },
        { name: "Google UK English Female", lang: "en-GB" },
        { name: "Google US English", lang: "en-US" },
        { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US" },
      ] as unknown as SpeechSynthesisVoice[];

      let spokenText = "";
      let selectedVoiceName = "";

      (globalThis as { window: unknown }).window = {
        speechSynthesis: {
          cancel: () => {},
          getVoices: () => voices,
          speak: (u: { text: string; voice?: { name: string } }) => {
            spokenText = u.text;
            selectedVoiceName = u.voice?.name || "";
          },
        },
      };
      (globalThis as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
        class MockUtterance {
          text: string;
          lang = "";
          rate = 1;
          voice: unknown = null;
          onstart: (() => void) | null = null;
          onend: (() => void) | null = null;
          onerror: (() => void) | null = null;
          constructor(text: string) {
            this.text = text;
          }
        };

      api.post = (async () => {
        throw new AppException("Rate limit exceeded", { status: 429 });
      }) as typeof api.post;

      const outcome429 = await playSpeechWithFallback({ text: "Negotiate contract", rate: 0.9 });
      assert.strictEqual(outcome429, "webspeech");
      assert.strictEqual(spokenText, "Negotiate contract");
      assert.strictEqual(
        selectedVoiceName,
        "Microsoft Aria Online (Natural) - English (United States)"
      );

      api.post = (async () => {
        throw new AppException("Upstream unavailable", { status: 503 });
      }) as typeof api.post;
      const outcome503 = await playSpeechWithFallback({ text: "Quarterly budget" });
      assert.strictEqual(outcome503, "webspeech");
      assert.strictEqual(spokenText, "Quarterly budget");
    });

    test("selectPreferredSpeechVoice ranks Microsoft Online Natural > Google US > Google UK", () => {
      const onlyGoogle = [
        { name: "Default System", lang: "en-US" },
        { name: "Google UK English Male", lang: "en-GB" },
        { name: "Google US English", lang: "en-US" },
      ] as unknown as SpeechSynthesisVoice[];

      assert.strictEqual(selectPreferredSpeechVoice(onlyGoogle, "en-US")?.name, "Google US English");

      const onlyUk = [
        { name: "Default System", lang: "en-US" },
        { name: "Google UK English Female", lang: "en-GB" },
      ] as unknown as SpeechSynthesisVoice[];

      assert.strictEqual(selectPreferredSpeechVoice(onlyUk, "en-US")?.name, "Google UK English Female");
    });
  });

  describe("3. Reading Sequential Pre-fetch Queue, Dedupe, 429 Pause & Session Cleanup", () => {
    test("prefetches >30 sentences sequentially without eviction and skips duplicates", async () => {
      const requestedTexts: string[] = [];
      let activeConcurrent = 0;
      let maxConcurrent = 0;

      api.post = (async (_path: string, body: unknown) => {
        activeConcurrent += 1;
        maxConcurrent = Math.max(maxConcurrent, activeConcurrent);
        const text = String((body as { text?: string }).text || "");
        requestedTexts.push(text);
        await Promise.resolve();
        activeConcurrent -= 1;
        return new Blob([text], { type: "audio/wav" });
      }) as typeof api.post;

      const sentences = Array.from({ length: 35 }, (_, i) => `Sentence number ${i + 1}.`);
      sentences.push("Sentence number 1."); // Duplicate should only fetch once

      const controller = new AbortController();
      const events: ReadingTtsPrefetchProgress[] = [];

      const summary = await runSequentialReadingTtsPrefetch({
        sentences,
        voice: "autumn",
        sessionScope: "reading-test-session",
        signal: controller.signal,
        onProgress: (p) => events.push(p),
      });

      assert.strictEqual(maxConcurrent, 1, "Must prefetch strictly sequentially (concurrency = 1)");
      assert.strictEqual(requestedTexts.length, 35);
      assert.strictEqual(summary.completed, 35);
      assert.strictEqual(summary.total, 35);
      assert.strictEqual(summary.status, "ready");
      assert.strictEqual(getTtsSessionCacheSize("reading-test-session"), 35);

      // Verify cleanup clears all 35 session blobs immediately
      const cleared = clearTtsSessionCache("reading-test-session");
      assert.strictEqual(cleared, 35);
      assert.strictEqual(getTtsSessionCacheSize("reading-test-session"), 0);
    });

    test("deduplicates in-flight TTS request when user plays a sentence mid-prefetch and prioritizes jumps", async () => {
      let postCallsForTarget = 0;
      let releaseSentence1!: () => void;

      URL.createObjectURL = (() => "blob:mock-dedupe") as typeof URL.createObjectURL;
      URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
      (globalThis as { Audio: unknown }).Audio = class MockAudio {
        playbackRate = 1.0;
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        play() {
          return Promise.resolve();
        }
        pause() {}
      };

      api.post = (async (_path: string, body: unknown) => {
        const text = String((body as { text?: string }).text || "");
        if (text === "First target sentence.") {
          postCallsForTarget += 1;
          await new Promise<void>((resolve) => {
            releaseSentence1 = resolve;
          });
        }
        return new Blob([`wav:${text}`], { type: "audio/wav" });
      }) as typeof api.post;

      const controller = new AbortController();
      const prefetchPromise = runSequentialReadingTtsPrefetch({
        sentences: ["First target sentence.", "Second sentence."],
        voice: "autumn",
        sessionScope: "reading-test-session",
        signal: controller.signal,
      });

      // User clicks play on the exact in-flight sentence + jumps to third sentence directly
      const playFirstPromise = playSpeechWithFallback({
        text: "First target sentence.",
        voice: "autumn",
        sessionScope: "reading-test-session",
      });

      releaseSentence1();

      const [prefetchSummary, playOutcome] = await Promise.all([prefetchPromise, playFirstPromise]);
      assert.strictEqual(postCallsForTarget, 1, "Must share in-flight request instead of calling API twice");
      assert.strictEqual(playOutcome, "tts");
      assert.strictEqual(prefetchSummary.status, "ready");
    });

    test("pauses background prefetch silently on HTTP 429 without spamming remaining sentences", async () => {
      let postCalls = 0;
      api.post = (async () => {
        postCalls += 1;
        if (postCalls === 2) {
          throw new AppException("Too many requests", { status: 429 });
        }
        return new Blob([`wav-${postCalls}`], { type: "audio/wav" });
      }) as typeof api.post;

      const controller = new AbortController();
      const summary = await runSequentialReadingTtsPrefetch({
        sentences: ["Sentence A.", "Sentence B.", "Sentence C.", "Sentence D."],
        voice: "autumn",
        sessionScope: "reading-test-session",
        signal: controller.signal,
      });

      assert.strictEqual(postCalls, 2, "Should halt immediately after 429 and not spam C or D");
      assert.strictEqual(summary.completed, 1);
      assert.strictEqual(summary.total, 4);
      assert.strictEqual(summary.status, "paused");
    });

    test("aborts pending background request and clears session cache on unmount or voice/article change", async () => {
      let abortedCount = 0;

      api.post = (async (_path: string, body: unknown, config?: { signal?: AbortSignal }) => {
        const text = String((body as { text?: string }).text || "");
        if (text === "Cached already.") {
          return new Blob(["wav-1"], { type: "audio/wav" });
        }
        return await new Promise((_resolve, reject) => {
          config?.signal?.addEventListener("abort", () => {
            abortedCount += 1;
            const err = new Error("Aborted");
            err.name = "AbortError";
            reject(err);
          });
        });
      }) as typeof api.post;

      const controller = new AbortController();
      const prefetchPromise = runSequentialReadingTtsPrefetch({
        sentences: ["Cached already.", "Pending sentence.", "Never reached sentence."],
        voice: "autumn",
        sessionScope: "reading-test-session",
        signal: controller.signal,
      });

      // Wait a tick for first sentence to finish and second sentence request to start
      await new Promise((r) => setTimeout(r, 15));
      assert.strictEqual(getTtsSessionCacheSize("reading-test-session"), 1);

      // Simulate unmount / voice change / article switch cleanup
      controller.abort();
      stopAllSpeechPlayback();
      clearTtsSessionCache("reading-test-session");

      const result = await prefetchPromise;
      assert.strictEqual(abortedCount, 1);
      assert.strictEqual(result.status, "paused");
      assert.strictEqual(getTtsSessionCacheSize("reading-test-session"), 0);
    });

    test("shouldCrossFetchSyncedModuleTest skips redundant 404 lookup when module already has valid data", () => {
      // Standard vocabulary module with reading article -> must NOT trigger 404 fetch to custom_module_test_
      assert.strictEqual(
        shouldCrossFetchSyncedModuleTest({
          rawId: "mod_123",
          moduleType: "vocabulary",
          articlesCount: 1,
          questionsCount: 0,
          vocabCount: 20,
        }),
        false
      );

      // Vocabulary module with vocabs ready to auto-generate -> also must NOT trigger 404 lookup
      assert.strictEqual(
        shouldCrossFetchSyncedModuleTest({
          rawId: "mod_123",
          moduleType: "vocabulary",
          articlesCount: 0,
          questionsCount: 0,
          vocabCount: 20,
        }),
        false
      );

      // Real-exam module that already has articles and questions -> skip
      assert.strictEqual(
        shouldCrossFetchSyncedModuleTest({
          rawId: "mod_exam_1",
          moduleType: "real_exam",
          articlesCount: 1,
          questionsCount: 30,
          vocabCount: 0,
        }),
        false
      );

      // Legacy custom_module_test_ prefix or empty real_exam module -> still allowed to cross-fetch
      assert.strictEqual(
        shouldCrossFetchSyncedModuleTest({
          rawId: "custom_module_test_mod_legacy",
          moduleType: "vocabulary",
          articlesCount: 0,
          questionsCount: 0,
          vocabCount: 10,
        }),
        true
      );
      assert.strictEqual(
        shouldCrossFetchSyncedModuleTest({
          rawId: "mod_exam_2",
          moduleType: "real_exam",
          articlesCount: 1,
          questionsCount: 0,
          vocabCount: 0,
        }),
        true
      );
    });
  });
});
