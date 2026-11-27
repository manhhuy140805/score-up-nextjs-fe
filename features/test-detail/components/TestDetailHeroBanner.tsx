"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Sparkles,
  Bookmark,
  Rocket,
  Globe,
  Lock,
  GitFork,
  User,
  Settings,
  Play,
  Clock,
  HelpCircle,
  Layers,
  FolderPlus,
  CheckCircle2,
  Share2,
  GraduationCap,
} from "lucide-react";
import type { UnifiedStudyData } from "../hooks/useUnifiedTestDetail";
import {
  computeDefaultToeicMinutes,
  resolveHeroActionVisibility,
  resolveToeicHeroMetadata,
} from "../utils/toeicExamHelpers";

export interface TestDetailHeroBannerProps {
  item: UnifiedStudyData;
  displayTitle: string;
  isVocab: boolean;
  isExamLayout: boolean;
  totalQuestions: number;
  partCounts: Record<number, number>;
  isSaved: boolean;
  isCloning: boolean;
  isUpdatingPublic: boolean;
  isCopiedShare: boolean;
  onOpenStudyModal: () => void;
  onOpenToeicConfig: (mode: "simulation" | "standard_mc_practice") => void;
  onToggleBookmark: () => void;
  onOpenSaveModal: () => void;
  onCloneModule: () => void;
  onShare: () => void;
  onTogglePublicStatus: () => void;
  onOpenSettings: () => void;
}

