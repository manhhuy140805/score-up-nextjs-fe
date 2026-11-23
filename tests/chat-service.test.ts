import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  chatService,
  fetchConversations,
  createConversation,
  fetchMessages,
  sendMessageRest,
  normalizeChatMessage,
  normalizeConversation,
} from "../services/chat.service";
import { api, AppException } from "../lib/api-client";
import { Conversation, ChatMessage } from "../types";

describe("chatService - Conversations & Messages REST API (FE-14)", () => {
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

  describe("normalizeChatMessage & normalizeConversation", () => {
    test("normalizeChatMessage should provide safe defaults", () => {
      const msg = normalizeChatMessage({
        content: "Xin chào từ REST API!",
      });

      assert.ok(msg.id);
      assert.strictEqual(msg.text, "Xin chào từ REST API!");
      assert.strictEqual(msg.content, "Xin chào từ REST API!");
      assert.strictEqual(msg.senderName, "Người dùng");
      assert.ok(msg.createdAt);
    });

    test("normalizeChatMessage should extract sender name from sender object", () => {
      const msg = normalizeChatMessage({
        id: "msg_custom",
        convId: "conv_123",
        message: "Luyện Part 5 nào",
        sender: {
          id: "user_lan",
          displayName: "Ngọc Lan",
        },
      });

      assert.strictEqual(msg.id, "msg_custom");
      assert.strictEqual(msg.conversationId, "conv_123");
      assert.strictEqual(msg.senderId, "user_lan");
      assert.strictEqual(msg.senderName, "Ngọc Lan");
      assert.strictEqual(msg.text, "Luyện Part 5 nào");
    });

    test("normalizeConversation should format participants and profiles", () => {
      const conv = normalizeConversation({
        id: "conv_789",
        participants: ["u1", "u2"],
        participantProfiles: {
          u1: { displayName: "User One", username: "u1" },
        },
        lastMessage: "OK hẹn gặp lại",
      });

      assert.strictEqual(conv.id, "conv_789");
      assert.deepStrictEqual(conv.participants, ["u1", "u2"]);
      assert.strictEqual(conv.participantProfiles.u1.displayName, "User One");
      assert.strictEqual(conv.lastMessage, "OK hẹn gặp lại");
      assert.ok(conv.updatedAt);
    });
  });

  describe("fetchConversations", () => {
    test("should fetch conversations via GET /social/conversations", async () => {
      let calledUrl = "";

      const mockConvs: Conversation[] = [
        {
          id: "conv_1",
          participants: ["user_me", "user_friend"],
          participantProfiles: {
            user_me: { displayName: "Huy", username: "huy" },
            user_friend: { displayName: "Minh", username: "minh" },
          },
          lastMessage: "Chào bạn!",
          updatedAt: "2026-11-24T00:00:00Z",
        },
      ];

      api.get = (async (url: string) => {
        calledUrl = url;
        return mockConvs;
      }) as unknown as typeof api.get;

      const list = await fetchConversations();

      assert.strictEqual(calledUrl, "/social/conversations");
      assert.strictEqual(list.length, 1);
      assert.strictEqual(list[0].id, "conv_1");
      assert.strictEqual(list[0].lastMessage, "Chào bạn!");
    });

    test("should handle response wrapped in { conversations: [...] }", async () => {
      api.get = (async () => {
        return {
          conversations: [
            {
              id: "conv_wrapped",
              participants: ["uA", "uB"],
              updatedAt: "2026-11-24T00:00:00Z",
            },
          ],
        };
      }) as unknown as typeof api.get;

      const list = await chatService.getConversations();
      assert.strictEqual(list.length, 1);
      assert.strictEqual(list[0].id, "conv_wrapped");
    });

    test("should propagate AppException when fetchConversations fails", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load conversations", { status: 500 });
      }) as unknown as typeof api.get;

      await assert.rejects(
        async () => {
          await fetchConversations();
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.message, "Failed to load conversations");
          return true;
        }
      );
    });
  });

  describe("createConversation", () => {
    test("should create conversation via POST /social/conversations", async () => {
      let calledUrl = "";
      let calledBody: Record<string, unknown> | undefined;

      api.post = (async (url: string, body?: unknown) => {
        calledUrl = url;
        calledBody = body as Record<string, unknown>;
        return {
          id: "conv_new_99",
          participants: ["user_me", "user_target"],
          updatedAt: "2026-11-24T00:00:00Z",
        };
      }) as unknown as typeof api.post;

      const conv = await createConversation("user_target");

      assert.strictEqual(calledUrl, "/social/conversations");
      assert.strictEqual(calledBody?.participantId, "user_target");
      assert.strictEqual(calledBody?.recipientId, "user_target");
      assert.strictEqual(conv.id, "conv_new_99");
    });

    test("should throw AppException if participantId is blank", async () => {
      await assert.rejects(
        async () => {
          await createConversation("   ");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_PARTICIPANT_ID");
          return true;
        }
      );
    });
  });

  describe("fetchMessages", () => {
    test("should fetch messages with pagination params via GET /social/conversations/:id/messages", async () => {
      let calledUrl = "";
      let calledConfig: Record<string, unknown> | undefined;

      const mockMessages: ChatMessage[] = [
        {
          id: "m1",
          conversationId: "conv_100",
          senderId: "u1",
          senderName: "Lan",
          text: "Tin nhắn 1",
          createdAt: "2026-11-24T00:00:00Z",
        },
      ];

      api.get = (async (url: string, config?: Record<string, unknown>) => {
        calledUrl = url;
        calledConfig = config;
        return mockMessages;
      }) as unknown as typeof api.get;

      const msgs = await fetchMessages("conv_100", { limit: 20, before: "2026-11-24T00:00:00Z" });

      assert.strictEqual(calledUrl, "/social/conversations/conv_100/messages");
      assert.deepStrictEqual(
        (calledConfig as { params: { limit: number; before: string } }).params,
        { limit: 20, before: "2026-11-24T00:00:00Z" }
      );
      assert.strictEqual(msgs.length, 1);
      assert.strictEqual(msgs[0].text, "Tin nhắn 1");
    });

    test("should throw AppException if conversationId is blank", async () => {
      await assert.rejects(
        async () => {
          await fetchMessages("");
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.code, "INVALID_CONVERSATION_ID");
          return true;
        }
      );
    });
  });

  describe("sendMessageRest", () => {
    test("should send message via POST /social/conversations/:id/messages", async () => {
      let calledUrl = "";
      let calledBody: Record<string, unknown> | undefined;

      api.post = (async (url: string, body?: unknown) => {
        calledUrl = url;
        calledBody = body as Record<string, unknown>;
        return {
          id: "msg_posted_1",
          conversationId: "conv_target",
          senderId: "uMe",
          senderName: "Tôi",
          content: "Tin nhắn REST",
          createdAt: "2026-11-24T00:00:00Z",
        };
      }) as unknown as typeof api.post;

      const msg = await sendMessageRest("conv_target", {
        content: "Tin nhắn REST",
        recipientId: "user_partner",
      });

      assert.strictEqual(calledUrl, "/social/conversations/conv_target/messages");
      assert.strictEqual(calledBody?.content, "Tin nhắn REST");
      assert.strictEqual(calledBody?.recipientId, "user_partner");
      assert.strictEqual(msg.id, "msg_posted_1");
      assert.strictEqual(msg.text, "Tin nhắn REST");
    });

    test("should throw AppException if conversationId or content is empty", async () => {
      await assert.rejects(
        async () => {
          await sendMessageRest("", { content: "valid" });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.code, "INVALID_CONVERSATION_ID");
          return true;
        }
      );

      await assert.rejects(
        async () => {
          await sendMessageRest("conv_ok", { content: "   " });
        },
        (err: unknown) => {
          assert.ok(err instanceof AppException);
          assert.strictEqual(err.code, "EMPTY_MESSAGE_CONTENT");
          return true;
        }
      );
    });
  });
});
