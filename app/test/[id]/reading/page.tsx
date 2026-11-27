"use client";

import React, { use, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  BookOpen,
  Volume2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Sparkles,
  HelpCircle
} from "lucide-react";
import { useReadingSession } from "@/features/reading/hooks/useReadingSession";
import {
  ReadingHeader,
  ReadingSidebar,
  ReadingComprehensionQuestions,
  ContextualLookupPopover
} from "@/features/reading/components";
import { ReadingArticleModal } from "@/features/test-detail/components";
import type { ReadingLevel } from "@/types";

const READING_LEVEL_TABS: { id: ReadingLevel; label: string; shortDesc: string }[] = [
  { id: "A1-A2", label: "A1 - A2", shortDesc: "Cơ bản" },
  { id: "A1-B2", label: "A1 - B2", shortDesc: "Tiêu chuẩn" },
  { id: "B2-C1", label: "B2 - C1", shortDesc: "Nâng cao" },
];

const FONT_SIZE_CLASSES = {
  sm: "text-base leading-relaxed sm:leading-loose",
  base: "text-lg sm:text-[19px] leading-relaxed sm:leading-[2.15rem]",
  lg: "text-xl sm:text-[22px] leading-loose sm:leading-[2.45rem]",
  xl: "text-2xl sm:text-[25px] leading-loose sm:leading-[2.75rem]"
};

