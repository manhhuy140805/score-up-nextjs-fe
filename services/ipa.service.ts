import { api } from "@/lib/api-client";

export interface IpaLookupResult {
  word: string;
  ipa: string | null;
}

export type IpaBatchResult = Record<string, string | null>;

/**
 * 7-Day Cache Time-To-Live (604,800,000 milliseconds)
 */
export const IPA_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const IPA_STORAGE_PREFIX = "scoreup_ipa_v2_";

interface IpaCacheRecord {
  ipa: string | null;
  expiresAt: number;
}

/**
 * Tier 1: Client In-Memory Runtime Cache for 0ms ultrafast lookups
 */
const inMemoryIpaCache = new Map<string, IpaCacheRecord>();

/**
 * Intelligent clean word extractor for any raw vocabulary string
 */
export function cleanWordForLookup(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  let str = raw.trim();

  // 1. Strip choice prefix e.g. "A. postpone", "(B) delay", "1. postpone", "Câu 1: postpone"
  str = str.replace(/^(?:[A-D][\.\)]|\([A-D]\))\s*/i, "");
  str = str.replace(/^(?:(?:\d+[\.\)]|(?:câu|question)\s*\d+[:\.]?))\s*/i, "");

  // 2. Strip Vietnamese notes e.g. "postpone - trì hoãn", "postpone: trì hoãn", "postpone ➔ hoãn"
  str = str.replace(/[\-–—:➔=>].*$/, "");

  // 3. Strip part-of-speech annotations e.g. "(v)", "(noun)", "(adj)", "/n/", "[v]"
  str = str.replace(/\s*[\(\[\/][a-z\s,\.\/]+[\)\]\/]\s*$/i, "");

  // 4. Strip multiple choices separated by comma or slash e.g. "applicant/candidate" -> "applicant"
  if (str.includes("/")) {
    str = str.split("/")[0].trim();
  }
  if (str.includes(",")) {
    str = str.split(",")[0].trim();
  }

  // 5. Clean punctuation & lowercase
  str = str.toLowerCase().trim();
  str = str.replace(/^[^a-z0-9]+/i, "").replace(/[^a-z0-9\-]+$/i, "");

  return str;
}

/**
 * Clean & standardize raw phonetic IPA string while preserving syllable break dots
 */
