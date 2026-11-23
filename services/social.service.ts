import { api } from "@/lib/api-client";
import { FriendRequest } from "@/types";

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

export interface FriendSuggestionItem {
  id?: string;
  uid?: string;
  displayName?: string;
  fullName?: string;
  avatarUrl?: string;
  photoURL?: string;
  mutualFriendsCount?: number;
  reason?: string;
  [key: string]: unknown;
}

export const socialService = {
  /**
   * Lấy danh sách lời mời kết bạn (đến & đi)
   * GET /api/v1/social/friend-requests
   */
  getFriendRequests: async (params?: {
    type?: "incoming" | "outgoing" | "all";
    status?: string;
  }): Promise<FriendRequest[]> => {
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
  },

  /**
   * Gửi lời mời kết bạn
   * POST /api/v1/social/friend-requests
   */
  sendFriendRequest: async (
    payload: SendFriendRequestPayload
  ): Promise<FriendRequest> => {
    const recipientId = payload.recipientId || payload.targetUserId;
    return api.post<FriendRequest>("/social/friend-requests", {
      recipientId,
      targetUserId: recipientId,
      ...payload,
    });
  },

  /**
   * Phản hồi lời mời kết bạn (Chấp nhận / Từ chối)
   * POST /api/v1/social/friend-requests/:id/respond
   */
  respondFriendRequest: async (
    id: string,
    payload: RespondFriendRequestPayload
  ): Promise<{ success: boolean; message?: string }> => {
    const action = payload.action || (payload.accept ? "ACCEPT" : "REJECT");
    const accept = payload.accept ?? (action === "ACCEPT" || action === "accept");
    return api.post<{ success: boolean; message?: string }>(
      `/social/friend-requests/${encodeURIComponent(id)}/respond`,
      {
        action,
        accept,
      }
    );
  },

  /**
   * Lấy danh sách gợi ý kết bạn
   * GET /api/v1/social/friend-suggestions
   */
  getFriendSuggestions: async (
    limit: number = 10
  ): Promise<FriendSuggestionItem[]> => {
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
  },
};

export default socialService;
