"use client";

import { useEffect, useState, useCallback } from "react";
import { NotificationItem } from "@/types";
import { connectSocket } from "@/lib/socket";
import { getNotifications } from "@/services/notification.service";
import { hasToken } from "@/lib/auth-tokens";

export interface UseNotificationSocketResult {
  unreadCount: number;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
  latestNotification: NotificationItem | null;
  clearLatestNotification: () => void;
  isConnected: boolean;
  refreshUnreadCount: () => Promise<void>;
}

export function useNotificationSocket(enabled: boolean = true): UseNotificationSocketResult {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [latestNotification, setLatestNotification] = useState<NotificationItem | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const refreshUnreadCount = useCallback(async () => {
    if (!hasToken()) return;
    try {
      const items = await getNotifications();
      const count = items.filter((n) => !n.read).length;
      setUnreadCount(count);
    } catch {
      // Graceful error ignore on initial unread count fetch
    }
  }, []);

  const clearLatestNotification = useCallback(() => {
    setLatestNotification(null);
  }, []);

  useEffect(() => {
    if (!enabled || !hasToken()) {
      setIsConnected(false);
      return;
    }

    void refreshUnreadCount();

    const socket = connectSocket();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    const onNotification = (data: NotificationItem) => {
      setUnreadCount((prev) => prev + 1);
      setLatestNotification(data);
    };

    const onUnreadCount = (data: { count?: number; unreadCount?: number }) => {
      const count = typeof data?.count === "number" ? data.count : data?.unreadCount;
      if (typeof count === "number") {
        setUnreadCount(count);
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("notification", onNotification);
    socket.on("unread_count", onUnreadCount);
    socket.on("unread-count", onUnreadCount);

    if (socket.connected) {
      setIsConnected(true);
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("notification", onNotification);
      socket.off("unread_count", onUnreadCount);
      socket.off("unread-count", onUnreadCount);
    };
  }, [enabled, refreshUnreadCount]);

  return {
    unreadCount,
    setUnreadCount,
    latestNotification,
    clearLatestNotification,
    isConnected,
    refreshUnreadCount,
  };
}
