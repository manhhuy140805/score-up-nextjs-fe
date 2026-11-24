import { api, AppException } from "@/lib/api-client";
import { auth } from "@/lib/local-db";
import { UserFolder } from "@/types";

const LOCAL_FOLDERS_KEY_PREFIX = "scoreup_user_folders_";

function getLocalFolderCacheKey(userId?: string): string {
  if (userId) return `${LOCAL_FOLDERS_KEY_PREFIX}${userId}`;
  const currentUid = auth.currentUser?.uid;
  return currentUid ? `${LOCAL_FOLDERS_KEY_PREFIX}${currentUid}` : `${LOCAL_FOLDERS_KEY_PREFIX}anon`;
}

function saveLocalFolders(list: UserFolder[], userId?: string): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    const key = getLocalFolderCacheKey(userId);
    localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache folders in localStorage:", err);
  }
}

function getLocalFolders(userId?: string): UserFolder[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const key = getLocalFolderCacheKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read folders from localStorage:", err);
  }
  return [];
}

export interface CreateFolderPayload {
  name: string;
  description?: string;
  isPublic?: boolean;
  color?: string;
}

export interface UpdateFolderPayload {
  name?: string;
  description?: string;
  isPublic?: boolean;
  color?: string;
}

/**
 * 1. LẤY DANH SÁCH THƯ MỤC HỌC TẬP CỦA NGƯỜI DÙNG (FE-32)
 * Endpoint: GET /api/v1/folders
 */
export async function fetchUserFolders(): Promise<UserFolder[]> {
  try {
    const res = await api.get<any>("/folders");
    const list: UserFolder[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list)) {
      saveLocalFolders(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchUserFolders failed, reading from local cache:", err);
  }

  // Fallback từ LocalStorage
  return getLocalFolders();
}

/**
 * 2. LẤY CHI TIẾT MỘT THƯ MỤC THEO ID (FE-32)
 * Endpoint: GET /api/v1/folders/:id
 */
export async function fetchFolderById(
  folderId: string
): Promise<(UserFolder & { authorName?: string; modulesCount?: number; questionsCount?: number }) | null> {
  if (!folderId || !folderId.trim()) return null;

  const cleanId = folderId.trim();

  try {
    const res = await api.get<any>(`/folders/${encodeURIComponent(cleanId)}`);
    const data: UserFolder = res && res.data ? res.data : res;

    if (data && (data.id || data.name)) {
      return {
        ...data,
        id: data.id || cleanId,
        isPublic: data.isPublic !== false,
        authorName: data.authorName || "Học viên TOEIC",
      };
    }
  } catch (err) {
    console.warn(`Backend fetchFolderById for ${cleanId} failed, checking local cache:`, err);
  }

  // Fallback từ LocalStorage
  const localList = getLocalFolders();
  const found = localList.find((f) => f.id === cleanId);
  if (found) {
    return {
      ...found,
      authorName: found.authorName || "Học viên TOEIC",
    };
  }

  return null;
}

/**
 * 3. TẠO THƯ MỤC MỚI (FE-32)
 * Endpoint: POST /api/v1/folders
 */
export async function createUserFolder(
  payloadOrName: CreateFolderPayload | string,
  description?: string,
  isPublic: boolean = true
): Promise<UserFolder | null> {
  const payload: CreateFolderPayload =
    typeof payloadOrName === "string"
      ? { name: payloadOrName, description, isPublic }
      : payloadOrName;

  if (!payload.name || !payload.name.trim()) return null;

  const currentUser = auth.currentUser;
  const authorName =
    currentUser?.displayName || currentUser?.email?.split("@")[0] || "Học viên TOEIC";

  try {
    const res = await api.post<any>("/folders", {
      name: payload.name.trim(),
      description: payload.description?.trim() || "",
      isPublic: payload.isPublic !== false,
      color: payload.color,
    });

    const created: UserFolder = res && res.data ? res.data : res;
    if (created && created.id) {
      const currentList = getLocalFolders();
      saveLocalFolders([created, ...currentList.filter((f) => f.id !== created.id)]);
      return created;
    }
  } catch (err) {
    console.warn("Backend createUserFolder failed, saving fallback folder locally:", err);
  }

  // Fallback Local Storage
  const fallbackFolder: UserFolder = {
    id: `folder_${Date.now()}`,
    userId: currentUser?.uid || "anon",
    authorName,
    name: payload.name.trim(),
    description: payload.description?.trim() || "",
    isPublic: payload.isPublic !== false,
    color: payload.color,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const currentList = getLocalFolders();
  saveLocalFolders([fallbackFolder, ...currentList]);
  return fallbackFolder;
}

/**
 * 4. CẬP NHẬT THÔNG TIN THƯ MỤC (FE-32)
 * Endpoint: PUT /api/v1/folders/:id
 */
export async function updateUserFolder(
  folderId: string,
  payload: UpdateFolderPayload
): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;

  const cleanId = folderId.trim();

  try {
    const res = await api.put<any>(`/folders/${encodeURIComponent(cleanId)}`, payload);
    const success = res?.success !== false;

    // Cập nhật local storage
    const list = getLocalFolders();
    const updated = list.map((f) => (f.id === cleanId ? { ...f, ...payload, updatedAt: new Date().toISOString() } : f));
    saveLocalFolders(updated);

    return success;
  } catch (err) {
    console.warn(`Backend updateUserFolder failed for ${cleanId}:`, err);
    // Cập nhật offline fallback
    const list = getLocalFolders();
    const updated = list.map((f) => (f.id === cleanId ? { ...f, ...payload, updatedAt: new Date().toISOString() } : f));
    saveLocalFolders(updated);
    return true;
  }
}

/**
 * 5. XÓA THƯ MỤC (FE-32)
 * Endpoint: DELETE /api/v1/folders/:id
 */
export async function deleteUserFolder(folderId: string): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;

  const cleanId = folderId.trim();

  try {
    const res = await api.delete<any>(`/folders/${encodeURIComponent(cleanId)}`);
    const success = res?.success !== false;

    const list = getLocalFolders();
    saveLocalFolders(list.filter((f) => f.id !== cleanId));
    return success;
  } catch (err) {
    console.warn(`Backend deleteUserFolder failed for ${cleanId}:`, err);
    // Xóa offline fallback
    const list = getLocalFolders();
    saveLocalFolders(list.filter((f) => f.id !== cleanId));
    return true;
  }
}

/**
 * 6. BẬT/TẮT CHIA SẺ CÔNG KHAI THƯ MỤC (FE-32)
 * Endpoint: PATCH /api/v1/folders/:id/public
 */
export async function updateFolderPublicStatus(
  folderId: string,
  isPublic: boolean
): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;

  const cleanId = folderId.trim();

  try {
    const res = await api.patch<any>(`/folders/${encodeURIComponent(cleanId)}/public`, {
      isPublic,
    });
    const success = res?.success !== false;

    const list = getLocalFolders();
    saveLocalFolders(list.map((f) => (f.id === cleanId ? { ...f, isPublic, updatedAt: new Date().toISOString() } : f)));
    return success;
  } catch (err) {
    console.warn(`Backend updateFolderPublicStatus failed for ${cleanId}:`, err);
    const list = getLocalFolders();
    saveLocalFolders(list.map((f) => (f.id === cleanId ? { ...f, isPublic, updatedAt: new Date().toISOString() } : f)));
    return true;
  }
}

/**
 * Namespace export
 */
export const folderService = {
  fetchUserFolders,
  fetchFolderById,
  createUserFolder,
  updateUserFolder,
  deleteUserFolder,
  updateFolderPublicStatus,
};
