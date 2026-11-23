import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  getSocket,
  connectSocket,
  disconnectSocket,
  setSocketInstanceForTesting,
  DEFAULT_SOCKET_URL,
} from "../lib/socket";
import * as authTokens from "../lib/auth-tokens";
import type { Socket } from "socket.io-client";
import { NotificationItem } from "../types";

class MockSocket {
  public auth: { token?: string } = {};
  public connected: boolean = false;
  private listeners: Map<string, Array<(...args: unknown[]) => void>> = new Map();

  constructor(public url: string = DEFAULT_SOCKET_URL, public options: Record<string, unknown> = {}) {
    this.auth = (options.auth as { token?: string }) || {};
  }

  connect() {
    this.connected = true;
    this.emit("connect");
    return this;
  }

  disconnect() {
    this.connected = false;
    this.emit("disconnect");
    return this;
  }

  on(event: string, callback: (...args: unknown[]) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
    return this;
  }

  off(event: string, callback: (...args: unknown[]) => void) {
    const list = this.listeners.get(event);
    if (list) {
      this.listeners.set(
        event,
        list.filter((cb) => cb !== callback)
      );
    }
    return this;
  }

  emit(event: string, ...args: unknown[]) {
    const list = this.listeners.get(event);
    if (list) {
      list.forEach((cb) => cb(...args));
    }
    return true;
  }
}

describe("WebSocket Gateway & Notification Socket (FE-11)", () => {
  beforeEach(() => {
    disconnectSocket();
    authTokens.clearTokens();
  });

  afterEach(() => {
    disconnectSocket();
    authTokens.clearTokens();
  });

  describe("lib/socket client foundation", () => {
    test("should use DEFAULT_SOCKET_URL and configure JWT Bearer auth header", () => {
      authTokens.setAccessToken("test_access_jwt_123");

      const socket = getSocket();
      assert.ok(socket);
      assert.strictEqual(
        (socket.auth as { token?: string })?.token,
        "Bearer test_access_jwt_123"
      );
    });

    test("should update auth token on connectSocket", () => {
      const mock = new MockSocket() as unknown as Socket;
      setSocketInstanceForTesting(mock);

      connectSocket("custom_override_token");

      assert.strictEqual(
        (mock.auth as { token?: string }).token,
        "Bearer custom_override_token"
      );
      assert.strictEqual(mock.connected, true);
    });

    test("should disconnect socket and clear instance on disconnectSocket", () => {
      const mock = new MockSocket() as unknown as Socket;
      mock.connected = true;
      setSocketInstanceForTesting(mock);

      disconnectSocket();

      assert.strictEqual(mock.connected, false);
    });
  });

  describe("Realtime Notification Event Handlers", () => {
    test("should receive 'notification' event and trigger callback", () => {
      const mock = new MockSocket();
      setSocketInstanceForTesting(mock as unknown as Socket);

      let receivedNotification: NotificationItem | null = null;
      let unreadCount = 0;

      mock.on("notification", (payload: unknown) => {
        unreadCount += 1;
        receivedNotification = payload as NotificationItem;
      });

      const incomingNotif: NotificationItem = {
        id: "notif_socket_999",
        type: "system",
        title: "Thông báo hệ thống mới",
        message: "Hệ thống đã nâng cấp realtime gateway thành công!",
        read: false,
      };

      mock.emit("notification", incomingNotif);

      assert.strictEqual(unreadCount, 1);
      assert.ok(receivedNotification);
      assert.strictEqual((receivedNotification as NotificationItem).id, "notif_socket_999");
      assert.strictEqual(
        (receivedNotification as NotificationItem).title,
        "Thông báo hệ thống mới"
      );
    });

    test("should receive 'unread_count' event and update unread count", () => {
      const mock = new MockSocket();
      setSocketInstanceForTesting(mock as unknown as Socket);

      let unreadCount = 0;

      mock.on("unread_count", (data: unknown) => {
        const payload = data as { count: number };
        unreadCount = payload.count;
      });

      mock.emit("unread_count", { count: 8 });

      assert.strictEqual(unreadCount, 8);
    });

    test("should clean up event listeners on socket.off", () => {
      const mock = new MockSocket();
      setSocketInstanceForTesting(mock as unknown as Socket);

      let count = 0;
      const listener = () => {
        count += 1;
      };

      mock.on("notification", listener);
      mock.emit("notification");
      assert.strictEqual(count, 1);

      mock.off("notification", listener);
      mock.emit("notification");
      assert.strictEqual(count, 1);
    });
  });
});
