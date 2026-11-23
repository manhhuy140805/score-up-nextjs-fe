import { api, AppException } from "@/lib/api-client";
import { FriendUser } from "@/types";

/**
 * Chuẩn hóa dữ liệu bạn bè từ API sang định dạng FriendUser an toàn
 */
export function normalizeFriendUser(raw: Partial<FriendUser>): FriendUser {
  const resolvedId = String(raw.id || raw.uid || raw.friendId || "");
  const avatar = raw.avatarUrl || raw.photoURL || "";

  return {
    id: resolvedId,
    uid: resolvedId,
    friendId: resolvedId,
    username: raw.username || "user",
    displayName: raw.displayName || raw.fullName || raw.username || "Bạn học",
    fullName: raw.fullName,
    avatarUrl: avatar,
    photoURL: avatar,
    bio: raw.bio || "",
    status: raw.status || "offline",
    lastActive: raw.lastActive,
    createdAt: raw.createdAt,
  };
}

/**
 * Lấy danh sách bạn bè học tập từ hệ thống
 * GET /api/v1/social/friends
 */
export async function fetchFriends(): Promise<FriendUser[]> {
  const res = await api.get<FriendUser[] | { friends: FriendUser[] }>("/social/friends");

  let items: Partial<FriendUser>[] = [];

  if (Array.isArray(res)) {
    items = res;
  } else if (
    res &&
    typeof res === "object" &&
    Array.isArray((res as { friends: FriendUser[] }).friends)
  ) {
    items = (res as { friends: FriendUser[] }).friends;
  }

  return items.map(normalizeFriendUser);
}

/**
 * Hủy kết bạn với một người dùng trong hệ thống
 * DELETE /api/v1/social/friends/:friendId
 */
export async function unfriend(friendId: string): Promise<boolean> {
  const trimmed = friendId ? friendId.trim() : "";
  if (!trimmed) {
    throw new AppException("Friend ID is required to unfriend", {
      status: 400,
      code: "INVALID_FRIEND_ID",
    });
  }

  const res = await api.delete<boolean | { success: boolean }>(
    `/social/friends/${encodeURIComponent(trimmed)}`
  );

  if (typeof res === "boolean") {
    return res;
  }

  if (res && typeof res === "object" && "success" in res) {
    return Boolean((res as { success: boolean }).success);
  }

  return true;
}

export const socialService = {
  getFriends: fetchFriends,
  fetchFriends,
  unfriend,
};

export default socialService;
