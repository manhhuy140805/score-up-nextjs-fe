import { ToeicTest } from "@/types";
import { DEFAULT_TOEIC_TESTS } from "@/data";

const LOCAL_TESTS_KEY = "toeic_local_tests_v2";

// In-memory runtime cache for ultrafast navigation (0ms)
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}
const memoryDataCache: Record<string, CacheEntry<any>> = {};
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes fresh cache

export function getFromMemoryCache<T>(key: string): T | null {
  const entry = memoryDataCache[key];
  if (!entry) return null;
  if (Date.now() - entry.timestamp < CACHE_TTL_MS) {
    return entry.data;
  }
  return null;
}

export function setToMemoryCache<T>(key: string, data: T): void {
  memoryDataCache[key] = { data, timestamp: Date.now() };
}

export function invalidateMemoryCache(prefix?: string): void {
  if (!prefix) {
    Object.keys(memoryDataCache).forEach((k) => delete memoryDataCache[k]);
  } else {
    Object.keys(memoryDataCache).forEach((k) => {
      if (k.startsWith(prefix)) delete memoryDataCache[k];
    });
  }
}

/**
 * Recursively removes all undefined fields from an object or array before saving to Firestore.
 * Prevents "Function setDoc() called with invalid data. Unsupported field value: undefined" errors.
 */
export function removeUndefinedFields<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj
      .filter((item) => item !== undefined)
      .map((item) => removeUndefinedFields(item)) as unknown as T;
  }
  if (typeof obj === "object" && !(obj instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = removeUndefinedFields(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

/**
 * Lấy danh sách đề thi từ bộ nhớ local (localStorage)
 */
export function getLocalCachedTests(): ToeicTest[] {
  if (typeof window === "undefined") return DEFAULT_TOEIC_TESTS;
  try {
    const cached = localStorage.getItem(LOCAL_TESTS_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Hợp nhất bộ đề mặc định hệ thống với dữ liệu đã lưu trong localStorage để không bao giờ bị mất đề
        const map = new Map<string, ToeicTest>();
        DEFAULT_TOEIC_TESTS.forEach((t) => map.set(t.id, t));
        parsed.forEach((t) => {
          const def = map.get(t.id);
          if (def && (!t.questions || t.questions.length === 0) && def.questions && def.questions.length > 0) {
            map.set(t.id, { ...def, ...t, questions: def.questions });
          } else {
            map.set(t.id, t);
          }
        });
        return Array.from(map.values());
      }
    }
  } catch {}
  return DEFAULT_TOEIC_TESTS;
}

/**
 * Lưu toàn bộ danh sách đề thi vào bộ nhớ local & in-memory
 */
export function saveLocalCachedTests(tests: ToeicTest[]): void {
  setToMemoryCache("all_tests", tests);
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_TESTS_KEY, JSON.stringify(tests));
  } catch {}
}

/**
 * Cập nhật một đề thi vào bộ nhớ local
 */
export function updateSingleLocalTest(updatedTest: ToeicTest): void {
  const current = getLocalCachedTests();
  const idx = current.findIndex((t) => t.id === updatedTest.id);
  if (idx >= 0) {
    current[idx] = { ...current[idx], ...updatedTest };
  } else {
    current.push(updatedTest);
  }
  saveLocalCachedTests(current);
  setToMemoryCache(`test_${updatedTest.id}`, updatedTest);
}

/**
 * Xóa một đề thi khỏi bộ nhớ local
 */
export function deleteSingleLocalTest(testId: string): void {
  const current = getLocalCachedTests();
  const filtered = current.filter((t) => t.id !== testId);
  saveLocalCachedTests(filtered);
  delete memoryDataCache[`test_${testId}`];
}
