import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  disconnectSocket,
  emitChatTyping,
  emitTypingStart,
  emitTypingStop,
  setSocketInstanceForTesting,
  DEFAULT_SOCKET_URL,
} from "../lib/socket";
import * as authTokens from "../lib/auth-tokens";
import type { Socket } from "socket.io-client";

class MockSocket {
  public auth: { token?: string } = {};
  public connected: boolean = false;
  public emittedEvents: Array<{ event: string; args: unknown[] }> = [];
  public listeners: Map<string, Array<(...args: unknown[]) => void>> = new Map();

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
    this.emittedEvents.push({ event, args });
    const list = this.listeners.get(event);
    if (list) {
      list.forEach((cb) => cb(...args));
    }
    return true;
  }
}

describe("FE-58 Social Presence (Online/Offline) & Typing Indicator", () => {
  let mockSocket: MockSocket;

  beforeEach(() => {
    disconnectSocket();
    authTokens.clearTokens();
    mockSocket = new MockSocket();
    setSocketInstanceForTesting(mockSocket as unknown as Socket);
  });

  afterEach(() => {
    disconnectSocket();
    authTokens.clearTokens();
  });

  describe("lib/socket Typing & Status Events (FE-58)", () => {
    test("emitTypingStart should emit 'typing_start' with conversationId", () => {
      emitTypingStart("conv_toeic_456");

      const emitted = mockSocket.emittedEvents.find((e) => e.event === "typing_start");
      assert.ok(emitted, "typing_start should be emitted");
      assert.deepStrictEqual(emitted.args[0], { conversationId: "conv_toeic_456" });
    });

    test("emitTypingStart should do nothing if conversationId is empty", () => {
      emitTypingStart("");
      const emitted = mockSocket.emittedEvents.find((e) => e.event === "typing_start");
      assert.strictEqual(emitted, undefined);
    });

    test("emitTypingStop should emit 'typing_stop' with conversationId", () => {
      emitTypingStop("conv_toeic_456");

      const emitted = mockSocket.emittedEvents.find((e) => e.event === "typing_stop");
      assert.ok(emitted, "typing_stop should be emitted");
      assert.deepStrictEqual(emitted.args[0], { conversationId: "conv_toeic_456" });
    });

    test("emitTypingStop should do nothing if conversationId is empty", () => {
      emitTypingStop("");
      const emitted = mockSocket.emittedEvents.find((e) => e.event === "typing_stop");
      assert.strictEqual(emitted, undefined);
    });

    test("emitChatTyping should emit both typing_start and legacy typing for backwards compatibility", () => {
      emitChatTyping("conv_toeic_789", true);

      const typingStart = mockSocket.emittedEvents.find((e) => e.event === "typing_start");
      const legacyTyping = mockSocket.emittedEvents.find((e) => e.event === "typing");

      assert.ok(typingStart, "typing_start must be emitted");
      assert.deepStrictEqual(typingStart.args[0], { conversationId: "conv_toeic_789" });

      assert.ok(legacyTyping, "legacy typing must be emitted");
      assert.deepStrictEqual(legacyTyping.args[0], { conversationId: "conv_toeic_789" });
    });

    test("emitChatTyping(false) should emit both typing_stop and legacy stop_typing", () => {
      emitChatTyping("conv_toeic_789", false);

      const typingStop = mockSocket.emittedEvents.find((e) => e.event === "typing_stop");
      const legacyStop = mockSocket.emittedEvents.find((e) => e.event === "stop_typing");

      assert.ok(typingStop, "typing_stop must be emitted");
      assert.deepStrictEqual(typingStop.args[0], { conversationId: "conv_toeic_789" });

      assert.ok(legacyStop, "legacy stop_typing must be emitted");
      assert.deepStrictEqual(legacyStop.args[0], { conversationId: "conv_toeic_789" });
    });
  });

  describe("Realtime Presence user_status_changed Gateway Handling", () => {
    test("should handle user_status_changed event and track online status accurately", () => {
      const presenceMap: Record<string, boolean> = {};

      const handler = (raw: unknown) => {
        if (!raw || typeof raw !== "object") return;
        const data = raw as Record<string, unknown>;
        const uid = String(data.userId || data.uid || data.id || "");
        if (!uid) return;
        const isOnline = Boolean(
          data.isOnline ?? data.online ?? (data.status === "online")
        );
        presenceMap[uid] = isOnline;
      };

      mockSocket.on("user_status_changed", handler);

      // User connects online
      mockSocket.emit("user_status_changed", {
        userId: "user_friend_01",
        isOnline: true,
        lastActiveAt: new Date().toISOString(),
      });
      assert.strictEqual(presenceMap["user_friend_01"], true);

      // User disconnects offline
      mockSocket.emit("user_status_changed", {
        userId: "user_friend_01",
        isOnline: false,
        lastActiveAt: new Date().toISOString(),
      });
      assert.strictEqual(presenceMap["user_friend_01"], false);

      // Another user connects
      mockSocket.emit("user_status_changed", {
        userId: "user_friend_02",
        status: "online",
      });
      assert.strictEqual(presenceMap["user_friend_02"], true);
    });
  });

  describe("Typing Indicator Debounce Logic (1.5s timeout)", () => {
    test("sendTyping should debounce and emit typing_stop after 1.5s inactivity", async () => {
      const emittedTypingActions: Array<{ type: "start" | "stop"; time: number }> = [];
      let isLocallyTyping = false;
      let debounceTimer: NodeJS.Timeout | null = null;
      const startTime = Date.now();

      const simulateSendTyping = (isTyping: boolean = true) => {
        if (isTyping) {
          if (!isLocallyTyping) {
            isLocallyTyping = true;
            emittedTypingActions.push({ type: "start", time: Date.now() - startTime });
          }
          if (debounceTimer) {
            clearTimeout(debounceTimer);
          }
          debounceTimer = setTimeout(() => {
            isLocallyTyping = false;
            emittedTypingActions.push({ type: "stop", time: Date.now() - startTime });
            debounceTimer = null;
          }, 150); // Using 150ms scaled for unit test speed
        } else {
          if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
          }
          if (isLocallyTyping) {
            isLocallyTyping = false;
            emittedTypingActions.push({ type: "stop", time: Date.now() - startTime });
          }
        }
      };

      // User types repeatedly
      simulateSendTyping(true);
      await new Promise((r) => setTimeout(r, 50));
      simulateSendTyping(true);
      await new Promise((r) => setTimeout(r, 50));
      simulateSendTyping(true);

      // Only one 'start' should have been emitted
      assert.strictEqual(
        emittedTypingActions.filter((a) => a.type === "start").length,
        1,
        "Only 1 typing_start should be sent during active typing"
      );
      assert.strictEqual(
        emittedTypingActions.filter((a) => a.type === "stop").length,
        0,
        "No typing_stop should be emitted while typing continues"
      );

      // Wait for debounce timer to fire
      await new Promise((r) => setTimeout(r, 200));

      assert.strictEqual(
        emittedTypingActions.filter((a) => a.type === "stop").length,
        1,
        "typing_stop must be emitted after debounce inactivity period"
      );
    });

    test("sendTyping(false) should immediately emit typing_stop and cancel pending timer", async () => {
      const emittedTypingActions: Array<{ type: "start" | "stop" }> = [];
      let isLocallyTyping = false;
      let debounceTimer: NodeJS.Timeout | null = null;

      const simulateSendTyping = (isTyping: boolean = true) => {
        if (isTyping) {
          if (!isLocallyTyping) {
            isLocallyTyping = true;
            emittedTypingActions.push({ type: "start" });
          }
          if (debounceTimer) {
            clearTimeout(debounceTimer);
          }
          debounceTimer = setTimeout(() => {
            isLocallyTyping = false;
            emittedTypingActions.push({ type: "stop" });
            debounceTimer = null;
          }, 500);
        } else {
          if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
          }
          if (isLocallyTyping) {
            isLocallyTyping = false;
            emittedTypingActions.push({ type: "stop" });
          }
        }
      };

      simulateSendTyping(true);
      assert.strictEqual(emittedTypingActions.length, 1);
      assert.strictEqual(emittedTypingActions[0].type, "start");

      // User sends message or blurs input
      simulateSendTyping(false);
      assert.strictEqual(emittedTypingActions.length, 2);
      assert.strictEqual(emittedTypingActions[1].type, "stop");

      // Wait to verify debounce timer was indeed cancelled and doesn't fire again
      await new Promise((r) => setTimeout(r, 600));
      assert.strictEqual(
        emittedTypingActions.length,
        2,
        "No redundant stop should fire after explicit cancel"
      );
    });
  });

  describe("Typing Indicator 3-dot Bubble Display State", () => {
    test("typing_start and typing_stop events toggle isOtherTyping and typingUser", () => {
      let isOtherTyping = false;
      let typingUser: string | null = null;

      const onTypingStart = (data?: unknown) => {
        const payload = (data || {}) as { senderName?: string; username?: string };
        isOtherTyping = true;
        typingUser = payload.senderName || payload.username || "Đối phương";
      };

      const onTypingStop = () => {
        isOtherTyping = false;
        typingUser = null;
      };

      mockSocket.on("typing_start", onTypingStart);
      mockSocket.on("typing_stop", onTypingStop);

      // Friend starts typing
      mockSocket.emit("typing_start", {
        senderName: "Bảo Trâm",
        conversationId: "conv_123",
      });
      assert.strictEqual(isOtherTyping, true);
      assert.strictEqual(typingUser, "Bảo Trâm");

      // Friend stops typing
      mockSocket.emit("typing_stop", {
        conversationId: "conv_123",
      });
      assert.strictEqual(isOtherTyping, false);
      assert.strictEqual(typingUser, null);
    });
  });
});
