import { NextRequest, NextResponse } from "next/server";
import { lookupCoreDictionary } from "@/lib/dictionary/coreDictionary";
import {
  DictionaryEntry,
  DictionaryLookupResponse,
  DictionarySense,
  DictionaryPosCode,
} from "@/lib/dictionary/types";
import { GROQ_AI_MODELS } from "@/lib/aiModels";
import { translateWithGroq, translateWithMyMemory } from "@/app/api/translate/route";

export const dynamic = "force-dynamic";

/**
 * Cache record structure with 24-hour expiration timestamp
 */
export interface CacheRecord {
  entry: DictionaryEntry;
  expiresAt: number;
}

/**
 * 24-Hour TTL: 86,400,000 milliseconds
 */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Tier 1: Server-side In-Memory Dictionary Cache
 */
export const serverDictionaryCache = new Map<string, CacheRecord>();

/**
 * Normalizes input word by stripping outer punctuation and converting to lowercase
 */
export function cleanLookupWord(rawWord: string): string {
  if (!rawWord || typeof rawWord !== "string") return "";
  const trimmed = rawWord.trim().toLowerCase();
  return trimmed.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "");
}

/**
 * Deep clones a DictionaryEntry to prevent accidental mutation of the cache store
 */
function cloneEntry(entry: DictionaryEntry): DictionaryEntry {
  return {
    word: entry.word,
    ipa: entry.ipa,
    senses: entry.senses.map((s) => ({
      pos: s.pos,
      posCode: s.posCode,
      meanings: [...s.meanings],
      examples: s.examples ? [...s.examples] : undefined,
    })),
    contextMeaning: entry.contextMeaning,
    source: entry.source,
  };
}

/**
 * Deep clones a DictionaryEntry and overrides its source property
 */
function cloneEntryWithSource(
  entry: DictionaryEntry,
  source: DictionaryEntry["source"]
): DictionaryEntry {
  const cloned = cloneEntry(entry);
  cloned.source = source;
  return cloned;
}

/**
 * Retrieves a non-expired entry from Tier 1 cache
 */
export function getFromCache(key: string): DictionaryEntry | null {
  const item = serverDictionaryCache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    serverDictionaryCache.delete(key);
    return null;
  }
  return cloneEntryWithSource(item.entry, "cache");
}

/**
 * Stores an entry in Tier 1 cache with TTL
 */
