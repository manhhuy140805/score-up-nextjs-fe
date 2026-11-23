import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  getSocket,
  disconnectSocket,
  joinConversation,
  leaveConversation,
  emitChatMessage,
  emitChatTyping,
  setSocketInstanceForTesting,
  DEFAULT_SOCKET_URL,
} from "../lib/socket";
import {
  sendMessage,
  searchUsers,
  subscribeMessages,
  subscribeConversations,
} from "../lib/chat";
import * as authTokens from "../lib/auth-tokens";
import { api } from "../lib/api-client";
import type { Socket } from "socket.io-client";
import { ChatMessage, Conversation, UserProfile } from "../types";

class MockSocket {
  public auth: { token?: string } = {};
  public connected: boolean = false;
  public emittedEvents: Array<{ event: string; args: unknown[] }> = [];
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
    this.emittedEvents.push({ event, args });
    const list = this.listeners.get(event);
    if (list) {
      list.forEach((cb) => cb(...args));
    }
    return true;
  }
}

describe("Chat Realtime Socket Gateway & Chat Helpers (FE-15)", () => {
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

  describe("lib/socket chat helpers", () => {
    test("joinConversation should emit 'join_conversation' with conversationId", () => {
      joinConversation("conv_123");

      const emitted = mockSocket.emittedEvents.find(
        (e) => e.event === "join_conversation"
      );
      assert.ok(emitted);
      assert.deepStrictEqual(emitted.args[0], { conversationId: "conv_123" });
    });

    test("leaveConversation should emit 'leave_conversation' with conversationId", () => {
      leaveConversation("conv_123");

      const emitted = mockSocket.emittedEvents.find(
        (e) => e.event === "leave_conversation"
      );
      assert.ok(emitted);
      assert.deepStrictEqual(emitted.args[0], { conversationId: "conv_123" });
    });

    test("emitChatMessage should emit 'send_message' with content and recipientId", () => {
      const result = emitChatMessage({
        conversationId: "conv_123",
        content: "Chào bạn học TOEIC!",
        recipientId: "user_456",
      });

      assert.strictEqual(result, true);
      const emitted = mockSocket.emittedEvents.find(
        (e) => e.event === "send_message"
      );
      assert.ok(emitted);
      const payload = emitted.args[0] as Record<string, unknown>;
      assert.strictEqual(payload.conversationId, "conv_123");
      assert.strictEqual(payload.content, "Chào bạn học TOEIC!");
      assert.strictEqual(payload.recipientId, "user_456");
    });

    test("emitChatMessage should return false for blank content or missing conversationId", () => {
      const r1 = emitChatMessage({ conversationId: "", content: "hello" });
      const r2 = emitChatMessage({ conversationId: "conv_1", content: "   " });
      assert.strictEqual(r1, false);
      assert.strictEqual(r2, false);
    });

    test("emitChatTyping should emit 'typing' and 'stop_typing'", () => {
      emitChatTyping("conv_123", true);
      emitChatTyping("conv_123", false);

      const typingEvent = mockSocket.emittedEvents.find((e) => e.event === "typing");
      const stopTypingEvent = mockSocket.emittedEvents.find((e) => e.event === "stop_typing");

      assert.ok(typingEvent);
      assert.deepStrictEqual(typingEvent.args[0], { conversationId: "conv_123" });

      assert.ok(stopTypingEvent);
      assert.deepStrictEqual(stopTypingEvent.args[0], { conversationId: "conv_123" });
    });
  });

  describe("Realtime Message Event Handling in lib/chat", () => {
    let originalGet: typeof api.get;
    let originalPost: typeof api.post;

    beforeEach(() => {
      originalGet = api.get;
      originalPost = api.post;
    });

    afterEach(() => {
      api.get = originalGet;
      api.post = originalPost;
    });

    test("subscribeMessages should receive 'new_message' and invoke callback with normalized message", async () => {
      api.get = (async () => []) as unknown as typeof api.get;

      let receivedMessages: ChatMessage[] = [];
      const unsub = subscribeMessages("conv_target_1", 25, (msgs) => {
        receivedMessages = msgs;
      });

      // Verify room was joined
      const joined = mockSocket.emittedEvents.find(
        (e) => e.event === "join_conversation"
      );
      assert.ok(joined);
      assert.deepStrictEqual(joined.args[0], { conversationId: "conv_target_1" });

      // Emit new_message from server
      mockSocket.emit("new_message", {
        id: "msg_socket_001",
        conversationId: "conv_target_1",
        senderId: "user_partner",
        senderName: "Bảo Trâm",
        content: "Hôm nay bạn giải đề số mấy rồi?",
        createdAt: "2026-11-24T00:00:00.000Z",
      });

      assert.strictEqual(receivedMessages.length, 1);
      assert.strictEqual(receivedMessages[0].id, "msg_socket_001");
      assert.strictEqual(receivedMessages[0].text, "Hôm nay bạn giải đề số mấy rồi?");
      assert.strictEqual(receivedMessages[0].senderName, "Bảo Trâm");

      unsub();
    });

    test("subscribeMessages should ignore messages from different conversation", async () => {
      api.get = (async () => []) as unknown as typeof api.get;

      let messageCount = 0;
      const unsub = subscribeMessages("conv_active", 25, () => {
        messageCount += 1;
      });

      mockSocket.emit("new_message", {
        id: "msg_other",
        conversationId: "conv_different",
        content: "Tin nhắn cho người khác",
      });

      assert.strictEqual(messageCount, 0);
      unsub();
    });

    test("sendMessage in lib/chat should emit send_message and post to REST API", async () => {
      let postedUrl = "";
      let postedBody: Record<string, unknown> | undefined;

      api.post = (async (url: string, body?: unknown) => {
        postedUrl = url;
        postedBody = body as Record<string, unknown>;
        return { success: true };
      }) as unknown as typeof api.post;

      const success = await sendMessage("conv_abc", "Xin chào!", "user_xyz");

      assert.strictEqual(success, true);
      assert.strictEqual(postedUrl, "/social/conversations/conv_abc/messages");
      assert.strictEqual(postedBody?.content, "Xin chào!");

      const emitted = mockSocket.emittedEvents.find((e) => e.event === "send_message");
      assert.ok(emitted);
      const socketPayload = emitted.args[0] as Record<string, unknown>;
      assert.strictEqual(socketPayload.conversationId, "conv_abc");
      assert.strictEqual(socketPayload.content, "Xin chào!");
      assert.strictEqual(socketPayload.recipientId, "user_xyz");
    });

    test("searchUsers in lib/chat should call searchUsersApi and filter out currentUserId", async () => {
      const mockUsers: UserProfile[] = [
        { uid: "user_me", displayName: "Tôi", username: "toi" },
        { uid: "user_friend", displayName: "Bạn học A", username: "ban_hoc" },
      ];

      api.get = (async (url: string) => {
        if (url.includes("/users/search")) {
          return mockUsers;
        }
        return [];
      }) as unknown as typeof api.get;

      const results = await searchUsers("Bạn", "user_me");
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].uid, "user_friend");
    });

    test("subscribeConversations should fetch conversations and reload on socket 'conversation_updated'", async () => {
      let getCallCount = 0;
      api.get = (async () => {
        getCallCount += 1;
        return [
          {
            id: "conv_test",
            participants: ["u1", "u2"],
            participantProfiles: {},
            updatedAt: "2026-11-24T00:00:00Z",
          },
        ] as Conversation[];
      }) as unknown as typeof api.get;

      let loadedConvs: Conversation[] = [];
      const unsub = subscribeConversations((convs) => {
        loadedConvs = convs;
      });

      // Allow microtask
      await new Promise((r) => setTimeout(r, 10));
      assert.strictEqual(getCallCount, 1);
      assert.strictEqual(loadedConvs.length, 1);

      // Trigger socket event
      mockSocket.emit("conversation_updated");
      await new Promise((r) => setTimeout(r, 10));
      assert.strictEqual(getCallCount, 2);

      unsub();
    });
  });
});
