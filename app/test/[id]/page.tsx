"use client";

import React, { use, Suspense, useState } from "react";
import Link from "next/link";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { useExamSession } from "@/features/exam/hooks/useExamSession";
import {
  ExamLoading,
  ExamHeader,
  ExamQuestionCard,
  ExamChoices,
  ExamFooter,
  ExamQuestionPalette,
  ExamResultView,
} from "@/features/exam/components";

function ToeicTestRoomContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const testId = decodeURIComponent(resolvedParams.id);

  const {
    testData,
    loading,
    currentQuestionIndex,
    currentQ,
    originalQuestionsList,
    originalTotalQuestions,
    userAnswers,
    flaggedQuestions,
    selectedChoice,
    solvedQuestionIds,
    wrongQuestionIds,
    firstAttemptAnswers,
    attemptCountByQuestion,
    isFinished,
    submittedResult,
    filterType,
    confirmModalConfig,
    formattedTime,
    timeLeft,
    timeSpentSeconds,
    isPaletteOpen,
    setIsPaletteOpen,
    isVocabExercise,
    englishWord,
    promptText,
    progressPercent,
    masteredCount,
    toggleFlag,
    setFilterType,
    handleSelectChoice,
    handlePrevQuestion,
    handleNextDirectQuestion,
    handleJumpToQuestion,
    handleSubmitSimulation,
    handleRetake,
    handleRetakeWrongOnly,
    playAudio,
  } = useExamSession(testId);

  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg">("md");

  if (loading) {
    return <ExamLoading loading={true} />;
  }

  if (!testData || originalTotalQuestions === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs mb-3">
          <AlertCircle size={28} />
        </div>
        <h3 className="text-lg font-bold text-slate-800">
          Không tìm thấy nội dung bài thi
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Bài thi không tồn tại hoặc chưa có câu hỏi. Vui lòng quay lại thư viện để chọn bài thi khác.
        </p>
        <Link
          href="/community-tests"
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
        >
          <ArrowLeft size={14} />
          <span>Quay lại danh sách đề thi</span>
        </Link>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="min-h-screen bg-slate-50 py-8">
        <ExamResultView
          testData={testData}
          originalQuestionsList={originalQuestionsList}
          originalTotalQuestions={originalTotalQuestions}
          solvedQuestionIds={solvedQuestionIds}
          wrongQuestionIds={wrongQuestionIds}
          firstAttemptAnswers={firstAttemptAnswers}
          userAnswers={userAnswers}
          attemptCountByQuestion={attemptCountByQuestion}
          filterType={filterType}
          activeMode="standard_mc"
          timeSpentSeconds={timeSpentSeconds}
          submittedResult={submittedResult}
          onFilterChange={setFilterType}
          onRetake={handleRetake}
          onRetakeWrongOnly={handleRetakeWrongOnly}
        />
        {confirmModalConfig && <ConfirmModal {...confirmModalConfig} />}
      </div>
    );
  }

  const isCurrentFlagged = Boolean(currentQ && flaggedQuestions[currentQ.id]);

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col">
      {/* HEADER: Đồng hồ đếm ngược, tiến độ, nút nộp bài */}
      <ExamHeader
        testData={testData}
        activeMode="standard_mc"
        progressPercent={progressPercent}
        masteredCount={masteredCount}
        originalTotalQuestions={originalTotalQuestions}
        currentQuestionIndex={currentQuestionIndex}
        isSimulationMode={true}
        hasAnsweredQuestions={Object.keys(userAnswers).length > 0}
        timeLeft={timeLeft}
        formattedTime={formattedTime}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        onTogglePalette={() => setIsPaletteOpen(!isPaletteOpen)}
        onPromptStopExam={() => handleSubmitSimulation()}
      />

      {/* WORKSPACE BỐ CỤC 2 CỘT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* CỘT TRÁI: CÂU HỎI & CÁC LỰA CHỌN A, B, C, D */}
          <div className="lg:col-span-8 space-y-4">
            {currentQ ? (
              <>
                <ExamQuestionCard
                  currentQ={currentQ}
                  currentQuestionIndex={currentQuestionIndex}
                  originalTotalQuestions={originalTotalQuestions}
                  isVocabExercise={isVocabExercise}
                  englishWord={englishWord}
                  promptText={promptText}
                  activeMode="standard_mc"
                  isAnswerConfirmed={false}
                  isFlagged={isCurrentFlagged}
                  fontSize={fontSize}
                  onToggleFlag={() => toggleFlag(currentQ.id)}
                  onPlayAudio={() => playAudio(englishWord || currentQ.question)}
                />

                <ExamChoices
                  options={currentQ.options || []}
                  selectedChoice={selectedChoice}
                  isAnswerConfirmed={false}
                  isCurrentCorrect={false}
                  correctAnswerIndex={currentQ.answer}
                  activeMode="standard_mc"
                  isSimulationMode={true}
                  fontSize={fontSize}
                  onSelectChoice={handleSelectChoice}
                />
              </>
            ) : (
              <div className="p-8 bg-white rounded-2xl border text-center text-slate-500 text-sm">
                Không thể tải câu hỏi.
              </div>
            )}
          </div>

          {/* CỘT PHẢI: PALETTE 200 CÂU CHIA 7 PART STICKY (DESKTOP) */}
          <div className="hidden lg:block lg:col-span-4 sticky top-20">
            <ExamQuestionPalette
              totalQuestions={originalTotalQuestions}
              currentQuestionIndex={currentQuestionIndex}
              userAnswers={userAnswers}
              flaggedQuestions={flaggedQuestions}
              isSimulationMode={true}
              questions={originalQuestionsList}
              onJumpToQuestion={handleJumpToQuestion}
              onSubmitExam={() => handleSubmitSimulation()}
            />
          </div>
        </div>
      </main>

      {/* FOOTER ĐIỀU KHIỂN: CÂU TRƯỚC, CÂU SAU, CẮM CỜ */}
      <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-sm py-2 sm:py-3">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6">
          <ExamFooter
            isSimulationMode={true}
            isAnswerConfirmed={false}
            currentQuestionIndex={currentQuestionIndex}
            totalQuestions={originalTotalQuestions}
            onConfirmAnswer={() => {}}
            onNextQuestion={handleNextDirectQuestion}
            onPrevQuestion={handlePrevQuestion}
            onNextDirectQuestion={handleNextDirectQuestion}
            onSubmitSimulation={() => handleSubmitSimulation()}
          />
        </div>
      </div>

      {/* PALETTE DRAWER CHO MOBILE */}
      {isPaletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden"
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ExamQuestionPalette
              totalQuestions={originalTotalQuestions}
              currentQuestionIndex={currentQuestionIndex}
              userAnswers={userAnswers}
              flaggedQuestions={flaggedQuestions}
              isSimulationMode={true}
              questions={originalQuestionsList}
              onJumpToQuestion={(idx) => {
                handleJumpToQuestion(idx);
                setIsPaletteOpen(false);
              }}
              onSubmitExam={() => {
                setIsPaletteOpen(false);
                handleSubmitSimulation();
              }}
              onClose={() => setIsPaletteOpen(false)}
            />
          </div>
        </div>
      )}

      {/* CONFIRM MODAL KHI NỘP BÀI / THOÁT PHÒNG THI */}
      {confirmModalConfig && <ConfirmModal {...confirmModalConfig} />}
    </div>
  );
}

export default function TestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
          <Loader2 size={36} className="animate-spin text-[#0B2F64] mb-3" />
          <div className="text-sm font-bold text-slate-700">Đang chuẩn bị phòng thi TOEIC...</div>
        </div>
      }
    >
      <ToeicTestRoomContent params={params} />
    </Suspense>
  );
}