export function setToCache(
  key: string,
  entry: DictionaryEntry,
  ttlMs: number = CACHE_TTL_MS
): void {
  // Prune expired entries if cache exceeds 10,000 items
  if (serverDictionaryCache.size >= 10000) {
    const now = Date.now();
    for (const [k, v] of serverDictionaryCache.entries()) {
      if (now > v.expiresAt) {
        serverDictionaryCache.delete(k);
      }
    }
    // Hard ceiling fallback: evict oldest entry if still full
    if (serverDictionaryCache.size >= 10000) {
      const oldestKey = serverDictionaryCache.keys().next().value;
      if (oldestKey) serverDictionaryCache.delete(oldestKey);
    }
  }

  serverDictionaryCache.set(key, {
    entry: cloneEntry(entry),
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Clears the entire in-memory cache (primarily for tests)
 */
export function clearDictionaryCache(): void {
  serverDictionaryCache.clear();
}

/**
 * Selects or infers the most relevant context meaning from an entry based on sentence context
 */
export function inferContextMeaning(
  entry: DictionaryEntry,
  rawWord: string,
  sentence?: string
): string | undefined {
  if (!sentence || !sentence.trim() || !entry.senses || entry.senses.length === 0) {
    return undefined;
  }

  const cleanSentence = sentence.trim();
  const lowerSentence = cleanSentence.toLowerCase();
  const lowerWord = rawWord.trim().toLowerCase();

  // If only 1 sense and 1 meaning, unambiguous match
  if (entry.senses.length === 1 && entry.senses[0].meanings.length === 1) {
    return entry.senses[0].meanings[0];
  }

  const escapedWord = lowerWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const verbPrefixRegex = new RegExp(
    `\\b(to|will|would|can|could|shall|should|may|might|must|please|cannot|did|does|do|has|have|had|is|are|was|were)\\s+${escapedWord}\\b`,
    "i"
  );
  const nounPrefixRegex = new RegExp(
    `\\b(a|an|the|this|that|these|those|my|your|his|her|its|our|their)\\s+${escapedWord}\\b`,
    "i"
  );

  let preferredPosCode: "v" | "n" | undefined;
  if (
    verbPrefixRegex.test(lowerSentence) ||
    (!nounPrefixRegex.test(lowerSentence) && (lowerWord.endsWith("ed") || lowerWord.endsWith("ing")))
  ) {
    preferredPosCode = "v";
  } else if (nounPrefixRegex.test(lowerSentence)) {
    preferredPosCode = "n";
  }

  if (preferredPosCode) {
    const matchedSense = entry.senses.find((s) => s.posCode === preferredPosCode);
    if (matchedSense && matchedSense.meanings.length > 0) {
      return matchedSense.meanings[0];
    }
  }

  // Fallback to the primary meaning of the first sense
  return entry.senses[0]?.meanings[0];
}

/**
 * Normalizes POS code into standard DictionaryPosCode format
 */
export function normalizePosCode(
  rawPosCode?: unknown,
  pos?: string
): DictionaryPosCode | undefined {
  if (typeof rawPosCode === "string") {
    const code = rawPosCode.trim().toLowerCase();
    if (["n", "v", "adj", "adv", "phrase", "prep", "conj", "pron", "interj"].includes(code)) {
      return code as DictionaryPosCode;
    }
  }
  if (pos) {
    const lower = pos.toLowerCase();
    if (lower.includes("danh") || lower.includes("noun")) return "n";
    if (lower.includes("động") || lower.includes("verb")) return "v";
    if (lower.includes("tính") || lower.includes("adj")) return "adj";
    if (lower.includes("trạng") || lower.includes("adv")) return "adv";
    if (lower.includes("cụm") || lower.includes("phrase")) return "phrase";
    if (lower.includes("giới") || lower.includes("prep")) return "prep";
    if (lower.includes("liên") || lower.includes("conj")) return "conj";
    if (lower.includes("đại từ") || lower.includes("pron")) return "pron";
    if (lower.includes("thán từ") || lower.includes("interj")) return "interj";
  }
  return undefined;
}

/**
 * Safely parses the structured JSON dictionary entry returned by Groq AI
 */
export function parseAiDictionaryResponse(
  raw: string,
  fallbackWord: string
): DictionaryEntry | null {
  if (!raw || typeof raw !== "string") return null;

  let cleaned = raw.trim();
  // Strip code fences if model wrapped response in ```json ... ```
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const isPhrase = fallbackWord.trim().includes(" ");
  const word = isPhrase
    ? fallbackWord.trim().toLowerCase()
    : typeof parsed.word === "string" && parsed.word.trim()
    ? parsed.word.trim().toLowerCase()
    : fallbackWord;

  const ipa = isPhrase
    ? undefined
    : typeof parsed.ipa === "string" && parsed.ipa.trim()
    ? parsed.ipa.trim()
    : undefined;

  let senses: DictionarySense[] = [];

  if (Array.isArray(parsed.senses)) {
    for (const s of parsed.senses) {
      if (!s || typeof s !== "object") continue;
      const pos = typeof s.pos === "string" && s.pos.trim() ? s.pos.trim() : "Nghĩa chung";
      const posCode = normalizePosCode(s.posCode, pos);
      const meanings: string[] = [];

      if (Array.isArray(s.meanings)) {
        for (const m of s.meanings) {
          if (typeof m === "string" && m.trim()) meanings.push(m.trim());
        }
      } else if (typeof s.meaning === "string" && s.meaning.trim()) {
        meanings.push(s.meaning.trim());
      }

      if (meanings.length > 0) {
        const examples: string[] = [];
        if (Array.isArray(s.examples)) {
          for (const ex of s.examples) {
            if (typeof ex === "string" && ex.trim()) examples.push(ex.trim());
          }
        }
        senses.push({
          pos,
          posCode,
          meanings,
          examples: examples.length > 0 ? examples : undefined,
        });
      }
    }
  }

  if (senses.length === 0) {
    const rootMeanings: string[] = [];
    if (Array.isArray(parsed.meanings)) {
      for (const m of parsed.meanings) {
        if (typeof m === "string" && m.trim()) rootMeanings.push(m.trim());
      }
    } else if (typeof parsed.meaning === "string" && parsed.meaning.trim()) {
      rootMeanings.push(parsed.meaning.trim());
    }

    if (rootMeanings.length > 0) {
      senses.push({
        pos: isPhrase ? "Cụm từ" : "Nghĩa chung",
        posCode: isPhrase ? "phrase" : undefined,
        meanings: rootMeanings,
      });
    }
  }

  if (isPhrase) {
    const phraseSenses = senses.filter(
      (s) => s.posCode === "phrase" || (s.pos || "").toLowerCase().includes("cụm")
    );
    if (phraseSenses.length > 0) {
      senses = phraseSenses;
    } else {
      const phraseMeaning =
        (typeof parsed.contextMeaning === "string" && parsed.contextMeaning.trim()) ||
        senses[0]?.meanings[0];
      senses = [
        {
          pos: "Cụm từ",
          posCode: "phrase",
          meanings: phraseMeaning ? [phraseMeaning] : ["Cụm từ"],
        },
      ];
    }
  }

  if (senses.length === 0) {
    return null;
  }

  const contextMeaning =
    typeof parsed.contextMeaning === "string" && parsed.contextMeaning.trim()
      ? parsed.contextMeaning.trim()
      : senses[0]?.meanings[0];

  return {
    word,
    ipa,
    senses,
    contextMeaning,
    source: "ai_fallback",
  };
}

const SYSTEM_PROMPT = `You are an authoritative English-Vietnamese lexicographer and TOEIC vocabulary expert.
Provide a complete, accurate dictionary entry in JSON format matching the schema:
{
  "word": string (base lowercase word or exact multi-word phrase),
  "ipa": string (Oxford standard IPA with slashes, e.g. "/.../", or null for multi-word phrases),
  "senses": [
    {
      "pos": string ("Danh từ" | "Động từ" | "Tính từ" | "Trạng từ" | "Cụm từ" | "Giới từ" | "Liên từ"),
      "posCode": string ("n" | "v" | "adj" | "adv" | "phrase" | "prep" | "conj"),
      "meanings": string[] (accurate, natural Vietnamese meanings),
      "examples": string[] (optional natural English examples)
    }
  ],
  "contextMeaning": string (the most appropriate Vietnamese meaning for the given sentence context, or the primary meaning)
}
Return ONLY valid JSON. No conversational preamble, no markdown formatting outside JSON.`;

function buildDictionaryPrompt(word: string, sentence?: string): string {
  const isPhrase = word.trim().includes(" ");
  let prompt = `Look up the English word or phrase: "${word}".`;
  if (isPhrase) {
    prompt += `\nCRITICAL INSTRUCTION: "${word}" is a multi-word phrase / collocation / idiom. Do NOT lemmatize or reduce it to a single root word (e.g., do NOT reduce "holds a document" to "hold"). The "word" property MUST be the exact full phrase "${word}". Set "ipa" to null. In "senses", classify the phrase with "pos": "Cụm từ", "posCode": "phrase", and provide accurate Vietnamese meanings for the WHOLE phrase in "meanings".`;
  }
  if (sentence) {
    prompt += `\nSentence context: "${sentence}"\nDetermine the exact contextual meaning ("contextMeaning") of "${word}" in this sentence.`;
  } else {
    prompt += `\nProvide standard TOEIC/Oxford definitions, IPA, and common parts of speech.`;
  }
  return prompt;
}

/**
 * Tier 3: Silent, automated fallback via Groq API using Qwen 3.8 27B and fallback models
 */
export async function fetchAiFallbackEntry(
  word: string,
  sentence?: string,
  apiKey?: string
): Promise<DictionaryEntry | null> {
  const key = apiKey || process.env.GROQ_API_KEY?.trim();
  if (!key) {
    return null;
  }

  const candidateModels = [
    process.env.GROQ_MODEL?.trim(),
    GROQ_AI_MODELS.TEXT_REASONING.id, // "qwen/qwen3.8-27b"
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ].filter(Boolean) as string[];

  const uniqueModels = Array.from(new Set(candidateModels));

  for (const model of uniqueModels) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: buildDictionaryPrompt(word, sentence) },
            ],
            response_format: { type: "json_object" },
            temperature: 0.2,
          }),
          signal: controller.signal,
        });

        if (res.ok) {
          const data = await res.json();
          const content = data?.choices?.[0]?.message?.content;
          if (content) {
            const entry = parseAiDictionaryResponse(content, word);
            if (entry) {
              return entry;
            }
          }
        } else {
          console.warn(`[DictionaryLookup] Model ${model} returned status ${res.status}`);
        }
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err) {
      console.warn(`[DictionaryLookup] Model ${model} failed:`, err);
    }
  }

  return null;
}