export default function TestDetailHeroBanner({
  item,
  displayTitle,
  isVocab,
  isExamLayout,
  totalQuestions,
  partCounts,
  isSaved,
  isCloning,
  isUpdatingPublic,
  isCopiedShare,
  onOpenStudyModal,
  onOpenToeicConfig,
  onToggleBookmark,
  onOpenSaveModal,
  onCloneModule,
  onShare,
  onTogglePublicStatus,
  onOpenSettings,
}: TestDetailHeroBannerProps) {
  const heroMeta = resolveToeicHeroMetadata({
    totalQuestions,
    partCounts,
    category: item.rawTestData?.category,
  });
  const actions = resolveHeroActionVisibility(item);

  const countValue = isVocab ? (item.vocabs.length || item.totalItems) : totalQuestions;
  const durationLabel = item.rawTestData?.timeLimit && item.rawTestData.timeLimit > 0
    ? `${item.rawTestData.timeLimit} phút`
    : heroMeta.isFullTest
      ? "120 phút"
      : countValue > 0
        ? `${computeDefaultToeicMinutes(item.rawTestData, countValue, false)} phút`
        : "Linh hoạt";

  const hasQuestions = countValue > 0;
  const simulationHref = `/exam/${encodeURIComponent(item.id)}?mode=simulation&shuffle=false`;
  const learnHref = `/test/${encodeURIComponent(item.rawId)}/learn`;

  const descriptionText = item.description
    ? item.description
    : isVocab
      ? "Bộ học phần từ vựng TOEIC với Flashcard, Học thích ứng và kiểm tra trắc nghiệm nhanh."
      : heroMeta.isFullTest
        ? "Đề thi TOEIC đầy đủ chuẩn Listening & Reading với đồng hồ đếm ngược, phân tích theo Part và lời giải chi tiết."
        : `Bộ câu hỏi thực hành ${heroMeta.partSummaryLabel} hỗ trợ luyện từng phần không giới hạn hoặc thi thử tính giờ.`;

  const utilityButtonBase =
    "inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <section
      aria-label="Thông tin chi tiết đề thi và hành động"
      className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
    >
      {/* Top ScoreUp Navy -> Amber accent hairline */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0B2F64] via-[#17468A] to-[#FFB800]" />

      {/* Subtle decorative radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#0B2F64]/[0.04] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-[#FFB800]/[0.06] blur-3xl"
      />

      <div className="relative p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-[1fr_328px] gap-6 lg:gap-8 items-center">
        {/* LEFT REGION: Badges, Title, Description, Metadata Chips */}
        <div className="min-w-0 space-y-4">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2">
            {isVocab ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/90 text-[#92400E] text-xs font-bold tracking-wide">
                <Sparkles size={13} className="text-[#F59E0B]" />
                <span>Học phần Từ vựng</span>
              </span>
            ) : isExamLayout ? (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold tracking-wide ${
                    heroMeta.isFullTest
                      ? "bg-[#0B2F64] border-[#0B2F64] text-white"
                      : "bg-blue-50 border-blue-200 text-[#0B2F64]"
                  }`}
                >
                  <BookOpen size={13} />
                  <span>{heroMeta.categoryBadgeLabel}</span>
                </span>

                {heroMeta.formatBadgeLabel && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-xs font-semibold">
                    {heroMeta.formatBadgeLabel}
                  </span>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0B2F64] text-xs font-bold tracking-wide">
                <BookOpen size={13} />
                <span>Bộ đề trắc nghiệm</span>
              </span>
            )}

            {item.rawTestData?.difficulty && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold">
                {item.rawTestData.difficulty}
              </span>
            )}

            {item.source === "module" && item.isOwner && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold ${
                  item.isPublic
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-slate-100 border-slate-200 text-slate-600"
                }`}
              >
                {item.isPublic ? <Globe size={12} /> : <Lock size={12} />}
                <span>{item.isPublic ? "Công khai" : "Riêng tư"}</span>
              </span>
            )}
          </div>

          {/* Title & Description */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2F64] tracking-tight leading-snug break-words">
              {displayTitle}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              {descriptionText}
            </p>
          </div>

          {/* Metadata Chips Strip */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-medium text-slate-700">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <User size={14} className="text-[#0B2F64]/70 shrink-0" />
              <span className="truncate max-w-[180px]">{item.authorName || "ScoreUp"}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80">
              <HelpCircle size={14} className="text-[#0B2F64]/70 shrink-0" />
              <span>
                <strong className="font-bold text-slate-900">{countValue}</strong>{" "}
                {isVocab ? "thuật ngữ" : "câu hỏi"}
              </span>
            </span>

            {isExamLayout && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <Clock size={14} className="text-[#0B2F64]/70 shrink-0" />
                  <span>{durationLabel}</span>
                </span>

                {heroMeta.availableParts.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <Layers size={14} className="text-[#0B2F64]/70 shrink-0" />
                    <span>{heroMeta.partSummaryLabel}</span>
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* RIGHT REGION: Fixed-width Balanced Action Panel */}
        <div className="w-full flex flex-col gap-3 lg:border-l lg:border-slate-200/80 lg:pl-7">
          {/* Primary & Secondary CTAs */}
          {isExamLayout ? (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onOpenToeicConfig("standard_mc_practice")}
                disabled={!hasQuestions}
                className="w-full px-5 py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play size={16} className="fill-white shrink-0" />
                <span>Luyện tập / Chọn Part</span>
              </button>

              {hasQuestions ? (
                <Link
                  href={simulationHref}
                  className="w-full px-5 py-2.5 rounded-xl border-2 border-[var(--color-primary)] bg-white hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white text-sm font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Rocket size={15} className="shrink-0" />
                  <span>Thi thử ngay</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full px-5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-400 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed"
                >
                  <Rocket size={15} className="shrink-0" />
                  <span>Chưa có câu hỏi</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onOpenStudyModal}
                disabled={!hasQuestions}
                className="w-full px-5 py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Rocket size={16} className="shrink-0" />
                <span>Bắt đầu làm bài</span>
              </button>

              {isVocab ? (
                hasQuestions ? (
                  <Link
                    href={learnHref}
                    className="w-full px-5 py-2.5 rounded-xl border-2 border-[var(--color-primary)] bg-white hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white text-sm font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <GraduationCap size={16} className="shrink-0" />
                    <span>Học thích ứng (Learn)</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full px-5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-400 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed"
                  >
                    <GraduationCap size={16} className="shrink-0" />
                    <span>Chưa có thuật ngữ</span>
                  </button>
                )
              ) : (
                hasQuestions && (
                  <Link
                    href={simulationHref}
                    className="w-full px-5 py-2.5 rounded-xl border-2 border-[var(--color-primary)] bg-white hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white text-sm font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Play size={15} className="shrink-0" />
                    <span>Thi thử ngay</span>
                  </Link>
                )
              )}
            </div>
          )}

          {/* Compact Secondary Utility Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {actions.showBookmark && (
              <button
                type="button"
                onClick={onToggleBookmark}
                className={`${utilityButtonBase} flex-1 ${
                  isSaved
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Bookmark
                  size={14}
                  className={isSaved ? "fill-amber-500 text-amber-500 shrink-0" : "text-slate-400 shrink-0"}
                />
                <span>{isSaved ? "Đã lưu" : "Lưu"}</span>
              </button>
            )}

            {actions.showSaveToModule && (
              <button
                type="button"
                onClick={onOpenSaveModal}
                className={`${utilityButtonBase} flex-1 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300`}
                title="Lưu đề thi này vào học phần của tôi"
              >
                <FolderPlus size={14} className="text-amber-500 shrink-0" />
                <span>Lưu học phần</span>
              </button>
            )}

            {actions.showCloneModule && (
              <button
                type="button"
                onClick={onCloneModule}
                disabled={isCloning}
                className={`${utilityButtonBase} flex-1 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300`}
                title="Sao chép thành học phần riêng"
              >
                <GitFork size={14} className="text-[#0B2F64] shrink-0" />
                <span>{isCloning ? "Đang chép..." : "Sao chép"}</span>
              </button>
            )}

            {actions.showShare && (
              <button
                type="button"
                onClick={onShare}
                className={`${utilityButtonBase} flex-1 ${
                  isCopiedShare
                    ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {isCopiedShare ? (
                  <>
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Đã chép link</span>
                  </>
                ) : (
                  <>
                    <Share2 size={14} className="text-slate-400 shrink-0" />
                    <span>Chia sẻ</span>
                  </>
                )}
              </button>
            )}

            {actions.showVisibilityToggle && (
              <button
                type="button"
                onClick={onTogglePublicStatus}
                disabled={isUpdatingPublic}
                className={`${utilityButtonBase} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`}
                title="Chuyển đổi trạng thái công khai / riêng tư"
              >
                {item.isPublic ? (
                  <Globe size={14} className="text-emerald-600 shrink-0" />
                ) : (
                  <Lock size={14} className="text-slate-500 shrink-0" />
                )}
                <span>{item.isPublic ? "Công khai" : "Riêng tư"}</span>
              </button>
            )}

            {actions.showSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Cài đặt học phần"
                title="Cài đặt học phần"
                className={`${utilityButtonBase} bg-white border-slate-200 text-slate-700 hover:bg-slate-50 px-3`}
              >
                <Settings size={14} className="text-slate-500 shrink-0" />
                <span>Cài đặt</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
