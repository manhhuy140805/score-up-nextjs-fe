import fs from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";
import assert from "node:assert/strict";

const communityPagePath = path.resolve(process.cwd(), "app/community/page.tsx");

describe("Community Chat & Friends Page Redesign (Tailwind v4 / ScoreUp Design System)", () => {
  const src = fs.readFileSync(communityPagePath, "utf8");

  test("removes all legacy retro classes and inline style={{}} attributes", () => {
    assert.doesNotMatch(src, /style=\{\{/);
    assert.doesNotMatch(src, /\bbtn-lime\b/);
    assert.doesNotMatch(src, /\bbtn-outline\b/);
    assert.doesNotMatch(src, /\bpositivus-input\b/);
    assert.doesNotMatch(src, /\bchat-main-grid\b/);
    assert.doesNotMatch(src, /var\(--color-dark\)/);
  });

  test("implements ScoreUp two-column responsive layout and sidebar sections", () => {
    assert.match(src, /h-\[calc\(100dvh-64px\)\]/);
    assert.match(src, /md:h-\[calc\(100dvh-96px\)\]/);
    assert.match(src, /rounded-3xl border border-slate-200\/90 shadow-sm flex flex-col md:flex-row overflow-hidden/);
    assert.match(src, /Tin nhắn & Bạn bè/);
    assert.match(src, /sidebarTab === "conversations"/);
    assert.match(src, /sidebarTab === "friends"/);
    assert.match(src, /sidebarTab === "suggestions"/);
    assert.match(src, /bg-amber-50\/90 border border-amber-200 rounded-2xl p-3/);
    assert.match(src, /bg-slate-200\/60 p-1 rounded-xl flex gap-1 mb-2/);
    assert.match(src, /bg-blue-50\/80 border-blue-200\/60 shadow-2xs/);
  });

  test("implements ScoreUp chat window bubbles, typing indicator, input bar, empty and guest states", () => {
    assert.match(src, /bg-\[#0B2F64\] text-white rounded-2xl rounded-tr-xs/);
    assert.match(src, /bg-white border border-slate-200\/80 text-slate-800 rounded-2xl rounded-tl-xs/);
    assert.match(src, /chat-typing-dot/);
    assert.match(src, /w-10 h-10 rounded-full bg-\[#0B2F64\] text-white flex items-center justify-center/);
    assert.match(src, /w-18 h-18 rounded-3xl bg-blue-50 text-\[#0B2F64\]/);
    assert.match(src, /Chọn một cuộc trò chuyện/);
    assert.match(src, /href="\/login\?redirect=\/community"/);
    assert.match(src, /href="\/register\?redirect=\/community"/);
  });

  test("preserves all real-time socket, REST social/chat hooks and event handlers", () => {
    const requiredSymbols = [
      "useChatSocket",
      "subscribeFriendRequests",
      "subscribeConversations",
      "subscribeMessages",
      "sendMessage",
      "loadFriends",
      "handleStartChatWithFriend",
      "handleUnfriend",
      "handleSearch",
      "handleSendRequest",
      "handleRespond",
      "handleSendMessage",
      "handleLoadOlderMessages",
      "handleScrollMessages",
      "mobileView",
    ];

    for (const symbol of requiredSymbols) {
      assert.ok(src.includes(symbol), `Expected ${communityPagePath} to preserve ${symbol}`);
    }
  });
});
