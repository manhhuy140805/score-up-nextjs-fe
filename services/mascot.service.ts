import { api, AppException } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-tokens";
import { ScoryEmotion } from "@/features/mascot/types";
import {
  MascotStatsResponseDto,
  MascotXpResponseDto,
  AddMascotXpDto,
} from "@/types";

export interface MascotStatsResponse {
  currentStreak: number;
  maxStreak: number;
  lastActiveDate?: string | null;
  companionLevel: number;
  currentXp: number;
  nextLevelXp: number;
  companionMood: ScoryEmotion;
}

export interface MascotXpPayload {
  amount: number;
  action: string;
}

export interface MascotXpResponse {
  currentXp: number;
  nextLevelXp: number;
  companionLevel: number;
  leveledUp: boolean;
  addedXp: number;
}

const LOCAL_MASCOT_STATS_KEY = "scoreup_mascot_stats";
export const MASCOT_UPDATED_EVENT = "scoreup:mascot-updated";
export const MASCOT_STATS_DEFAULT_TTL_MS = 60_000;
const MASCOT_UNAUTHORIZED_COOLDOWN_MS = 30_000;

interface MascotCacheEntry {
  tokenKey: string;
  fetchedAt: number;
  stats: MascotStatsResponse;
}

interface FetchDtoCacheEntry {
  tokenKey: string;
  fetchedAt: number;
  dto: MascotStatsResponseDto;
}

let cachedStatsEntry: MascotCacheEntry | null = null;
let cachedDtoEntry: FetchDtoCacheEntry | null = null;
let inFlightStatsRequest: { tokenKey: string; promise: Promise<MascotStatsResponse> } | null = null;
let inFlightDtoRequest: { tokenKey: string; promise: Promise<MascotStatsResponseDto | null> } | null = null;
let lastUnauthorizedToken: string | null = null;
let lastUnauthorizedAt = 0;

export function clearMascotStatsMemoryCache(): void {
  cachedStatsEntry = null;
  cachedDtoEntry = null;
  inFlightStatsRequest = null;
  inFlightDtoRequest = null;
  lastUnauthorizedToken = null;
  lastUnauthorizedAt = 0;
}

function getCurrentTokenKey(): string {
  if (typeof window === "undefined") return "ssr";
  return getAccessToken() || "";
}

function isTokenInUnauthorizedCooldown(tokenKey: string): boolean {
  if (!tokenKey || !lastUnauthorizedToken) return false;
  return (
    tokenKey === lastUnauthorizedToken &&
    Date.now() - lastUnauthorizedAt < MASCOT_UNAUTHORIZED_COOLDOWN_MS
  );
}

function isUnauthorizedError(err: any): boolean {
  return err?.status === 401 || err?.code === "UNAUTHORIZED" || err?.code === "SESSION_EXPIRED";
}

/**
 * Hợp nhất sự kiện cập nhật XP hoặc MascotStats vào state hiện tại mà không gọi lại API
 */
export function applyMascotUpdateToStats(
  prev: MascotStatsResponse | null,
  updateData: MascotStatsResponse | MascotXpResponse
): MascotStatsResponse {
  if ("companionMood" in updateData) {
    return normalizeMascotStats(updateData);
  }
  const base = prev || getLocalMascotStats() || normalizeMascotStats();
  return normalizeMascotStats({
    ...base,
    companionLevel: updateData.companionLevel || base.companionLevel,
    currentXp: updateData.currentXp,
    nextLevelXp: updateData.nextLevelXp || base.nextLevelXp,
    companionMood: updateData.leveledUp ? "excited" : base.companionMood,
  });
}

/**
 * Chuẩn hóa dữ liệu trạng thái linh vật Scory với giá trị mặc định an toàn
 */