/**
 * POST /api/dictionary/lookup
 * Handles 3-Tier Dictionary Lookup:
 * - Tier 1: In-Memory Cache (24h TTL)
 * - Tier 2: Core TOEIC In-Memory Dictionary (0ms, 0 tokens)
 * - Tier 3: Silent Automated Groq AI Fallback (Qwen 3.8 27B)
 */
export async function POST(
  request: NextRequest | Request
): Promise<NextResponse<DictionaryLookupResponse>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Missing request body" },
      { status: 400 }
    );
  }

  const { word, sentence } = body as { word?: unknown; sentence?: unknown };

  if (!word || typeof word !== "string" || !word.trim()) {
    return NextResponse.json(
      { success: false, error: "Missing or invalid word parameter" },
      { status: 400 }
    );
  }

  const rawWord = word.trim();
  if (rawWord.length > 100) {
    return NextResponse.json(
      { success: false, error: "Từ cần tra không được vượt quá 100 ký tự." },
      { status: 400 }
    );
  }

  const cleanedWord = cleanLookupWord(rawWord);
  if (!cleanedWord) {
    return NextResponse.json(
      { success: false, error: "Missing or invalid word parameter" },
      { status: 400 }
    );
  }

  if (typeof sentence === "string" && sentence.length > 1000) {
    return NextResponse.json(
      { success: false, error: "Câu ngữ cảnh không được vượt quá 1.000 ký tự." },
      { status: 400 }
    );
  }

  const cleanSentence = typeof sentence === "string" && sentence.trim() ? sentence.trim() : undefined;
  const sentenceKey = cleanSentence ? `${cleanedWord}::${cleanSentence.toLowerCase()}` : null;

  // =========================================================================
  // Tier 1: In-Memory Cache (0ms)
  // =========================================================================
  if (sentenceKey) {
    const cachedSentenceEntry = getFromCache(sentenceKey);
    if (cachedSentenceEntry) {
      return NextResponse.json({
        success: true,
        entry: cachedSentenceEntry,
      });
    }
  }

  const cachedWordEntry = getFromCache(cleanedWord);
  if (cachedWordEntry) {
    const entry = { ...cachedWordEntry, source: "cache" as const };
    if (cleanSentence && !entry.contextMeaning) {
      entry.contextMeaning = inferContextMeaning(entry, cleanedWord, cleanSentence);
    }
    return NextResponse.json({
      success: true,
      entry,
    });
  }

  // =========================================================================
  // Tier 2: Core Dictionary Lookup (0ms, 0 tokens)
  // =========================================================================
  const localEntry = lookupCoreDictionary(cleanedWord);
  if (localEntry) {
    if (cleanSentence) {
      localEntry.contextMeaning = inferContextMeaning(localEntry, cleanedWord, cleanSentence);
    }
    return NextResponse.json({
      success: true,
      entry: localEntry,
    });
  }

  // =========================================================================
  // Tier 3: Silent Automated Fallback via Groq Qwen 3.8 27B
  // =========================================================================
  try {
    const aiEntry = await fetchAiFallbackEntry(cleanedWord, cleanSentence);
    if (aiEntry) {
      // Store in Tier 1 cache for future 0ms lookups
      if (sentenceKey) {
        setToCache(sentenceKey, aiEntry);
      }
      setToCache(cleanedWord, aiEntry);

      return NextResponse.json({
        success: true,
        entry: aiEntry,
      });
    }
  } catch (err) {
    console.error("[DictionaryLookup] Silent fallback encountered error:", err);
  }

  // Tier 3.5: If multi-word phrase and AI fallback was not available, translate phrase directly
  if (cleanedWord.includes(" ")) {
    try {
      const translated =
        (await translateWithGroq(cleanedWord)) ||
        (await translateWithMyMemory(cleanedWord));
      if (translated) {
        const phraseEntry: DictionaryEntry = {
          word: cleanedWord,
          senses: [
            {
              pos: "Cụm từ",
              posCode: "phrase",
              meanings: [translated],
            },
          ],
          contextMeaning: translated,
          source: "ai_fallback",
        };
        if (sentenceKey) setToCache(sentenceKey, phraseEntry);
        setToCache(cleanedWord, phraseEntry);
        return NextResponse.json({
          success: true,
          entry: phraseEntry,
        });
      }
    } catch {}
  }

  // Graceful fail-safe if word is not found and AI fallback did not resolve
  return NextResponse.json({
    success: false,
    error: "Không tìm thấy từ trong từ điển",
  });
}
