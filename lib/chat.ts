import {
  UserProfile,
  FriendRequest,
  ChatMessage,
  Conversation
} from "@/types";
import { searchUsers as searchUsersApi } from "@/services/user.service";
import { socialService } from "@/services/social.service";
import { chatService } from "@/services/chat.service";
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
 * 5. LẮNG NGHE DANH SÁCH CUỘC TRÒ CHUYỆN (REST API qua chatService & Realtime Socket)
 */
export function subscribeConversations(
  callback: (conversations: Conversation[]) => void
): () => void {
  let isMounted = true;

  const loadConversations = async () => {
    try {
      const list = await chatService.getConversations();
      if (!isMounted) return;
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
 * 6. LẮNG NGHE TIN NHẮN TRONG CUỘC TRÒ CHUYỆN (REALTIME WEBSOCKET GATEWAY & REST API qua chatService)
 */
export function subscribeMessages(
  conversationId: string,
  messageLimit: number = 25,
  callback: (messages: ChatMessage[]) => void
): () => void {
  let isMounted = true;
  let currentMessages: ChatMessage[] = [];

  const sortAscending = (list: ChatMessage[]) =>
    [...list].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  const loadInitialMessages = async () => {
    try {
      const msgs = await chatService.getMessages(conversationId, { limit: messageLimit });
      if (!isMounted) return;
      currentMessages = sortAscending(msgs);
      callback([...currentMessages]);
    } catch {
      // Graceful ignore
    }
  };

  void loadInitialMessages();

  const socket = connectSocket();
  joinConversation(conversationId);

  const onConnect = () => {
    joinConversation(conversationId);
  };
  socket.on("connect", onConnect);

  const onNewMessage = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const data = raw as Record<string, unknown>;
    const rawConvId = String(data.conversationId || data.convId || "");
    if (rawConvId && rawConvId !== conversationId) return;

    const normalized = chatService.normalizeChatMessage(data);

    if (!currentMessages.some((m) => m.id === normalized.id)) {
      currentMessages = sortAscending([...currentMessages, normalized]);
      if (isMounted) callback([...currentMessages]);
    }
  };

  socket.on("new_message", onNewMessage);
  socket.on("new-message", onNewMessage);

  return () => {
    isMounted = false;
    socket.off("connect", onConnect);
    socket.off("new_message", onNewMessage);
    socket.off("new-message", onNewMessage);
  };
}

/**
 * 7. GỬI TIN NHẮN (WEBSOCKET GATEWAY & REST API qua chatService)
 */
export async function sendMessage(
  conversationId: string,
  text: string,
  recipientId?: string
): Promise<boolean> {
  if (!conversationId || !text.trim()) return false;

  const content = text.trim();

  // 1. Emit qua WebSocket Gateway Socket.io
  const emitted = emitChatMessage({
    conversationId,
    content,
    recipientId,
  });

  // 2. Đồng thời gọi REST API lưu tin nhắn qua chatService
  try {
    await chatService.sendMessage(conversationId, {
      content,
      recipientId,
    });
  } catch {
    // Socket emit là kênh chính realtime
  }

  return emitted;
}