function ReadingSessionContent({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const detailId = decodeURIComponent(resolvedParams.id);

  const session = useReadingSession(detailId);
  const [activeRightTab, setActiveRightTab] = useState<"questions" | "vocabs">("questions");

  // Default to vocabulary tab if there are no questions
  useEffect(() => {
    if (session.questions.length === 0 && session.vocabs.length > 0) {
      setActiveRightTab("vocabs");
    }
  }, [session.questions.length, session.vocabs.length]);

  // Auto scroll active sentence into view when sentence index changes
  useEffect(() => {
    if (session.sentences.length === 0) return;
    const el = document.getElementById(`sentence-${session.activeSentenceIndex}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [session.activeSentenceIndex, session.sentences.length]);

  // Loading state
  if (session.loading || session.isAutoGeneratingDefault) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-6 text-center space-y-3">
        <Loader2 size={38} className="animate-spin text-[var(--color-primary)]" />
        <h2 className="text-base font-extrabold text-slate-800">
          {session.isAutoGeneratingDefault
            ? "Đang tự động khởi tạo bài đọc A1-B2 bằng AI..."
            : "Đang nạp bài đọc hiểu ngữ cảnh..."}
        </h2>
        <p className="text-xs text-slate-500">
          {session.isAutoGeneratingDefault
            ? "Hệ thống đang xâu chuỗi các từ vựng học phần thành bài đọc ngữ cảnh phù hợp chuẩn TOEIC."
            : "Hệ thống đang chuẩn bị cấu trúc bài đọc và bộ từ vựng tương tác."}
        </p>
      </div>
    );
  }

  // Error state: No article or Not found
  if (session.error || !session.articleContent) {
    const isNoArticle = session.error === "NO_ARTICLE";
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#0B2F64] border-b border-white/10 shadow-sm p-3 sm:px-6">
          <Link
            href={`/test/${encodeURIComponent(session.id || detailId)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-white/10 bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition shadow-xs"
          >
            <ArrowLeft size={14} />
            <span>Quay lại học phần</span>
          </Link>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/80 mx-auto flex items-center justify-center">
              <AlertCircle size={24} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                {isNoArticle
                  ? "Chưa có bài đọc hiểu ngữ cảnh"
                  : "Không tìm thấy nội dung bài học"}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {session.errorMessage ||
                  (isNoArticle
                    ? "Học phần này hiện chưa được biên soạn bài đọc hiểu ngữ cảnh TOEIC."
                    : "Học phần hoặc đề thi có thể đã bị xóa hoặc đường dẫn không hợp lệ.")}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              {isNoArticle && session.canManage ? (
                <>
                  <button
                    type="button"
                    onClick={() => session.openArticleModalForLevel("A1-B2")}
                    className="w-full py-2.5 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white text-xs font-extrabold transition shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles size={14} />
                    <span>Biên soạn bài đọc bằng AI ngay</span>
                  </button>

                  <ReadingArticleModal
                    isOpen={session.isArticleModalOpen}
                    onClose={() => session.setIsArticleModalOpen(false)}
                    onSave={session.saveArticle}
                    initialArticle={session.currentArticle}
                    articlesByLevel={session.articlesByLevel}
                    initialLevel={session.modalTargetLevel}
                    vocabs={session.vocabs}
                    topicTitle={session.moduleTitle}
                  />
                </>
              ) : (
                <Link
                  href={`/test/${encodeURIComponent(session.id || detailId)}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  <span>Quay lại trang học phần</span>
                </Link>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const fontFamilyClass =
    session.fontFamily === "serif"
      ? "font-serif tracking-normal"
      : "font-sans tracking-tight";

  const fontSizeClass = FONT_SIZE_CLASSES[session.fontSize] || FONT_SIZE_CLASSES.base;

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col text-[#1E293B]">
      {/* 1. STICKY HEADER */}
      <ReadingHeader
        moduleId={session.id}
        moduleTitle={session.moduleTitle}
        articleTitle={session.articleTitle}
        encounteredCount={session.encounteredCount}
        totalVocabsCount={session.totalVocabsCount}
        fontFamily={session.fontFamily}
        onToggleFontFamily={session.toggleFontFamily}
        fontSize={session.fontSize}
        onIncreaseFontSize={session.increaseFontSize}
        onDecreaseFontSize={session.decreaseFontSize}
        isPlayingAudio={session.isPlayingAudio}
        onPlayAudio={() => session.playSentenceAudio()}
        ttsVoice={session.ttsVoice}
        ttsVoices={session.ttsVoices}
        onChangeTtsVoice={session.setTtsVoice}
        ttsPrefetchProgress={session.ttsPrefetchProgress}
        onToggleSidebar={() => session.setIsSidebarOpen((v) => !v)}
        isSidebarOpen={session.isSidebarOpen}
        canManage={session.canManage}
        onOpenArticleModal={() => session.openArticleModalForLevel(session.currentLevel)}
      />

      {/* 2. BODY: SPLIT-SCREEN 2-COLUMN LAYOUT (DESKTOP) / STACKED (MOBILE) */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 sm:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: READING PASSAGE (55-60% on desktop) */}
          <main className="lg:col-span-7 xl:col-span-7 space-y-4">
            <article className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-sm px-4 sm:px-8 py-5 sm:py-8 space-y-6">
              {/* Article Header & Summary */}
              <div className="space-y-4 pb-5 border-b border-[rgba(11,47,100,0.08)]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-blue-50 text-[var(--color-primary)] border border-blue-100 shadow-2xs">
                    <BookOpen size={13} className="text-[var(--color-primary)]" />
                    <span>Đọc hiểu ngữ cảnh TOEIC</span>
                  </span>
                  <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                    &bull; Nhấp vào từ bất kỳ để tra cứu nghĩa và phát âm
                  </span>
                </div>

                {/* CEFR Level Selector Tabs */}
                <div translate="no" className="notranslate select-none pt-1">
                  <div className="flex items-center justify-between mb-1.5 sm:hidden">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Trình độ bài đọc:
                    </span>
                    <span className="text-[11px] font-semibold text-[#0B2F64]">
                      {session.currentLevel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2 sm:flex-wrap">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 hidden sm:inline">
                      Trình độ:
                    </span>
                    {READING_LEVEL_TABS.map(({ id, label, shortDesc }) => {
                      const isCurrent = session.currentLevel === id;
                      const hasArticle = Boolean(session.articlesByLevel[id]?.content);

                      if (hasArticle) {
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => session.handleSelectLevel(id)}
                            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 sm:py-1.5 rounded-xl sm:rounded-full text-xs font-bold transition-all shadow-2xs cursor-pointer text-center ${
                              isCurrent
                                ? "bg-[#0B2F64] text-white ring-2 ring-[#0B2F64]/20 shadow-xs"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900"
                            }`}
                            title={`Chuyển sang bài đọc cấp độ ${label} (${shortDesc})`}
                          >
                            <span className="whitespace-nowrap leading-tight">{label}</span>
                            <span
                              className={`text-[10px] font-medium sm:font-semibold leading-tight ${
                                isCurrent ? "text-white/80" : "text-slate-500"
                              }`}
                            >
                              <span className="sm:hidden">{shortDesc}</span>
                              <span className="hidden sm:inline">({shortDesc})</span>
                            </span>
                          </button>
                        );
                      }

                      if (session.canManage) {
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => session.openArticleModalForLevel(id)}
                            className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 px-2 sm:px-3.5 py-1.5 rounded-xl sm:rounded-full text-xs font-semibold text-slate-600 border border-dashed border-slate-300 hover:border-blue-400 hover:text-[#0B2F64] hover:bg-blue-50/50 transition-all cursor-pointer opacity-80 hover:opacity-100 text-center"
                            title={`Tác giả: Nhấp để biên soạn thêm bài đọc cấp độ ${label}`}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Sparkles size={11} className="text-amber-500 shrink-0" />
                              <span className="whitespace-nowrap leading-tight sm:hidden">+ {label}</span>
                              <span className="whitespace-nowrap leading-tight hidden sm:inline">+ Tạo {label}</span>
                            </span>
                            <span className="text-[10px] text-slate-400 leading-tight sm:hidden">Tạo mới</span>
                          </button>
                        );
                      }

                      return (
                        <div
                          key={id}
                          className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 px-2 sm:px-3.5 py-1.5 rounded-xl sm:rounded-full text-xs font-medium text-slate-400 bg-slate-50 border border-slate-200/60 opacity-40 cursor-not-allowed select-none text-center"
                          title={`Cấp độ ${label} chưa được biên soạn`}
                        >
                          <span className="whitespace-nowrap leading-tight">{label}</span>
                          <span className="text-[10px] leading-tight">(Chưa tạo)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold uppercase text-[var(--color-primary)] tracking-tight leading-snug m-0">
                  {session.articleTitle}
                </h1>
              </div>

              {/* Reading Paragraphs */}
              <div
                id="reading-passage-body"
                onMouseUp={session.handleTextSelection}
                className={`space-y-6 text-[#1E293B] text-justify ${fontFamilyClass} ${fontSizeClass}`}
              >
                {session.paragraphs.map((paragraph) => (
                  <p key={`para-${paragraph.index}`} className="text-justify leading-relaxed sm:leading-[2.2rem]">
                    {paragraph.sentences.map((sentence) => {
                      const isActive = session.activeSentenceIndex === sentence.index;

                      return (
                        <span
                          key={`sent-${sentence.index}`}
                          id={`sentence-${sentence.index}`}
                          data-sentence-index={sentence.index}
                          onClick={() => session.goToSentence(sentence.index)}
                          className={`box-decoration-clone inline transition-all duration-200 rounded-xl px-1.5 py-0.5 mx-0.5 ${
                            isActive
                              ? "ring-2 ring-[var(--color-primary)]/70 bg-blue-50/40 shadow-xs font-normal"
                              : "hover:ring-1 hover:ring-slate-300 hover:bg-slate-100/60 cursor-pointer"
                          }`}
                        >
                          {sentence.tokens.map((token) => {
                            if (token.isWhitespace) {
                              return <span key={token.id}>{token.text}</span>;
                            }

                            if (token.isPunctuation) {
                              return <span key={token.id}>{token.text}</span>;
                            }

                            if (token.isTargetVocab) {
                              return (
                                <mark
                                  key={token.id}
                                  id={token.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    session.handleSelectToken(token, e);
                                  }}
                                  className="box-decoration-clone inline font-bold bg-amber-100/90 text-amber-950 px-1 py-0.5 rounded-md border-b-2 border-amber-400/90 hover:bg-amber-200 hover:border-amber-500 shadow-2xs transition-colors cursor-pointer select-text"
                                  title="Từ vựng học phần - Click để tra cứu nhanh"
                                >
                                  {token.text}
                                </mark>
                              );
                            }

                            // Regular interactive word token
                            return (
                              <span
                                key={token.id}
                                id={token.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  session.handleSelectToken(token, e);
                                }}
                                className="hover:bg-slate-200/70 hover:text-slate-900 rounded px-0.5 transition-colors cursor-pointer select-text"
                                title="Click để tra cứu"
                              >
                                {token.text}
                              </span>
                            );
                          })}
                        </span>
                      );
                    })}
                  </p>
                ))}
              </div>
            </article>

            {/* FLOATING ACTIVE SENTENCE ACTION DOCK (PINNED AT BOTTOM OF SCREEN) */}
            <div
              translate="no"
              className="notranslate select-none fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 lg:left-[30%] lg:-translate-x-1/2 z-30 w-[calc(100%-1.5rem)] sm:w-auto sm:min-w-[420px] max-w-lg flex items-center justify-between gap-2 px-3 sm:px-4 py-2 rounded-full bg-[#0B2F64]/95 backdrop-blur-md border border-white/15 shadow-2xl text-xs font-bold text-white transition-all"
            >
              <div className="flex items-center gap-2 pl-2">
                <span className="text-white/60 text-[11px] font-semibold hidden sm:inline uppercase tracking-wider">
                  Câu đang đọc:
                </span>
                <span className="text-white font-extrabold font-mono text-xs bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15">
                  {session.activeSentenceIndex + 1} <span className="text-white/40">/</span> {session.sentences.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    session.isPlayingAudio ? session.stopAudio() : session.playSentenceAudio()
                  }
                  className={`px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                    session.isPlayingAudio
                      ? "bg-amber-400 text-[#0B2F64] animate-pulse shadow-sm"
                      : "bg-white/15 hover:bg-white/25 text-white border border-white/15"
                  }`}
                  title="Đọc phát âm câu đang chọn (phím Space)"
                >
                  <Volume2
                    size={14}
                    className={session.isPlayingAudio ? "text-[#0B2F64]" : "text-amber-400"}
                  />
                  <span>{session.isPlayingAudio ? "Đang đọc..." : "Nghe câu"}</span>
                </button>

                <div className="h-4 w-px bg-white/20 mx-1" />

                <button
                  type="button"
                  onClick={session.handlePrevSentence}
                  disabled={session.activeSentenceIndex === 0}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-white transition-colors border border-white/10"
                  title="Câu trước (K hoặc ↑)"
                >
                  <ChevronLeft size={16} />
                </button>

                <button
                  type="button"
                  onClick={session.handleNextSentence}
                  disabled={session.activeSentenceIndex >= session.sentences.length - 1}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-white transition-colors border border-white/10"
                  title="Câu kế tiếp (J hoặc ↓)"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </main>

          {/* RIGHT COLUMN: QUESTIONS & VOCABULARY TABS (40-45% on desktop) */}
          <aside className="lg:col-span-5 xl:col-span-5 space-y-4 lg:sticky lg:top-20">
            {/* Tab switch header */}
            <div className="bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveRightTab("questions")}
                className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeRightTab === "questions"
                    ? "bg-[var(--color-primary)] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                <HelpCircle size={15} />
                <span>Câu hỏi đọc hiểu</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeRightTab === "questions"
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/70 text-slate-700"
                  }`}
                >
                  {session.questions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveRightTab("vocabs")}
                className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeRightTab === "vocabs"
                    ? "bg-[var(--color-primary)] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                <BookOpen size={15} />
                <span>Từ vựng bài đọc</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeRightTab === "vocabs"
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/70 text-slate-700"
                  }`}
                >
                  {session.vocabs.length}
                </span>
              </button>
            </div>

            {/* Tab content */}
            <div className="min-h-[420px] max-h-[calc(100vh-10rem)] overflow-y-auto pr-1">
              {activeRightTab === "questions" ? (
                <ReadingComprehensionQuestions
                  questions={session.questions}
                  passageTitle={session.articleTitle}
                />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  <ReadingSidebar
                    vocabs={session.vocabs}
                    encounteredWordIds={session.encounteredWordIds}
                    onSelectVocab={session.scrollToVocab}
                    onToggleWordStatus={session.toggleWordStatus}
                  />
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* MOBILE SIDEBAR DRAWER */}
      {session.isSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={() => session.setIsSidebarOpen(false)}
          />
          <div className="relative ml-auto w-80 sm:w-96 max-w-[85vw] h-full z-10 animate-in slide-in-from-right duration-200">
            <ReadingSidebar
              vocabs={session.vocabs}
              encounteredWordIds={session.encounteredWordIds}
              onSelectVocab={(vocab) => {
                session.scrollToVocab(vocab);
                session.setIsSidebarOpen(false);
              }}
              onCloseMobile={() => session.setIsSidebarOpen(false)}
              onToggleWordStatus={session.toggleWordStatus}
            />
          </div>
        </div>
      )}

      {/* 3. CONTEXTUAL LOOKUP POPOVER */}
      <ContextualLookupPopover
        selectedTarget={session.activeLookupTarget}
        currentSentence={session.sentences[session.activeSentenceIndex]?.text}
        onClose={session.handleCloseLookup}
        onSaveWord={session.canManage ? session.handleSaveWord : undefined}
        onRemoveWord={session.canManage ? session.handleRemoveWord : undefined}
        canManage={session.canManage}
      />

      {/* 4. READING ARTICLE CREATION & REGENERATION MODAL */}
      {session.canManage && (
        <ReadingArticleModal
          isOpen={session.isArticleModalOpen}
          onClose={() => session.setIsArticleModalOpen(false)}
          onSave={session.saveArticle}
          initialArticle={session.currentArticle}
          articlesByLevel={session.articlesByLevel}
          initialLevel={session.modalTargetLevel}
          vocabs={session.vocabs}
          topicTitle={session.moduleTitle}
        />
      )}
    </div>
  );
}

export default function DedicatedReadingPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <Loader2 size={38} className="animate-spin text-[var(--color-primary)]" />
          <h2 className="text-base font-extrabold text-slate-800">
            Đang tải dữ liệu bài đọc...
          </h2>
        </div>
      }
    >
      <ReadingSessionContent params={params} />
    </Suspense>
  );
}
