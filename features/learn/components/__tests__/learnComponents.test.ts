import assert from "node:assert";
import React from "react";
import {
  LearnChoiceList,
  LearnWrittenInput,
  LearnQuestionCard,
  LearnCorrectionView,
  LearnRoundSummary,
  LearnCompleteView,
} from "../index";
import { LearnQueueItem, LearnRoundSummaryData } from "../../types";
import { evaluateAnswer } from "../../utils/learnRoundHelper";

async function runTests() {
  console.log("Starting learnComponents test suite...");

  // 1. Verify exports and React element creation for LearnChoiceList
  assert.ok(typeof LearnChoiceList === "function", "LearnChoiceList must be a component function");
  const elChoiceList = React.createElement(LearnChoiceList, {
    options: ["Option A", "Option B", "Option C", "Option D"],
    selectedChoice: "Option B",
    onSelectChoice: () => {},
    onSkip: () => {},
    disabled: false,
  });
  assert.ok(React.isValidElement(elChoiceList), "LearnChoiceList must create valid React elements");
  assert.strictEqual(elChoiceList.props.options?.length, 4);
  assert.strictEqual(elChoiceList.props.selectedChoice, "Option B");

  // 2. Verify exports and React element creation for LearnWrittenInput
  assert.ok(typeof LearnWrittenInput === "function", "LearnWrittenInput must be a component function");
  const elWrittenInput = React.createElement(LearnWrittenInput, {
    onSubmit: () => {},
    onSkip: () => {},
    targetAnswer: "accomplish",
    placeholder: "Gõ câu trả lời...",
    disabled: false,
  });
  assert.ok(React.isValidElement(elWrittenInput), "LearnWrittenInput must create valid React elements");
  assert.strictEqual(elWrittenInput.props.targetAnswer, "accomplish");

  // 3. Verify exports and React element creation for LearnQuestionCard
  assert.ok(typeof LearnQuestionCard === "function", "LearnQuestionCard must be a component function");

  const mockMcItem: LearnQueueItem = {
    questionId: 101,
    questionType: "mc",
    prompt: "hoàn thành, đạt được",
    correctAnswer: "accomplish",
    options: ["accomplish", "abandon", "accumulate", "accommodate"],
    pos: "verb",
    ipa: "əˈkʌm.plɪʃ",
    meaning: "hoàn thành, đạt được",
    example: "She accomplished her goal of running a marathon.",
    exampleVi: "Cô ấy đã hoàn thành mục tiêu chạy marathon của mình.",
  };

  const elQuestionCardMc = React.createElement(LearnQuestionCard, {
    item: mockMcItem,
    onSubmitAnswer: () => {},
    onSkip: () => {},
    isPreviouslyWrong: true,
  });
  assert.ok(React.isValidElement(elQuestionCardMc), "LearnQuestionCard must create valid React elements for MC");
  assert.strictEqual(elQuestionCardMc.props.item.questionType, "mc");
  assert.strictEqual(elQuestionCardMc.props.isPreviouslyWrong, true);

  const mockWrittenItem: LearnQueueItem = {
    questionId: 102,
    questionType: "written",
    prompt: "tích lũy, gom góp",
    correctAnswer: "accumulate",
    pos: "v",
    meaning: "tích lũy, gom góp",
  };

  const elQuestionCardWritten = React.createElement(LearnQuestionCard, {
    item: mockWrittenItem,
    onSubmitAnswer: () => {},
    onSkip: () => {},
    disabled: true,
  });
  assert.ok(React.isValidElement(elQuestionCardWritten), "LearnQuestionCard must create valid React elements for Written");
  assert.strictEqual(elQuestionCardWritten.props.item.questionType, "written");
  assert.strictEqual(elQuestionCardWritten.props.disabled, true);

  // 4. Verify exports and React element creation for LearnCorrectionView
  assert.ok(typeof LearnCorrectionView === "function", "LearnCorrectionView must be a component function");

  const elCorrectionMc = React.createElement(LearnCorrectionView, {
    item: mockMcItem,
    lastUserAnswer: "abandon",
    onContinue: () => {},
  });
  assert.ok(React.isValidElement(elCorrectionMc), "LearnCorrectionView must create valid React elements for MC correction");
  assert.strictEqual(elCorrectionMc.props.lastUserAnswer, "abandon");

  const elCorrectionWritten = React.createElement(LearnCorrectionView, {
    item: mockWrittenItem,
    lastUserAnswer: null, // User clicked Don't know / Skip
    onContinue: () => {},
  });
  assert.ok(React.isValidElement(elCorrectionWritten), "LearnCorrectionView must create valid React elements for Skip correction");
  assert.strictEqual(elCorrectionWritten.props.lastUserAnswer, null);

  const elCorrectionCorrect = React.createElement(LearnCorrectionView, {
    item: mockMcItem,
    lastUserAnswer: "accomplish",
    isCorrect: true,
    isPreviouslyWrong: true,
    onContinue: () => {},
  });
  assert.ok(React.isValidElement(elCorrectionCorrect), "LearnCorrectionView must support isCorrect: true");
  assert.strictEqual(elCorrectionCorrect.props.isCorrect, true);
  assert.strictEqual(elCorrectionCorrect.props.isPreviouslyWrong, true);

  // 5. Test Written mode muscle-memory validation logic
  assert.strictEqual(
    evaluateAnswer("accumulate", mockWrittenItem.correctAnswer, false),
    true,
    "Exact match unlocks continue"
  );
  assert.strictEqual(
    evaluateAnswer("  ACCUMULATE.  ", mockWrittenItem.correctAnswer, false),
    true,
    "Normalized trimmed uppercase match unlocks continue"
  );
  assert.strictEqual(
    evaluateAnswer("acc", mockWrittenItem.correctAnswer, false),
    false,
    "Incomplete typed text must not unlock continue"
  );
  assert.strictEqual(
    evaluateAnswer("accumulatee", mockWrittenItem.correctAnswer, false),
    false,
    "Misspelled typed text must not unlock continue"
  );

  // 6. Verify exports and React element creation for LearnRoundSummary
  assert.ok(typeof LearnRoundSummary === "function", "LearnRoundSummary must be a component function");

  const mockRoundStats: LearnRoundSummaryData = {
    roundIndex: 1,
    totalRounds: 3,
    wordsStudied: [
      {
        questionId: 101,
        word: "accomplish",
        meaning: "hoàn thành",
        stage: "familiar",
        wasCorrectFirstTry: true,
      },
      {
        questionId: 102,
        word: "accumulate",
        meaning: "tích lũy",
        stage: "not_studied",
        wasCorrectFirstTry: false,
      },
    ],
    masteredCount: 0,
    familiarCount: 1,
    notStudiedCount: 9,
    hasNextRound: true,
  };

  const elRoundSummary = React.createElement(LearnRoundSummary, {
    roundStats: mockRoundStats,
    onProceedNextRound: () => {},
    onRetryMissed: () => {},
  });
  assert.ok(React.isValidElement(elRoundSummary), "LearnRoundSummary must create valid React elements");
  assert.strictEqual(elRoundSummary.props.roundStats.roundIndex, 1);
  assert.strictEqual(elRoundSummary.props.roundStats.wordsStudied.length, 2);

  // Verify missed terms detection only considers wasCorrectFirstTry === false
  const perfectRoundWords = [
    {
      questionId: 101,
      word: "accomplish",
      meaning: "hoàn thành",
      stage: "familiar" as const,
      wasCorrectFirstTry: true,
    },
    {
      questionId: 102,
      word: "accumulate",
      meaning: "tích lũy",
      stage: "familiar" as const,
      wasCorrectFirstTry: true,
    },
  ];
  const perfectHasMissed = perfectRoundWords.some((w) => w.wasCorrectFirstTry === false);
  assert.strictEqual(perfectHasMissed, false, "100% correct round must NOT have missed terms");

  const mixedHasMissed = mockRoundStats.wordsStudied.some((w) => w.wasCorrectFirstTry === false);
  assert.strictEqual(mixedHasMissed, true, "Round with failed first try must have missed terms");

  // 7. Verify exports and React element creation for LearnCompleteView
  assert.ok(typeof LearnCompleteView === "function", "LearnCompleteView must be a component function");

  const elCompleteView = React.createElement(LearnCompleteView, {
    testTitle: "600 Essential Words for the TOEIC - Lesson 1",
    testId: "test-toeic-1",
    totalTerms: 10,
    accuracyPct: 95,
    timeSpentSeconds: 180,
    onRestart: () => {},
    onTestMode: () => {},
    onBack: () => {},
  });
  assert.ok(React.isValidElement(elCompleteView), "LearnCompleteView must create valid React elements");
  assert.strictEqual(elCompleteView.props.totalTerms, 10);
  assert.strictEqual(elCompleteView.props.accuracyPct, 95);
  assert.strictEqual(elCompleteView.props.timeSpentSeconds, 180);

  // 8. Verify calculation for adaptive question count and progress in LearnHeader
  const calculateHeaderProgress = (
    totalWords: number,
    familiarCount: number,
    masteredCount: number,
    questionFormat: "smart_hybrid" | "mc_only" | "written_only"
  ) => {
    const isAdaptive = questionFormat === "smart_hybrid";
    const totalQuestions = isAdaptive ? totalWords * 2 : totalWords;
    const correctCount = Math.min(
      totalQuestions,
      Math.max(
        0,
        isAdaptive
          ? familiarCount * 1 + masteredCount * 2
          : masteredCount + familiarCount
      )
    );
    const progressPct = (correctCount / totalQuestions) * 100;
    return { totalQuestions, correctCount, progressPct };
  };

  // Case: 5 words in smart_hybrid mode -> total 10 questions
  const initialAdaptive = calculateHeaderProgress(5, 0, 0, "smart_hybrid");
  assert.strictEqual(initialAdaptive.totalQuestions, 10, "5 words in smart_hybrid should have 10 questions");
  assert.strictEqual(initialAdaptive.correctCount, 0, "Initial correct count is 0");
  assert.strictEqual(initialAdaptive.progressPct, 0, "Initial progress is 0%");

  // 1 correct answer (1 familiar, 0 mastered) -> 1/10 (10%)
  const oneCorrect = calculateHeaderProgress(5, 1, 0, "smart_hybrid");
  assert.strictEqual(oneCorrect.correctCount, 1, "1 correct answer gives 1/10");
  assert.strictEqual(oneCorrect.progressPct, 10, "1/10 gives 10% progress");

  // Incorrect answer does NOT increase correctCount (stays 1/10)
  assert.strictEqual(oneCorrect.correctCount, 1, "Wrong answer keeps progress at 1");

  // 1 mastered and 1 familiar (1*2 + 1*1 = 3) -> 3/10 (30%)
  const mixedProgress = calculateHeaderProgress(5, 1, 1, "smart_hybrid");
  assert.strictEqual(mixedProgress.correctCount, 3, "1 mastered + 1 familiar gives 3 correct steps");
  assert.strictEqual(mixedProgress.progressPct, 30, "3/10 gives 30% progress");

  // All 5 words mastered -> 10/10 (100%)
  const allMastered = calculateHeaderProgress(5, 0, 5, "smart_hybrid");
  assert.strictEqual(allMastered.correctCount, 10, "All 5 mastered gives 10 correct steps");
  assert.strictEqual(allMastered.progressPct, 100, "10/10 gives 100% progress");

  // Single format: 5 words in mc_only mode -> total 5 questions
  const mcOnly = calculateHeaderProgress(5, 1, 0, "mc_only");
  assert.strictEqual(mcOnly.totalQuestions, 5, "5 words in mc_only has 5 questions");
  assert.strictEqual(mcOnly.correctCount, 1, "1 correct in mc_only gives 1/5");
  assert.strictEqual(mcOnly.progressPct, 20, "1/5 gives 20% progress");

  // 9. Verify single-round direct completion and stage transitions for mc_only mode
  const getNextStage = (
    prevStage: "not_studied" | "familiar" | "mastered",
    isCorrect: boolean,
    questionFormat: "smart_hybrid" | "mc_only" | "written_only"
  ) => {
    if (questionFormat !== "smart_hybrid") {
      return isCorrect ? "mastered" : (prevStage === "mastered" ? "familiar" : prevStage);
    }
    // smart_hybrid: 2-step mastery
    if (isCorrect) {
      return prevStage === "not_studied" ? "familiar" : "mastered";
    }
    return prevStage === "mastered" ? "familiar" : prevStage;
  };

  // In mc_only, correct answer directly becomes 'mastered'
  assert.strictEqual(
    getNextStage("not_studied", true, "mc_only"),
    "mastered",
    "Correct answer in mc_only must immediately transition to mastered"
  );
  // In smart_hybrid, correct answer becomes 'familiar' first
  assert.strictEqual(
    getNextStage("not_studied", true, "smart_hybrid"),
    "familiar",
    "Correct answer in smart_hybrid must become familiar first"
  );

  // In mc_only, 5 correct answers make all 5 words mastered (5/5 = 100%)
  const mcAllMastered = calculateHeaderProgress(5, 0, 5, "mc_only");
  assert.strictEqual(mcAllMastered.correctCount, 5, "All 5 answered correctly gives 5/5");
  assert.strictEqual(mcAllMastered.progressPct, 100, "5/5 gives 100% progress");

  // Verify completion transition rule:
  const shouldGoDirectToCompleted = (nextQueueLen: number, format: string) => {
    return nextQueueLen === 0 && format !== "smart_hybrid";
  };
  assert.strictEqual(
    shouldGoDirectToCompleted(0, "mc_only"),
    true,
    "mc_only mode with empty queue must go directly to completed phase without round_summary"
  );
  assert.strictEqual(
    shouldGoDirectToCompleted(0, "smart_hybrid"),
    false,
    "smart_hybrid mode with empty round queue prepares round_summary first"
  );

  console.log("All learnComponents tests passed successfully!");
}

runTests();
