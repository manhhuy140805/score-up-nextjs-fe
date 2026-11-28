"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { ChatMessage } from "@/types";
import {
  connectSocket,
  joinConversation,
  leaveConversation,
  emitChatMessage,
  emitChatTyping,
  emitTypingStart,
  emitTypingStop,
  UserStatusChangedData,
} from "@/lib/socket";
import { hasToken } from "@/lib/auth-tokens";

export interface UseChatSocketOptions {
  conversationId?: string | null;
  onNewMessage?: (message: ChatMessage) => void;
  onTyping?: (data: { userId?: string; username?: string; conversationId?: string; isTyping?: boolean }) => void;
  onUserStatusChanged?: (data: UserStatusChangedData) => void;
  enabled?: boolean;
}

export interface UseChatSocketResult {
  isConnected: boolean;
  sendMessage: (payload: { content: string; recipientId?: string }) => boolean;
  sendTyping: (isTyping?: boolean) => void;
  joinRoom: (id: string) => void;
  leaveRoom: (id: string) => void;
  isOtherTyping: boolean;
  typingUser: string | null;
  onlineUsers: Record<string, boolean>;
  isUserOnline: (userId: string) => boolean;
}

export function useChatSocket({
  conversationId,
  onNewMessage,
  onTyping,
  onUserStatusChanged,
  enabled = true,
}: UseChatSocketOptions = {}): UseChatSocketResult {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isOtherTyping, setIsOtherTyping] = useState<boolean>(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<Record<string, boolean>>({});

  const onNewMessageRef = useRef(onNewMessage);
  const onTypingRef = useRef(onTyping);
  const onUserStatusChangedRef = useRef(onUserStatusChanged);

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
    onTypingRef.current = onTyping;
    onUserStatusChangedRef.current = onUserStatusChanged;
  }, [onNewMessage, onTyping, onUserStatusChanged]);

  const incomingTypingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const outgoingTypingDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLocallyTypingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!enabled || !hasToken()) {
      return;
    }

    const socket = connectSocket();

    const onConnect = () => {
      setIsConnected(true);
      if (conversationId) {
        joinConversation(conversationId);
      }
    };
    const onDisconnect = () => setIsConnected(false);

    if (socket.connected) {
      queueMicrotask(() => setIsConnected(true));
    }

    if (conversationId) {
      joinConversation(conversationId);
    }

    const handleNewMessage = (raw: unknown) => {
      if (!raw || typeof raw !== "object") return;
      const data = raw as Record<string, unknown>;

      const rawConvId = String(
        data.conversationId || data.conversation || data.convId || ""
      );
      if (conversationId && rawConvId && rawConvId !== conversationId) {
        return;
      }

      const normalized: ChatMessage = {
        id: String(data.id || data._id || `msg_${Date.now()}`),
        conversationId: rawConvId || conversationId || "",
        senderId: String(data.senderId || data.userId || ""),
        senderName: String(
          data.senderName ||
          (data.sender as { displayName?: string })?.displayName ||
          (data.sender as { fullName?: string })?.fullName ||
          "Người dùng"
        ),
        text: String(data.content || data.text || data.message || ""),
        createdAt: String(data.createdAt || new Date().toISOString()),
      };

      onNewMessageRef.current?.(normalized);
    };

    const handleTyping = (raw: unknown) => {
      const data = (raw || {}) as {
        userId?: string;
        senderId?: string;
        username?: string;
        senderName?: string;
        conversationId?: string;
      };
      if (conversationId && data?.conversationId && data.conversationId !== conversationId) {
        return;
      }

      setIsOtherTyping(true);
      const name = data?.senderName || data?.username || "Đối phương";
      setTypingUser(name);
      onTypingRef.current?.({
        userId: data.senderId || data.userId,
        username: name,
        conversationId: data.conversationId,
        isTyping: true,
      });

      if (incomingTypingTimeoutRef.current) {
        clearTimeout(incomingTypingTimeoutRef.current);
      }
      incomingTypingTimeoutRef.current = setTimeout(() => {
        setIsOtherTyping(false);
        setTypingUser(null);
        onTypingRef.current?.({
          userId: data.senderId || data.userId,
          username: name,
          conversationId: data.conversationId,
          isTyping: false,
        });
      }, 3000);
    };

    const handleStopTyping = (raw: unknown) => {
      const data = (raw || {}) as {
        userId?: string;
        senderId?: string;
        username?: string;
        senderName?: string;
        conversationId?: string;
      };
      if (conversationId && data?.conversationId && data.conversationId !== conversationId) {
        return;
      }

      if (incomingTypingTimeoutRef.current) {
        clearTimeout(incomingTypingTimeoutRef.current);
      }
      setIsOtherTyping(false);
      setTypingUser(null);
      onTypingRef.current?.({
        userId: data.senderId || data.userId,
        username: data.senderName || data.username,
        conversationId: data.conversationId,
        isTyping: false,
      });
    };

    const handleUserStatusChanged = (raw: unknown) => {
      if (!raw || typeof raw !== "object") return;
      const data = raw as Record<string, unknown>;
      const uid = String(data.userId || data.uid || data.id || "");
      if (!uid) return;

      const isOnline = Boolean(
        data.isOnline ?? data.online ?? (data.status === "online")
      );
      setOnlineUsers((prev) => ({
        ...prev,
        [uid]: isOnline,
      }));

      onUserStatusChangedRef.current?.({
        userId: uid,
        isOnline,
        lastActiveAt: data.lastActiveAt as string | Date | undefined,
      });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("new_message", handleNewMessage);
    socket.on("new-message", handleNewMessage);
    socket.on("typing", handleTyping);
    socket.on("typing_start", handleTyping);
    socket.on("stop_typing", handleStopTyping);
    socket.on("stop-typing", handleStopTyping);
    socket.on("typing_stop", handleStopTyping);
    socket.on("user_status_changed", handleUserStatusChanged);

    return () => {
      if (conversationId) {
        leaveConversation(conversationId);
      }
      if (incomingTypingTimeoutRef.current) {
        clearTimeout(incomingTypingTimeoutRef.current);
      }
      if (outgoingTypingDebounceTimerRef.current) {
        clearTimeout(outgoingTypingDebounceTimerRef.current);
      }
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("new_message", handleNewMessage);
      socket.off("new-message", handleNewMessage);
      socket.off("typing", handleTyping);
      socket.off("typing_start", handleTyping);
      socket.off("stop_typing", handleStopTyping);
      socket.off("stop-typing", handleStopTyping);
      socket.off("typing_stop", handleStopTyping);
      socket.off("user_status_changed", handleUserStatusChanged);
    };
  }, [enabled, conversationId]);

  const sendMessage = useCallback(
    (payload: { content: string; recipientId?: string }): boolean => {
      if (!conversationId) return false;
      if (outgoingTypingDebounceTimerRef.current) {
        clearTimeout(outgoingTypingDebounceTimerRef.current);
        outgoingTypingDebounceTimerRef.current = null;
      }
      if (isLocallyTypingRef.current) {
        isLocallyTypingRef.current = false;
        emitTypingStop(conversationId);
        emitChatTyping(conversationId, false);
      }

      return emitChatMessage({
        conversationId,
        content: payload.content,
        recipientId: payload.recipientId,
      });
    },
    [conversationId]
  );

  const sendTyping = useCallback(
    (isTyping: boolean = true) => {
      if (!conversationId) return;

      if (isTyping) {
        if (!isLocallyTypingRef.current) {
          isLocallyTypingRef.current = true;
          emitTypingStart(conversationId);
          emitChatTyping(conversationId, true);
        }

        if (outgoingTypingDebounceTimerRef.current) {
          clearTimeout(outgoingTypingDebounceTimerRef.current);
        }

        outgoingTypingDebounceTimerRef.current = setTimeout(() => {
          isLocallyTypingRef.current = false;
          emitTypingStop(conversationId);
          emitChatTyping(conversationId, false);
          outgoingTypingDebounceTimerRef.current = null;
        }, 1500);
      } else {
        if (outgoingTypingDebounceTimerRef.current) {
          clearTimeout(outgoingTypingDebounceTimerRef.current);
          outgoingTypingDebounceTimerRef.current = null;
        }
        if (isLocallyTypingRef.current) {
          isLocallyTypingRef.current = false;
          emitTypingStop(conversationId);
          emitChatTyping(conversationId, false);
        }
      }
    },
    [conversationId]
  );

  const isUserOnline = useCallback(
    (userId: string): boolean => {
      if (!userId) return false;
      return Boolean(onlineUsers[userId]);
    },
    [onlineUsers]
  );

  const joinRoom = useCallback((id: string) => {
    joinConversation(id);
  }, []);

  const leaveRoom = useCallback((id: string) => {
    leaveConversation(id);
  }, []);

  return {
    isConnected,
    sendMessage,
    sendTyping,
    joinRoom,
    leaveRoom,
    isOtherTyping,
    typingUser,
    onlineUsers,
    isUserOnline,
  };
}

export default useChatSocket;
