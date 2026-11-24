import { UserBookmarks, UserFolder, UserStudyModule } from "@/types";
import { api } from "@/lib/api-client";
import { auth } from "@/lib/local-db";
import { fetchFolderById } from "./folder.service";
import { fetchStudyModuleById } from "./module.service";

const LOCAL_STORAGE_PREFIX = "scoreup_bookmarks_";

function getStorageKey(userId?: string): string {
  return `${LOCAL_STORAGE_PREFIX}${userId || "guest"}`;
}

export function getLocalBookmarks(userId?: string): UserBookmarks {
  if (typeof window === "undefined" && typeof localStorage === "undefined") {
    return { savedFolderIds: [], savedModuleIds: [], updatedAt: new Date().toISOString() };
  }
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        savedFolderIds: Array.isArray(parsed?.savedFolderIds) ? parsed.savedFolderIds : [],
        savedModuleIds: Array.isArray(parsed?.savedModuleIds) ? parsed.savedModuleIds : [],
        updatedAt: parsed?.updatedAt || new Date().toISOString(),
      };
    }
  } catch (err) {
    console.error("Lỗi đọc bookmarks từ localStorage:", err);
  }
  return { savedFolderIds: [], savedModuleIds: [], updatedAt: new Date().toISOString() };
}

export function setLocalBookmarks(bookmarks: UserBookmarks, userId?: string): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(
      getStorageKey(userId),
      JSON.stringify({
        savedFolderIds: bookmarks.savedFolderIds || [],
        savedModuleIds: bookmarks.savedModuleIds || [],
        updatedAt: bookmarks.updatedAt || new Date().toISOString(),
      })
    );
  } catch (err) {
    console.error("Lỗi lưu bookmarks vào localStorage:", err);
  }
}

/**
 * 1. LẤY DANH SÁCH ID ĐÃ BOOKMARK CỦA NGƯỜI DÙNG (FE-45)
 * Endpoint: GET /api/v1/bookmarks
 */
export async function getUserBookmarks(): Promise<UserBookmarks> {
  const currentUid = auth?.currentUser?.uid;
  const localData = getLocalBookmarks(currentUid);

  try {
    const res = await api.get<Record<string, unknown>>("/bookmarks");
    const payload =
      res && typeof res === "object" && "data" in res && !("savedFolderIds" in res)
        ? (res.data as Record<string, unknown>)
        : res;

    if (payload && typeof payload === "object") {
      const rawFolderIds =
        payload.savedFolderIds ??
        (Array.isArray(payload.folders)
          ? payload.folders.map((f: unknown) =>
              typeof f === "string"
                ? f
                : (f as { id?: string; _id?: string })?.id ||
                  (f as { id?: string; _id?: string })?._id
            )
          : payload.folderIds);

      const rawModuleIds =
        payload.savedModuleIds ??
        (Array.isArray(payload.studyModules)
          ? payload.studyModules.map((m: unknown) =>
              typeof m === "string"
                ? m
                : (m as { id?: string; _id?: string })?.id ||
                  (m as { id?: string; _id?: string })?._id
            )
          : payload.studyModuleIds ?? payload.moduleIds);

      const savedFolderIds: string[] = Array.isArray(rawFolderIds)
        ? (rawFolderIds as string[]).filter(Boolean)
        : localData.savedFolderIds;

      const savedModuleIds: string[] = Array.isArray(rawModuleIds)
        ? (rawModuleIds as string[]).filter(Boolean)
        : localData.savedModuleIds;

      const normalized: UserBookmarks = {
        savedFolderIds: Array.from(new Set(savedFolderIds)),
        savedModuleIds: Array.from(new Set(savedModuleIds)),
        updatedAt: (payload.updatedAt as string) || new Date().toISOString(),
      };

      setLocalBookmarks(normalized, currentUid);
      return normalized;
    }
  } catch (err) {
    console.warn("Backend getUserBookmarks failed, reading from local cache:", err);
  }

  return localData;
}

