import { io, Socket } from "socket.io-client";
import { getAccessToken } from "./auth-tokens";

export const DEFAULT_SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://localhost:3000";

let socketInstance: Socket | null = null;

export interface SocketOptions {
  url?: string;
  autoConnect?: boolean;
}

export interface UserStatusChangedData {
  userId: string;
  isOnline: boolean;
  lastActiveAt?: string | Date;
}

/**
 * Lấy hoặc tạo mới socket client singleton kết nối WebSocket Gateway
 */
export function getSocket(options?: SocketOptions): Socket {
  if (!socketInstance) {
    const token = getAccessToken();
    const socketUrl = options?.url || DEFAULT_SOCKET_URL;

    socketInstance = io(socketUrl, {
      autoConnect: options?.autoConnect ?? false,
      auth: {
        token: token ? `Bearer ${token}` : undefined,
      },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
}

/**
 * Kết nối socket với JWT auth handshake
 */
export function connectSocket(tokenOverride?: string): Socket {
  const token = tokenOverride || getAccessToken();
  const socket = getSocket();

  if (socket.auth && typeof socket.auth === "object") {
    (socket.auth as { token?: string }).token = token ? `Bearer ${token}` : undefined;
  }

  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

/**
 * Ngắt kết nối socket và hủy instance singleton
 */
export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

/**
 * Tham gia phòng chat conversation
 */
export function joinConversation(conversationId: string): void {
  if (!conversationId) return;
  const socket = getSocket();
  socket.emit("join_conversation", { conversationId });
}

/**
 * Rời phòng chat conversation
 */
export function leaveConversation(conversationId: string): void {
  if (!conversationId) return;
  const socket = getSocket();
  socket.emit("leave_conversation", { conversationId });
}

/**
 * Gửi tin nhắn realtime qua Socket.io
 */
export function emitChatMessage(data: {
  conversationId: string;
  content: string;
  recipientId?: string;
  [key: string]: unknown;
}): boolean {
  if (!data.conversationId || !data.content?.trim()) return false;
  const socket = getSocket();
  socket.emit("send_message", {
    ...data,
    conversationId: data.conversationId,
    content: data.content.trim(),
    text: data.content.trim(),
    recipientId: data.recipientId,
  });
  return true;
}

/**
 * Gửi sự kiện bắt đầu soạn tin nhắn (typing_start) - FE-58
 */
export function emitTypingStart(conversationId: string): void {
  if (!conversationId) return;
  const socket = getSocket();
  socket.emit("typing_start", { conversationId });
}

/**
 * Gửi sự kiện dừng soạn tin nhắn (typing_stop) - FE-58
 */
export function emitTypingStop(conversationId: string): void {
  if (!conversationId) return;
  const socket = getSocket();
  socket.emit("typing_stop", { conversationId });
}

/**
 * Gửi trạng thái đang soạn thảo (hỗ trợ cả typing_start/stop và legacy typing/stop_typing)
 */
export function emitChatTyping(conversationId: string, isTyping: boolean = true): void {
  if (!conversationId) return;
  const socket = getSocket();
  if (isTyping) {
    socket.emit("typing_start", { conversationId });
    socket.emit("typing", { conversationId });
  } else {
    socket.emit("typing_stop", { conversationId });
    socket.emit("stop_typing", { conversationId });
  }
}

/**
 * Hook cho unit test tiêm mock socket instance
 */
export function setSocketInstanceForTesting(mockSocket: Socket | null): void {
  socketInstance = mockSocket;
}
