import { api } from "@/lib/api-client";

export const DEFAULT_TTS_VOICE = "autumn";
export const TTS_VOICE_STORAGE_KEY = "scoreup_tts_voice";
export const TTS_MAX_TEXT_LENGTH = 5000;
export const TTS_REQUEST_TIMEOUT_MS = 28000;
export const TTS_CACHE_MAX_ENTRIES = 30;

export interface TtsVoiceOption {
  id: string;
  label: string;
}

export const DEFAULT_TTS_VOICES: TtsVoiceOption[] = [
  { id: "autumn", label: "Autumn (Nữ - Mặc định)" },
  { id: "diana", label: "Diana (Nữ)" },
  { id: "hannah", label: "Hannah (Nữ)" },
  { id: "austin", label: "Austin (Nam)" },
  { id: "daniel", label: "Daniel (Nam)" },
  { id: "troy", label: "Troy (Nam)" },
];

export interface TtsVoicesCatalog {
  voices: TtsVoiceOption[];
  defaultVoice: string;
}

interface InFlightTtsEntry {
  promise: Promise<Blob>;
  controller: AbortController | null;
  subscribers: number;
}

const ttsBlobCache = new Map<string, Blob>();
const sessionTtsCaches = new Map<string, Map<string, Blob>>();
const inFlightTtsRequests = new Map<string, InFlightTtsEntry>();
let cachedVoicesCatalog: TtsVoicesCatalog | null = null;

export function normalizeTtsText(text: string): string {
  return String(text || "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, TTS_MAX_TEXT_LENGTH);
}

export function buildTtsCacheKey(text: string, voice: string = DEFAULT_TTS_VOICE): string {
  const cleanVoice = (voice || DEFAULT_TTS_VOICE).trim().toLowerCase();
  return `${cleanVoice}:${normalizeTtsText(text)}`;
}

export function getTtsCacheSize(): number {
  return ttsBlobCache.size;
}

export function getTtsSessionCacheSize(sessionScope: string): number {
  return sessionTtsCaches.get(sessionScope)?.size ?? 0;
}

export function hasTtsSessionBlob(
  text: string,
  voice: string = DEFAULT_TTS_VOICE,
  sessionScope?: string
): boolean {
  const cleanText = normalizeTtsText(text);
  if (!cleanText) return false;
  const cacheKey = buildTtsCacheKey(cleanText, voice);
  if (sessionScope && sessionTtsCaches.get(sessionScope)?.has(cacheKey)) {
    return true;
  }
  return ttsBlobCache.has(cacheKey);
}

export function clearTtsCache(): void {
  ttsBlobCache.clear();
}

export function clearTtsSessionCache(sessionScope: string): number {
  const map = sessionTtsCaches.get(sessionScope);
  if (!map) return 0;
  const clearedCount = map.size;
  map.clear();
  sessionTtsCaches.delete(sessionScope);

  // Hủy in-flight entries riêng của sessionScope này nếu còn subscriber cũ
  const prefix = `${sessionScope}:`;
  for (const [key, entry] of inFlightTtsRequests.entries()) {
    if (key.startsWith(prefix)) {
      try {
        entry.controller?.abort();
      } catch {}
      inFlightTtsRequests.delete(key);
    }
  }

  return clearedCount;
}

export function clearTtsVoicesCache(): void {
  cachedVoicesCatalog = null;
}

function getCachedTtsBlob(key: string, sessionScope?: string): Blob | null {
  if (sessionScope) {
    const sessionHit = sessionTtsCaches.get(sessionScope)?.get(key);
    if (sessionHit) return sessionHit;
  }

  const hit = ttsBlobCache.get(key);
  if (!hit) return null;
  // Refresh LRU order
  ttsBlobCache.delete(key);
  ttsBlobCache.set(key, hit);
  return hit;
}

function setCachedTtsBlob(key: string, blob: Blob, sessionScope?: string): void {
  if (sessionScope) {
    let sessionMap = sessionTtsCaches.get(sessionScope);
    if (!sessionMap) {
      sessionMap = new Map<string, Blob>();
      sessionTtsCaches.set(sessionScope, sessionMap);
    }
    sessionMap.set(key, blob);
    return;
  }

  if (ttsBlobCache.has(key)) {
    ttsBlobCache.delete(key);
  } else if (ttsBlobCache.size >= TTS_CACHE_MAX_ENTRIES) {
    const oldestKey = ttsBlobCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsBlobCache.delete(oldestKey);
    }
  }
  ttsBlobCache.set(key, blob);
}

function findMatchingVoiceId(
  candidate: string | null | undefined,
  allowedVoices: TtsVoiceOption[]
): string | null {
  const clean = (candidate || "").trim().toLowerCase();
  if (!clean) return null;
  const matched = allowedVoices.find((v) => v.id.toLowerCase() === clean);
  return matched ? matched.id : null;
}

export function saveTtsVoice(voice: string): void {
  const clean = (voice || "").trim();
  if (!clean || typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(TTS_VOICE_STORAGE_KEY, clean);
  } catch {}
}

