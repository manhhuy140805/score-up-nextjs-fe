/**
 * Comprehensive Verification Test Suite for Smart Dictionary Lookup API Route
 *
 * Verifies:
 * 1. Tier 2 Core Dictionary Hits (address, interest, contract) < 15ms with source: "local_dict"
 * 2. Lemmatized Inflections (addressed, monitoring, categories) < 15ms with base lemma
 * 3. Tier 1 In-Memory Cache Hits (< 15ms with source: "cache") and cache TTL expiration
 * 4. Contextual Meaning Disambiguation based on sentence context
 * 5. Input Validation & Error Handling (empty, whitespace, symbols, malformed JSON -> 400)
 * 6. Silent AI Response Parser & Code Fence Stripping
 * 7. Fail-safe Fallback Handling (unknown word with no API key -> graceful response)
 * 8. Zero AI Leakage Rule (no raw prompts or AI instructions in user-facing messages)
 */

import {
  POST,
  cleanLookupWord,
  inferContextMeaning,
  normalizePosCode,
  parseAiDictionaryResponse,
  serverDictionaryCache,
  getFromCache,
  setToCache,
  clearDictionaryCache,
  CACHE_TTL_MS,
} from "../app/api/dictionary/lookup/route";
import { DictionaryEntry, DictionaryLookupResponse } from "../lib/dictionary/types";

interface VerificationTest {
  name: string;
  run: () => Promise<void> | void;
}

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: unknown, message: string) {
  totalTests++;
  if (!condition) {
    failedTests++;
    console.error(`❌ FAIL: ${message}`);
    throw new Error(message);
  }
  passedTests++;
  console.log(`✅ PASS: ${message}`);
}

