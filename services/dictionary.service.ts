import { api } from "@/lib/api-client";
import {
  BackendDictionaryEntry,
  DictionaryEntry,
  DictionaryAudioSources,
  DictionarySense,
  DictionaryPosCode,
} from "@/lib/dictionary/types";

/**
 * 24-Hour Cache Time-To-Live (86,400,000 milliseconds)
 */
export const DICT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const STORAGE_PREFIX = "scoreup_dict_v1_";

interface CacheRecord {
  entry: DictionaryEntry;
  expiresAt: number;
}

/**
 * Tier 1: Client In-Memory Runtime Cache for 0ms ultra-fast lookups
 */
const inMemoryCache = new Map<string, CacheRecord>();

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
    audio: entry.audio ? { ...entry.audio } : undefined,
    senses: entry.senses.map((s) => ({
      pos: s.pos,
      posCode: s.posCode,
      meanings: [...s.meanings],
      examples: s.examples ? [...s.examples] : undefined,
      synonyms: s.synonyms ? [...s.synonyms] : undefined,
    })),
    contextMeaning: entry.contextMeaning,
    source: entry.source,
  };
}

/**
 * Adapts Backend DTO schema to Frontend DictionaryEntry structure
 */
export function adaptBackendEntry(backendData: BackendDictionaryEntry): DictionaryEntry {
  const senses: DictionarySense[] = (backendData.senses || []).map((s) => {
    const meanings: string[] = [];
    if (s.definitionVi && s.definitionVi.trim()) {
      meanings.push(s.definitionVi.trim());
    } else if (s.definitionEn && s.definitionEn.trim()) {
      meanings.push(s.definitionEn.trim());
    }

    return {
      pos: s.pos || "Từ loại",
      posCode: (s.posCode as DictionaryPosCode) || undefined,
      meanings: meanings.length > 0 ? meanings : ["Chưa có định nghĩa tiếng Việt."],
      examples: s.examples && s.examples.length > 0 ? [...s.examples] : undefined,
      synonyms: s.synonyms && s.synonyms.length > 0 ? [...s.synonyms] : undefined,
    };
  });

  return {
    word: backendData.word,
    ipa: backendData.ipa,
    audio: backendData.audio ? { ...backendData.audio } : undefined,
    senses,
    source: "backend",
  };
}

/**
 * Retrieves a non-expired entry from LocalStorage (Tier 2 Cache)
 */
function getFromLocalStorage(cleanKey: string): DictionaryEntry | null {
  if (typeof window === "undefined" && typeof (globalThis as any).localStorage === "undefined") {
    return null;
  }

  try {
    const storageKey = STORAGE_PREFIX + cleanKey;
    const raw = (globalThis as any).localStorage.getItem(storageKey);
    if (!raw) return null;

    const record: CacheRecord = JSON.parse(raw);
    if (!record || typeof record.expiresAt !== "number") {
      (globalThis as any).localStorage.removeItem(storageKey);
      return null;
    }

    if (Date.now() > record.expiresAt) {
      (globalThis as any).localStorage.removeItem(storageKey);
      return null;
    }

    return record.entry;
  } catch {
    return null;
  }
}

/**
 * Saves an entry into LocalStorage (Tier 2 Cache)
 */