export function normalizeMascotStats(
  raw?: Partial<MascotStatsResponse> | null
): MascotStatsResponse {
  const currentStreak = Math.max(0, Number(raw?.currentStreak ?? 0));
  const maxStreak = Math.max(currentStreak, Number(raw?.maxStreak ?? currentStreak));
  const companionLevel = Math.max(1, Number(raw?.companionLevel ?? 1));
  const currentXp = Math.max(0, Number(raw?.currentXp ?? 0));
  const nextLevelXp = Math.max(1, Number(raw?.nextLevelXp ?? companionLevel * 100));
  const companionMood = (raw?.companionMood as ScoryEmotion) || "happy";
  const lastActiveDate = raw?.lastActiveDate || new Date().toISOString();

  return {
    currentStreak,
    maxStreak,
    lastActiveDate,
    companionLevel,
    currentXp,
    nextLevelXp,
    companionMood,
  };
}

export function getLocalMascotStats(): MascotStatsResponse | null {
  try {
    const storage = typeof window !== "undefined" ? window.localStorage : (typeof localStorage !== "undefined" ? localStorage : null);
    if (!storage) return null;
    const raw = storage.getItem(LOCAL_MASCOT_STATS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeMascotStats(parsed);
  } catch (err) {
    console.warn("Failed to read mascot stats from localStorage:", err);
  }
  return null;
}

export function saveLocalMascotStats(stats: MascotStatsResponse): void {
  try {
    const storage = typeof window !== "undefined" ? window.localStorage : (typeof localStorage !== "undefined" ? localStorage : null);
    if (!storage) return;
    storage.setItem(LOCAL_MASCOT_STATS_KEY, JSON.stringify(stats));
  } catch (err) {
    console.warn("Failed to save mascot stats to localStorage:", err);
  }
}

function broadcastMascotUpdate(data: MascotStatsResponse | MascotXpResponse): void {
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent(MASCOT_UPDATED_EVENT, { detail: data }));
    } catch {}
  }
}

/**
 * Lấy thông tin linh vật và chuỗi streak học tập (GET /api/v1/users/me/mascot-stats)
 */
export async function fetchMascotStats(options?: {
  maxAgeMs?: number;
  forceRefresh?: boolean;
}): Promise<MascotStatsResponseDto | null> {
  const tokenKey = getCurrentTokenKey();
  if (typeof window !== "undefined" && !tokenKey) {
    return null;
  }
  if (isTokenInUnauthorizedCooldown(tokenKey)) {
    return null;
  }

  const maxAgeMs = options?.maxAgeMs ?? 0;
  if (
    !options?.forceRefresh &&
    maxAgeMs > 0 &&
    cachedDtoEntry &&
    cachedDtoEntry.tokenKey === tokenKey &&
    Date.now() - cachedDtoEntry.fetchedAt < maxAgeMs
  ) {
    return cachedDtoEntry.dto;
  }

  if (inFlightDtoRequest && inFlightDtoRequest.tokenKey === tokenKey) {
    return inFlightDtoRequest.promise;
  }

  const requestPromise = (async (): Promise<MascotStatsResponseDto | null> => {
    try {
      const res = await api.get<MascotStatsResponseDto>("/users/me/mascot-stats");
      if (lastUnauthorizedToken === tokenKey) {
        lastUnauthorizedToken = null;
      }
      if (res) {
        cachedDtoEntry = {
          tokenKey,
          fetchedAt: Date.now(),
          dto: res,
        };
      }
      return res;
    } catch (err: any) {
      if (isUnauthorizedError(err)) {
        lastUnauthorizedToken = tokenKey;
        lastUnauthorizedAt = Date.now();
      } else {
        console.warn("Failed to fetch mascot stats:", err);
      }
      return null;
    }
  })();

  inFlightDtoRequest = { tokenKey, promise: requestPromise };
  const cleanupDto = () => {
    if (inFlightDtoRequest?.promise === requestPromise) {
      inFlightDtoRequest = null;
    }
  };
  requestPromise.then(cleanupDto, cleanupDto);
  return requestPromise;
}