async function invokeLookup(payload: unknown): Promise<{ status: number; body: DictionaryLookupResponse }> {
  const req = new Request("http://localhost:3000/api/dictionary/lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
  const res = await POST(req);
  const body = (await res.json()) as DictionaryLookupResponse;
  return { status: res.status, body };
}

const tests: VerificationTest[] = [
  // =========================================================================
  // 1. Tier 2: Core Dictionary Direct Hits (< 15ms, source: "local_dict")
  // =========================================================================
  {
    name: "Core Dictionary: 'address' lookup < 15ms",
    run: async () => {
      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "address" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry !== undefined, "Entry exists");
      assert(body.entry?.word === "address", "Normalized word is 'address'");
      assert(body.entry?.source === "local_dict", "Source is 'local_dict'");
      assert(body.entry?.senses && body.entry.senses.length >= 2, "'address' has multiple senses (noun & verb)");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },
  {
    name: "Core Dictionary: 'interest' lookup < 15ms",
    run: async () => {
      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "interest" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry?.word === "interest", "Normalized word is 'interest'");
      assert(body.entry?.source === "local_dict", "Source is 'local_dict'");
      const nounSense = body.entry?.senses.find((s) => s.posCode === "n");
      const verbSense = body.entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense && !!verbSense, "'interest' has both noun and verb senses");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },
  {
    name: "Core Dictionary: 'contract' lookup < 15ms",
    run: async () => {
      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "contract" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry?.word === "contract", "Normalized word is 'contract'");
      assert(body.entry?.source === "local_dict", "Source is 'local_dict'");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },

  // =========================================================================
  // 2. Inflected Words Lemmatization (< 15ms, source: "local_dict")
  // =========================================================================
  {
    name: "Inflected Lemma: 'addressed' resolves to 'address' < 15ms",
    run: async () => {
      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "addressed" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry?.word === "address", "'addressed' resolved to base lemma 'address'");
      assert(body.entry?.source === "local_dict", "Source is 'local_dict'");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },
  {
    name: "Inflected Lemma: 'monitoring' resolves to 'monitor' < 15ms",
    run: async () => {
      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "monitoring" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry?.word === "monitor", "'monitoring' resolved to base lemma 'monitor'");
      assert(body.entry?.source === "local_dict", "Source is 'local_dict'");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },
  {
    name: "Inflected Lemma: 'vacancies' resolves to 'vacancy' < 15ms",
    run: async () => {
      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "vacancies" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry?.word === "vacancy", "'vacancies' resolved to 'vacancy'");
      assert(body.entry?.source === "local_dict", "Source is 'local_dict'");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },

  // =========================================================================
  // 3. Tier 1: In-Memory Cache Hit & TTL Management
  // =========================================================================
  {
    name: "Tier 1 Cache: hit returns source: 'cache' < 15ms",
    run: async () => {
      clearDictionaryCache();

      const mockRareWord: DictionaryEntry = {
        word: "rareword",
        ipa: "/ˈreəwɜːd/",
        senses: [
          {
            pos: "Danh từ",
            posCode: "n",
            meanings: ["từ ngữ hiếm gặp, thuật ngữ ít dùng"],
            examples: ["This is a rareword."],
          },
        ],
        source: "ai_fallback",
      };

      setToCache("rareword", mockRareWord);

      const start = performance.now();
      const { status, body } = await invokeLookup({ word: "rareword" });
      const elapsed = performance.now() - start;

      assert(status === 200, "HTTP Status is 200");
      assert(body.success === true, "Response success is true");
      assert(body.entry?.word === "rareword", "Word matches cached entry");
      assert(body.entry?.source === "cache", "Source is 'cache'");
      assert(body.entry?.senses[0].meanings[0] === "từ ngữ hiếm gặp, thuật ngữ ít dùng", "Meanings match cached content");
      assert(elapsed < 15, `Execution latency: ${elapsed.toFixed(2)}ms (< 15ms required)`);
    },
  },
  {
    name: "Tier 1 Cache: TTL expiration invalidates old entry",
    run: () => {
      clearDictionaryCache();

      const expiredEntry: DictionaryEntry = {
        word: "expiredword",
        senses: [{ pos: "Danh từ", meanings: ["từ đã hết hạn cache"] }],
        source: "ai_fallback",
      };

      // Set with negative TTL so it is already expired
      setToCache("expiredword", expiredEntry, -1000);

      const cached = getFromCache("expiredword");
      assert(cached === null, "Expired entry returns null and is pruned from cache");
    },
  },

  // =========================================================================
  // 4. Contextual Sentence Disambiguation
  // =========================================================================
  {
    name: "Context Disambiguation: 'address' in verb context",
    run: async () => {
      const { body } = await invokeLookup({
        word: "address",
        sentence: "The director will address the committee's concerns tomorrow.",
      });

      assert(body.success === true, "Response success is true");
      assert(body.entry?.contextMeaning !== undefined, "Context meaning is populated");
      assert(
        body.entry?.contextMeaning?.includes("giải quyết") ||
        body.entry?.contextMeaning?.includes("xử lý") ||
        body.entry?.contextMeaning?.includes("diễn thuyết"),
        `Context meaning '${body.entry?.contextMeaning}' matches verb sense`
      );
    },
  },
  {
    name: "Context Disambiguation: 'address' in noun context",
    run: async () => {
      const { body } = await invokeLookup({
        word: "address",
        sentence: "Please enter your permanent home address.",
      });

      assert(body.success === true, "Response success is true");
      assert(body.entry?.contextMeaning !== undefined, "Context meaning is populated");
      assert(
        body.entry?.contextMeaning?.includes("địa chỉ"),
        `Context meaning '${body.entry?.contextMeaning}' matches noun sense`
      );
    },
  },

  // =========================================================================
  // 5. Input Validation & Error Handling (400 Bad Request)
  // =========================================================================
  {
    name: "Validation: Empty word returns 400 Bad Request",
    run: async () => {
      const { status, body } = await invokeLookup({ word: "" });
      assert(status === 400, `Status is 400 (got ${status})`);
      assert(body.success === false, "Success is false");
      assert(body.error?.includes("Missing or invalid word"), "Error mentions missing or invalid word");
    },
  },
  {
    name: "Validation: Whitespace-only word returns 400 Bad Request",
    run: async () => {
      const { status, body } = await invokeLookup({ word: "   \t\n  " });
      assert(status === 400, `Status is 400 (got ${status})`);
      assert(body.success === false, "Success is false");
    },
  },
  {
    name: "Validation: Punctuation-only word returns 400 Bad Request",
    run: async () => {
      const { status, body } = await invokeLookup({ word: "...!??@#$" });
      assert(status === 400, `Status is 400 (got ${status})`);
      assert(body.success === false, "Success is false");
    },
  },
  {
    name: "Validation: Missing request body / malformed JSON returns 400 Bad Request",
    run: async () => {
      const { status, body } = await invokeLookup("{ malformed json }");
      assert(status === 400, `Status is 400 (got ${status})`);
      assert(body.success === false, "Success is false");
    },
  },
  {
    name: "Sanitization: Word with outer punctuation correctly normalized",
    run: async () => {
      const { status, body } = await invokeLookup({ word: ' "contract!" ' });
      assert(status === 200, "Status is 200");
      assert(body.success === true, "Success is true");
      assert(body.entry?.word === "contract", "Normalized word is 'contract'");
    },
  },

  // =========================================================================
  // 6. Silent AI Response Parser & Code Fence Stripping
  // =========================================================================
  {
    name: "AI Parser: Valid JSON parsed into structured DictionaryEntry",
    run: () => {
      const rawAiResponse = JSON.stringify({
        word: "synergy",
        ipa: "/ˈsɪnədʒi/",
        senses: [
          {
            pos: "Danh từ",
            posCode: "n",
            meanings: ["sự hợp lực, tính cộng hưởng"],
            examples: ["The merger created tremendous corporate synergy."],
          },
        ],
        contextMeaning: "sự hợp lực, tính cộng hưởng",
      });

      const parsed = parseAiDictionaryResponse(rawAiResponse, "synergy");
      assert(parsed !== null, "Parsed entry is not null");
      assert(parsed?.word === "synergy", "Word is 'synergy'");
      assert(parsed?.ipa === "/ˈsɪnədʒi/", "IPA matches");
      assert(parsed?.senses.length === 1, "Has 1 sense");
      assert(parsed?.senses[0].posCode === "n", "posCode normalized to 'n'");
      assert(parsed?.senses[0].meanings[0] === "sự hợp lực, tính cộng hưởng", "Meaning matches");
      assert(parsed?.source === "ai_fallback", "Source is 'ai_fallback'");
    },
  },
  {
    name: "AI Parser: Strips markdown code fences (```json ... ```)",
    run: () => {
      const fencedResponse =
        "```json\n" +
        JSON.stringify({
          word: "paradigm",
          ipa: "/ˈpærədaɪm/",
          senses: [
            {
              pos: "Danh từ",
              posCode: "n",
              meanings: ["mô hình mẫu, hệ hình tư duy"],
            },
          ],
        }) +
        "\n```";

      const parsed = parseAiDictionaryResponse(fencedResponse, "paradigm");
      assert(parsed !== null, "Fenced response successfully parsed");
      assert(parsed?.word === "paradigm", "Word is 'paradigm'");
      assert(parsed?.ipa === "/ˈpærədaɪm/", "IPA matches");
      assert(parsed?.senses[0].meanings[0] === "mô hình mẫu, hệ hình tư duy", "Meaning matches");
    },
  },
  {
    name: "AI Parser: Handles malformed JSON safely without throwing",
    run: () => {
      const invalidJson = "{ not a valid json response";
      const parsed = parseAiDictionaryResponse(invalidJson, "test");
      assert(parsed === null, "Malformed JSON returns null without throwing");
    },
  },

  // =========================================================================
  // 7. Fail-safe Fallback Handling
  // =========================================================================
  {
    name: "Fail-safe: Unknown word returns clean response without throwing",
    run: async () => {
      clearDictionaryCache();
      // Ensure test word is definitely not in core dictionary or cache
      const { status, body } = await invokeLookup({ word: "xyzqwertyunknown123" });
      assert(status === 200, "Returns clean status 200");
      assert(body.success === false, "success is false");
      assert(body.error === "Không tìm thấy từ trong từ điển", "Error message is clean Vietnamese");
    },
  },

  // =========================================================================
  // 8. Safety & Zero AI Leakage Rule
  // =========================================================================
  {
    name: "Safety: Zero AI Leakage across responses and errors",
    run: async () => {
      const { body } = await invokeLookup({ word: "xyzunknownword999" });
      const err = body.error || "";

      // Ensure no raw AI instructions or prompts leak
      assert(!err.toLowerCase().includes("prompt"), "Error does not mention 'prompt'");
      assert(!err.toLowerCase().includes("groq"), "Error does not mention 'groq'");
      assert(!err.toLowerCase().includes("qwen"), "Error does not mention 'qwen'");
      assert(!err.toLowerCase().includes("button"), "Error does not instruct clicking buttons");
      assert(!err.toLowerCase().includes("ai"), "Error does not leak AI terminology");
    },
  },
];

async function runAllTests() {
  console.log("\n========================================================");
  console.log("🚀 Starting Smart Dictionary API Route Verification Tests");
  console.log("========================================================\n");

  for (const test of tests) {
    try {
      await test.run();
    } catch (err: any) {
      console.error(`💥 Exception in '${test.name}':`, err.message || err);
    }
  }

  console.log("\n========================================================");
  console.log(`📊 Test Summary: ${passedTests} passed, ${failedTests} failed, ${totalTests} total assertions`);
  console.log("========================================================\n");

  if (failedTests > 0) {
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error("Fatal error running test suite:", err);
  process.exit(1);
});
