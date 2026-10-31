import { UserBookmarks, UserFolder, UserStudyModule } from "@/types";
import { db, auth } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { fetchFolderById, fetchStudyModuleById } from "./module.service";
import { removeUndefinedFields } from "./cache.service";

const LOCAL_STORAGE_PREFIX = "scoreup_bookmarks_";

function getStorageKey(userId?: string): string {
  return `${LOCAL_STORAGE_PREFIX}${userId || "guest"}`;
}

function getLocalBookmarks(userId?: string): UserBookmarks {
  if (typeof window === "undefined") {
    return { savedFolderIds: [], savedModuleIds: [], updatedAt: new Date().toISOString() };
  }
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Lỗi đọc bookmarks từ localStorage:", err);
  }
  return { savedFolderIds: [], savedModuleIds: [], updatedAt: new Date().toISOString() };
}

function setLocalBookmarks(bookmarks: UserBookmarks, userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(bookmarks));
  } catch (err) {
    console.error("Lỗi lưu bookmarks vào localStorage:", err);
  }
}

/**
 * Lấy danh sách bookmark của người dùng hiện tại (kết hợp localStorage & Firestore)
 */
export async function getUserBookmarks(): Promise<UserBookmarks> {
  const currentUser = auth.currentUser;
  const localData = getLocalBookmarks(currentUser?.uid);

  if (!currentUser) {
    return localData;
  }

  try {
    const ref = doc(db, "user_bookmarks", currentUser.uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const remoteData = snap.data() as UserBookmarks;
      const merged: UserBookmarks = {
        savedFolderIds: Array.from(new Set([...(localData.savedFolderIds || []), ...(remoteData.savedFolderIds || [])])),
        savedModuleIds: Array.from(new Set([...(localData.savedModuleIds || []), ...(remoteData.savedModuleIds || [])])),
        updatedAt: remoteData.updatedAt || new Date().toISOString()
      };
      setLocalBookmarks(merged, currentUser.uid);
      return merged;
    } else if (localData.savedFolderIds.length > 0 || localData.savedModuleIds.length > 0) {
      // Đẩy local data lên Firestore lần đầu
      await setDoc(ref, removeUndefinedFields(localData), { merge: true });
    }
  } catch (err) {
    console.error("Lỗi đồng bộ bookmarks từ Firestore:", err);
  }

  return localData;
}

/**
 * Lưu hoặc bỏ lưu một thư mục
 */
export async function toggleSaveFolder(folderId: string): Promise<boolean> {
  const currentUser = auth.currentUser;
  const current = await getUserBookmarks();
  const exists = current.savedFolderIds.includes(folderId);

  const updatedIds = exists
    ? current.savedFolderIds.filter((id) => id !== folderId)
    : [...current.savedFolderIds, folderId];

  const updated: UserBookmarks = {
    ...current,
    savedFolderIds: updatedIds,
    updatedAt: new Date().toISOString()
  };

  setLocalBookmarks(updated, currentUser?.uid);

  if (currentUser) {
    try {
      const ref = doc(db, "user_bookmarks", currentUser.uid);
      await setDoc(ref, removeUndefinedFields(updated), { merge: true });
    } catch (err) {
      console.error("Lỗi cập nhật savedFolder trên Firestore:", err);
    }
  }

  return !exists;
}

/**
 * Lưu hoặc bỏ lưu một học phần
 */
export async function toggleSaveModule(moduleId: string): Promise<boolean> {
  const currentUser = auth.currentUser;
  const current = await getUserBookmarks();
  const exists = current.savedModuleIds.includes(moduleId);

  const updatedIds = exists
    ? current.savedModuleIds.filter((id) => id !== moduleId)
    : [...current.savedModuleIds, moduleId];

  const updated: UserBookmarks = {
    ...current,
    savedModuleIds: updatedIds,
    updatedAt: new Date().toISOString()
  };

  setLocalBookmarks(updated, currentUser?.uid);

  if (currentUser) {
    try {
      const ref = doc(db, "user_bookmarks", currentUser.uid);
      await setDoc(ref, removeUndefinedFields(updated), { merge: true });
    } catch (err) {
      console.error("Lỗi cập nhật savedModule trên Firestore:", err);
    }
  }

  return !exists;
}

/**
 * Kiểm tra xem một thư mục đã được lưu chưa
 */
export function isFolderSaved(folderId: string, bookmarks: UserBookmarks): boolean {
  return Boolean(bookmarks?.savedFolderIds?.includes(folderId));
}

/**
 * Kiểm tra xem một học phần đã được lưu chưa
 */
export function isModuleSaved(moduleId: string, bookmarks: UserBookmarks): boolean {
  return Boolean(bookmarks?.savedModuleIds?.includes(moduleId));
}

/**
 * Nạp chi tiết danh sách thư mục đã lưu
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
            authorName: item.authorName || "Học viên TOEIC"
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
 * Nạp chi tiết danh sách học phần đã lưu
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
