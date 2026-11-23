"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { ChatMessage } from "@/types";
import {
  connectSocket,
  joinConversation,
  leaveConversation,
  emitChatMessage,
  emitChatTyping,
} from "@/lib/socket";
import { hasToken } from "@/lib/auth-tokens";

export interface UseChatSocketOptions {
  conversationId?: string | null;
  onNewMessage?: (message: ChatMessage) => void;
  onTyping?: (data: { userId?: string; username?: string; conversationId?: string; isTyping?: boolean }) => void;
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
}

export function useChatSocket({
  conversationId,
  onNewMessage,
  onTyping,
  enabled = true,
}: UseChatSocketOptions = {}): UseChatSocketResult {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isOtherTyping, setIsOtherTyping] = useState<boolean>(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);

  const onNewMessageRef = useRef(onNewMessage);
  const onTypingRef = useRef(onTyping);

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
    onTypingRef.current = onTyping;
  }, [onNewMessage, onTyping]);

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!enabled || !hasToken()) {
      setIsConnected(false);
      return;
    }

    const socket = connectSocket();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    if (socket.connected) {
      setIsConnected(true);
    }

    if (conversationId) {
      joinConversation(conversationId);
    }

    const handleNewMessage = (raw: unknown) => {
      if (!raw || typeof raw !== "object") return;
      const data = raw as Record<string, unknown>;

      const rawConvId = String(data.conversationId || data.convId || "");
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
      const data = raw as { userId?: string; username?: string; conversationId?: string };
      if (conversationId && data?.conversationId && data.conversationId !== conversationId) {
        return;
      }

      setIsOtherTyping(true);
      setTypingUser(data?.username || "Đối phương");
      onTypingRef.current?.({ ...data, isTyping: true });

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        setIsOtherTyping(false);
        setTypingUser(null);
        onTypingRef.current?.({ ...data, isTyping: false });
      }, 3000);
    };

    const handleStopTyping = (raw: unknown) => {
      const data = raw as { userId?: string; username?: string; conversationId?: string };
      if (conversationId && data?.conversationId && data.conversationId !== conversationId) {
        return;
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      setIsOtherTyping(false);
      setTypingUser(null);
      onTypingRef.current?.({ ...data, isTyping: false });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("new_message", handleNewMessage);
    socket.on("new-message", handleNewMessage);
    socket.on("typing", handleTyping);
    socket.on("stop_typing", handleStopTyping);
    socket.on("stop-typing", handleStopTyping);

    return () => {
      if (conversationId) {
        leaveConversation(conversationId);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("new_message", handleNewMessage);
      socket.off("new-message", handleNewMessage);
      socket.off("typing", handleTyping);
      socket.off("stop_typing", handleStopTyping);
      socket.off("stop-typing", handleStopTyping);
    };
  }, [enabled, conversationId]);

  const sendMessage = useCallback(
    (payload: { content: string; recipientId?: string }): boolean => {
      if (!conversationId) return false;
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
      emitChatTyping(conversationId, isTyping);
    },
    [conversationId]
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
  };
}

export default useChatSocket;
