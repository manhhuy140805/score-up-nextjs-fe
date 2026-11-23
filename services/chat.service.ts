import { api, AppException } from "@/lib/api-client";
import { Conversation, ChatMessage } from "@/types";

export interface SendMessagePayload {
  content: string;
  recipientId?: string;
  [key: string]: unknown;
}

export interface GetMessagesParams {
  limit?: number;
  before?: string;
  cursor?: string;
  [key: string]: unknown;
}

/**
 * Chuẩn hóa tin nhắn từ backend
 */
export function normalizeChatMessage(raw: Partial<ChatMessage> & Record<string, unknown>): ChatMessage {
  const resolvedText = String(raw.text || raw.content || raw.message || "");
  const senderObj = raw.sender as { id?: string; displayName?: string; fullName?: string } | undefined;
  const resolvedSenderId = String(raw.senderId || raw.userId || senderObj?.id || "");
  const resolvedSenderName = String(
    raw.senderName || senderObj?.displayName || senderObj?.fullName || "Người dùng"
  );

  return {
    id: String(raw.id || raw._id || `msg_${Date.now()}`),
    conversationId: String(raw.conversationId || raw.convId || ""),
    senderId: resolvedSenderId,
    senderName: resolvedSenderName,
    text: resolvedText,
    content: resolvedText,
    createdAt: String(raw.createdAt || new Date().toISOString()),
  };
}

/**
 * Chuẩn hóa cuộc hội thoại từ backend
 */
export function normalizeConversation(raw: Partial<Conversation> & Record<string, unknown>): Conversation {
  const id = String(raw.id || raw._id || "");
  const participants = Array.isArray(raw.participants)
    ? raw.participants.map(String)
    : [];

  const profiles: Record<string, { displayName: string; username: string }> = {};
  if (raw.participantProfiles && typeof raw.participantProfiles === "object") {
    for (const [key, val] of Object.entries(raw.participantProfiles)) {
      if (val && typeof val === "object") {
        profiles[key] = {
          displayName: String((val as { displayName?: string }).displayName || "Người dùng"),
          username: String((val as { username?: string }).username || "user"),
        };
      }
    }
  }

  return {
    id,
    participants,
    participantProfiles: profiles,
    lastMessage: raw.lastMessage ? String(raw.lastMessage) : undefined,
    lastMessageTime: raw.lastMessageTime ? String(raw.lastMessageTime) : undefined,
    lastSenderId: raw.lastSenderId ? String(raw.lastSenderId) : undefined,
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
  };
}

/**
 * Lấy danh sách cuộc hội thoại của người dùng
 * GET /api/v1/social/conversations
 */
export async function fetchConversations(): Promise<Conversation[]> {
  const res = await api.get<Conversation[] | { conversations?: Conversation[]; data?: Conversation[] }>(
    "/social/conversations"
  );

  let items: (Partial<Conversation> & Record<string, unknown>)[] = [];

  if (Array.isArray(res)) {
    items = res;
  } else if (res && typeof res === "object") {
    if (Array.isArray(res.conversations)) {
      items = res.conversations;
    } else if (Array.isArray(res.data)) {
      items = res.data;
    }
  }

  return items.map(normalizeConversation);
}

/**
 * Tạo cuộc trò chuyện mới với một bạn học
 * POST /api/v1/social/conversations
 */
export async function createConversation(participantId: string): Promise<Conversation> {
  const trimmed = participantId ? participantId.trim() : "";
  if (!trimmed) {
    throw new AppException("Participant ID is required to create a conversation", {
      status: 400,
      code: "INVALID_PARTICIPANT_ID",
    });
  }

  const res = await api.post<Conversation | { conversation: Conversation; data?: Conversation }>(
    "/social/conversations",
    {
      participantId: trimmed,
      recipientId: trimmed,
    }
  );

  let conv: Partial<Conversation> & Record<string, unknown> = {};
  if (res && typeof res === "object") {
    if ("id" in res) {
      conv = res as Partial<Conversation> & Record<string, unknown>;
    } else if ("conversation" in res && (res as { conversation: Conversation }).conversation) {
      conv = (res as { conversation: Conversation }).conversation;
    } else if ("data" in res && (res as { data?: Conversation }).data) {
      conv = (res as { data?: Conversation }).data!;
    }
  }

  return normalizeConversation(conv);
}

/**
 * Lấy danh sách tin nhắn trong một cuộc trò chuyện (hỗ trợ phân trang)
 * GET /api/v1/social/conversations/:id/messages
 */
export async function fetchMessages(
  conversationId: string,
  params?: GetMessagesParams
): Promise<ChatMessage[]> {
  const trimmed = conversationId ? conversationId.trim() : "";
  if (!trimmed) {
    throw new AppException("Conversation ID is required to fetch messages", {
      status: 400,
      code: "INVALID_CONVERSATION_ID",
    });
  }

  const res = await api.get<ChatMessage[] | { messages?: ChatMessage[]; data?: ChatMessage[] }>(
    `/social/conversations/${encodeURIComponent(trimmed)}/messages`,
    { params }
  );

  let items: (Partial<ChatMessage> & Record<string, unknown>)[] = [];

  if (Array.isArray(res)) {
    items = res;
  } else if (res && typeof res === "object") {
    if (Array.isArray(res.messages)) {
      items = res.messages;
    } else if (Array.isArray(res.data)) {
      items = res.data;
    }
  }

  return items.map(normalizeChatMessage);
}

/**
 * Gửi tin nhắn qua REST API Fallback
 * POST /api/v1/social/conversations/:id/messages
 */
export async function sendMessageRest(
  conversationId: string,
  payload: SendMessagePayload
): Promise<ChatMessage> {
  const trimmedId = conversationId ? conversationId.trim() : "";
  if (!trimmedId) {
    throw new AppException("Conversation ID is required to send message", {
      status: 400,
      code: "INVALID_CONVERSATION_ID",
    });
  }

  const trimmedContent = payload.content ? payload.content.trim() : "";
  if (!trimmedContent) {
    throw new AppException("Message content is required", {
      status: 400,
      code: "EMPTY_MESSAGE_CONTENT",
    });
  }

  const res = await api.post<ChatMessage | { message: ChatMessage; data?: ChatMessage }>(
    `/social/conversations/${encodeURIComponent(trimmedId)}/messages`,
    {
      ...payload,
      content: trimmedContent,
      text: trimmedContent,
      recipientId: payload.recipientId,
    }
  );

  let msg: Partial<ChatMessage> & Record<string, unknown> = {};
  if (res && typeof res === "object") {
    if ("id" in res) {
      msg = res as Partial<ChatMessage> & Record<string, unknown>;
    } else if ("message" in res && (res as { message: ChatMessage }).message) {
      msg = (res as { message: ChatMessage }).message;
    } else if ("data" in res && (res as { data?: ChatMessage }).data) {
      msg = (res as { data?: ChatMessage }).data!;
    }
  }

  return normalizeChatMessage(msg);
}

export const chatService = {
  getConversations: fetchConversations,
  fetchConversations,
  createConversation,
  getMessages: fetchMessages,
  fetchMessages,
  sendMessage: sendMessageRest,
  sendMessageRest,
  normalizeChatMessage,
  normalizeConversation,
};

export default chatService;