export function normalizeIpaSymbols(rawIpa: string): string {
  if (!rawIpa) return "";
  let s = rawIpa.trim();

  // Strip outer slashes, brackets, whitespace
  s = s.replace(/^[\/\[\s]+|[\/\]\s]+$/g, "");

  // Convert non-standard / dialect symbols to standard learner IPA
  s = s.replace(/ɹ/g, "r");
  s = s.replace(/ɛə/g, "eə");
  s = s.replace(/eɪə/g, "eɪ.ə");
  s = s.replace(/eəri/g, "eə.ri");
  s = s.replace(/ɫ/g, "l");

  // Fix misplaced stress mark after initial consonants e.g. v'ɛ or vˈe -> ˈve
  s = s.replace(/^([bcdfghjklmnpqrstvwxyz]+)['ˈ]/i, "ˈ$1");
  s = s.replace(/([aeiouəɪʊeəaɪɔɪaʊəʊ])([bcdfghjklmnpqrstvwxyz]+)['ˈ]/gi, "$1.ˈ$2");
  s = s.replace(/'/g, "ˈ");

  // Fix unstressed endings that should use schwa /ə/
  s = s.replace(/iʌnt$/g, "i.ənt");
  s = s.replace(/ʌnt$/g, "ənt");
  s = s.replace(/ʌn$/g, "ən");
  s = s.replace(/ʌs$/g, "əs");
  s = s.replace(/ʌl$/g, "əl");
  s = s.replace(/ʌm$/g, "əm");

  // Clean up formatting of syllable dots and stress marks
  s = s.replace(/\.+/g, ".");
  s = s.replace(/^\.|\.$/g, "");
  s = s.replace(/\.ˈ/g, ".ˈ");
  s = s.replace(/ˈ\./g, "ˈ");
  s = s.replace(/ˈ+/g, "ˈ").trim();

  return s;
}

/**
 * Retrieves a non-expired IPA entry from LocalStorage (Tier 2 Cache)
 */
function getFromLocalStorage(cleanKey: string): { ipa: string | null; expiresAt: number } | null {
  if (typeof window === "undefined" && typeof (globalThis as any).localStorage === "undefined") {
    return null;
  }

  try {
    const storageKey = IPA_STORAGE_PREFIX + cleanKey;
    const raw = (globalThis as any).localStorage.getItem(storageKey);
    if (!raw) return null;

    const record: IpaCacheRecord = JSON.parse(raw);
    if (!record || typeof record.expiresAt !== "number") {
      (globalThis as any).localStorage.removeItem(storageKey);
      return null;
    }

    if (Date.now() > record.expiresAt) {
      (globalThis as any).localStorage.removeItem(storageKey);
      return null;
    }

    return record;
  } catch {
    return null;
  }
}

/**
 * Saves an IPA entry into LocalStorage (Tier 2 Cache)
 */
function saveToLocalStorage(cleanKey: string, ipa: string | null, ttlMs: number): void {
  if (typeof window === "undefined" && typeof (globalThis as any).localStorage === "undefined") {
    return;
  }

  try {
    const storageKey = IPA_STORAGE_PREFIX + cleanKey;
    const record: IpaCacheRecord = {
      ipa,
      expiresAt: Date.now() + ttlMs,
    };
    (globalThis as any).localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {}
}

/**
 * Clears both Tier 1 (Memory) and Tier 2 (LocalStorage) IPA caches
 */
export function clearIpaCache(): void {
  inMemoryIpaCache.clear();

  if (typeof window !== "undefined" || typeof (globalThis as any).localStorage !== "undefined") {
    try {
      const storage = (globalThis as any).localStorage;
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(IPA_STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => storage.removeItem(k));
    } catch {}
  }
}

/**
 * Helper to inspect Tier 1 memory cache size
 */
export function getIpaMemoryCacheSize(): number {
  return inMemoryIpaCache.size;
}

/**
 * Tra cứu ký tự phiên âm quốc tế IPA cho 1 từ vựng tiếng Anh
 */
export async function getIpaForWord(rawWord: string): Promise<string | null> {
  const clean = cleanWordForLookup(rawWord);
  if (!clean) return null;

  // 1. Check Tier 1: In-Memory Cache (0ms)
  const memoryHit = inMemoryIpaCache.get(clean);
  if (memoryHit) {
    if (Date.now() <= memoryHit.expiresAt) {
      return memoryHit.ipa;
    }
    inMemoryIpaCache.delete(clean);
  }

  // 2. Check Tier 2: LocalStorage Cache
  const storageHit = getFromLocalStorage(clean);
  if (storageHit) {
    inMemoryIpaCache.set(clean, storageHit);
    return storageHit.ipa;
  }

  // 3. Cache Miss: Query Backend API
  try {
    const response = await api.get<IpaLookupResult>("/tools/ipa", {
      params: { word: clean },
    });

    const normalized = response?.ipa ? normalizeIpaSymbols(response.ipa) : null;

    inMemoryIpaCache.set(clean, {
      ipa: normalized,
      expiresAt: Date.now() + IPA_CACHE_TTL_MS,
    });
    saveToLocalStorage(clean, normalized, IPA_CACHE_TTL_MS);

    return normalized;
  } catch {
    return null;
  }
}

/**
 * Đồng bộ và tra cứu phiên âm IPA hàng loạt cho danh sách từ vựng (tự động chunk 100 từ/request)
 */
export async function getIpaBatch(rawWords: string[]): Promise<Record<string, string | null>> {
  if (!rawWords || rawWords.length === 0) return {};

  const resultMap: Record<string, string | null> = {};
  const uncachedWords: string[] = [];
  const wordKeyMap = new Map<string, string>(); // clean -> original

  for (const raw of rawWords) {
    const clean = cleanWordForLookup(raw);
    if (!clean) continue;
    wordKeyMap.set(clean, raw);

    // Check Memory
    const memoryHit = inMemoryIpaCache.get(clean);
    if (memoryHit && Date.now() <= memoryHit.expiresAt) {
      resultMap[clean] = memoryHit.ipa;
      continue;
    }

    // Check LocalStorage
    const storageHit = getFromLocalStorage(clean);
    if (storageHit) {
      inMemoryIpaCache.set(clean, storageHit);
      resultMap[clean] = storageHit.ipa;
      continue;
    }

    if (!uncachedWords.includes(clean)) {
      uncachedWords.push(clean);
    }
  }

  if (uncachedWords.length === 0) {
    return resultMap;
  }

  // Chunk uncached words into slices of maximum 100 words (matching Backend ArrayMaxSize(100))
  const CHUNK_SIZE = 100;
  for (let i = 0; i < uncachedWords.length; i += CHUNK_SIZE) {
    const chunk = uncachedWords.slice(i, i + CHUNK_SIZE);
    try {
      const response = await api.post<IpaBatchResult>("/tools/ipa/batch", {
        words: chunk,
      });

      if (response && typeof response === "object") {
        for (const [w, rawIpa] of Object.entries(response)) {
          const clean = cleanWordForLookup(w);
          const normalized = rawIpa ? normalizeIpaSymbols(rawIpa) : null;
          resultMap[clean] = normalized;

          inMemoryIpaCache.set(clean, {
            ipa: normalized,
            expiresAt: Date.now() + IPA_CACHE_TTL_MS,
          });
          saveToLocalStorage(clean, normalized, IPA_CACHE_TTL_MS);
        }
      }

      // Negative-cache any words in chunk that backend omitted from response
      for (const w of chunk) {
        if (!(w in resultMap)) {
          resultMap[w] = null;
          inMemoryIpaCache.set(w, {
            ipa: null,
            expiresAt: Date.now() + IPA_CACHE_TTL_MS,
          });
          saveToLocalStorage(w, null, IPA_CACHE_TTL_MS);
        }
      }
    } catch {
      for (const w of chunk) {
        if (!(w in resultMap)) {
          resultMap[w] = null;
        }
      }
    }
  }

  return resultMap;
}

export const fetchWordIPA = getIpaForWord;

export interface IpaEnrichableItem {
  word?: string;
  targetWord?: string;
  ipa?: string | null;
}

/**
 * Bổ sung phiên âm IPA hàng loạt cho danh sách từ vựng/câu hỏi còn thiếu IPA (skip câu > 3 từ, fail-safe).
 */
export async function enrichVocabulariesWithIpa<T extends IpaEnrichableItem>(
  items: T[]
): Promise<T[]> {
  if (!Array.isArray(items) || items.length === 0) return items;

  const missingWords: string[] = [];
  const seenClean = new Set<string>();

  for (const item of items) {
    if (typeof item?.ipa === "string" && item.ipa.trim().length > 0) continue;
    const rawWord = (item?.word || item?.targetWord || "").trim();
    if (!rawWord) continue;

    const clean = cleanWordForLookup(rawWord);
    if (!clean) continue;
    if (clean.split(/\s+/).length > 3) continue;

    if (!seenClean.has(clean)) {
      seenClean.add(clean);
      missingWords.push(clean);
    }
  }

  if (missingWords.length === 0) {
    return items;
  }

  try {
    const ipaMap = await getIpaBatch(missingWords);
    let hasChanges = false;

    const enriched = items.map((item) => {
      if (typeof item?.ipa === "string" && item.ipa.trim().length > 0) return item;
      const rawWord = (item?.word || item?.targetWord || "").trim();
      const clean = cleanWordForLookup(rawWord);
      const foundIpa = clean ? ipaMap[clean] : null;
      if (foundIpa && foundIpa.trim()) {
        hasChanges = true;
        return {
          ...item,
          ipa: foundIpa,
        };
      }
      return item;
    });

    return hasChanges ? enriched : items;
  } catch (err) {
    console.warn("enrichVocabulariesWithIpa failed safely:", err);
    return items;
  }
}

export const ipaService = {
  cleanWordForLookup,
  normalizeIpaSymbols,
  getIpaForWord,
  fetchWordIPA,
  getIpaBatch,
  enrichVocabulariesWithIpa,
  clearIpaCache,
  getIpaMemoryCacheSize,
  _clearMemoryCacheOnly: () => inMemoryIpaCache.clear(),
};