/**
 * 1. LẤY TRẠNG THÁI LINH VẬT & CHUỖI NGÀY HỌC (FE-56)
 * Endpoint: GET /api/v1/users/me/mascot-stats
 */
export async function getMascotStats(options?: {
  maxAgeMs?: number;
  forceRefresh?: boolean;
}): Promise<MascotStatsResponse> {
  const defaultStats: MascotStatsResponse = {
    currentStreak: 1,
    maxStreak: 1,
    lastActiveDate: new Date().toISOString(),
    companionLevel: 1,
    currentXp: 50,
    nextLevelXp: 100,
    companionMood: "happy",
  };

  const tokenKey = getCurrentTokenKey();

  // Khách/chưa đăng nhập hoặc vừa gặp 401 với cùng token: không gọi API yêu cầu JWT
  if ((typeof window !== "undefined" && !tokenKey) || isTokenInUnauthorizedCooldown(tokenKey)) {
    const cached = getLocalMascotStats();
    if (cached) return cached;
    saveLocalMascotStats(defaultStats);
    return defaultStats;
  }

  const maxAgeMs = options?.maxAgeMs ?? 0;
  if (
    !options?.forceRefresh &&
    maxAgeMs > 0 &&
    cachedStatsEntry &&
    cachedStatsEntry.tokenKey === tokenKey &&
    Date.now() - cachedStatsEntry.fetchedAt < maxAgeMs
  ) {
    return cachedStatsEntry.stats;
  }

  if (inFlightStatsRequest && inFlightStatsRequest.tokenKey === tokenKey) {
    return inFlightStatsRequest.promise;
  }

  const requestPromise = (async (): Promise<MascotStatsResponse> => {
    try {
      const res = await api.get<any>("/users/me/mascot-stats");
      const data: Partial<MascotStatsResponse> =
        res && typeof res === "object" && "data" in res ? res.data : res;

      if (lastUnauthorizedToken === tokenKey) {
        lastUnauthorizedToken = null;
      }

      if (data && typeof data.companionLevel === "number") {
        const normalized = normalizeMascotStats(data);
        saveLocalMascotStats(normalized);
        cachedStatsEntry = {
          tokenKey,
          fetchedAt: Date.now(),
          stats: normalized,
        };
        return normalized;
      }
    } catch (err: any) {
      if (isUnauthorizedError(err)) {
        lastUnauthorizedToken = tokenKey;
        lastUnauthorizedAt = Date.now();
      } else {
        console.warn("Backend getMascotStats failed, using local/cached stats:", err);
      }
    }

    // Fallback lấy dữ liệu cache từ localStorage nếu offline hoặc API lỗi
    const cached = getLocalMascotStats();
    if (cached) return cached;

    saveLocalMascotStats(defaultStats);
    return defaultStats;
  })();

  inFlightStatsRequest = { tokenKey, promise: requestPromise };
  const cleanupStats = () => {
    if (inFlightStatsRequest?.promise === requestPromise) {
      inFlightStatsRequest = null;
    }
  };
  requestPromise.then(cleanupStats, cleanupStats);
  return requestPromise;
}

/**
 * 2. CỘNG ĐIỂM KINH NGHIỆM CHO LINH VẬT SCORY & TÍNH TOÁN THĂNG CẤP (FE-53 / FE-56)
 * Endpoint: POST /api/v1/users/me/mascot-xp
 */
