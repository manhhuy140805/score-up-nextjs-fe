import { NextRequest, NextResponse } from "next/server";
import { GROQ_AI_MODELS } from "@/lib/aiModels";

export const dynamic = "force-dynamic";

export interface TranslateCacheRecord {
  translation: string;
  expiresAt: number;
}

/**
 * 24-Hour TTL: 86,400,000 milliseconds
 */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * In-memory sentence translation cache
 */
export const translationCache = new Map<string, TranslateCacheRecord>();

/**
 * Normalizes translation cache key
 */
export function normalizeSentenceKey(text: string): string {
  return text.trim();
}

/**
 * Retrieves a non-expired translation from the in-memory cache
 */
export function getFromCache(key: string): string | null {
  const item = translationCache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    translationCache.delete(key);
    return null;
  }
  return item.translation;
}

/**
 * Stores a translation in the in-memory cache with TTL
 */
export function setToCache(
  key: string,
  translation: string,
  ttlMs: number = CACHE_TTL_MS
): void {
  // Prune expired entries if cache exceeds 10,000 items
  if (translationCache.size >= 10000) {
    const now = Date.now();
    for (const [k, v] of translationCache.entries()) {
      if (now > v.expiresAt) {
        translationCache.delete(k);
      }
    }
    // Hard ceiling fallback: evict oldest entry if still full
    if (translationCache.size >= 10000) {
      const oldestKey = translationCache.keys().next().value;
      if (oldestKey) translationCache.delete(oldestKey);
    }
  }

  translationCache.set(key, {
    translation,
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Clears the in-memory translation cache (primarily for tests)
 */
export function clearTranslationCache(): void {
  translationCache.clear();
}

/**
 * Decodes HTML entities in text returned by external translation APIs
 */
export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * Cleans translation output: strips wrapping quotes, code fences, markdown, and whitespace
 */
export function cleanTranslation(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  let cleaned = raw.trim();

  // Strip code fences if model wrapped in markdown
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```[a-z]*\s*/i, "").replace(/\s*```$/, "").trim();
  }

  // Strip leading translation label if model included preamble
  cleaned = cleaned.replace(/^(?:dịch|bản dịch|translation)\s*:\s*/i, "").trim();

  // Strip markdown bold wrappers if entire sentence is wrapped in **...**
  cleaned = cleaned.replace(/^\*\*([\s\S]*)\*\*$/, "$1").trim();

  // Strip wrapping quotation marks (double, single, angled, smart quotes)
  cleaned = cleaned.replace(/^["'“«`]+|["'”»`]+$/g, "").trim();

  return cleaned;
}

export const TRANSLATE_SYSTEM_PROMPT =
  "You are an expert English-to-Vietnamese translator specialized in TOEIC business communication and everyday contexts. Your task is to provide an accurate, fluent, and natural Vietnamese translation of the given English sentence. Preserve professional terminology, tone, and grammatical nuances. Output ONLY the Vietnamese translated sentence with no preamble, explanations, notes, or quotes.";

/**
 * Primary translation engine: Groq AI
 * Tries Qwen 3.8 27B first, then fallbacks to Llama 3.3 70B and Llama 3.1 8B.
 * Uses 8-second timeout with AbortController and guarantees clearTimeout in finally.
 */
export async function translateWithGroq(
  text: string,
  apiKey?: string
): Promise<string | null> {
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
            { role: "system", content: TRANSLATE_SYSTEM_PROMPT },
            { role: "user", content: text },
          ],
          temperature: 0.3,
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = await res.json();
        const rawContent = data?.choices?.[0]?.message?.content;
        if (typeof rawContent === "string" && rawContent.trim()) {
          const cleaned = cleanTranslation(rawContent);
          if (cleaned) {
            return cleaned;
          }
        }
      } else {
        console.warn(`[TranslateRoute] Groq model ${model} returned status ${res.status}`);
      }
    } catch (err) {
      console.warn(`[TranslateRoute] Groq model ${model} failed:`, err);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return null;
}

/**
 * Fast and resilient secondary fallback: Google Translate GTX API
 * Handles up to 2,000 characters without query truncation and delivers high translation quality.
 */
export async function translateWithGoogle(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const translatedParts = data[0]
        .map((item: any) => (Array.isArray(item) && typeof item[0] === "string" ? item[0] : ""))
        .join("");
      const cleaned = cleanTranslation(translatedParts);
      return cleaned || null;
    }
    return null;
  } catch (err) {
    console.warn("[TranslateRoute] Google Translate fallback failed:", err);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

type MyMemoryResponse = {
  responseData?: {
    translatedText?: string;
  };
};

/**
 * Single-chunk MyMemory query (< 450 characters)
 */
async function fetchMyMemoryChunk(chunk: string, signal: AbortSignal): Promise<string | null> {
  try {
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|vi`,
      { signal }
    );
    if (!response.ok) return null;
    const data: MyMemoryResponse = await response.json();
    const raw = data.responseData?.translatedText?.trim();
    if (
      !raw ||
      raw.toUpperCase().includes("QUERY LENGTH LIMIT") ||
      raw.toUpperCase().includes("MYMEMORY WARNING")
    ) {
      return null;
    }
    const decoded = decodeHtmlEntities(raw);
    const cleaned = cleanTranslation(decoded);
    return cleaned || null;
  } catch {
    return null;
  }
}

/**
 * Resilient tertiary fallback: MyMemory API
 * HTML entities decoded, with chunking support for queries approaching or exceeding 400 chars.
 */
export async function translateWithMyMemory(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    if (text.length <= 400) {
      return await fetchMyMemoryChunk(text, controller.signal);
    }

    // Chunk text for queries exceeding 400 chars
    const sentences = text.match(/[^.!?]+[.!?]+|\S+/g) || [text];
    const chunks: string[] = [];
    let current = "";

    for (const s of sentences) {
      if ((current + " " + s).trim().length > 380) {
        if (current) chunks.push(current.trim());
        current = s;
      } else {
        current = (current + " " + s).trim();
      }
    }
    if (current) chunks.push(current.trim());

    const results = await Promise.all(
      chunks.map((c) => fetchMyMemoryChunk(c, controller.signal))
    );

    if (results.some((r) => !r)) return null;
    return results.join(" ");
  } catch (err) {
    console.warn("[TranslateRoute] MyMemory fallback failed:", err);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function GET(request: NextRequest | Request) {
  const searchParams =
    "nextUrl" in request
      ? request.nextUrl.searchParams
      : new URL(request.url).searchParams;

  const rawText = searchParams.get("text")?.trim() || "";

  if (!rawText) {
    return NextResponse.json({ error: "Thiếu câu cần dịch." }, { status: 400 });
  }

  if (rawText.length > 1_000) {
    return NextResponse.json(
      { error: "Câu cần dịch không được vượt quá 1.000 ký tự." },
      { status: 400 }
    );
  }

  const normalizedKey = normalizeSentenceKey(rawText);

  // 1. In-Memory Sentence Cache (24-Hour TTL) -> 0ms, 0 tokens
  const cached = getFromCache(normalizedKey);
  if (cached) {
    return NextResponse.json({ translation: cached });
  }

  // 2. Primary Engine: High-Accuracy Contextual Translation via Groq (Qwen 3.8 27B)
  const groqTranslation = await translateWithGroq(normalizedKey);
  if (groqTranslation) {
    setToCache(normalizedKey, groqTranslation);
    return NextResponse.json({ translation: groqTranslation });
  }

  // 3. High-Quality Secondary Fallback: Google Translate (Fast, handles up to 2,000 chars)
  const googleTranslation = await translateWithGoogle(normalizedKey);
  if (googleTranslation) {
    setToCache(normalizedKey, googleTranslation);
    return NextResponse.json({ translation: googleTranslation });
  }

  // 4. Tertiary Fallback: MyMemory API (with chunking support for long texts)
  const myMemoryTranslation = await translateWithMyMemory(normalizedKey);
  if (myMemoryTranslation) {
    setToCache(normalizedKey, myMemoryTranslation);
    return NextResponse.json({ translation: myMemoryTranslation });
  }

  // 5. Fail-safe: Zero AI leakage
  return NextResponse.json(
    { error: "Không thể dịch câu này ngay bây giờ." },
    { status: 502 }
  );
}
