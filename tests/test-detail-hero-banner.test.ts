import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TestDetailHeroBanner from "../features/test-detail/components/TestDetailHeroBanner";
import VocabDetailHeader from "../features/test-detail/components/VocabDetailHeader";
import type { UnifiedStudyData } from "../features/test-detail/hooks/useUnifiedTestDetail";
import {
  resolveHeroActionVisibility,
  resolveToeicHeroMetadata,
} from "../features/test-detail/utils/toeicExamHelpers";

function makeBaseItem(overrides: Partial<UnifiedStudyData> = {}): UnifiedStudyData {
  return {
    id: "test_1",
    rawId: "test_1",
    source: "test",
    isRealExam: true,
    isVocab: false,
    title: "ETS 2022 - TEST 4 - PART 5",
    description: "",
    authorName: "ScoreUp Official",
    isPublic: true,
    isOwner: false,
    canManage: false,
    totalItems: 30,
    vocabs: [],
    mcQuestions: [],
    allowedModes: ["standard_mc_practice", "simulation"],
    ...overrides,
  };
}

test("globals.css wraps base element resets in @layer base so link text-white utilities win", () => {
  const cssPath = path.resolve(process.cwd(), "app/globals.css");
  const css = fs.readFileSync(cssPath, "utf8");
  assert.match(css, /@layer base\s*\{[\s\S]*?a\s*\{[\s\S]*?color:\s*inherit;/);
});

test("resolveToeicHeroMetadata never labels a 30-question Part 5 exam as TOEIC Full Test", () => {
  const meta = resolveToeicHeroMetadata({
    totalQuestions: 30,
    partCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 30, 6: 0, 7: 0 },
    category: "TOEIC Full Test",
  });

  assert.equal(meta.isFullTest, false);
  assert.equal(meta.categoryBadgeLabel, "Luyện đề Part 5");
  assert.equal(meta.partSummaryLabel, "Part 5");
  assert.equal(meta.formatBadgeLabel, "Reading");
});

test("resolveToeicHeroMetadata recognizes 200-question Part 1-7 exam as TOEIC Full Test", () => {
  const meta = resolveToeicHeroMetadata({
    totalQuestions: 200,
    partCounts: { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 },
    category: "ETS 2024",
  });

  assert.equal(meta.isFullTest, true);
  assert.equal(meta.categoryBadgeLabel, "TOEIC Full Test");
  assert.equal(meta.partSummaryLabel, "Part 1–7");
  assert.equal(meta.formatBadgeLabel, "Listening & Reading");
});

test("resolveHeroActionVisibility enforces mutually exclusive Save vs Clone actions", () => {
  const systemTestActions = resolveHeroActionVisibility({
    source: "test",
    isOwner: false,
    canManage: false,
  });
  assert.equal(systemTestActions.showSaveToModule, true);
  assert.equal(systemTestActions.showCloneModule, false);
  assert.equal(systemTestActions.showShare, true);
  assert.equal(systemTestActions.showBookmark, true);

  const communityModuleActions = resolveHeroActionVisibility({
    source: "module",
    isOwner: false,
    canManage: false,
  });
  assert.equal(communityModuleActions.showSaveToModule, false);
  assert.equal(communityModuleActions.showCloneModule, true);
  assert.equal(communityModuleActions.showShare, true);
  assert.equal(communityModuleActions.showBookmark, true);
});

test("TestDetailHeroBanner renders accurate Part 5 real_exam hero without duplicate Save/Clone buttons", () => {
  const noop = () => {};
  const html = renderToStaticMarkup(
    React.createElement(TestDetailHeroBanner, {
      item: makeBaseItem({
        source: "module",
        isRealExam: true,
        isVocab: false,
        isOwner: false,
      }),
      displayTitle: "ETS 2022 - TEST 4 - PART 5",
      isVocab: false,
      isExamLayout: true,
      totalQuestions: 30,
      partCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 30, 6: 0, 7: 0 },
      isSaved: false,
      isCloning: false,
      isUpdatingPublic: false,
      isCopiedShare: false,
      onOpenStudyModal: noop,
      onOpenToeicConfig: noop,
      onToggleBookmark: noop,
      onOpenSaveModal: noop,
      onCloneModule: noop,
      onShare: noop,
      onTogglePublicStatus: noop,
      onOpenSettings: noop,
    })
  );

  assert.match(html, /Luyện đề Part 5/);
  assert.doesNotMatch(html, /TOEIC Full Test/);
  assert.match(html, /Luyện tập \/ Chọn Part/);
  assert.match(html, /Thi thử ngay/);
  assert.match(html, /Chia sẻ/);
  assert.match(html, /Sao chép/);
  assert.doesNotMatch(html, /Lưu học phần/);
  assert.match(html, /whitespace-nowrap/);
});