export async function addMascotXp(
  amountOrPayload: number | AddMascotXpDto,
  actionArg?: string
): Promise<any> {
  let cleanAmount: number;
  let cleanAction: string;

  if (typeof amountOrPayload === "object" && amountOrPayload !== null) {
    cleanAmount = Math.max(0, Math.floor(amountOrPayload.amount || 0));
    cleanAction = amountOrPayload.action?.trim() || "study_activity";
  } else {
    cleanAmount = Math.max(0, Math.floor(amountOrPayload || 0));
    cleanAction = actionArg?.trim() || "study_activity";
  }

  if (cleanAmount <= 0) {
    throw new AppException("Điểm kinh nghiệm XP phải lớn hơn 0", { status: 400 });
  }

  try {
    const res = await api.post<any>("/users/me/mascot-xp", {
      amount: cleanAmount,
      action: cleanAction,
    });

    const data: MascotXpResponse = res && typeof res === "object" && "data" in res ? res.data : res;

    if (data && typeof data.currentXp === "number") {
      // Cập nhật lại cache cục bộ
      const prev = getLocalMascotStats();
      const updated: MascotStatsResponse = {
        currentStreak: prev?.currentStreak ?? 1,
        maxStreak: prev?.maxStreak ?? 1,
        lastActiveDate: new Date().toISOString(),
        companionLevel: data.companionLevel || prev?.companionLevel || 1,
        currentXp: data.currentXp,
        nextLevelXp: data.nextLevelXp || prev?.nextLevelXp || 100,
        companionMood: data.leveledUp ? "excited" : (prev?.companionMood || "happy"),
      };
      saveLocalMascotStats(updated);
      cachedStatsEntry = {
        tokenKey: getCurrentTokenKey(),
        fetchedAt: Date.now(),
        stats: updated,
      };
      cachedDtoEntry = null;
      broadcastMascotUpdate(data);
      if (typeof amountOrPayload === "object" && amountOrPayload !== null) {
        return res;
      }
      return data;
    }
    if (typeof amountOrPayload === "object" && amountOrPayload !== null) {
      return res;
    }
    return data || res;
  } catch (err: any) {
    console.warn("Backend addMascotXp failed:", err);
    if (typeof amountOrPayload === "object" && amountOrPayload !== null) {
      return null;
    }
  }

  // Fallback tính toán XP cục bộ
  const prev = getLocalMascotStats() || {
    currentStreak: 1,
    maxStreak: 1,
    lastActiveDate: new Date().toISOString(),
    companionLevel: 1,
    currentXp: 0,
    nextLevelXp: 100,
    companionMood: "happy",
  };

  let newXp = prev.currentXp + cleanAmount;
  let newLevel = prev.companionLevel;
  let nextXp = prev.nextLevelXp;
  let leveledUp = false;

  while (newXp >= nextXp) {
    newLevel += 1;
    newXp -= nextXp;
    nextXp = newLevel * 100;
    leveledUp = true;
  }

  const result: MascotXpResponse = {
    currentXp: newXp,
    nextLevelXp: nextXp,
    companionLevel: newLevel,
    leveledUp,
    addedXp: cleanAmount,
  };

  const updatedStats: MascotStatsResponse = {
    ...prev,
    companionLevel: newLevel,
    currentXp: newXp,
    nextLevelXp: nextXp,
    companionMood: leveledUp ? "excited" : prev.companionMood,
    lastActiveDate: new Date().toISOString(),
  };

  saveLocalMascotStats(updatedStats);
  cachedStatsEntry = null;
  cachedDtoEntry = null;
  broadcastMascotUpdate(result);
  return result;
}

/**
 * Đăng ký lắng nghe sự kiện cập nhật linh vật trong thời gian thực
 */
export function subscribeMascotUpdates(
  callback: (data: MascotStatsResponse | MascotXpResponse) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = (e: Event) => {
    const customEvent = e as CustomEvent;
    if (customEvent.detail) {
      callback(customEvent.detail);
    }
  };

  window.addEventListener(MASCOT_UPDATED_EVENT, handler);
  return () => window.removeEventListener(MASCOT_UPDATED_EVENT, handler);
}

export const mascotService = {
  getMascotStats,
  fetchMascotStats,
  addMascotXp,
  normalizeMascotStats,
  applyMascotUpdateToStats,
  subscribeMascotUpdates,
  clearMascotStatsMemoryCache,
};