/**
 * 2. TOGGLE LƯU / BỎ LƯU THƯ MỤC (FE-45)
 * Endpoint: POST /api/v1/bookmarks/folders/:folderId/toggle
 */
export async function toggleSaveFolder(folderId: string): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;
  const cleanId = folderId.trim();

  const currentUid = auth?.currentUser?.uid;
  const current = getLocalBookmarks(currentUid);
  const exists = current.savedFolderIds.includes(cleanId);
  const optimisticNext = !exists;

  try {
    const res = await api.post<Record<string, unknown> | boolean>(
      `/bookmarks/folders/${encodeURIComponent(cleanId)}/toggle`
    );
    const payload =
      res && typeof res === "object" && "data" in res && typeof res.data === "object"
        ? (res.data as Record<string, unknown>)
        : res;

    let isSavedResult: boolean = optimisticNext;

    if (typeof payload === "boolean") {
      isSavedResult = payload;
    } else if (payload && typeof payload === "object") {
      if (typeof payload.isBookmarked === "boolean") {
        isSavedResult = payload.isBookmarked;
      } else if (typeof payload.bookmarked === "boolean") {
        isSavedResult = payload.bookmarked;
      } else if (typeof payload.saved === "boolean") {
        isSavedResult = payload.saved;
      } else if (typeof payload.isSaved === "boolean") {
        isSavedResult = payload.isSaved;
      } else if (Array.isArray(payload.savedFolderIds)) {
        isSavedResult = payload.savedFolderIds.includes(cleanId);
      }
    }

    const updatedFolderIds = isSavedResult
      ? Array.from(new Set([...current.savedFolderIds, cleanId]))
      : current.savedFolderIds.filter((id) => id !== cleanId);

    const updated: UserBookmarks = {
      ...current,
      savedFolderIds: updatedFolderIds,
      updatedAt: new Date().toISOString(),
    };
    setLocalBookmarks(updated, currentUid);
    return isSavedResult;
  } catch (err) {
    console.warn(`Backend toggleSaveFolder failed for ${cleanId}, using local fallback:`, err);
    const updatedFolderIds = optimisticNext
      ? Array.from(new Set([...current.savedFolderIds, cleanId]))
      : current.savedFolderIds.filter((id) => id !== cleanId);

    const updated: UserBookmarks = {
      ...current,
      savedFolderIds: updatedFolderIds,
      updatedAt: new Date().toISOString(),
    };
    setLocalBookmarks(updated, currentUid);
    return optimisticNext;
  }
}

/**
 * 3. TOGGLE LƯU / BỎ LƯU HỌC PHẦN (FE-45)
 * Endpoint: POST /api/v1/bookmarks/study-modules/:studyModuleId/toggle
 */
