"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { ToeicTest, Question, type UpdateMasteryItemDto } from "@/types";
import {
  LearnConfig,
  DEFAULT_LEARN_CONFIG,
  LearnSessionPhase,
  LearnQueueItem,
  LearnWordProgress,
  LearnRoundSummaryData,
  LearnRoundSummaryWordItem,
  LearnQuestionFormat,
  WordMasteryStage,
  LearnQuestionType,
  UseLearnSessionReturn,
} from "../types";
import {
  partitionIntoRounds,
  evaluateAnswer,
  calculateMasteryTransitions,
  buildQueueItem,
  shuffleArray,
} from "../utils/learnRoundHelper";
import {
  playCorrectSound,
  playIncorrectSound,
  playStreakMilestoneSound,
} from "../utils/soundEffects";
import {
  fetchTestById,
  fetchStudyModuleById,
  moduleToToeicTest,
  saveExamResult,
  getModuleMastery,
  updateModuleMastery,
  addMascotXp,
} from "@/services";
import { playSpeechAudio } from "@/features/exam/utils/speech";
import { enrichVocabulariesWithIpa } from "@/services/ipa.service";

/**
 * Maps the user's config and current word mastery stage to the concrete question type.
 * - 'mc_only' -> always multiple choice
 * - 'written_only' -> always written recall
 * - 'smart_hybrid' -> MC for recognition (not_studied), written for active recall (familiar)
 */
function getQuestionType(
  format: LearnQuestionFormat,
  stage: WordMasteryStage
): LearnQuestionType {
  if (format === "mc_only") return "mc";
  if (format === "written_only") return "written";
  return stage === "familiar" ? "written" : "mc";
}

/**
 * Extracts the English word from a queue item / original question.
 */
function getEnglishWord(
  item: LearnQueueItem | null,
  testData: ToeicTest | null
): string {
  if (!item) return "";
  const q = testData?.questions?.find((question) => question.id === item.questionId);
  if (q?.word) return q.word.trim();
  if (q?.targetWord) return q.targetWord.trim();
  // If prompt is Vietnamese meaning, correctAnswer is the English word
  if (item.meaning && item.prompt.trim() === item.meaning.trim()) {
    return item.correctAnswer.trim();
  }
  return item.prompt.trim();
}

/**
 * Determines whether the current card prompt is in English.
 */
function isPromptInEnglish(
  item: LearnQueueItem | null,
  testData: ToeicTest | null
): boolean {
  if (!item) return false;
  const word = getEnglishWord(item, testData);
  return Boolean(word && item.prompt.trim().toLowerCase() === word.toLowerCase());
}