test("TestDetailHeroBanner renders Full Test badge for 200-question test and vocabulary hero CTAs", () => {
  const noop = () => {};
  const fullHtml = renderToStaticMarkup(
    React.createElement(TestDetailHeroBanner, {
      item: makeBaseItem({
        source: "test",
        title: "ETS 2024 - Test 1",
      }),
      displayTitle: "ETS 2024 - Test 1",
      isVocab: false,
      isExamLayout: true,
      totalQuestions: 200,
      partCounts: { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 },
      isSaved: true,
      isCloning: false,
      isUpdatingPublic: false,
      isCopiedShare: false,
      onOpenStudyModal: noop,
      onOpenToeicConfig: noop,
      onToggleBookmark: noop,
      onOpenSaveModal: noop,
      onCloneModule: noop,
      onShare: noop,
      onTogglePublicStatus: noop,
      onOpenSettings: noop,
    })
  );

  assert.match(fullHtml, /TOEIC Full Test/);
  assert.match(fullHtml, /Part 1–7/);
  assert.match(fullHtml, /Lưu học phần/);
  assert.doesNotMatch(fullHtml, /Sao chép/);

  const vocabHtml = renderToStaticMarkup(
    React.createElement(TestDetailHeroBanner, {
      item: makeBaseItem({
        id: "mod_1",
        rawId: "mod_1",
        source: "module",
        isRealExam: false,
        isVocab: true,
        totalItems: 2,
        vocabs: [
          { id: "1", word: "contract", pos: "n", meaning: "hợp đồng", createdAt: "2026-01-01" },
          { id: "2", word: "deadline", pos: "n", meaning: "hạn chót", createdAt: "2026-01-01" },
        ],
      }),
      displayTitle: "600 Essential TOEIC Words",
      isVocab: true,
      isExamLayout: false,
      totalQuestions: 0,
      partCounts: {},
      isSaved: false,
      isCloning: false,
      isUpdatingPublic: false,
      isCopiedShare: false,
      onOpenStudyModal: noop,
      onOpenToeicConfig: noop,
      onToggleBookmark: noop,
      onOpenSaveModal: noop,
      onCloneModule: noop,
      onShare: noop,
      onTogglePublicStatus: noop,
      onOpenSettings: noop,
    })
  );

  assert.match(vocabHtml, /Học phần Từ vựng/);
  assert.match(vocabHtml, /Bắt đầu làm bài/);
  assert.match(vocabHtml, /Học thích ứng \(Learn\)/);
  assert.match(vocabHtml, /Chia sẻ/);
  assert.match(vocabHtml, /thuật ngữ/);
});

test("VocabDetailHeader renders minimalist box-free header for owner and community vocabulary modules", () => {
  const noop = () => {};
  const ownerHtml = renderToStaticMarkup(
    React.createElement(VocabDetailHeader, {
      item: makeBaseItem({
        id: "mod_vocab_1",
        rawId: "mod_vocab_1",
        source: "module",
        isRealExam: false,
        isVocab: true,
        title: "test 2",
        authorName: "Mạnh Huy",
        isOwner: true,
        canManage: true,
        isPublic: true,
      }),
      displayTitle: "test 2",
      isSaved: false,
      isCloning: false,
      isUpdatingPublic: false,
      isCopiedShare: false,
      onToggleBookmark: noop,
      onCloneModule: noop,
      onShare: noop,
      onTogglePublicStatus: noop,
      onOpenSettings: noop,
    })
  );

  assert.match(ownerHtml, /<header/);
  assert.match(ownerHtml, /test 2/);
  assert.match(ownerHtml, /Tạo bởi:/);
  assert.match(ownerHtml, /Mạnh Huy/);
  assert.match(ownerHtml, /Công Khai/);
  assert.match(ownerHtml, /Lưu học phần/);
  assert.match(ownerHtml, /Chia sẻ/);
  assert.match(ownerHtml, /Thiết lập/);
  assert.doesNotMatch(ownerHtml, /Bắt đầu làm bài/);
  assert.doesNotMatch(ownerHtml, /rounded-2xl border/);

  const guestHtml = renderToStaticMarkup(
    React.createElement(VocabDetailHeader, {
      item: makeBaseItem({
        id: "mod_vocab_2",
        rawId: "mod_vocab_2",
        source: "module",
        isRealExam: false,
        isVocab: true,
        title: "Suffix Rules",
        authorName: "ScoreUp",
        isOwner: false,
        canManage: false,
        isPublic: true,
      }),
      displayTitle: "Suffix Rules",
      isSaved: true,
      isCloning: false,
      isUpdatingPublic: false,
      isCopiedShare: false,
      onToggleBookmark: noop,
      onCloneModule: noop,
      onShare: noop,
      onTogglePublicStatus: noop,
      onOpenSettings: noop,
    })
  );

  assert.match(guestHtml, /Đã lưu/);
  assert.match(guestHtml, /Sao chép/);
  assert.match(guestHtml, /Chia sẻ/);
  assert.doesNotMatch(guestHtml, /Công Khai/);
  assert.doesNotMatch(guestHtml, /Thiết lập/);
});