/**
 * Chuẩn hóa giọng đã lưu với catalog hiện hành; tự động đưa giọng cũ (vd. "nadine") về defaultVoice ("autumn").
 */
export function syncSavedTtsVoiceWithCatalog(
  catalog?: Pick<TtsVoicesCatalog, "voices" | "defaultVoice"> | null
): string {
  const activeCatalog = catalog || cachedVoicesCatalog;
  const voices =
    activeCatalog?.voices && activeCatalog.voices.length > 0
      ? activeCatalog.voices
      : DEFAULT_TTS_VOICES;
  const fallbackDefault =
    findMatchingVoiceId(activeCatalog?.defaultVoice, voices) ||
    findMatchingVoiceId(DEFAULT_TTS_VOICE, voices) ||
    voices[0]?.id ||
    DEFAULT_TTS_VOICE;

  if (typeof window === "undefined") return fallbackDefault;

  try {
    const rawSaved = window.localStorage?.getItem(TTS_VOICE_STORAGE_KEY)?.trim();
    if (!rawSaved) return fallbackDefault;

    const matched = findMatchingVoiceId(rawSaved, voices);
    if (matched) {
      if (matched !== rawSaved) {
        saveTtsVoice(matched);
      }
      return matched;
    }

    // Giọng cũ không còn nằm trong catalog -> cập nhật lại localStorage về mặc định mới
    saveTtsVoice(fallbackDefault);
    return fallbackDefault;
  } catch {
    return fallbackDefault;
  }
}

export function getSavedTtsVoice(): string {
  return syncSavedTtsVoiceWithCatalog();
}

function formatVoiceLabel(id: string, defaultVoice: string): string {
  const cleanId = id.trim();
  const known = DEFAULT_TTS_VOICES.find((v) => v.id === cleanId);
  if (known) return known.label;
  const capitalized = cleanId.charAt(0).toUpperCase() + cleanId.slice(1);
  return cleanId === defaultVoice ? `${capitalized} (Mặc định)` : capitalized;
}

export async function fetchTtsVoices(): Promise<TtsVoicesCatalog> {
  if (cachedVoicesCatalog) {
    return cachedVoicesCatalog;
  }

  try {
    const res = await api.get<Record<string, unknown>>("/tools/tts/voices");
    const raw =
      res && typeof res === "object" && "data" in res && res.data && typeof res.data === "object"
        ? (res.data as Record<string, unknown>)
        : res;

    const defaultVoice =
      typeof raw?.defaultVoice === "string" && raw.defaultVoice.trim()
        ? raw.defaultVoice.trim()
        : DEFAULT_TTS_VOICE;

    const rawVoices = Array.isArray(raw?.voices) ? raw.voices : null;
    if (rawVoices && rawVoices.length > 0) {
      const normalized: TtsVoiceOption[] = rawVoices
        .map((entry) => {
          if (typeof entry === "string" && entry.trim()) {
            const id = entry.trim();
            return { id, label: formatVoiceLabel(id, defaultVoice) };
          }
          if (entry && typeof entry === "object") {
            const obj = entry as Record<string, unknown>;
            const id = String(obj.id || obj.voice || obj.name || "").trim();
            if (!id) return null;
            const label =
              typeof obj.label === "string" && obj.label.trim()
                ? obj.label.trim()
                : formatVoiceLabel(id, defaultVoice);
            return { id, label };
          }
          return null;
        })
        .filter((v): v is TtsVoiceOption => v !== null);

      if (normalized.length > 0) {
        cachedVoicesCatalog = { voices: normalized, defaultVoice };
        return cachedVoicesCatalog;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch TTS voices catalog, using default voices:", err);
  }

  return {
    voices: DEFAULT_TTS_VOICES,
    defaultVoice: DEFAULT_TTS_VOICE,
  };
}

export interface SynthesizeSpeechResult {
  blob: Blob;
  cached: boolean;
  voice: string;
}

function extractAudioMime(rawMime?: unknown): string | null {
  if (typeof rawMime !== "string") return null;
  const clean = rawMime.split(";")[0].trim().toLowerCase();
  if (!clean) return null;
  if (clean.includes("application/json") || clean.startsWith("text/")) return null;
  return clean;
}

export function toAudioBlob(payload: unknown, headerContentType?: unknown): Blob | null {
  if (!payload) return null;

  const fallbackMime = extractAudioMime(headerContentType) || "audio/wav";

  if (payload instanceof ArrayBuffer) {
    if (payload.byteLength === 0) return null;
    if (typeof Blob !== "undefined") {
      return new Blob([payload], { type: fallbackMime });
    }
    return null;
  }

  if (typeof Blob !== "undefined" && payload instanceof Blob) {
    const mime = (payload.type || "").toLowerCase();
    if (payload.size === 0 || mime.includes("application/json") || mime.startsWith("text/")) {
      return null;
    }
    if (mime) {
      return payload;
    }
    return payload.slice(0, payload.size, fallbackMime);
  }

  if (
    typeof payload === "object" &&
    "size" in payload &&
    typeof (payload as { size?: unknown }).size === "number"
  ) {
    const obj = payload as { size: number; type?: string };
    const type = String(obj.type || "").toLowerCase();
    if (obj.size <= 0 || type.includes("application/json") || type.startsWith("text/")) {
      return null;
    }
    if (!type) {
      return { ...obj, type: fallbackMime } as unknown as Blob;
    }
    return payload as Blob;
  }

  return null;
}

function createAbortError(): Error {
  const err = new Error("Aborted");
  err.name = "AbortError";
  return err;
}

function awaitWithSubscriberSignal(
  entryKey: string,
  entry: InFlightTtsEntry,
  signal?: AbortSignal
): Promise<Blob> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  entry.subscribers += 1;

  return new Promise<Blob>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      if (signal && onAbort) {
        signal.removeEventListener("abort", onAbort);
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      entry.subscribers = Math.max(0, entry.subscribers - 1);
      if (entry.subscribers === 0) {
        try {
          entry.controller?.abort();
        } catch {}
        if (inFlightTtsRequests.get(entryKey) === entry) {
          inFlightTtsRequests.delete(entryKey);
        }
      }
      reject(createAbortError());
    };

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }

    entry.promise.then(
      (blob) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(blob);
      },
      (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      }
    );
  });
}