export async function toggleSaveModule(moduleId: string): Promise<boolean> {
  if (!moduleId || !moduleId.trim()) return false;
  const cleanId = moduleId.trim();

  const currentUid = auth?.currentUser?.uid;
  const current = getLocalBookmarks(currentUid);
  const exists = current.savedModuleIds.includes(cleanId);
  const optimisticNext = !exists;

  try {
    const res = await api.post<Record<string, unknown> | boolean>(
      `/bookmarks/study-modules/${encodeURIComponent(cleanId)}/toggle`
    );
    const payload =
      res && typeof res === "object" && "data" in res && typeof res.data === "object"
        ? (res.data as Record<string, unknown>)
        : res;

    let isSavedResult: boolean = optimisticNext;

    if (typeof payload === "boolean") {
      isSavedResult = payload;
    } else if (payload && typeof payload === "object") {
      if (typeof payload.isBookmarked === "boolean") {
        isSavedResult = payload.isBookmarked;
      } else if (typeof payload.bookmarked === "boolean") {
        isSavedResult = payload.bookmarked;
      } else if (typeof payload.saved === "boolean") {
        isSavedResult = payload.saved;
      } else if (typeof payload.isSaved === "boolean") {
        isSavedResult = payload.isSaved;
      } else if (Array.isArray(payload.savedModuleIds)) {
        isSavedResult = payload.savedModuleIds.includes(cleanId);
      }
    }

    const updatedModuleIds = isSavedResult
      ? Array.from(new Set([...current.savedModuleIds, cleanId]))
      : current.savedModuleIds.filter((id) => id !== cleanId);

    const updated: UserBookmarks = {
      ...current,
      savedModuleIds: updatedModuleIds,
      updatedAt: new Date().toISOString(),
    };
    setLocalBookmarks(updated, currentUid);
    return isSavedResult;
  } catch (err) {
    console.warn(`Backend toggleSaveModule failed for ${cleanId}, using local fallback:`, err);
    const updatedModuleIds = optimisticNext
      ? Array.from(new Set([...current.savedModuleIds, cleanId]))
      : current.savedModuleIds.filter((id) => id !== cleanId);

    const updated: UserBookmarks = {
      ...current,
      savedModuleIds: updatedModuleIds,
      updatedAt: new Date().toISOString(),
    };
    setLocalBookmarks(updated, currentUid);
    return optimisticNext;
  }
}

/**
 * 4. KIỂM TRA XEM MỘT THƯ MỤC ĐÃ ĐƯỢC LƯU CHƯA
 */
export function isFolderSaved(folderId: string, bookmarks: UserBookmarks): boolean {
  return Boolean(bookmarks?.savedFolderIds?.includes(folderId));
}

/**
 * 5. KIỂM TRA XEM MỘT HỌC PHẦN ĐÃ ĐƯỢC LƯU CHƯA
 */
export function isModuleSaved(moduleId: string, bookmarks: UserBookmarks): boolean {
  return Boolean(bookmarks?.savedModuleIds?.includes(moduleId));
}

/**
 * 6. NẠP CHI TIẾT DANH SÁCH THƯ MỤC ĐÃ LƯU
 */
export async function fetchSavedFolders(
  folderIds: string[]
): Promise<Array<UserFolder & { modulesCount: number; questionsCount: number; authorName?: string }>> {
  if (!folderIds || folderIds.length === 0) return [];

  const results: Array<UserFolder & { modulesCount: number; questionsCount: number; authorName?: string }> = [];

  await Promise.all(
    folderIds.map(async (id) => {
      try {
        const item = await fetchFolderById(id);
        if (item) {
          results.push({
            ...item,
            modulesCount: item.modulesCount ?? 0,
            questionsCount: item.questionsCount ?? 0,
            authorName: item.authorName || "Học viên TOEIC",
          });
        }
      } catch (err) {
        console.error(`Lỗi nạp thư mục đã lưu ID ${id}:`, err);
      }
    })
  );

  return results;
}

/**
 * 7. NẠP CHI TIẾT DANH SÁCH HỌC PHẦN ĐÃ LƯU
 */
export async function fetchSavedModules(moduleIds: string[]): Promise<UserStudyModule[]> {
  if (!moduleIds || moduleIds.length === 0) return [];

  const results: UserStudyModule[] = [];

  await Promise.all(
    moduleIds.map(async (id) => {
      try {
        const item = await fetchStudyModuleById(id);
        if (item) {
          results.push(item);
        }
      } catch (err) {
        console.error(`Lỗi nạp học phần đã lưu ID ${id}:`, err);
      }
    })
  );

  return results;
}

/**
 * Service Object Export
 */
export const bookmarkService = {
  getUserBookmarks,
  toggleSaveFolder,
  toggleSaveModule,
  isFolderSaved,
  isModuleSaved,
  fetchSavedFolders,
  fetchSavedModules,
  getLocalBookmarks,
  setLocalBookmarks,
};
