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
 * Hook cho unit test tiêm mock socket instance
 */
export function setSocketInstanceForTesting(mockSocket: Socket | null): void {
  socketInstance = mockSocket;
}
