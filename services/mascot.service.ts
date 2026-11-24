import { api, AppException } from "@/lib/api-client";
import { ScoryEmotion } from "@/features/mascot/types";

export interface MascotStatsResponse {
  currentStreak: number;
  maxStreak: number;
  lastActiveDate?: string | null;
  companionLevel: number;
  currentXp: number;
  nextLevelXp: number;
  companionMood: ScoryEmotion | string;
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

function saveLocalMascotStats(stats: MascotStatsResponse): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_MASCOT_STATS_KEY, JSON.stringify(stats));
  } catch (err) {
    console.warn("Failed to save mascot stats to localStorage:", err);
  }
}

function getLocalMascotStats(): MascotStatsResponse | null {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOCAL_MASCOT_STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return normalizeMascotStats(parsed);
      }
    }
  } catch (err) {
    console.warn("Failed to read mascot stats from localStorage:", err);
  }
  return null;
}

function broadcastMascotUpdate(data: MascotStatsResponse | MascotXpResponse): void {
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent(MASCOT_UPDATED_EVENT, { detail: data }));
    } catch {}
  }
}

/**
 * 1. LẤY TRẠNG THÁI LINH VẬT & CHUỖI NGÀY HỌC (FE-56)
 * Endpoint: GET /api/v1/users/me/mascot-stats
 */
export async function getMascotStats(): Promise<MascotStatsResponse> {
  try {
    const res = await api.get<any>("/users/me/mascot-stats");
    const rawData = res && typeof res === "object" && "data" in res ? res.data : res;

    if (rawData) {
      const normalized = normalizeMascotStats(rawData);
      saveLocalMascotStats(normalized);
      return normalized;
    }
  } catch (err) {
    console.warn("Backend getMascotStats failed, using local cache or default fallback:", err);
  }

  // 1. Fallback cache
  const cached = getLocalMascotStats();
  if (cached) {
    return cached;
  }

  // 2. Default fallback
  const defaultStats: MascotStatsResponse = {
    currentStreak: 1,
    maxStreak: 1,
    lastActiveDate: new Date().toISOString(),
    companionLevel: 1,
    currentXp: 50,
    nextLevelXp: 100,
    companionMood: "happy",
  };
  saveLocalMascotStats(defaultStats);
  return defaultStats;
}

/**
 * 2. CỘNG ĐIỂM KINH NGHIỆM XP CHO LINH VẬT SCORY (FE-56)
 * Endpoint: POST /api/v1/users/me/mascot-xp
 */
export async function addMascotXp(
  amount: number,
  action: string
): Promise<MascotXpResponse> {
  const cleanAmount = Math.max(0, Math.floor(amount || 0));
  const cleanAction = action?.trim() || "study_activity";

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
        companionLevel: data.companionLevel,
        currentXp: data.currentXp,
        nextLevelXp: data.nextLevelXp,
        companionMood: data.leveledUp ? "excited" : (prev?.companionMood || "happy"),
      };
      saveLocalMascotStats(updated);
      broadcastMascotUpdate(data);
      return data;
    }
  } catch (err: any) {
    console.warn("Backend addMascotXp failed, falling back to local XP computation:", err);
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
    newXp -= nextXp;
    newLevel += 1;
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
  addMascotXp,
  normalizeMascotStats,
  subscribeMascotUpdates,
};