/**
 * Gọi Backend POST /api/v1/tools/tts (raw binary audio/wav, dedupe in-flight & cache theo phiên hoặc LRU 30 mục).
 */
export async function synthesizeSpeechBlob(
  text: string,
  options?: { voice?: string; signal?: AbortSignal; sessionScope?: string }
): Promise<SynthesizeSpeechResult> {
  const cleanText = normalizeTtsText(text);
  if (!cleanText) {
    throw new Error("TTS text must not be empty");
  }

  if (options?.signal?.aborted) {
    throw createAbortError();
  }

  const voice = (options?.voice || getSavedTtsVoice() || DEFAULT_TTS_VOICE).trim();
  const cacheKey = buildTtsCacheKey(cleanText, voice);
  const sessionScope = options?.sessionScope?.trim() || undefined;

  const cachedBlob = getCachedTtsBlob(cacheKey, sessionScope);
  if (cachedBlob) {
    return { blob: cachedBlob, cached: true, voice };
  }

  const inFlightKey = `${sessionScope || "global"}:${cacheKey}`;
  const existing = inFlightTtsRequests.get(inFlightKey);
  if (existing) {
    const blob = await awaitWithSubscriberSignal(inFlightKey, existing, options?.signal);
    return { blob, cached: false, voice };
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;

  const requestPromise = (async (): Promise<Blob> => {
    const response = await api.post<Blob | ArrayBuffer | { data?: unknown; headers?: Record<string, string> }>(
      "/tools/tts",
      {
        text: cleanText,
        voice,
        format: "wav",
      },
      {
        responseType: "blob",
        timeout: TTS_REQUEST_TIMEOUT_MS,
        signal: controller?.signal,
        headers: {
          Accept: "audio/wav, audio/mpeg, audio/mp3, application/octet-stream, */*",
        },
      }
    );

    const hasWrappedHeaders =
      response &&
      typeof response === "object" &&
      !(response instanceof ArrayBuffer) &&
      !(typeof Blob !== "undefined" && response instanceof Blob) &&
      "data" in response;

    const rawAudio = hasWrappedHeaders
      ? (response as { data?: unknown }).data
      : response;
    const headerContentType = hasWrappedHeaders
      ? (response as { headers?: Record<string, string> }).headers?.["content-type"]
      : undefined;

    const blob = toAudioBlob(rawAudio, headerContentType);
    if (!blob) {
      throw new Error("Invalid binary audio payload from TTS endpoint");
    }

    setCachedTtsBlob(cacheKey, blob, sessionScope);
    return blob;
  })();

  const entry: InFlightTtsEntry = {
    promise: requestPromise,
    controller,
    subscribers: 0,
  };
  inFlightTtsRequests.set(inFlightKey, entry);

  // Đảm bảo dọn in-flight entry khi request xong mà không tạo unhandledRejection thứ cấp
  const cleanupEntry = () => {
    if (inFlightTtsRequests.get(inFlightKey) === entry) {
      inFlightTtsRequests.delete(inFlightKey);
    }
  };
  requestPromise.then(cleanupEntry, cleanupEntry);

  const blob = await awaitWithSubscriberSignal(inFlightKey, entry, options?.signal);
  return { blob, cached: false, voice };
}

export const ttsService = {
  DEFAULT_TTS_VOICE,
  DEFAULT_TTS_VOICES,
  synthesizeSpeechBlob,
  fetchTtsVoices,
  getSavedTtsVoice,
  saveTtsVoice,
  syncSavedTtsVoiceWithCatalog,
  normalizeTtsText,
  buildTtsCacheKey,
  getTtsCacheSize,
  getTtsSessionCacheSize,
  hasTtsSessionBlob,
  clearTtsCache,
  clearTtsSessionCache,
  clearTtsVoicesCache,
};