export function useLearnSession(testId: string): UseLearnSessionReturn {
  const [testData, setTestData] = useState<ToeicTest | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(testId));
  const [phase, setPhase] = useState<LearnSessionPhase>("config");
  const [config, setConfig] = useState<LearnConfig>(DEFAULT_LEARN_CONFIG);

  const [rounds, setRounds] = useState<Question[][]>([]);
  const [currentRoundIndex, setCurrentRoundIndex] = useState<number>(0);
  const [roundQueue, setRoundQueue] = useState<LearnQueueItem[]>([]);
  const [wordProgress, setWordProgress] = useState<Record<number, LearnWordProgress>>({});
  const [roundFirstTryMap, setRoundFirstTryMap] = useState<Record<number, boolean>>({});

  const [roundStats, setRoundStats] = useState<LearnRoundSummaryData | null>(null);
  const [lastUserAnswer, setLastUserAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [consecutiveStreak, setConsecutiveStreak] = useState<number>(0);
  const [lastStreakBroken, setLastStreakBroken] = useState<number | null>(null);
  const [finalTimeSpent, setFinalTimeSpent] = useState<number>(0);

  const sessionStartTimeRef = useRef<number>(0);

  // Helper to sync mastery status to backend
  const syncMasteryToBackend = useCallback(
    async (progressToSync?: Record<number, LearnWordProgress>) => {
      if (!testData || !testData.questions || testData.questions.length === 0) return;

      const cleanId =
        testData.moduleSetId ||
        (testData.id.startsWith("custom_module_test_")
          ? testData.id.replace(/^custom_module_test_/, "")
          : testData.id);

      if (!cleanId) return;

      const currentProgress = progressToSync || wordProgress;
      const items: UpdateMasteryItemDto[] = [];

      for (const q of testData.questions) {
        const prog = currentProgress[q.id];
        if (!prog) continue;

        const word = (q.word || q.targetWord || q.question || "").trim();
        const stage = prog.stage;
        const status =
          stage === "mastered"
            ? "mastered"
            : stage === "familiar"
            ? "learning"
            : "not_learned";

        let correctCount = 0;
        let incorrectCount = 0;
        prog.history.forEach((h) => {
          if (h.isCorrect) correctCount++;
          else incorrectCount++;
        });

        items.push({
          itemId: String(q.id),
          word: word || undefined,
          stage,
          status,
          correctCount,
          incorrectCount,
        });
      }

      if (items.length === 0) return;

      try {
        await updateModuleMastery(cleanId, { items });
      } catch (err) {
        console.warn("Failed to sync module mastery to backend:", err);
      }
    },
    [testData, wordProgress]
  );

  // 1. Fetch test details on mount / testId change and restore initial mastery
  useEffect(() => {
    let isMounted = true;
    if (!testId) {
      return;
    }

    const loadTest = async () => {
      try {
        setLoading(true);
        let data = await fetchTestById(testId);
        if (!data) {
          const cleanModId = testId.replace(/^custom_module_test_/, "");
          const mod = await fetchStudyModuleById(cleanModId);
          if (mod) {
            data = moduleToToeicTest(mod);
          }
        }
        if (!data && !testId.startsWith("custom_module_test_")) {
          try {
            data = await fetchTestById(`custom_module_test_${testId}`);
          } catch {
            // ignore
          }
        }
        if (isMounted && data) {
          setTestData(data);

          if (data.questions && data.questions.length > 0) {
            const sourceQuestions = data.questions;
            void enrichVocabulariesWithIpa(sourceQuestions).then((enrichedQuestions) => {
              if (!isMounted || enrichedQuestions === sourceQuestions) return;
              const ipaById = new Map<number, string>();
              enrichedQuestions.forEach((eq) => {
                if (eq.ipa && eq.ipa.trim()) {
                  ipaById.set(eq.id, eq.ipa);
                }
              });
              if (ipaById.size === 0) return;

              setTestData((prev) =>
                prev
                  ? {
                      ...prev,
                      questions: prev.questions.map((pq) =>
                        !pq.ipa?.trim() && ipaById.has(pq.id)
                          ? { ...pq, ipa: ipaById.get(pq.id) }
                          : pq
                      ),
                    }
                  : prev
              );
              setRounds((prevRounds) =>
                prevRounds.map((r) =>
                  r.map((rq) =>
                    !rq.ipa?.trim() && ipaById.has(rq.id)
                      ? { ...rq, ipa: ipaById.get(rq.id) }
                      : rq
                  )
                )
              );
              setRoundQueue((prevQueue) =>
                prevQueue.map((item) =>
                  !item.ipa?.trim() && ipaById.has(item.questionId)
                    ? { ...item, ipa: ipaById.get(item.questionId) }
                    : item
                )
              );
            });
          }

          // Restore initial mastery from backend
          const cleanModuleId =
            data.moduleSetId ||
            (testId.startsWith("custom_module_test_")
              ? testId.replace(/^custom_module_test_/, "")
              : testId);

          if (cleanModuleId && data.questions && data.questions.length > 0) {
            try {
              const masteryRes = await getModuleMastery(cleanModuleId);
              if (masteryRes?.data?.items && isMounted) {
                const itemsMap = masteryRes.data.items;
                const restoredProgress: Record<number, LearnWordProgress> = {};

                for (const q of data.questions) {
                  const qKeyId = String(q.id);
                  const wordKey = (q.word || q.targetWord || q.question || "").trim();
                  const rawStatus =
                    itemsMap[qKeyId] ||
                    itemsMap[wordKey] ||
                    itemsMap[wordKey.toLowerCase()];

                  let stage: WordMasteryStage = "not_studied";
                  let streak = 0;

                  if (rawStatus === "mastered") {
                    stage = "mastered";
                    streak = 2;
                  } else if (rawStatus === "learning" || rawStatus === "familiar") {
                    stage = "familiar";
                    streak = 1;
                  }

                  restoredProgress[q.id] = {
                    stage,
                    correctStreak: streak,
                    lastAttemptWrong: false,
                    history: [],
                  };
                }

                setWordProgress(restoredProgress);
              }
            } catch (err) {
              console.warn("Failed to fetch initial module mastery:", err);
            }
          }
        } else if (isMounted) {
          setTestData(null);
        }
      } catch (err) {
        console.error("Failed to load test data for learn session:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadTest();

    return () => {
      isMounted = false;
    };
  }, [testId]);

  // Current active queue item
  const currentItem: LearnQueueItem | null = roundQueue[0] || null;

  // Progress for the current active item
  const currentWordProgress: LearnWordProgress | null = useMemo(() => {
    if (!currentItem) return null;
    return wordProgress[currentItem.questionId] || null;
  }, [currentItem, wordProgress]);

  // Total rounds
  const totalRounds = rounds.length;

  // Overall mastery stats across the entire study set
  const overallStats = useMemo(() => {
    const totalCount = testData?.questions?.length || 0;
    if (totalCount === 0) {
      return {
        notStudiedCount: 0,
        familiarCount: 0,
        masteredCount: 0,
        totalCount: 0,
        progressPercent: 0,
        accuracyPct: 100,
        timeSpentSeconds: 0,
      };
    }

    let notStudiedCount = 0;
    let familiarCount = 0;
    let masteredCount = 0;

    for (const q of testData!.questions) {
      const stage = wordProgress[q.id]?.stage || "not_studied";
      if (stage === "mastered") {
        masteredCount++;
      } else if (stage === "familiar") {
        familiarCount++;
      } else {
        notStudiedCount++;
      }
    }

    // Quizlet progress calculation: familiar = 0.5 weight, mastered = 1.0 weight
    const progressPercent = Math.min(
      100,
      Math.round(((familiarCount * 0.5 + masteredCount) / totalCount) * 100)
    );

    let totalAttempts = 0;
    let correctAttempts = 0;
    Object.values(wordProgress).forEach((prog) => {
      prog.history.forEach((h) => {
        totalAttempts++;
        if (h.isCorrect) correctAttempts++;
      });
    });

    const accuracyPct =
      totalAttempts > 0
        ? Math.round((correctAttempts / totalAttempts) * 100)
        : 100;

    return {
      notStudiedCount,
      familiarCount,
      masteredCount,
      totalCount,
      progressPercent,
      accuracyPct,
      timeSpentSeconds: finalTimeSpent,
    };
  }, [testData, wordProgress, finalTimeSpent]);

  // Update session configuration and immediately reconfigure the learning mechanism, rounds, and progress
  const updateConfig = useCallback(
    (newConfig: Partial<LearnConfig>) => {
      setConfig((prevConfig) => {
        const mergedConfig: LearnConfig = { ...prevConfig, ...newConfig };

        if (!testData?.questions || testData.questions.length === 0) {
          return mergedConfig;
        }

        const allQuestions = testData.questions;
        const total = allQuestions.length;
        const formatChanged = prevConfig.questionFormat !== mergedConfig.questionFormat;
        const directionChanged = prevConfig.promptDirection !== mergedConfig.promptDirection;

        // If session is active and there are items in the round queue
        if (roundQueue.length > 0) {
          const startIndex = phase === "correction" ? 1 : 0;

          // 1. Collect completed rounds (prior to currentRoundIndex)
          const completedRounds = rounds.slice(0, currentRoundIndex);
          const completedQuestionIds = new Set<number>();
          completedRounds.forEach((r) => r.forEach((q) => completedQuestionIds.add(q.id)));

          // 2. In current round, questions that were already completed before the current queue
          const currentRoundOriginal = rounds[currentRoundIndex] || [];
          const queueQuestionIds = new Set<number>(roundQueue.map((item) => item.questionId));
          const completedInCurrentRound = currentRoundOriginal.filter(
            (q) => !queueQuestionIds.has(q.id)
          );
          completedInCurrentRound.forEach((q) => completedQuestionIds.add(q.id));

          // 3. Questions in future rounds (currentRoundIndex + 1 onward)
          const futureQuestions = rounds
            .slice(currentRoundIndex + 1)
            .flat()
            .filter((q) => !completedQuestionIds.has(q.id) && !queueQuestionIds.has(q.id));

          // 4. Map active queue items to their underlying Question objects (preserving unique order)
          const activeQueueQuestions: Question[] = [];
          for (const item of roundQueue) {
            const q = allQuestions.find((question) => question.id === item.questionId);
            if (q && !activeQueueQuestions.some((existing) => existing.id === q.id)) {
              activeQueueQuestions.push(q);
            }
          }

          // 5. Combine all remaining pending questions to be studied
          const allRemainingQuestions = [...activeQueueQuestions, ...futureQuestions];

          if (mergedConfig.questionFormat === "smart_hybrid") {
            const effectiveRoundSize = Math.max(
              1,
              Math.min(mergedConfig.roundSize, total)
            );

            // Available slots in current round (respecting questions already completed in it)
            const slotsAvailable = Math.max(
              1,
              effectiveRoundSize - completedInCurrentRound.length
            );

            const currentRoundRemaining = allRemainingQuestions.slice(0, slotsAvailable);
            const futureRoundQuestions = allRemainingQuestions.slice(slotsAvailable);

            const newCurrentRound = [...completedInCurrentRound, ...currentRoundRemaining];
            const newFutureRounds = partitionIntoRounds(futureRoundQuestions, effectiveRoundSize);

            const newRounds = [...completedRounds, newCurrentRound, ...newFutureRounds];
            setRounds(newRounds);

            // Rebuild roundQueue for currentRoundRemaining
            const newQueue = currentRoundRemaining.map((q, idx) => {
              if (idx < startIndex && roundQueue[idx]) {
                return roundQueue[idx];
              }
              const stage = wordProgress[q.id]?.stage || "not_studied";
              const qType = getQuestionType("smart_hybrid", stage);
              return buildQueueItem(q, qType, allQuestions, mergedConfig.promptDirection);
            });

            setRoundQueue(newQueue);
          } else {
            // Single-round mode (mc_only or written_only): study ALL remaining questions in this round!
            const targetType: LearnQuestionType =
              mergedConfig.questionFormat === "mc_only" ? "mc" : "written";

            const newCurrentRound = [...completedInCurrentRound, ...allRemainingQuestions];
            const newRounds = [...completedRounds, newCurrentRound];
            setRounds(newRounds);

            // Rebuild roundQueue containing ALL remaining questions
            const newQueue = allRemainingQuestions.map((q, idx) => {
              if (idx < startIndex && roundQueue[idx]) {
                return roundQueue[idx];
              }
              return buildQueueItem(q, targetType, allQuestions, mergedConfig.promptDirection);
            });

            setRoundQueue(newQueue);
          }

          // Trigger speech autoplay if prompt is in English and autoplay is active
          if (
            phase === "learning" &&
            mergedConfig.audioAutoplay &&
            (directionChanged || formatChanged)
          ) {
            setTimeout(() => {
              const currentQ = allQuestions.find(
                (q) => q.id === roundQueue[0]?.questionId
              );
              if (currentQ) {
                const stage = wordProgress[currentQ.id]?.stage || "not_studied";
                const qType = getQuestionType(mergedConfig.questionFormat, stage);
                const item = buildQueueItem(
                  currentQ,
                  qType,
                  allQuestions,
                  mergedConfig.promptDirection
                );
                if (isPromptInEnglish(item, testData)) {
                  const word = getEnglishWord(item, testData);
                  if (word) {
                    playSpeechAudio(word, "en-US", 1.0);
                  }
                }
              }
            }, 150);
          }
        }

        return mergedConfig;
      });
    },
    [testData, roundQueue, phase, wordProgress, rounds, currentRoundIndex]
  );

  // Play audio for current active item
  const playCurrentAudio = useCallback(() => {
    if (!currentItem) return;
    const word = getEnglishWord(currentItem, testData);
    if (word) {
      playSpeechAudio(word, "en-US", 1.0);
    }
  }, [currentItem, testData]);

  // Helper to persist exam result on completion
  const persistExamResult = useCallback(
    (explicitTimeSpent?: number) => {
      if (!testData) return;

      const totalQuestions = testData.questions?.length || 0;
      let masteredCount = 0;
      let totalAttempts = 0;
      let correctAttempts = 0;

      Object.values(wordProgress).forEach((prog) => {
        if (prog.stage === "mastered") masteredCount++;
        prog.history.forEach((h) => {
          totalAttempts++;
          if (h.isCorrect) correctAttempts++;
        });
      });

      const accuracyPct =
        totalAttempts > 0
          ? Math.round((correctAttempts / totalAttempts) * 100)
          : 100;
      const timeSpentSeconds =
        typeof explicitTimeSpent === "number"
          ? explicitTimeSpent
          : sessionStartTimeRef.current > 0
          ? Math.round((Date.now() - sessionStartTimeRef.current) / 1000)
          : 0;

      saveExamResult({
        testId: testData.id,
        testTitle: testData.title,
        score: masteredCount,
        totalQuestions,
        accuracyPct,
        completedAt: new Date().toISOString(),
        userAnswers: {},
        studyMode: "meaning_mc_bilingual",
        timeSpentSeconds,
      }).catch((err) => {
        console.warn("Failed to auto-save learn exam result:", err);
      });
    },
    [testData, wordProgress]
  );

  // 2. Start session: partition questions into rounds and populate the first round queue
  const startSession = useCallback(
    (
      overrideConfig?: LearnConfig,
      overrideProgress?: Record<number, LearnWordProgress>
    ) => {
      if (!testData || !testData.questions || testData.questions.length === 0) return;

      const activeConfig = overrideConfig || config;
      const questions = testData.questions;
      const baseProgress = overrideProgress || wordProgress;

      // Initialize progress map while retaining any restored progress
      const initialProgress: Record<number, LearnWordProgress> = {};
      for (const q of questions) {
        initialProgress[q.id] = baseProgress[q.id] || {
          stage: "not_studied",
          correctStreak: 0,
          lastAttemptWrong: false,
          history: [],
        };
      }

      setWordProgress(initialProgress);

      // Questions to study: prioritize unmastered questions; review all if already 100% mastered
      const unmasteredQuestions = questions.filter(
        (q) => (initialProgress[q.id]?.stage || "not_studied") !== "mastered"
      );
      const questionsToStudy =
        unmasteredQuestions.length > 0 ? unmasteredQuestions : questions;

      const total = questionsToStudy.length;
      // When using smart_hybrid, partition into focused rounds. When selecting a single format (mc_only or written_only), study all terms in one round.
      const effectiveRoundSize =
        activeConfig.questionFormat === "smart_hybrid"
          ? Math.max(1, Math.min(activeConfig.roundSize, total))
          : total;
      const newRounds = partitionIntoRounds(questionsToStudy, effectiveRoundSize);

      setRounds(newRounds);
      setCurrentRoundIndex(0);
      setRoundFirstTryMap({});
      setLastUserAnswer(null);
      setIsCorrect(null);
      setConsecutiveStreak(0);
      setLastStreakBroken(null);
      setRoundStats(null);
      sessionStartTimeRef.current = Date.now();
      setFinalTimeSpent(0);

      if (newRounds.length > 0 && newRounds[0].length > 0) {
        const firstRoundQuestions = newRounds[0];
        const initialQueue = firstRoundQuestions.map((q) => {
          const stage = initialProgress[q.id]?.stage || "not_studied";
          const qType = getQuestionType(activeConfig.questionFormat, stage);
          return buildQueueItem(q, qType, questions, activeConfig.promptDirection);
        });
        setRoundQueue(initialQueue);
        setPhase("learning");

        // Audio autoplay for the very first item if prompt is English
        if (activeConfig.audioAutoplay && initialQueue.length > 0) {
          const firstItem = initialQueue[0];
          if (isPromptInEnglish(firstItem, testData)) {
            const word = getEnglishWord(firstItem, testData);
            if (word) {
              setTimeout(() => {
                playSpeechAudio(word, "en-US", 1.0);
              }, 150);
            }
          }
        }
      } else {
        setRoundQueue([]);
        setPhase("learning");
      }
    },
    [testData, config, wordProgress]
  );

  // 3. Submit answer: evaluate, update streak/stage, pop or re-append
  const submitAnswer = useCallback(
    (answer: string) => {
      if (phase !== "learning" || !currentItem || !testData) return;

      const isAnsCorrect = evaluateAnswer(
        answer,
        currentItem.correctAnswer,
        currentItem.questionType === "mc"
      );

      setLastUserAnswer(answer);
      setIsCorrect(isAnsCorrect);

      // Track whether this item was answered correctly on its first try in the current round
      setRoundFirstTryMap((prev) => {
        if (prev[currentItem.questionId] === undefined) {
          return { ...prev, [currentItem.questionId]: isAnsCorrect };
        }
        return prev;
      });

      // Update word mastery progress
      const prevProgress = wordProgress[currentItem.questionId] || {
        stage: "not_studied",
        correctStreak: 0,
        lastAttemptWrong: false,
        history: [],
      };

      const nextStage =
        config.questionFormat !== "smart_hybrid"
          ? (isAnsCorrect ? "mastered" : (prevProgress.stage === "mastered" ? "familiar" : prevProgress.stage))
          : calculateMasteryTransitions(prevProgress.stage, isAnsCorrect);
      const updatedWordProgress: LearnWordProgress = {
        stage: nextStage,
        correctStreak: isAnsCorrect ? prevProgress.correctStreak + 1 : 0,
        lastAttemptWrong: !isAnsCorrect,
        history: [
          ...prevProgress.history,
          { isCorrect: isAnsCorrect, timestamp: Date.now() },
        ],
      };

      const newAllProgress = {
        ...wordProgress,
        [currentItem.questionId]: updatedWordProgress,
      };
      setWordProgress(newAllProgress);

      if (isAnsCorrect) {
        setConsecutiveStreak((prev) => {
          const next = prev + 1;
          if (next === 5 || next === 10 || next === 15 || (next > 15 && next % 5 === 0)) {
            playStreakMilestoneSound(next);
          } else {
            // Play rewarding correct chime immediately
            playCorrectSound();
          }
          return next;
        });
        setLastStreakBroken(null);
        setPhase("correction");

        // User explicit requirement: "chọn đúng vẫn phải hiển thị ví dụ và đọc ví dụ đó luôn giúp tôi"
        // Short delay so chime finishes cleanly before speech starts
        setTimeout(() => {
          if (currentItem.example) {
            playSpeechAudio(currentItem.example, "en-US", 1.0);
          } else if (config.audioAutoplay) {
            const word = getEnglishWord(currentItem, testData);
            if (word) {
              playSpeechAudio(word, "en-US", 1.0);
            }
          }
        }, 360);
      } else {
        setConsecutiveStreak((prev) => {
          if (prev >= 2) {
            setLastStreakBroken(prev);
          } else {
            setLastStreakBroken(null);
          }
          return 0;
        });

        // Play gentle incorrect tone immediately
        playIncorrectSound();

        // Incorrect answer: re-append item to end of round queue and trigger correction view
        const reAppendedItem: LearnQueueItem = {
          ...currentItem,
          isRetry: true,
          isPreviouslyWrong: true,
          options: currentItem.options ? shuffleArray(currentItem.options) : undefined,
        };
        setRoundQueue((prev) => [...prev, reAppendedItem]);
        setPhase("correction");

        if (config.audioAutoplay) {
          setTimeout(() => {
            const word = getEnglishWord(currentItem, testData);
            if (word) {
              playSpeechAudio(word, "en-US", 1.0);
            }
          }, 220);
        }
      }
    },
    [
      phase,
      currentItem,
      testData,
      wordProgress,
      config,
    ]
  );

  // 4. Skip as unknown: treats as wrong answer with empty user answer, triggers correction
  const skipAsUnknown = useCallback(() => {
    if (phase !== "learning" || !currentItem || !testData) return;

    setLastUserAnswer("");
    setIsCorrect(false);
    setConsecutiveStreak((prev) => {
      if (prev >= 2) {
        setLastStreakBroken(prev);
      } else {
        setLastStreakBroken(null);
      }
      return 0;
    });

    // Record first try as false if not yet recorded
    setRoundFirstTryMap((prev) => {
      if (prev[currentItem.questionId] === undefined) {
        return { ...prev, [currentItem.questionId]: false };
      }
      return prev;
    });

    const prevProgress = wordProgress[currentItem.questionId] || {
      stage: "not_studied",
      correctStreak: 0,
      lastAttemptWrong: false,
      history: [],
    };

    const nextStage =
      config.questionFormat !== "smart_hybrid"
        ? (prevProgress.stage === "mastered" ? "familiar" : prevProgress.stage)
        : calculateMasteryTransitions(prevProgress.stage, false);
    const updatedWordProgress: LearnWordProgress = {
      stage: nextStage,
      correctStreak: 0,
      lastAttemptWrong: true,
      history: [
        ...prevProgress.history,
        { isCorrect: false, timestamp: Date.now() },
      ],
    };

    setWordProgress((prev) => ({
      ...prev,
      [currentItem.questionId]: updatedWordProgress,
    }));

    // Play gentle incorrect tone immediately
    playIncorrectSound();

    // Re-append item to round queue
    const reAppendedItem: LearnQueueItem = {
      ...currentItem,
      isRetry: true,
      isPreviouslyWrong: true,
      options: currentItem.options ? shuffleArray(currentItem.options) : undefined,
    };
    setRoundQueue((prev) => [...prev, reAppendedItem]);
    setPhase("correction");

    if (config.audioAutoplay) {
      setTimeout(() => {
        const word = getEnglishWord(currentItem, testData);
        if (word) {
          playSpeechAudio(word, "en-US", 1.0);
        }
      }, 220);
    }
  }, [phase, currentItem, testData, wordProgress, config]);

  // 5. Acknowledge correction: shifts to next item in queue, returns to learning phase or round summary
  const acknowledgeCorrection = useCallback(() => {
    if (phase !== "correction" || !testData) return;

    const nextQueue = roundQueue.slice(1);
    setRoundQueue(nextQueue);
    setLastUserAnswer(null);
    setIsCorrect(null);

    if (nextQueue.length === 0) {
      if (config.questionFormat !== "smart_hybrid") {
        // Single-round mode (mc_only or written_only): complete session directly without round summary
        const elapsed =
          sessionStartTimeRef.current > 0
            ? Math.round((Date.now() - sessionStartTimeRef.current) / 1000)
            : 0;
        setFinalTimeSpent(elapsed);
        setPhase("completed");
        persistExamResult(elapsed);
        void syncMasteryToBackend();
        void addMascotXp({ amount: 30, action: "study_session" });
        return;
      }

      // Current round completed -> prepare round summary
      const currentRoundQuestions = rounds[currentRoundIndex] || [];
      const wordsStudied: LearnRoundSummaryWordItem[] = currentRoundQuestions.map(
        (q) => {
          const prog = wordProgress[q.id];
          const wasCorrectFirstTry = roundFirstTryMap[q.id] !== false;
          return {
            questionId: q.id,
            word: q.word || q.targetWord || q.question || "",
            meaning: q.meaning,
            pos: q.pos,
            ipa: q.ipa,
            example: q.example,
            exampleVi: q.exampleVi,
            audioUrl: q.audioUrl,
            stage: prog?.stage || "not_studied",
            wasCorrectFirstTry,
          };
        }
      );

      let masteredCount = 0;
      let familiarCount = 0;
      let notStudiedCount = 0;
      for (const q of testData.questions) {
        const s = wordProgress[q.id]?.stage || "not_studied";
        if (s === "mastered") masteredCount++;
        else if (s === "familiar") familiarCount++;
        else notStudiedCount++;
      }

      const unmasteredCount = testData.questions.length - masteredCount;
      const hasNextRound =
        currentRoundIndex + 1 < rounds.length || unmasteredCount > 0;

      setRoundStats({
        roundIndex: currentRoundIndex + 1,
        totalRounds: rounds.length,
        wordsStudied,
        masteredCount,
        familiarCount,
        notStudiedCount,
        hasNextRound,
      });

      setPhase("round_summary");
      void syncMasteryToBackend();
      void addMascotXp({ amount: 15, action: "study_session" });
    } else {
      setPhase("learning");
      if (config.audioAutoplay) {
        const nextItem = nextQueue[0];
        if (isPromptInEnglish(nextItem, testData)) {
          const word = getEnglishWord(nextItem, testData);
          if (word) {
            playSpeechAudio(word, "en-US", 1.0);
          }
        }
      }
    }
  }, [
    phase,
    roundQueue,
    testData,
    rounds,
    currentRoundIndex,
    wordProgress,
    roundFirstTryMap,
    config,
    persistExamResult,
    syncMasteryToBackend,
  ]);

  // 6. Proceed to next round or complete module
  const proceedToNextRound = useCallback(() => {
    if (!testData || !testData.questions) return;

    if (config.questionFormat !== "smart_hybrid") {
      const elapsed =
        sessionStartTimeRef.current > 0
          ? Math.round((Date.now() - sessionStartTimeRef.current) / 1000)
          : 0;
      setFinalTimeSpent(elapsed);
      setPhase("completed");
      persistExamResult(elapsed);
      return;
    }

    setLastUserAnswer(null);
    setIsCorrect(null);
    setRoundFirstTryMap({});

    if (currentRoundIndex + 1 < rounds.length) {
      const nextIdx = currentRoundIndex + 1;
      setCurrentRoundIndex(nextIdx);

      const nextRoundQuestions = rounds[nextIdx] || [];
      const newQueue = nextRoundQuestions.map((q) => {
        const stage = wordProgress[q.id]?.stage || "not_studied";
        const qType = getQuestionType(config.questionFormat, stage);
        return buildQueueItem(q, qType, testData.questions, config.promptDirection);
      });

      setRoundQueue(newQueue);
      setPhase("learning");

      if (config.audioAutoplay && newQueue.length > 0) {
        const firstItem = newQueue[0];
        if (isPromptInEnglish(firstItem, testData)) {
          const word = getEnglishWord(firstItem, testData);
          if (word) {
            playSpeechAudio(word, "en-US", 1.0);
          }
        }
      }
    } else {
      // Check for unmastered words across entire test set
      const unmasteredQuestions = testData.questions.filter(
        (q) => (wordProgress[q.id]?.stage || "not_studied") !== "mastered"
      );

      if (unmasteredQuestions.length > 0) {
        const effectiveRoundSize =
          config.questionFormat === "smart_hybrid"
            ? Math.max(1, Math.min(config.roundSize, unmasteredQuestions.length))
            : unmasteredQuestions.length;
        const nextRounds = partitionIntoRounds(
          unmasteredQuestions,
          effectiveRoundSize
        );
        setRounds(nextRounds);
        setCurrentRoundIndex(0);

        const firstRound = nextRounds[0] || [];
        const newQueue = firstRound.map((q) => {
          const stage = wordProgress[q.id]?.stage || "not_studied";
          const qType = getQuestionType(config.questionFormat, stage);
          return buildQueueItem(q, qType, testData.questions, config.promptDirection);
        });

        setRoundQueue(newQueue);
        setPhase("learning");

        if (config.audioAutoplay && newQueue.length > 0) {
          const firstItem = newQueue[0];
          if (isPromptInEnglish(firstItem, testData)) {
            const word = getEnglishWord(firstItem, testData);
            if (word) {
              playSpeechAudio(word, "en-US", 1.0);
            }
          }
        }
      } else {
        // All words mastered!
        const elapsed =
          sessionStartTimeRef.current > 0
            ? Math.round((Date.now() - sessionStartTimeRef.current) / 1000)
            : 0;
        setFinalTimeSpent(elapsed);
        setPhase("completed");
        persistExamResult(elapsed);
        void syncMasteryToBackend();
        void addMascotXp({ amount: 30, action: "study_session" });
      }
    }
  }, [
    testData,
    currentRoundIndex,
    rounds,
    wordProgress,
    config,
    persistExamResult,
    syncMasteryToBackend,
  ]);

  // 7. Retry missed terms in current round
  const retryMissedInRound = useCallback(() => {
    if (!testData || !testData.questions) return;

    const currentRoundQuestions = rounds[currentRoundIndex] || [];
    const missedQuestions = currentRoundQuestions.filter(
      (q) => roundFirstTryMap[q.id] === false
    );

    if (missedQuestions.length === 0) {
      proceedToNextRound();
      return;
    }

    setLastUserAnswer(null);
    setIsCorrect(null);

    setRoundFirstTryMap((prev) => {
      const next = { ...prev };
      missedQuestions.forEach((q) => delete next[q.id]);
      return next;
    });

    const retryQueue = missedQuestions.map((q) => {
      const stage = wordProgress[q.id]?.stage || "not_studied";
      const qType = getQuestionType(config.questionFormat, stage);
      const item = buildQueueItem(q, qType, testData.questions, config.promptDirection);
      return {
        ...item,
        isRetry: true,
        isPreviouslyWrong: true,
      };
    });

    setRoundQueue(retryQueue);
    setPhase("learning");

    if (config.audioAutoplay && retryQueue.length > 0) {
      const firstItem = retryQueue[0];
      if (isPromptInEnglish(firstItem, testData)) {
        const word = getEnglishWord(firstItem, testData);
        if (word) {
          playSpeechAudio(word, "en-US", 1.0);
        }
      }
    }
  }, [
    testData,
    rounds,
    currentRoundIndex,
    roundFirstTryMap,
    wordProgress,
    config,
    proceedToNextRound,
  ]);

  // 8. Restart module: reset all progress and restart practice session directly
  const restartModule = useCallback(() => {
    if (!testData || !testData.questions) return;
    const resetProgress: Record<number, LearnWordProgress> = {};
    for (const q of testData.questions) {
      resetProgress[q.id] = {
        stage: "not_studied",
        correctStreak: 0,
        lastAttemptWrong: false,
        history: [],
      };
    }
    setWordProgress(resetProgress);
    void syncMasteryToBackend(resetProgress);
    startSession(config, resetProgress);
  }, [testData, config, syncMasteryToBackend, startSession]);

  return {
    loading,
    testData,
    phase,
    config,
    currentRoundIndex,
    totalRounds,
    currentItem,
    currentWordProgress,
    overallStats,
    accuracyPct: overallStats.accuracyPct,
    timeSpentSeconds: overallStats.timeSpentSeconds,
    roundStats,
    lastUserAnswer,
    isCorrect,
    consecutiveStreak,
    lastStreakBroken,
    isPreviouslyWrong: Boolean(
      currentItem &&
        (currentItem.isPreviouslyWrong ||
          currentItem.isRetry ||
          wordProgress[currentItem.questionId]?.history.some((h) => !h.isCorrect) ||
          wordProgress[currentItem.questionId]?.lastAttemptWrong)
    ),
    updateConfig,
    startSession,
    submitAnswer,
    skipAsUnknown,
    acknowledgeCorrection,
    proceedToNextRound,
    retryMissedInRound,
    restartModule,
    playCurrentAudio,
  };
}

export default useLearnSession;
