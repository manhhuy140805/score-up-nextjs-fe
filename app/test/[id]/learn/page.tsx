"use client";

import React, { use, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { useLearnSession } from "@/features/learn/hooks";
import {
  LearnHeader,
  LearnConfigModal,
  LearnQuestionCard,
  LearnCorrectionView,
  LearnRoundSummary,
  LearnCompleteView,
} from "@/features/learn/components";

/**
 * Loading skeleton matching the Learn layout with brand deep navy header and white page background.
 */
function LearnSkeleton() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header Skeleton matching Deep Navy #0B2F64 and h-13 sm:h-14 */}
      <header className="h-13 sm:h-14 border-b border-white/10 bg-[#0B2F64] px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/15 animate-pulse" />
          <div className="w-32 sm:w-48 h-5 rounded-lg bg-white/15 animate-pulse" />
        </div>
        <div className="w-40 sm:w-64 h-3 rounded-full bg-white/15 animate-pulse" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-white/15 animate-pulse" />
          <div className="w-8 h-8 rounded-xl bg-white/15 animate-pulse" />
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-4 sm:pt-6 pb-8 sm:pb-12 flex flex-col justify-start items-center bg-white">
        <div className="w-full max-w-4xl bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between min-h-[500px] sm:min-h-[540px]">
          <div>
            <div className="w-20 h-4 rounded bg-slate-200 animate-pulse mb-3" />
            <div className="w-1/3 h-8 rounded-xl bg-slate-200 animate-pulse" />
            <div className="h-7 mt-2.5 sm:mt-3" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-6 border-t border-slate-100">
            <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  );
}

/**
 * Inner component hosting useLearnSession with resolved params.
 */
function LearnSessionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const rawId = resolvedParams?.id || "";
  const testId = decodeURIComponent(rawId);
  const router = useRouter();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const session = useLearnSession(testId);

  // 1. Loading state
  if (session.loading) {
    return <LearnSkeleton />;
  }

  // 2. Not found / Error state
  if (!session.testData) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mb-4 shadow-sm">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Không tìm thấy học phần hoặc đề thi
        </h2>
        <p className="text-sm text-slate-500 mt-2 max-w-md">
          Học phần này có thể đã bị xóa, đặt ở chế độ riêng tư hoặc đường dẫn không chính xác.
        </p>
        <button
          type="button"
          onClick={() => router.push(`/test/${encodeURIComponent(testId)}`)}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang học phần</span>
        </button>
      </div>
    );
  }

  // 3. Empty questions check
  const questionsCount = session.testData.questions?.length || 0;
  if (questionsCount === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mb-4 shadow-sm">
          <BookOpen className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Học phần chưa có từ vựng hoặc câu hỏi
        </h2>
        <p className="text-sm text-slate-500 mt-2 max-w-md">
          Chưa có thuật ngữ nào để luyện tập trong học phần này. Vui lòng thêm từ vựng trước khi bắt đầu.
        </p>
        <button
          type="button"
          onClick={() => router.push(`/test/${encodeURIComponent(testId)}`)}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang học phần</span>
        </button>
      </div>
    );
  }

  const {
    phase,
    testData,
    config,
    currentRoundIndex,
    totalRounds,
    currentItem,
    overallStats,
    roundStats,
    lastUserAnswer,
    isCorrect,
    isPreviouslyWrong,
    consecutiveStreak,
    updateConfig,
    startSession,
    submitAnswer,
    skipAsUnknown,
    acknowledgeCorrection,
    proceedToNextRound,
    retryMissedInRound,
    restartModule,
    playCurrentAudio,
  } = session;

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Universal Learn Header matching ExamHeader & ReadingHeader */}
      <LearnHeader
        title={testData.title || "Học & Luyện tập"}
        testId={testId}
        currentRoundIndex={currentRoundIndex}
        totalRounds={totalRounds}
        notStudiedCount={overallStats.notStudiedCount}
        familiarCount={overallStats.familiarCount}
        masteredCount={overallStats.masteredCount}
        totalCount={overallStats.totalCount}
        audioAutoplay={config.audioAutoplay}
        questionFormat={config.questionFormat}
        onToggleAudio={() =>
          updateConfig({ audioAutoplay: !config.audioAutoplay })
        }
        onPlayAudio={playCurrentAudio}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onBack={() => router.push(`/test/${encodeURIComponent(testId)}`)}
        confirmOnBack={phase === "learning" || phase === "correction"}
      />

      {/* Main Content Area switched by session phase */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-4 sm:pt-6 pb-8 sm:pb-12 flex flex-col justify-start items-center bg-white">
        {/* Phase: CONFIG */}
        {phase === "config" && (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-lg mx-auto text-center py-12 px-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm animate-in fade-in-50 duration-300">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0B2F64] flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-xs">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#0B2F64]">
                Sẵn sàng làm chủ học phần?
              </h2>
              <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
                Học thích ứng chia nhỏ {questionsCount} thuật ngữ thành từng vòng giúp bạn ghi nhớ nhanh và bền vững.
              </p>
              <button
                type="button"
                onClick={() => startSession()}
                className="mt-6 inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] text-white font-bold text-base shadow-sm hover:shadow transition-all cursor-pointer active:scale-98"
              >
                <span>Bắt đầu học ngay</span>
              </button>
            </div>
          </div>
        )}

        {/* Phase: LEARNING */}
        {phase === "learning" && currentItem && (
          <LearnQuestionCard
            item={currentItem}
            onSubmitAnswer={submitAnswer}
            onSkip={skipAsUnknown}
            onPlayAudio={playCurrentAudio}
            isPreviouslyWrong={isPreviouslyWrong}
            consecutiveStreak={consecutiveStreak}
          />
        )}

        {/* Phase: CORRECTION / FEEDBACK */}
        {phase === "correction" && currentItem && (
          <LearnCorrectionView
            item={currentItem}
            lastUserAnswer={lastUserAnswer}
            isCorrect={isCorrect}
            isPreviouslyWrong={isPreviouslyWrong}
            onContinue={acknowledgeCorrection}
            onPlayAudio={playCurrentAudio}
            consecutiveStreak={consecutiveStreak}
          />
        )}

        {/* Phase: ROUND SUMMARY */}
        {phase === "round_summary" && roundStats && (
          <LearnRoundSummary
            roundStats={roundStats}
            onProceedNextRound={proceedToNextRound}
            onRetryMissed={retryMissedInRound}
          />
        )}

        {/* Phase: COMPLETED */}
        {phase === "completed" && (
          <LearnCompleteView
            testTitle={testData.title}
            testId={testId}
            totalTerms={overallStats.totalCount}
            accuracyPct={overallStats.accuracyPct}
            timeSpentSeconds={overallStats.timeSpentSeconds}
            onRestart={restartModule}
            onTestMode={() =>
              router.push(`/test/${encodeURIComponent(testId)}?mode=test`)
            }
            onBack={() => router.push(`/test/${encodeURIComponent(testId)}`)}
          />
        )}
      </main>

      {/* Initial Config Modal when phase === 'config' */}
      <LearnConfigModal
        isOpen={phase === "config"}
        onClose={() => {
          // If dismissed, start session with current config
          startSession();
        }}
        config={config}
        onSaveConfig={(newConfig) => {
          updateConfig(newConfig);
          startSession(newConfig);
        }}
        isInitialConfig={true}
        totalQuestions={questionsCount}
      />

      {/* Mid-Session Settings Modal */}
      <LearnConfigModal
        isOpen={isSettingsOpen && phase !== "config"}
        onClose={() => setIsSettingsOpen(false)}
        config={config}
        onSaveConfig={(newConfig) => {
          updateConfig(newConfig);
          setIsSettingsOpen(false);
        }}
        isInitialConfig={false}
        totalQuestions={questionsCount}
      />
    </div>
  );
}

/**
 * Default exported page with Suspense wrapper.
 */
export default function LearnPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LearnSkeleton />}>
      <LearnSessionContent params={params} />
    </Suspense>
  );
}