function saveToLocalStorage(cleanKey: string, entry: DictionaryEntry, ttlMs: number): void {
  if (typeof window === "undefined" && typeof (globalThis as any).localStorage === "undefined") {
    return;
  }

  try {
    const storageKey = STORAGE_PREFIX + cleanKey;
    const record: CacheRecord = {
      entry,
      expiresAt: Date.now() + ttlMs,
    };
    (globalThis as any).localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {}
}

/**
 * Clears both Tier 1 (Memory) and Tier 2 (LocalStorage) dictionary caches
 */
export function clearDictionaryCache(): void {
  inMemoryCache.clear();

  if (typeof window !== "undefined" || typeof (globalThis as any).localStorage !== "undefined") {
    try {
      const storage = (globalThis as any).localStorage;
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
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
export function getDictionaryMemoryCacheSize(): number {
  return inMemoryCache.size;
}

/**
 * Looks up a word from Backend API with 2-Tier Caching (Memory + LocalStorage)
 */
export async function lookupDictionary(rawWord: string): Promise<DictionaryEntry | null> {
  const cleanWord = cleanLookupWord(rawWord);
  if (!cleanWord) return null;

  // 1. Check Tier 1: In-Memory Cache (0ms)
  const memoryHit = inMemoryCache.get(cleanWord);
  if (memoryHit) {
    if (Date.now() <= memoryHit.expiresAt) {
      return cloneEntry(memoryHit.entry);
    }
    inMemoryCache.delete(cleanWord);
  }

  // 2. Check Tier 2: LocalStorage Cache
  const storageHit = getFromLocalStorage(cleanWord);
  if (storageHit) {
    // Re-hydrate Tier 1 memory cache for even faster subsequent lookups
    inMemoryCache.set(cleanWord, {
      entry: storageHit,
      expiresAt: Date.now() + DICT_CACHE_TTL_MS,
    });
    return cloneEntry(storageHit);
  }

  // 3. Cache Miss: Query Backend API
  try {
    const response = await api.get<BackendDictionaryEntry>("/tools/dictionary/lookup", {
      params: { word: cleanWord },
    });

    if (!response || !response.word) {
      return null;
    }

    const adaptedEntry = adaptBackendEntry(response);

    // Save to Tier 1 In-Memory Cache
    inMemoryCache.set(cleanWord, {
      entry: adaptedEntry,
      expiresAt: Date.now() + DICT_CACHE_TTL_MS,
    });

    // Save to Tier 2 LocalStorage Cache
    saveToLocalStorage(cleanWord, adaptedEntry, DICT_CACHE_TTL_MS);

    return cloneEntry(adaptedEntry);
  } catch {
    return null;
  }
}

/**
 * Intelligent Audio Playback Utility:
 * Plays native US/UK audio from Backend URL, smoothly falling back to Web SpeechSynthesis
 */
export async function playDictionaryAudio(
  word: string,
  audioSources?: DictionaryAudioSources
): Promise<void> {
  const textToSpeak = word.trim();
  if (!textToSpeak) return;

  let audioUrl = audioSources?.us || audioSources?.uk;

  // If no explicit audio sources were passed, check cache or retrieve via lookupDictionary
  if (!audioUrl) {
    const clean = cleanLookupWord(textToSpeak);
    if (clean && !clean.includes(" ")) {
      const cachedAudio = inMemoryCache.get(clean)?.entry?.audio;
      if (cachedAudio?.us || cachedAudio?.uk) {
        audioUrl = cachedAudio.us || cachedAudio.uk;
      } else {
        const entry = await lookupDictionary(clean);
        if (entry?.audio?.us || entry?.audio?.uk) {
          audioUrl = entry.audio.us || entry.audio.uk;
        }
      }
    }
  }

  // 1. Prefer native backend audio file URL
  if (audioUrl) {
    try {
      if (typeof window !== "undefined" || typeof (globalThis as any).Audio !== "undefined") {
        const AudioConstructor =
          typeof window !== "undefined" && window.Audio
            ? window.Audio
            : (globalThis as any).Audio;

        if (AudioConstructor) {
          const audio = new AudioConstructor(audioUrl);
          await audio.play();
          return;
        }
      }
    } catch {
      // Audio playback failed (e.g. autoplay restriction, 404 URL) -> Fallback below
    }
  }

  // 2. Graceful Fallback: Web SpeechSynthesis
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    } catch {}
  }
}

export const dictionaryService = {
  cleanLookupWord,
  lookupDictionary,
  playDictionaryAudio,
  clearDictionaryCache,
  getDictionaryMemoryCacheSize,
  _clearMemoryCacheOnly: () => inMemoryCache.clear(),
};
