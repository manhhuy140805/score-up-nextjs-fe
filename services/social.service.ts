import { api, AppException } from "@/lib/api-client";
import { FriendUser, FriendRequest, FriendSuggestionItem } from "@/types";

export interface SendFriendRequestPayload {
  recipientId?: string;
  targetUserId?: string;
  [key: string]: unknown;
}

export interface RespondFriendRequestPayload {
  action?: "ACCEPT" | "REJECT" | "accept" | "reject";
  accept?: boolean;
  [key: string]: unknown;
}

export type { FriendSuggestionItem };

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
 * Lấy danh sách bạn bè học tập từ hệ thống (FE-12)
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
 * Hủy kết bạn với một người dùng trong hệ thống (FE-12)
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

/**
 * Lấy danh sách lời mời kết bạn (đến & đi) (FE-13)
 * GET /api/v1/social/friend-requests
 */
export async function getFriendRequests(params?: {
  type?: "incoming" | "outgoing" | "all";
  status?: string;
}): Promise<FriendRequest[]> {
  const res = await api.get<
    | FriendRequest[]
    | { requests?: FriendRequest[]; data?: FriendRequest[] }
  >("/social/friend-requests", { params });

  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    if (Array.isArray(res.requests)) return res.requests;
    if (Array.isArray(res.data)) return res.data;
  }
  return [];
}

/**
 * Gửi lời mời kết bạn (FE-13)
 * POST /api/v1/social/friend-requests
 */
export async function sendFriendRequest(
  payload: SendFriendRequestPayload
): Promise<FriendRequest> {
  const recipientId = payload.recipientId || payload.targetUserId;
  return api.post<FriendRequest>("/social/friend-requests", {
    recipientId,
    targetUserId: recipientId,
    ...payload,
  });
}

/**
 * Phản hồi lời mời kết bạn (Chấp nhận / Từ chối) (FE-13)
 * POST /api/v1/social/friend-requests/:id/respond
 */
export async function respondFriendRequest(
  id: string,
  payload: RespondFriendRequestPayload
): Promise<{ success: boolean; message?: string }> {
  const action = payload.action || (payload.accept ? "ACCEPT" : "REJECT");
  const accept = payload.accept ?? (action === "ACCEPT" || action === "accept");
  return api.post<{ success: boolean; message?: string }>(
    `/social/friend-requests/${encodeURIComponent(id)}/respond`,
    {
      action,
      accept,
    }
  );
}

/**
 * Lấy danh sách gợi ý kết bạn (FE-13)
 * GET /api/v1/social/friend-suggestions
 */
export async function getFriendSuggestions(
  limit: number = 10
): Promise<FriendSuggestionItem[]> {
  const res = await api.get<
    | FriendSuggestionItem[]
    | { suggestions?: FriendSuggestionItem[]; data?: FriendSuggestionItem[] }
  >("/social/friend-suggestions", { params: { limit } });

  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    if (Array.isArray(res.suggestions)) return res.suggestions;
    if (Array.isArray(res.data)) return res.data;
  }
  return [];
}

export const socialService = {
  // FE-12: Friends list & unfriend
  getFriends: fetchFriends,
  fetchFriends,
  unfriend,

  // FE-13: Friend requests & suggestions
  getFriendRequests,
  sendFriendRequest,
  respondFriendRequest,
  getFriendSuggestions,
};

export default socialService;
