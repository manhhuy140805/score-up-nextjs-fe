import {
  UserProfile,
  FriendRequest,
  ChatMessage,
  Conversation
} from "@/types";
import { searchUsers as searchUsersApi } from "@/services/user.service";
import { socialService } from "@/services/social.service";
import { api } from "@/lib/api-client";
import { connectSocket, joinConversation, emitChatMessage } from "@/lib/socket";

/**
 * 1. TÌM KIẾM NGƯỜI DÙNG BẰNG USERNAME HOẶC TÊN HIỂN THỊ (REST API)
 */
export async function searchUsers(searchTerm: string, currentUserId?: string): Promise<UserProfile[]> {
  if (!searchTerm.trim()) return [];

  try {
    const list = await searchUsersApi(searchTerm);
    if (!currentUserId) return list;
    return list.filter((u) => u.uid !== currentUserId);
  } catch (err) {
    console.error("Error searching users:", err);
    return [];
  }
}

/**
 * 2. GỬI LỜI MỜI KẾT BẠN (REST API qua socialService)
 */
export async function sendFriendRequest(targetUser: UserProfile): Promise<boolean> {
  try {
    const recipientId = targetUser.uid;
    await socialService.sendFriendRequest({
      recipientId,
      targetUserId: recipientId,
    });
    return true;
  } catch (err) {
    console.error("Error sending friend request:", err);
    return false;
  }
}

/**
 * 3. CHẤP NHẬN / TỪ CHỐI LỜI MỜI KẾT BẠN (REST API qua socialService)
 */
export async function respondFriendRequest(requestId: string, accept: boolean): Promise<boolean> {
  try {
    await socialService.respondFriendRequest(requestId, {
      action: accept ? "ACCEPT" : "REJECT",
      accept,
    });
    return true;
  } catch (err) {
    console.error("Error responding to friend request:", err);
    return false;
  }
}

/**
 * 4. LẮNG NGHE LỜI MỜI KẾT BẠN ĐẾN (Poll REST API qua socialService)
 */
export function subscribeFriendRequests(
  callback: (requests: FriendRequest[]) => void
): () => void {
  let isMounted = true;
  const loadRequests = async () => {
    try {
      const list = await socialService.getFriendRequests({
        type: "incoming",
        status: "pending",
      });
      if (isMounted) callback(list);
    } catch {
      // Graceful error ignore
    }
  };

  void loadRequests();
  const timer = setInterval(() => {
    void loadRequests();
  }, 10000);

  return () => {
    isMounted = false;
    clearInterval(timer);
  };
}

/**
 * 5. LẮNG NGHE DANH SÁCH CUỘC TRÒ CHUYỆN (REST API & Realtime Socket)
 */
export function subscribeConversations(
  callback: (conversations: Conversation[]) => void
): () => void {
  let isMounted = true;

  const loadConversations = async () => {
    try {
      const res = await api.get<Conversation[] | { conversations: Conversation[] }>(
        "/social/conversations"
      );
      if (!isMounted) return;
      let list: Conversation[] = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (res && typeof res === "object" && Array.isArray((res as { conversations: Conversation[] }).conversations)) {
        list = (res as { conversations: Conversation[] }).conversations;
      }
      list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      callback(list);
    } catch {
      // Graceful ignore when no backend conversations exist yet
    }
  };

  void loadConversations();

  const socket = connectSocket();
  const onConversationUpdated = () => {
    void loadConversations();
  };

  socket.on("conversation_updated", onConversationUpdated);
  socket.on("new_message", onConversationUpdated);

  const timer = setInterval(() => {
    void loadConversations();
  }, 15000);

  return () => {
    isMounted = false;
    clearInterval(timer);
    socket.off("conversation_updated", onConversationUpdated);
    socket.off("new_message", onConversationUpdated);
  };
}

/**
 * 6. LẮNG NGHE TIN NHẮN TRONG CUỘC TRÒ CHUYỆN (REALTIME WEBSOCKET GATEWAY)
 */
export function subscribeMessages(
  conversationId: string,
  messageLimit: number = 25,
  callback: (messages: ChatMessage[]) => void
): () => void {
  let isMounted = true;
  let currentMessages: ChatMessage[] = [];

  const loadInitialMessages = async () => {
    try {
      const res = await api.get<ChatMessage[] | { messages: ChatMessage[] }>(
        `/social/conversations/${encodeURIComponent(conversationId)}/messages`,
        { params: { limit: messageLimit } }
      );
      if (!isMounted) return;
      let msgs: ChatMessage[] = [];
      if (Array.isArray(res)) {
        msgs = res;
      } else if (res && typeof res === "object" && Array.isArray((res as { messages: ChatMessage[] }).messages)) {
        msgs = (res as { messages: ChatMessage[] }).messages;
      }
      currentMessages = msgs;
      callback([...currentMessages]);
    } catch {
      // Graceful ignore
    }
  };

  void loadInitialMessages();

  const socket = connectSocket();
  joinConversation(conversationId);

  const onNewMessage = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const data = raw as Record<string, unknown>;
    const rawConvId = String(data.conversationId || data.convId || "");
    if (rawConvId && rawConvId !== conversationId) return;

    const normalized: ChatMessage = {
      id: String(data.id || data._id || `msg_${Date.now()}`),
      conversationId,
      senderId: String(data.senderId || data.userId || ""),
      senderName: String(
        data.senderName ||
        (data.sender as { displayName?: string })?.displayName ||
        "Bạn bè"
      ),
      text: String(data.content || data.text || data.message || ""),
      createdAt: String(data.createdAt || new Date().toISOString()),
    };

    if (!currentMessages.some((m) => m.id === normalized.id)) {
      currentMessages = [...currentMessages, normalized];
      if (isMounted) callback([...currentMessages]);
    }
  };

  socket.on("new_message", onNewMessage);
  socket.on("new-message", onNewMessage);

  return () => {
    isMounted = false;
    socket.off("new_message", onNewMessage);
    socket.off("new-message", onNewMessage);
  };
}

/**
 * 7. GỬI TIN NHẮN (WEBSOCKET GATEWAY & REST API)
 */
export async function sendMessage(
  conversationId: string,
  text: string,
  recipientId?: string
): Promise<boolean> {
  if (!conversationId || !text.trim()) return false;

  const content = text.trim();

  // Emit qua WebSocket Gateway Socket.io
  const emitted = emitChatMessage({
    conversationId,
    content,
    recipientId,
  });

  // Đồng thời gọi REST API lưu tin nhắn (nếu backend hỗ trợ)
  try {
    await api.post(`/social/conversations/${encodeURIComponent(conversationId)}/messages`, {
      content,
      text: content,
      recipientId,
    });
  } catch {
    // Socket emit là kênh chính realtime
  }

  return emitted;
}
