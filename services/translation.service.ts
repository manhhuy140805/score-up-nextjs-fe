// ============================================================
// SCORE UP TOEIC - BILINGUAL TRANSLATION SERVICE (FE-23)
// ============================================================

import { api } from "@/lib/api-client";

export interface TranslateParams {
  text: string;
  from?: string; // 'en' | 'vi' | 'auto', default 'auto'
  to?: string;   // 'vi' | 'en', default 'vi'
}

export interface TranslateResponse {
  originalText: string;
  translatedText: string;
  from: string;
  to: string;
}

export interface TranslationCacheItem {
  translatedText: string;
  expiresAt: number;
}

export const TRANSLATION_CACHE_PREFIX = "scoreup_trans_v1_";
export const TRANSLATION_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const MAX_TRANSLATE_LENGTH = 2000; // Match backend MaxLength(2000)

// Tier 1: In-Memory Runtime Cache
const inMemoryTranslationCache = new Map<string, TranslationCacheItem>();

/**
 * Xây dựng khóa định danh cache dựa trên cặp ngôn ngữ và văn bản chuẩn hóa
 * Giữ nguyên hoa/thường của văn bản để phân biệt từ viết tắt / danh từ riêng (ví dụ: "IT" vs "it", "US" vs "us")
 */
export function buildTranslationCacheKey(
  text: string,
  from: string = "auto",
  to: string = "vi"
): string {
  const cleanFrom = (from || "auto").trim().toLowerCase();
  const cleanTo = (to || "vi").trim().toLowerCase();
  const cleanText = (text || "").trim();
  return `${cleanFrom}_${cleanTo}_${cleanText}`;
}

/**
 * Đọc dữ liệu bản dịch từ LocalStorage nếu chưa hết hạn TTL
 */
function getFromLocalStorage(cacheKey: string): string | null {
  if (typeof window === "undefined" && typeof (globalThis as any).localStorage === "undefined") {
    return null;
  }

  try {
    const storage = (globalThis as any).localStorage;
    const raw = storage.getItem(`${TRANSLATION_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as TranslationCacheItem;
    if (!parsed || typeof parsed !== "object") {
      storage.removeItem(`${TRANSLATION_CACHE_PREFIX}${cacheKey}`);
      return null;
    }

    if (Date.now() > parsed.expiresAt) {
      storage.removeItem(`${TRANSLATION_CACHE_PREFIX}${cacheKey}`);
      return null;
    }

    return parsed.translatedText;
  } catch {
    return null;
  }
}

/**
 * Lưu dữ liệu bản dịch vào LocalStorage kèm thời hạn TTL
 */
function saveToLocalStorage(
  cacheKey: string,
  translatedText: string,
  ttlMs: number = TRANSLATION_CACHE_TTL_MS
): void {
  if (typeof window === "undefined" && typeof (globalThis as any).localStorage === "undefined") {
    return;
  }

  try {
    const storage = (globalThis as any).localStorage;
    const item: TranslationCacheItem = {
      translatedText,
      expiresAt: Date.now() + ttlMs,
    };
    storage.setItem(
      `${TRANSLATION_CACHE_PREFIX}${cacheKey}`,
      JSON.stringify(item)
    );
  } catch {
    // Gracefully ignore quota exceeded or disabled storage
  }
}

/**
 * Dịch thuật văn bản song ngữ Anh - Việt linh hoạt hai chiều
 * - Tiền kiểm: trim, chặn chuỗi rỗng và giới hạn tối đa 2.000 ký tự
 * - 2-Tier Cache: In-Memory (0ms) -> LocalStorage (24h)
 * - Kết nối Backend: POST /api/v1/tools/translate
 * - Graceful Fallback: Trả về văn bản gốc nếu có lỗi mạng
 */
export async function translateText(
  text: string,
  from: string = "auto",
  to: string = "vi"
): Promise<string> {
  const rawClean = (text || "").trim();
  if (!rawClean) {
    return "";
  }

  // Cắt tối đa 2000 ký tự khớp giới hạn @MaxLength(2000) của Backend
  const cleanText =
    rawClean.length > MAX_TRANSLATE_LENGTH
      ? rawClean.slice(0, MAX_TRANSLATE_LENGTH)
      : rawClean;

  const cleanFrom = (from || "auto").trim().toLowerCase();
  const cleanTo = (to || "vi").trim().toLowerCase();
  const cacheKey = buildTranslationCacheKey(cleanText, cleanFrom, cleanTo);

  // 1. Kiểm tra Tier 1: In-Memory Cache
  const memoryHit = inMemoryTranslationCache.get(cacheKey);
  if (memoryHit && Date.now() <= memoryHit.expiresAt) {
    return memoryHit.translatedText;
  }

  // 2. Kiểm tra Tier 2: LocalStorage Cache
  const storageHit = getFromLocalStorage(cacheKey);
  if (storageHit !== null) {
    inMemoryTranslationCache.set(cacheKey, {
      translatedText: storageHit,
      expiresAt: Date.now() + TRANSLATION_CACHE_TTL_MS,
    });
    return storageHit;
  }

  // 3. Gọi Backend API
  try {
    const response = await api.post<TranslateResponse>("/tools/translate", {
      text: cleanText,
      from: cleanFrom,
      to: cleanTo,
    });

    const translated = response?.translatedText ?? cleanText;

    // Lưu vào 2 tầng cache
    inMemoryTranslationCache.set(cacheKey, {
      translatedText: translated,
      expiresAt: Date.now() + TRANSLATION_CACHE_TTL_MS,
    });
    saveToLocalStorage(cacheKey, translated, TRANSLATION_CACHE_TTL_MS);

    return translated;
  } catch (error) {
    console.warn("Translation service API error, using graceful fallback:", error);
    // Graceful fallback: trả về văn bản gốc để không làm đứt đoạn giao diện
    return cleanText;
  }
}

/**
 * Xóa sạch bộ nhớ đệm dịch thuật (cả Memory và LocalStorage)
 */
export function clearTranslationCache(): void {
  inMemoryTranslationCache.clear();

  if (typeof window !== "undefined" || typeof (globalThis as any).localStorage !== "undefined") {
    try {
      const storage = (globalThis as any).localStorage;
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(TRANSLATION_CACHE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      for (const k of keysToRemove) {
        storage.removeItem(k);
      }
    } catch {}
  }
}

export const translationService = {
  translateText,
  buildTranslationCacheKey,
  clearTranslationCache,
  _clearMemoryCacheOnly: () => inMemoryTranslationCache.clear(),
};
