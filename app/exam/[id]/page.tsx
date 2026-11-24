"use client";

import React, { use, Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { useExamSession } from "@/features/exam/hooks/useExamSession";
import {
  ExamLoading,
  ExamHeader,
  ExamQuestionCard,
  ExamChoices,
  ExamEssayInput,
  ExamDictationInput,
  ExamFeedback,
  ExamFooter,
  ExamFlashcard,
  ExamQuestionPalette,
  ExamResultView,
  ExamTestSheetView,
  ExamTestConfigModal,
  ExamMatchGame,
} from "@/features/exam/components";

function ExamContent({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const testId = decodeURIComponent(resolvedParams.id);

  const {
    testData,
    loading,
    activeMode,
    isSimulationMode,
    isFlashcardMode,
    isTestSheetMode,
    testSheetQuestions,
    testSheetGradingResult,
    isTestConfigModalOpen,
    setIsTestConfigModalOpen,
    handleSubmitTestSheet,
    handleRetakeTestSheetAll,
    handleRetakeTestSheetWrong,
    handleNewTestSheet,
    originalQuestionsList,
    originalTotalQuestions,
    currentQuestionIndex,
    currentQ,
    userAnswers,
    flaggedQuestions,
    selectedChoice,
    typedAnswer,
    isAnswerConfirmed,
    isCurrentCorrect,
    autoTranslations,
    translatingQuestionIds,
    wrongQuestionIds,
    firstAttemptAnswers,
    attemptCountByQuestion,
    solvedQuestionIds,
    isExamActive,
    isFinished,
    filterType,
    confirmModalConfig,
    essayInputRef,
    isCardFlipped,
    questionTimeLeft,
    quizQuestionDuration,
    timeLeft,
    formattedTime,
    timeSpentSeconds,
    isPaletteOpen,
    setIsPaletteOpen,
    isVocabExercise,
    englishWord,
    promptText,
    remainingInQueue,
    masteredCount,
    progressPercent,
    playAudio,
    toggleFlag,
    setTypedAnswer,
    setFilterType,
    handleSelectChoice,
    handlePrevQuestion,
    handleNextDirectQuestion,
    handleJumpToQuestion,
    handleFlipCard,
    handleFlashcardGrade,
    handleFlashcardUndo,
    canFlashcardUndo,
    handleConfirmAnswer,
    handleNextQuestion,
    handleSubmitSimulation,
    handlePromptStopExam,
    handleRetake,
    handleRetakeWrongOnly,
    isRetakeSession,
    playbackRate,
    setPlaybackRate,
  } = useExamSession(testId);

  // Automatically redirect "meaning_mc_bilingual" / "learn" to the dedicated Quizlet Learn flow
  useEffect(() => {
    if (activeMode === "meaning_mc_bilingual" || (activeMode as string) === "learn") {
      const cleanId =
        testData?.moduleSetId ||
        testId.replace(/^custom_module_test_/, "");
      router.replace(`/test/${encodeURIComponent(cleanId)}/learn`);
    }
  }, [activeMode, testId, testData?.moduleSetId, router]);

  // Cài đặt cỡ chữ (fontSize: sm | md | lg)
  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg">(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("scoreup_exam_font_size");
        if (saved === "sm" || saved === "md" || saved === "lg") return saved;
      } catch {}
    }
    return "md";
  });

  const handleFontSizeChange = (size: "sm" | "md" | "lg") => {
    setFontSize(size);
    try {
      localStorage.setItem("scoreup_exam_font_size", size);
    } catch {}
  };

  // Cài đặt mặt trước Thẻ ghi nhớ (Flashcard front language)
  const [flashcardFrontLang, setFlashcardFrontLang] = useState<"en" | "vi">(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("flashcard_front_lang");
        if (saved === "en" || saved === "vi") return saved;
      } catch {}
    }
    return "en";
  });

  const handleFlashcardFrontLangChange = (lang: "en" | "vi") => {
    setFlashcardFrontLang(lang);
    try {
      localStorage.setItem("flashcard_front_lang", lang);
    } catch {}
  };

  // Cài đặt tự động phát âm thanh khi lật/chuyển từ
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("scoreup_auto_play_audio");
        if (saved !== null) return saved === "true";
      } catch {}
    }
    return false;
  });

  const handleToggleAutoPlayAudio = () => {
    setAutoPlayAudio((prev: boolean) => {
      const next = !prev;
      try {
        localStorage.setItem("scoreup_auto_play_audio", String(next));
      } catch {}
      return next;
    });
  };

  // Cài đặt cảnh báo thời gian trong chế độ thi thử
  const [timeWarningEnabled, setTimeWarningEnabled] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("scoreup_time_warning");
        if (saved !== null) return saved === "true";
      } catch {}
    }
    return true;
  });

  const handleToggleTimeWarning = () => {
    setTimeWarningEnabled((prev: boolean) => {
      const next = !prev;
      try {
        localStorage.setItem("scoreup_time_warning", String(next));
      } catch {}
      return next;
    });
  };

  // Cuộn lên đầu câu hỏi khi chuyển sang câu mới
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentQuestionIndex]);

  if (loading || !testData) {
    return <ExamLoading loading={loading} />;
  }

  // Return directly to the module/test detail page when exiting test sheet
  const handleExitTestSheet = () => {
    const targetDetailId =
      testData?.moduleSetId ||
      testData?.id?.replace(/^custom_module_test_/, "") ||
      testData?.id;
    router.push(`/test/${encodeURIComponent(targetDetailId)}`);
  };

  // Chế độ Trò chơi Ghép thẻ (Match Game Mode)
  if (activeMode === "match") {
    return (
      <ExamMatchGame
        questions={originalQuestionsList}
        testId={testId}
        testData={testData}
        onBack={handleExitTestSheet}
      />
    );
  }

  // Chế độ Bài kiểm tra cuộn dọc toàn diện (Quizlet Test Mode)
  if (isTestSheetMode) {
    return (
      <>
        <ExamTestSheetView
          questions={testSheetQuestions}
          testTitle={testData.title}
          testId={testData.id}
          testData={testData}
          onExit={handleExitTestSheet}
          onSubmit={handleSubmitTestSheet}
          gradingResult={testSheetGradingResult}
          onRetakeAll={handleRetakeTestSheetAll}
          onRetakeWrong={handleRetakeTestSheetWrong}
          onNewTest={() => setIsTestConfigModalOpen(true)}
          onPlayAudio={(text) => playAudio(text, playbackRate)}
        />

        <ExamTestConfigModal
          test={testData}
          isOpen={isTestConfigModalOpen}
          onClose={() => setIsTestConfigModalOpen(false)}
          onStartTest={handleNewTestSheet}
        />

        {confirmModalConfig && <ConfirmModal {...confirmModalConfig} />}
      </>
    );
  }

  const questionIds = originalQuestionsList.map((q) => q.id);

  // Check if user has answered questions or progressed in the current session
  const hasAnsweredQuestions =
    (solvedQuestionIds && solvedQuestionIds.size > 0) ||
    (wrongQuestionIds && wrongQuestionIds.size > 0) ||
    (userAnswers && Object.keys(userAnswers).length > 0) ||
    (firstAttemptAnswers && Object.keys(firstAttemptAnswers).length > 0) ||
    masteredCount > 0 ||
    (currentQuestionIndex !== undefined && currentQuestionIndex > 0);

  return (
    <div
      className={`min-h-screen bg-[#F4F6F8] flex flex-col ${
        isFlashcardMode && !isFinished
          ? "h-[100dvh] max-h-[100dvh] overflow-y-auto sm:overflow-hidden"
          : ""
      }`}
    >
      {/* EXAM ACTIVE VIEW */}
      {isExamActive && currentQ && (
        <div className={`flex-1 flex flex-col ${isFlashcardMode ? "min-h-0 h-full" : ""}`}>
          {/* HEADER CHÍNH */}
          <ExamHeader
            testData={testData}
            activeMode={activeMode}
            progressPercent={progressPercent}
            masteredCount={masteredCount}
            originalTotalQuestions={originalTotalQuestions}
            currentQuestionIndex={currentQuestionIndex}
            remainingInQueue={remainingInQueue}
            isSimulationMode={isSimulationMode}
            hasAnsweredQuestions={hasAnsweredQuestions}
            timeLeft={timeLeft}
            formattedTime={formattedTime}
            fontSize={fontSize}
            onChangeFontSize={handleFontSizeChange}
            flashcardFrontLang={flashcardFrontLang}
            onChangeFlashcardFrontLang={handleFlashcardFrontLangChange}
            autoPlayAudio={autoPlayAudio}
            onToggleAutoPlayAudio={handleToggleAutoPlayAudio}
            playbackRate={playbackRate}
            onChangePlaybackRate={setPlaybackRate}
            timeWarningEnabled={timeWarningEnabled}
            onToggleTimeWarning={handleToggleTimeWarning}
            onTogglePalette={() => setIsPaletteOpen(!isPaletteOpen)}
            onPromptStopExam={
              isSimulationMode
                ? () => handleSubmitSimulation()
                : handlePromptStopExam
            }
          />

          {/* MAIN BODY CONTAINER - FRAMELESS CLEAN LAYOUT */}
          <main
            className={`flex-1 flex flex-col max-w-5xl w-full mx-auto px-3 sm:px-6 min-h-0 ${
              isFlashcardMode ? "py-2 sm:py-3" : "py-3 sm:py-5"
            }`}
          >
            {isFlashcardMode ? (
              /* 1. GIAO DIỆN CHẾ ĐỘ FLASHCARD */
              <div className="max-w-3xl lg:max-w-4xl mx-auto w-full flex-1 flex flex-col min-h-0 h-full">
                <ExamFlashcard
                  currentQ={currentQ}
                  currentQuestionIndex={currentQuestionIndex}
                  totalQuestions={originalTotalQuestions}
                  englishWord={englishWord}
                  isCardFlipped={isCardFlipped}
                  isFlagged={!!flaggedQuestions[currentQ.id]}
                  canUndo={canFlashcardUndo}
                  frontLang={flashcardFrontLang}
                  fontSize={fontSize}
                  autoPlayAudio={autoPlayAudio}
                  cardStatus={
                    solvedQuestionIds.has(currentQ.id)
                      ? "memorized"
                      : wrongQuestionIds.has(currentQ.id)
                      ? "review"
                      : "new"
                  }
                  onSelectFrontLang={handleFlashcardFrontLangChange}
                  onUndo={handleFlashcardUndo}
                  onFlipCard={handleFlipCard}
                  onGrade={handleFlashcardGrade}
                  onToggleFlag={() => toggleFlag(currentQ.id)}
                  onPlayAudio={() => playAudio(englishWord)}
                />
              </div>
            ) : (
              /* 2. GIAO DIỆN THI THỬ & LUYỆN TẬP (FRAMELESS CLEAN CONTENT) */
              <div className="flex-1 flex flex-col w-full">
                <ExamQuestionCard
                  currentQ={currentQ}
                  currentQuestionIndex={currentQuestionIndex}
                  originalTotalQuestions={originalTotalQuestions}
                  isVocabExercise={isVocabExercise}
                  englishWord={englishWord}
                  promptText={promptText}
                  activeMode={activeMode}
                  isAnswerConfirmed={isAnswerConfirmed}
                  isFlagged={!!flaggedQuestions[currentQ.id]}
                  fontSize={fontSize}
                  questionTimeLeft={questionTimeLeft}
                  quizDuration={quizQuestionDuration}
                  onToggleFlag={() => toggleFlag(currentQ.id)}
                  onPlayAudio={() => playAudio(englishWord)}
                />

                {/* CÁC PHƯƠNG ÁN TRẮC NGHIỆM */}
                {!activeMode.startsWith("meaning_essay") && activeMode !== "dictation" && (
                  <ExamChoices
                    options={currentQ.options || []}
                    selectedChoice={selectedChoice}
                    isAnswerConfirmed={isAnswerConfirmed}
                    isCurrentCorrect={isCurrentCorrect}
                    correctAnswerIndex={currentQ.answer}
                    activeMode={activeMode}
                    isSimulationMode={isSimulationMode}
                    fontSize={fontSize}
                    onSelectChoice={handleSelectChoice}
                  />
                )}

                {/* Ô GÕ TỰ LUẬN (CHO ESSAY) */}
                <ExamEssayInput
                  typedAnswer={typedAnswer}
                  isAnswerConfirmed={isAnswerConfirmed}
                  isCurrentCorrect={isCurrentCorrect}
                  activeMode={activeMode}
                  essayInputRef={essayInputRef}
                  fontSize={fontSize}
                  onChange={setTypedAnswer}
                />

                {/* Ô GÕ NGHE CHÉP CHÍNH TẢ (CHO DICTATION) */}
                {activeMode === "dictation" && (
                  <ExamDictationInput
                    typedAnswer={typedAnswer}
                    expectedAnswer={currentQ.expectedAnswer || currentQ.targetWord || currentQ.word || currentQ.question}
                    audioText={currentQ.audioText || currentQ.targetWord || currentQ.word || currentQ.question}
                    isAnswerConfirmed={isAnswerConfirmed}
                    isCurrentCorrect={isCurrentCorrect}
                    essayInputRef={essayInputRef}
                    fontSize={fontSize}
                    onChange={setTypedAnswer}
                    onPlayAudio={(rate) => playAudio(currentQ.audioText || currentQ.targetWord || currentQ.word || currentQ.question, rate)}
                    onConfirmAnswer={handleConfirmAnswer}
                  />
                )}

                {/* FEEDBACK GIẢI THÍCH (CHO PRACTICE MODE) - FILL VÀO PHẦN KHUNG CÓ SẴN */}
                {isAnswerConfirmed && !isSimulationMode && (
                  <ExamFeedback
                    currentQ={currentQ}
                    activeMode={activeMode}
                    isCurrentCorrect={isCurrentCorrect}
                    autoTranslations={autoTranslations}
                    translatingQuestionIds={translatingQuestionIds}
                  />
                )}
              </div>
            )}
          </main>

          {/* CỐ ĐỊNH CÁC NÚT CHUYỂN CÂU VÀ KIỂM TRA ĐÁP ÁN DƯỚI ĐÁY MÀN HÌNH */}
          {!isFlashcardMode && (
            <div className="sticky bottom-0 z-20 bg-[#F4F6F8]/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] py-2 sm:py-2.5">
              <div className="max-w-5xl w-full mx-auto px-4 sm:px-6">
                <ExamFooter
                  isSimulationMode={isSimulationMode}
                  isAnswerConfirmed={isAnswerConfirmed}
                  currentQuestionIndex={currentQuestionIndex}
                  totalQuestions={originalTotalQuestions}
                  onConfirmAnswer={handleConfirmAnswer}
                  onNextQuestion={handleNextQuestion}
                  onPrevQuestion={handlePrevQuestion}
                  onNextDirectQuestion={handleNextDirectQuestion}
                  onSubmitSimulation={() => handleSubmitSimulation()}
                />
              </div>
            </div>
          )}

          {/* QUESTION PALETTE MODAL (DRAWER TRÊN MOBILE, DIALOG TRÊN DESKTOP) */}
          {isPaletteOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
              onClick={() => setIsPaletteOpen(false)}
            >
              <div
                className="w-full max-w-md max-h-[85vh] bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl animate-smoothFade"
                onClick={(e) => e.stopPropagation()}
              >
                <ExamQuestionPalette
                  totalQuestions={originalTotalQuestions}
                  currentQuestionIndex={currentQuestionIndex}
                  userAnswers={userAnswers}
                  flaggedQuestions={flaggedQuestions}
                  isSimulationMode={isSimulationMode}
                  questionIds={questionIds}
                  solvedQuestionIds={solvedQuestionIds}
                  wrongQuestionIds={wrongQuestionIds}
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
        </div>
      )}

      {/* RESULTS VIEW */}
      {isFinished && (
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
          activeMode={activeMode}
          timeSpentSeconds={timeSpentSeconds}
          isRetakeSession={isRetakeSession}
          onFilterChange={setFilterType}
          onRetake={handleRetake}
          onRetakeWrongOnly={handleRetakeWrongOnly}
        />
      )}

      {/* CONFIRM / ALERT MODAL */}
      {confirmModalConfig && <ConfirmModal {...confirmModalConfig} />}
    </div>
  );
}

export default function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
          <Loader2 size={32} className="animate-spin text-[#0B2F64] mb-3" />
          <div className="text-sm font-bold text-slate-600">
            Đang tải bài thi...
          </div>
        </div>
      }
    >
      <ExamContent params={params} />
    </Suspense>
  );
}
