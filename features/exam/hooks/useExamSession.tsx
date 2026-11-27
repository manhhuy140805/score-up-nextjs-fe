"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  fetchTestById,
  fetchStudyModuleById,
  moduleToToeicTest,
  saveExamResult,
  submitExamResult,
  saveExamProgress,
  getExamProgress,
  clearExamProgress,
  getWrongQuestions,
} from "@/services";
import {
  ToeicTest,
  UserAnswers,
  FlaggedQuestions,
  FilterType,
  StudyMode,
  TestConfig,
  ExamResultResponse,
} from "@/types";
import { ConfirmModalProps } from "@/components/ConfirmModal";
import { TransformedQuestion, TestSheetQuestion, TestGradingResult } from "../types";
import { transformQuestionsForMode } from "../utils/modeTransform";
import { generateTestQuestions } from "../utils/testQuestionGenerator";
import { gradeTestSubmission } from "../utils/smartGrading";
import { getCompletedQuestion, getQuestionTranslation } from "../utils/textHelpers";
import { playSpeechAudio, stopSpeechAudio } from "../utils/speech";
import { scrollToTopInstant } from "../utils/scrollHelpers";
import {
  prepareExamQuestionPool,
  resolveExamDurationSeconds,
} from "../utils/toeicExamSessionHelpers";
import { translateText } from "@/services/translation.service";
import { enrichVocabulariesWithIpa } from "@/services/ipa.service";

const VALID_MODES: StudyMode[] = [
  "pos",
  "flashcard",
  "dictation",
  "meaning_mc",
  "meaning_mc_vi_en",
  "meaning_mc_en_vi",
  "meaning_mc_bilingual",
  "meaning_essay",
  "meaning_essay_vi_en",
  "meaning_essay_en_vi",
  "meaning_essay_bilingual",
  "standard_mc",
  "standard_mc_practice",
  "simulation",
  "test",
  "quiz",
  "match",
  "learn",
];

export const MODE_LABELS: Record<StudyMode, string> = {
  pos: "Nhận biết loại từ",
  flashcard: "Thẻ ghi nhớ (Flashcard)",
  dictation: "Nghe chép chính tả (Dictation)",
  meaning_mc: "Trắc nghiệm (Việt-Anh)",
  meaning_mc_vi_en: "Trắc nghiệm (Việt-Anh)",
  meaning_mc_en_vi: "Trắc nghiệm (Anh-Việt)",
  meaning_mc_bilingual: "Trắc nghiệm song ngữ",
  meaning_essay: "Tự luận (Việt-Anh)",
  meaning_essay_vi_en: "Tự luận (Việt-Anh)",
  meaning_essay_en_vi: "Tự luận (Anh-Việt)",
  meaning_essay_bilingual: "Tự luận song ngữ",
  standard_mc: "Thi thử TOEIC (Tính giờ)",
  standard_mc_practice: "Luyện tập TOEIC (Từng câu)",
  simulation: "Thi thử TOEIC Chuẩn (Mô phỏng)",
  test: "Bài kiểm tra (Tổng hợp)",
  quiz: "Trắc nghiệm phản xạ (Quiz)",
  match: "Trò chơi ghép thẻ (Match Game)",
  learn: "Học thích ứng (Learn)",
};

function formatSeconds(totalSecs: number): string {
  const m = Math.floor(Math.max(0, totalSecs) / 60);
  const s = Math.max(0, totalSecs) % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function useExamSession(testId: string) {
  const searchParams = useSearchParams();

  const urlLimit = searchParams.get("limit")
    ? parseInt(searchParams.get("limit")!, 10)
    : null;
  const rawModeParam = searchParams.get("mode") as StudyMode | null;

  const mcCountParam = searchParams.get("mcCount");
  const essayCountParam = searchParams.get("essayCount");
  const ansLangParam = searchParams.get("ansLang") as "en" | "vi" | "both" | null;
  const rawShuffleParam = searchParams.get("shuffle");
  const shuffleParam = rawShuffleParam === "true";
  const partParam = searchParams.get("part");
  const partsParam = searchParams.get("parts");
  const timeLimitParam = searchParams.get("timeLimit");
  const retakeResultIdParam = searchParams.get("retakeResultId") || searchParams.get("resultId");
  const filterParam = searchParams.get("filter");

  const activeMode: StudyMode =
    rawModeParam && VALID_MODES.includes(rawModeParam) ? rawModeParam : "standard_mc";

  const isSimulationMode = activeMode === "standard_mc" || activeMode === "simulation";
  const isFlashcardMode = activeMode === "flashcard";
  const isTestSheetMode = activeMode === "test";
  const isPracticeMode = !isSimulationMode && !isFlashcardMode && !isTestSheetMode;

  const [testData, setTestData] = useState<ToeicTest | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [studyMode, setStudyMode] = useState<StudyMode>(activeMode);
  const [isRetakeSession, setIsRetakeSession] = useState<boolean>(
    Boolean(retakeResultIdParam) || filterParam === "wrong" || (rawModeParam as string) === "mistakes"
  );

  // Trạng thái chế độ làm bài kiểm tra cuộn dọc toàn diện (Quizlet Test Mode)
  const [testSheetQuestions, setTestSheetQuestions] = useState<TestSheetQuestion[]>([]);
  const [testSheetGradingResult, setTestSheetGradingResult] = useState<TestGradingResult | null>(null);
  const [isTestConfigModalOpen, setIsTestConfigModalOpen] = useState<boolean>(false);

  // Hàng đợi câu hỏi đang làm
  const [questionsQueue, setQuestionsQueue] = useState<TransformedQuestion[]>([]);
  const [originalQuestionsList, setOriginalQuestionsList] = useState<TransformedQuestion[]>([]);
  const [originalTotalQuestions, setOriginalTotalQuestions] = useState<number>(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const initialDeckQuestionsRef = useRef<TransformedQuestion[]>([]);
  const shouldShuffleRef = useRef<boolean>(false);
  const configuredDurationRef = useRef<number>(1200);
  const [selectedPartsFilter, setSelectedPartsFilter] = useState<number[]>([]);

  // Lưu đáp án & cắm cờ
  const [userAnswers, setUserAnswers] = useState<UserAnswers>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<FlaggedQuestions>({});

  // Trạng thái kiểm tra tức thì (Instant Feedback - Chế độ Practice)
  const [internalSelectedChoice, setInternalSelectedChoice] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState<string>("");
  const [isAnswerConfirmed, setIsAnswerConfirmed] = useState<boolean>(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean | null>(null);
  const [questionTimeLeft, setQuestionTimeLeft] = useState<number>(12);
  const [autoTranslations, setAutoTranslations] = useState<Record<number, string>>({});
  const [translatingQuestionIds, setTranslatingQuestionIds] = useState<Set<number>>(new Set());

  // Trạng thái Flashcard
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);
  const [flashcardHistory, setFlashcardHistory] = useState<{
    questionIndex: number;
    question: TransformedQuestion;
    memorized: boolean;
    addedToQueue: boolean;
    prevAnswer: string | number | undefined;
    prevFirstAttempt: string | number | undefined;
  }[]>([]);

  // Countdown Timer (Chế độ Simulation)
  const [totalTimeAllowed, setTotalTimeAllowed] = useState<number>(1200);
  const [timeLeft, setTimeLeft] = useState<number>(1200);
  const sessionStartTimeRef = useRef<number | null>(null);
  const [finalTimeSpent, setFinalTimeSpent] = useState<number>(0);

  // Question Palette drawer (mobile/desktop)
  const [isPaletteOpen, setIsPaletteOpen] = useState<boolean>(false);

  // Thống kê câu đúng/sai tổng thể
  const [wrongQuestionIds, setWrongQuestionIds] = useState<Set<number>>(new Set());
  const [firstAttemptAnswers, setFirstAttemptAnswers] = useState<UserAnswers>({});
  const [attemptCountByQuestion, setAttemptCountByQuestion] = useState<Record<number, number>>({});
  const [solvedQuestionIds, setSolvedQuestionIds] = useState<Set<number>>(new Set());

  // Screen state
  const [isExamActive, setIsExamActive] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  // Result screen filter
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [submittedResult, setSubmittedResult] = useState<ExamResultResponse | null>(null);

  // Audio Playback rate
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);

  // Custom Confirm/Alert Modal
  const [confirmModalConfig, setConfirmModalConfig] = useState<ConfirmModalProps | null>(null);

  const essayInputRef = useRef<HTMLInputElement>(null);
  const handleNextQuestionRef = useRef<() => void>(() => {});
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialMount = useRef(true);

  // Khởi tạo bài thi khi nạp trang hoặc đổi mode
  useEffect(() => {
    let isMounted = true;

    async function loadTest() {
      setLoading(true);
      let foundTest = await fetchTestById(testId);
      if (!foundTest && testId) {
        const cleanModId = testId.replace(/^custom_module_test_/, "");
        const mod = await fetchStudyModuleById(cleanModId);
        if (mod) {
          foundTest = moduleToToeicTest(mod);
        }
      }

      if (!isMounted) return;

      if (!foundTest) {
        setLoading(false);
        return;
      }

      setTestData(foundTest);
      setStudyMode(activeMode);
      setLoading(false);

      const triggerExamIpaEnrich = (rawList: typeof foundTest.questions) => {
        if (!Array.isArray(rawList) || rawList.length === 0) return;
        void enrichVocabulariesWithIpa(rawList).then((enriched) => {
          if (!isMounted || enriched === rawList) return;
          const ipaById = new Map<number, string>();
          enriched.forEach((q) => {
            if (q.ipa && q.ipa.trim()) ipaById.set(q.id, q.ipa);
          });
          if (ipaById.size === 0) return;

          setTestData((prev) =>
            prev
              ? {
                  ...prev,
                  questions: prev.questions.map((q) =>
                    !q.ipa?.trim() && ipaById.has(q.id) ? { ...q, ipa: ipaById.get(q.id) } : q
                  ),
                }
              : prev
          );
          setTestSheetQuestions((prev) =>
            prev.map((q) =>
              !q.ipa?.trim() && ipaById.has(q.id) ? { ...q, ipa: ipaById.get(q.id) } : q
            )
          );
          setQuestionsQueue((prev) =>
            prev.map((q) =>
              !q.ipa?.trim() && ipaById.has(q.id) ? { ...q, ipa: ipaById.get(q.id) } : q
            )
          );
          setOriginalQuestionsList((prev) =>
            prev.map((q) =>
              !q.ipa?.trim() && ipaById.has(q.id) ? { ...q, ipa: ipaById.get(q.id) } : q
            )
          );
          initialDeckQuestionsRef.current = initialDeckQuestionsRef.current.map((q) =>
            !q.ipa?.trim() && ipaById.has(q.id) ? { ...q, ipa: ipaById.get(q.id) } : q
          );
        });
      };

      if (activeMode === "test") {
        const rawVocabs = foundTest.questions || [];
        const totalVocab = rawVocabs.length;
        const mcCount =
          mcCountParam !== null ? parseInt(mcCountParam, 10) : 0;
        const essayCount =
          essayCountParam !== null ? parseInt(essayCountParam, 10) : totalVocab;

        const generated = generateTestQuestions(rawVocabs, {
          mcCount: isNaN(mcCount) ? 0 : mcCount,
          essayCount: isNaN(essayCount) ? totalVocab : essayCount,
          ansLang: ansLangParam || "en",
          shuffle: shuffleParam,
        });

        setTestSheetQuestions(generated);
        setTestSheetGradingResult(null);
        setIsExamActive(true);
        setIsFinished(false);
        triggerExamIpaEnrich(rawVocabs);
        return;
      }

      let pool = [...(foundTest.questions || [])];

      // Tải danh sách câu hỏi sai từ API Backend nếu có tham số retakeResultId (FE-54 / BE-23)
      if (retakeResultIdParam) {
        try {
          const wrongData = await getWrongQuestions(retakeResultIdParam);
          if (wrongData?.data?.questions && wrongData.data.questions.length > 0) {
            setIsRetakeSession(true);
            const wrongIds = new Set(wrongData.data.questions.map((q) => q.id));
            const matchedPool = pool.filter((q) => wrongIds.has(q.id));
            if (matchedPool.length > 0) {
              pool = matchedPool;
            } else {
              pool = wrongData.data.questions.map((wq) => ({
                id: wq.id,
                part: wq.part,
                partName: wq.partName || `Part ${wq.part}`,
                question: wq.question,
                options: wq.options,
                answer: wq.answer,
                explanation: wq.explanation,
                audioUrl: wq.audioUrl,
                imageUrl: wq.imageUrl,
                distractors: wq.distractors,
              }));
            }
          }
        } catch (err) {
          console.warn("Failed to load wrong questions from backend API, fallback to full pool:", err);
        }
      }

      const isRealExamTest =
        foundTest.moduleType === "real_exam" ||
        foundTest.categoryType === "part5-mc" ||
        foundTest.categoryType === "full-test" ||
        activeMode === "simulation" ||
        activeMode === "standard_mc" ||
        activeMode === "standard_mc_practice";

      if (!isRealExamTest) {
        triggerExamIpaEnrich(pool);
      }

      const { questions: preparedPool, selectedParts, shouldShuffle } = prepareExamQuestionPool(
        pool,
        {
          partParam,
          partsParam,
          limitParam: urlLimit,
          shuffleParam: rawShuffleParam,
          timeLimitParam,
          isSimulationMode,
          isRealExam: isRealExamTest,
        }
      );

      pool = preparedPool;
      shouldShuffleRef.current = shouldShuffle;
      setSelectedPartsFilter(selectedParts);

      const transformed = transformQuestionsForMode(
        pool,
        activeMode,
        foundTest.questions || [],
      );

      initialDeckQuestionsRef.current = transformed;
      setQuestionsQueue(transformed);
      setOriginalQuestionsList(transformed);
      setOriginalTotalQuestions(transformed.length);
      setUserAnswers({});
      setFlaggedQuestions({});
      setCurrentQuestionIndex(0);
      setWrongQuestionIds(new Set());
      setFirstAttemptAnswers({});
      setAttemptCountByQuestion({});
      setSolvedQuestionIds(new Set());

      const calculatedDuration = resolveExamDurationSeconds(foundTest, transformed.length, {
        timeLimitParam,
        selectedPartsCount: selectedParts.length,
        limitParam: urlLimit,
      });
      configuredDurationRef.current = calculatedDuration;
      setTotalTimeAllowed(calculatedDuration);
      setTimeLeft(calculatedDuration);

      setInternalSelectedChoice(null);
      setTypedAnswer("");
      setIsAnswerConfirmed(false);
      setIsCurrentCorrect(null);
      setIsCardFlipped(false);
      setAutoTranslations({});
      setTranslatingQuestionIds(new Set());
      sessionStartTimeRef.current = Date.now();
      setIsExamActive(true);
      setIsFinished(false);

      // Khôi phục tiến trình thi dở dang (nếu có và không phải phiên lọc Part rỗng)
      if (transformed.length > 0 && selectedParts.length === 0) {
        try {
          const savedProgress = await getExamProgress(testId);
          const hasAnswers =
            savedProgress?.userAnswers &&
            Object.keys(savedProgress.userAnswers).length > 0;
          const hasTime =
            typeof savedProgress?.timeLeft === "number" &&
            savedProgress.timeLeft > 0;

          if (savedProgress && (hasAnswers || hasTime)) {
            const answeredCount = Object.keys(
              savedProgress.userAnswers || {},
            ).length;
            setConfirmModalConfig({
              isOpen: true,
              title: "Khôi phục bài thi dở dang",
              message: `Hệ thống tìm thấy tiến trình thi chưa hoàn thành (${answeredCount} câu đã chọn${
                hasTime ? `, còn ${formatSeconds(savedProgress.timeLeft!)}` : ""
              }). Bạn có muốn tiếp tục làm bài không?`,
              confirmText: "Tiếp tục làm tiếp",
              cancelText: "Làm lại từ đầu",
              type: "info",
              icon: "⏱️",
              onConfirm: () => {
                setConfirmModalConfig(null);
                if (savedProgress.userAnswers) {
                  setUserAnswers(savedProgress.userAnswers);
                }
                if (savedProgress.flaggedQuestions) {
                  setFlaggedQuestions(savedProgress.flaggedQuestions);
                }
                if (typeof savedProgress.currentQuestionIndex === "number") {
                  const targetIdx = Math.max(
                    0,
                    Math.min(
                      savedProgress.currentQuestionIndex,
                      transformed.length - 1,
                    ),
                  );
                  setCurrentQuestionIndex(targetIdx);
                }
                if (
                  typeof savedProgress.timeLeft === "number" &&
                  savedProgress.timeLeft > 0
                ) {
                  setTimeLeft(savedProgress.timeLeft);
                }
              },
              onClose: () => {
                setConfirmModalConfig(null);
                void clearExamProgress(testId);
              },
            });
          }
        } catch (err) {
          console.warn("Failed to check exam progress:", err);
        }
      }
    }

    loadTest();
    return () => {
      isMounted = false;
    };
  }, [testId, urlLimit, activeMode, isSimulationMode, partParam, partsParam, rawShuffleParam, timeLimitParam, mcCountParam, essayCountParam, ansLangParam, shuffleParam, retakeResultIdParam, filterParam]);

  // Bộ đếm ngược thời gian trong chế độ Thi thử (Simulation Mode)
  useEffect(() => {
    if (!isExamActive || isFinished || !isSimulationMode) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isExamActive, isFinished, isSimulationMode]);

  // Dọn dẹp âm thanh TTS / SpeechSynthesis khi unmount trang thi
  useEffect(() => {
    return () => {
      stopSpeechAudio();
    };
  }, []);

  // Tự động lưu tiến trình (Autosave Debounce 1.5s khi tick đáp án hoặc đổi câu)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (!isExamActive || isFinished || !testId) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const start = sessionStartTimeRef.current || Date.now();
      const timeSpent = isSimulationMode
        ? Math.max(0, totalTimeAllowed - timeLeft)
        : Math.max(1, Math.round((Date.now() - start) / 1000));

      void saveExamProgress(testId, {
        userAnswers,
        flaggedQuestions,
        currentQuestionIndex,
        timeLeft,
        timeSpentSeconds: timeSpent,
        studyMode,
      });
    }, 1500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    userAnswers,
    flaggedQuestions,
    currentQuestionIndex,
    isExamActive,
    isFinished,
    testId,
    isSimulationMode,
    totalTimeAllowed,
    timeLeft,
    studyMode,
  ]);

  // Chu kỳ tự động lưu định kỳ mỗi 30s để đồng bộ thời gian làm bài
  useEffect(() => {
    if (!isExamActive || isFinished || !testId) return;

    const interval = setInterval(() => {
      const start = sessionStartTimeRef.current || Date.now();
      const timeSpent = isSimulationMode
        ? Math.max(0, totalTimeAllowed - timeLeft)
        : Math.max(1, Math.round((Date.now() - start) / 1000));

      void saveExamProgress(testId, {
        userAnswers,
        flaggedQuestions,
        currentQuestionIndex,
        timeLeft,
        timeSpentSeconds: timeSpent,
        studyMode,
      });
    }, 30000);

    return () => clearInterval(interval);
  }, [
    isExamActive,
    isFinished,
    testId,
    userAnswers,
    flaggedQuestions,
    currentQuestionIndex,
    timeLeft,
    isSimulationMode,
    totalTimeAllowed,
    studyMode,
  ]);

  const currentQ = isSimulationMode
    ? originalQuestionsList[currentQuestionIndex]
    : questionsQueue[currentQuestionIndex];

  // Trong simulation mode, selectedChoice lấy từ userAnswers; trong practice mode lấy từ internalSelectedChoice hoặc userAnswers (nếu đã xác nhận)
  const selectedChoice = isSimulationMode
    ? currentQ && typeof userAnswers[currentQ.id] === "number"
      ? (userAnswers[currentQ.id] as number)
      : null
    : isAnswerConfirmed && currentQ && typeof userAnswers[currentQ.id] === "number"
    ? (userAnswers[currentQ.id] as number)
    : internalSelectedChoice;

  // Đồng bộ trạng thái câu hỏi khi chuyển câu trong chế độ Luyện tập / Practice
  useEffect(() => {
    if (isSimulationMode || isFlashcardMode || !currentQ) return;

    const savedAns = userAnswers[currentQ.id];
    if (savedAns !== undefined) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsAnswerConfirmed(true);
      if (typeof savedAns === "number") {
        setInternalSelectedChoice(savedAns);
      } else {
        setTypedAnswer(String(savedAns));
      }
      const isCorrect =
        activeMode.startsWith("meaning_essay")
          ? solvedQuestionIds.has(currentQ.id)
          : Number(savedAns) === currentQ.answer;
      setIsCurrentCorrect(isCorrect);
    } else {
      setIsAnswerConfirmed(false);
      setInternalSelectedChoice(null);
      setTypedAnswer("");
      setIsCurrentCorrect(null);
    }
  }, [currentQuestionIndex, isSimulationMode, isFlashcardMode]);

  // Tự động phát âm thanh khi chuyển câu trong chế độ Dictation
  useEffect(() => {
    if (activeMode === "dictation" && currentQ && isExamActive && !isFinished) {
      const textToPlay = currentQ.audioText || currentQ.targetWord || currentQ.word || currentQ.question;
      if (textToPlay) {
        const timer = setTimeout(() => {
          playSpeechAudio(textToPlay, playbackRate);
        }, 300);
        return () => clearTimeout(timer);
      }
    }
  }, [currentQuestionIndex, activeMode, isExamActive, isFinished, playbackRate, currentQ]);

  // Bộ đếm ngược từng câu trong chế độ Quiz (12 giây/câu)
  useEffect(() => {
    if (activeMode !== "quiz" || !isExamActive || isFinished || !currentQ || isAnswerConfirmed) {
      return;
    }

    setQuestionTimeLeft(12);

    const interval = setInterval(() => {
      setQuestionTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          // Hết giờ: tự động đánh dấu sai, nhấp nháy đáp án đúng 1s rồi chuyển câu
          setIsCurrentCorrect(false);
          setIsAnswerConfirmed(true);
          setUserAnswers((ans) => ({ ...ans, [currentQ.id]: -1 }));
          if (firstAttemptAnswers[currentQ.id] === undefined) {
            setFirstAttemptAnswers((first) => ({ ...first, [currentQ.id]: -1 }));
            setWrongQuestionIds((wrong) => new Set(wrong).add(currentQ.id));
          }

          setTimeout(() => {
            handleNextQuestionRef.current();
          }, 1000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeMode, currentQuestionIndex, isExamActive, isFinished, currentQ?.id, isAnswerConfirmed]);

  const isVocabExercise =
    activeMode !== "standard_mc" &&
    activeMode !== "simulation" &&
    activeMode !== "standard_mc_practice" &&
    testData?.moduleType !== "real_exam" &&
    testData?.categoryType !== "part5-mc" &&
    testData?.categoryType !== "full-test" &&
    (!!currentQ?.word ||
      !!currentQ?.targetWord ||
      (testData?.categoryType === "word-form" &&
        !currentQ?.question?.includes(" ")));

  const englishWord = isVocabExercise
    ? currentQ?.targetWord ||
      currentQ?.word ||
      (!currentQ?.question?.includes(" ") ? currentQ?.question : "")
    : "";
  const promptText = currentQ?.displayPrompt || currentQ?.question;

  const playAudio = useCallback((text?: string, customRate?: number) => {
    if (!isVocabExercise && activeMode !== "dictation") return;
    const wordToSpeak = text || currentQ?.audioText || englishWord;
    if (!wordToSpeak) return;
    playSpeechAudio(wordToSpeak, customRate || playbackRate);
  }, [isVocabExercise, activeMode, currentQ, englishWord, playbackRate]);

  // Auto focus ô gõ chữ khi ở chế độ tự luận hoặc chính tả
  useEffect(() => {
    if (
      (activeMode.startsWith("meaning_essay") || activeMode === "dictation") &&
      essayInputRef.current &&
      !isAnswerConfirmed
    ) {
      setTimeout(() => {
        essayInputRef.current?.focus();
      }, 50);
    }
  }, [currentQuestionIndex, activeMode, isAnswerConfirmed]);

  const toggleFlag = (questionId: number) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  // Chọn đáp án trắc nghiệm
  const handleSelectChoice = (index: number) => {
    if (isSimulationMode) {
      // Trong chế độ thi thử: lưu ngay đáp án và cho phép đổi
      if (currentQ) {
        setUserAnswers((prev) => ({ ...prev, [currentQ.id]: index }));
        setFirstAttemptAnswers((prev) => ({ ...prev, [currentQ.id]: index }));
      }
    } else if (activeMode === "quiz") {
      // Trong chế độ Quiz phản xạ: chấm điểm ngay và tự chuyển câu sau 800ms
      if (!isAnswerConfirmed && currentQ) {
        setInternalSelectedChoice(index);
        const isCorrect = index === currentQ.answer;
        setIsCurrentCorrect(isCorrect);
        setIsAnswerConfirmed(true);

        setUserAnswers((prev) => ({ ...prev, [currentQ.id]: index }));
        if (firstAttemptAnswers[currentQ.id] === undefined) {
          setFirstAttemptAnswers((prev) => ({ ...prev, [currentQ.id]: index }));
          if (!isCorrect) {
            setWrongQuestionIds((prev) => new Set(prev).add(currentQ.id));
          }
        }
        if (isCorrect) {
          setSolvedQuestionIds((prev) => new Set(prev).add(currentQ.id));
        }

        setTimeout(() => {
          handleNextQuestion();
        }, 800);
      }
    } else {
      // Trong chế độ luyện tập: chỉ chọn phương án, chưa xác nhận
      if (!isAnswerConfirmed) {
        setInternalSelectedChoice(index);
      }
    }
  };

  // Chuyển câu trực tiếp (Chế độ Simulation hoặc Palette Navigation)
  const handleJumpToQuestion = (index: number) => {
    if (index >= 0 && index < originalTotalQuestions) {
      setCurrentQuestionIndex(index);
      setIsCardFlipped(false);
      setIsPaletteOpen(false);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      setIsCardFlipped(false);
    }
  };

  const handleNextDirectQuestion = () => {
    if (currentQuestionIndex < originalTotalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setIsCardFlipped(false);
    }
  };

  // Lật thẻ Flashcard
  const handleFlipCard = () => {
    setIsCardFlipped((prev) => !prev);
  };

  // Hoàn thành và nộp bài thi
  const handleFinishExam = useCallback(
    async (
      overrideSolvedIds?: Set<number>,
      overrideWrongIds?: Set<number>,
    ) => {
      stopSpeechAudio();

      const total = originalTotalQuestions;
      const solvedIds = overrideSolvedIds ? new Set(overrideSolvedIds) : new Set(solvedQuestionIds);
      const wrongIds = overrideWrongIds ? new Set(overrideWrongIds) : new Set(wrongQuestionIds);

      let correctCount = 0;

      if (isSimulationMode) {
        originalQuestionsList.forEach((q) => {
          const userAns = userAnswers[q.id];
          if (userAns !== undefined && userAns === q.answer) {
            correctCount++;
            solvedIds.add(q.id);
          } else {
            wrongIds.add(q.id);
          }
        });
        setSolvedQuestionIds(solvedIds);
        setWrongQuestionIds(wrongIds);
      } else {
        correctCount = solvedIds.size;
        setSolvedQuestionIds(solvedIds);
        setWrongQuestionIds(wrongIds);
      }

      const accuracyPct =
        total > 0 ? Math.round((correctCount / total) * 100) : 100;
      const start = sessionStartTimeRef.current || Date.now();
      const timeSpentSeconds = isSimulationMode
        ? Math.max(0, totalTimeAllowed - timeLeft)
        : Math.max(1, Math.round((Date.now() - start) / 1000));
      setFinalTimeSpent(timeSpentSeconds);

      if (testData) {
        try {
          const res = await submitExamResult({
            testId: testData.id,
            testTitle: `${testData.title} (${MODE_LABELS[activeMode]})`,
            answers: isSimulationMode ? userAnswers : firstAttemptAnswers,
            timeSpentSeconds,
            mode: activeMode === "simulation" ? "standard_mc" : activeMode,
            totalQuestions: total,
          });
          setSubmittedResult(res);
        } catch (err) {
          console.warn("Failed to submit exam result to backend:", err);
        }
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      void clearExamProgress(testId);

      setIsExamActive(false);
      setIsFinished(true);
      scrollToTopInstant();
    },
    [
      originalTotalQuestions,
      solvedQuestionIds,
      wrongQuestionIds,
      isSimulationMode,
      originalQuestionsList,
      userAnswers,
      totalTimeAllowed,
      timeLeft,
      testData,
      testId,
      activeMode,
      firstAttemptAnswers,
    ],
  );

  // Đánh giá Flashcard (Đã thuộc hoặc Cần ôn lại) - CHỈ HỌC ĐÚNG 1 VÒNG
  const handleFlashcardGrade = (memorized: boolean) => {
    if (!currentQ) return;

    // Lưu vào lịch sử để hỗ trợ nút Hoàn tác (Undo / Back)
    setFlashcardHistory((prev) => [
      ...prev,
      {
        questionIndex: currentQuestionIndex,
        question: currentQ,
        memorized,
        addedToQueue: false,
        prevAnswer: userAnswers[currentQ.id],
        prevFirstAttempt: firstAttemptAnswers[currentQ.id],
      },
    ]);

    const updatedSolved = new Set(solvedQuestionIds);
    const updatedWrong = new Set(wrongQuestionIds);

    if (memorized) {
      updatedSolved.add(currentQ.id);
      updatedWrong.delete(currentQ.id);
      setUserAnswers((prev) => ({ ...prev, [currentQ.id]: 1 }));
    } else {
      updatedWrong.add(currentQ.id);
      updatedSolved.delete(currentQ.id);
      setUserAnswers((prev) => ({ ...prev, [currentQ.id]: 0 }));
    }

    setSolvedQuestionIds(updatedSolved);
    setWrongQuestionIds(updatedWrong);

    if (firstAttemptAnswers[currentQ.id] === undefined) {
      setFirstAttemptAnswers((prev) => ({ ...prev, [currentQ.id]: memorized ? 1 : 0 }));
    }

    const nextIdx = currentQuestionIndex + 1;

    // Lưu ngay tiến trình học tức thì lên Backend API (FE-38)
    const nextUserAnswers = { ...userAnswers, [currentQ.id]: memorized ? 1 : 0 };
    const start = sessionStartTimeRef.current || Date.now();
    const timeSpent = Math.max(1, Math.round((Date.now() - start) / 1000));

    void saveExamProgress(testId, {
      userAnswers: nextUserAnswers,
      flaggedQuestions,
      currentQuestionIndex: nextIdx < originalTotalQuestions ? nextIdx : currentQuestionIndex,
      timeLeft,
      timeSpentSeconds: timeSpent,
      studyMode: activeMode,
    });

    setIsCardFlipped(false);
    if (nextIdx >= originalTotalQuestions) {
      // Đã đi hết 1 vòng học -> Kết thúc bài thi và chuyển sang trang kết quả
      void handleFinishExam(updatedSolved, updatedWrong);
    } else {
      setCurrentQuestionIndex(nextIdx);
    }
  };

  // Hoàn tác Flashcard thao tác trước đó (Undo)
  const handleFlashcardUndo = () => {
    if (flashcardHistory.length === 0) return;

    const lastAction = flashcardHistory[flashcardHistory.length - 1];
    setFlashcardHistory((prev) => prev.slice(0, -1));

    if (lastAction.addedToQueue) {
      setQuestionsQueue((prev) => prev.slice(0, -1));
    }

    setUserAnswers((prev) => {
      const next = { ...prev };
      if (lastAction.prevAnswer !== undefined) {
        next[lastAction.question.id] = lastAction.prevAnswer;
      } else {
        delete next[lastAction.question.id];
      }
      return next;
    });

    setFirstAttemptAnswers((prev) => {
      const next = { ...prev };
      if (lastAction.prevFirstAttempt !== undefined) {
        next[lastAction.question.id] = lastAction.prevFirstAttempt;
      } else {
        delete next[lastAction.question.id];
      }
      return next;
    });

    if (lastAction.memorized) {
      setSolvedQuestionIds((prev) => {
        const next = new Set(prev);
        next.delete(lastAction.question.id);
        return next;
      });
    } else {
      setWrongQuestionIds((prev) => {
        const next = new Set(prev);
        next.delete(lastAction.question.id);
        return next;
      });
    }

    setIsCardFlipped(false);
    setCurrentQuestionIndex(lastAction.questionIndex);
  };

  // Tự động nộp bài khi hết giờ trong chế độ Simulation
  useEffect(() => {
    if (isSimulationMode && isExamActive && !isFinished && timeLeft === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void handleFinishExam();
    }
  }, [isSimulationMode, isExamActive, isFinished, timeLeft, handleFinishExam]);

  // Xác nhận nộp bài trong chế độ Thi thử
  const handleSubmitSimulation = (isAuto = false) => {
    if (isAuto) {
      void handleFinishExam();
      return;
    }

    const answeredCount = Object.keys(userAnswers).length;
    const total = originalTotalQuestions;
    const unanswered = Math.max(0, total - answeredCount);

    setConfirmModalConfig({
      isOpen: true,
      title: "Xác nhận nộp bài thi",
      message: `Bạn đã làm ${answeredCount}/${total} câu hỏi. ${
        unanswered > 0 ? `Còn ${unanswered} câu chưa trả lời. ` : ""
      }Bạn có chắc chắn muốn nộp bài thi ngay bây giờ không?`,
      confirmText: "Nộp bài ngay",
      cancelText: "Tiếp tục làm bài",
      type: "info",
      icon: "📝",
      onConfirm: () => {
        setConfirmModalConfig(null);
        void handleFinishExam();
      },
      onClose: () => setConfirmModalConfig(null),
    });
  };

  // ============================================================
  // QUIZLET TEST MODE (CONTINUOUS TEST SHEET) HANDLERS
  // ============================================================
  const handleSubmitTestSheet = useCallback(
    async (answers: Record<number, string | number>, timeSpent: number) => {
      const result = gradeTestSubmission(testSheetQuestions, answers, timeSpent);
      setTestSheetGradingResult(result);

      if (testData) {
        try {
          const res = await submitExamResult({
            testId: testData.id,
            testTitle: `${testData.title} (Bài kiểm tra)`,
            answers,
            timeSpentSeconds: timeSpent,
            mode: "test",
            totalQuestions: testSheetQuestions.length,
          });
          setSubmittedResult(res);
        } catch (err) {
          console.error("Failed to save exam result:", err);
        }
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      void clearExamProgress(testId);
    },
    [testSheetQuestions, testData, testId]
  );

  const handleRetakeTestSheetAll = useCallback(() => {
    setTestSheetGradingResult(null);
  }, []);

  const handleRetakeTestSheetWrong = useCallback(() => {
    if (!testSheetGradingResult) return;
    const wrongIds = new Set(
      testSheetGradingResult.gradedQuestions
        .filter((g) => !g.isCorrect)
        .map((g) => g.id)
    );
    const filtered = testSheetQuestions.filter((q) => wrongIds.has(q.id));
    const reindexed = filtered.map((q, idx) => ({
      ...q,
      itemIndex: idx + 1,
      sectionTitle: undefined,
    }));
    setTestSheetQuestions(reindexed);
    setTestSheetGradingResult(null);
  }, [testSheetGradingResult, testSheetQuestions]);

  const handleNewTestSheet = useCallback(
    (config: TestConfig) => {
      if (!testData?.questions) return;
      const generated = generateTestQuestions(testData.questions, config);
      setTestSheetQuestions(generated);
      setTestSheetGradingResult(null);
      setIsTestConfigModalOpen(false);
    },
    [testData]
  );

  // 🎯 XÁC NHẬN ĐÁP ÁN ĐÚNG/SAI NGAY TỨC THÌ (Chế độ Practice)
  const handleConfirmAnswer = () => {
    if (!currentQ || isAnswerConfirmed) return;

    let isCorrect = false;
    let finalUserAns: number | string = "";

    if (
      activeMode === "meaning_essay" ||
      activeMode === "meaning_essay_vi_en" ||
      activeMode === "meaning_essay_en_vi" ||
      activeMode === "meaning_essay_bilingual" ||
      activeMode === "dictation"
    ) {
      const cleanTyped = typedAnswer.trim().toLowerCase();
      const expected = (
        currentQ.expectedAnswer ||
        currentQ.targetWord ||
        currentQ.word ||
        currentQ.question
      )
        .trim()
        .toLowerCase();

      if (!cleanTyped) {
        setConfirmModalConfig({
          isOpen: true,
          title: "Chưa nhập câu trả lời",
          message: "Vui lòng nhập câu trả lời vào ô trống trước khi bấm kiểm tra đáp án!",
          confirmText: "Đã hiểu",
          type: "warning",
          icon: "⚠️",
          isAlertOnly: true,
          onClose: () => {
            setConfirmModalConfig(null);
            essayInputRef.current?.focus();
          },
        });
        return;
      }

      if (activeMode === "dictation") {
        const normalizeText = (t: string) => t.replace(/[.,?!'"]/g, "").trim().toLowerCase();
        isCorrect = cleanTyped === expected || normalizeText(cleanTyped) === normalizeText(expected);
      } else if (activeMode === "meaning_essay_en_vi" || currentQ.modeDirection === "en_vi") {
        const expectedParts = expected
          .split(/[,;/]/)
          .map((p: string) => p.trim().toLowerCase())
          .filter(Boolean);
        isCorrect =
          cleanTyped === expected ||
          expectedParts.some(
            (p: string) => cleanTyped.includes(p) || p.includes(cleanTyped),
          );
      } else {
        isCorrect = cleanTyped === expected;
      }

      finalUserAns = typedAnswer.trim();
    } else {
      if (selectedChoice === null) {
        setConfirmModalConfig({
          isOpen: true,
          title: "Chưa chọn đáp án",
          message: "Vui lòng chọn 1 phương án trắc nghiệm trước khi bấm kiểm tra đáp án!",
          confirmText: "Đã hiểu",
          type: "warning",
          icon: "⚠️",
          isAlertOnly: true,
          onClose: () => setConfirmModalConfig(null),
        });
        return;
      }

      isCorrect = selectedChoice === currentQ.answer;
      finalUserAns = selectedChoice;
    }

    setIsCurrentCorrect(isCorrect);
    setIsAnswerConfirmed(true);

    const prevAttempts = attemptCountByQuestion[currentQ.id] || 0;
    const currentAttemptNumber = prevAttempts + 1;
    setAttemptCountByQuestion((prev) => ({
      ...prev,
      [currentQ.id]: currentAttemptNumber,
    }));

    if (firstAttemptAnswers[currentQ.id] === undefined) {
      setFirstAttemptAnswers((prev) => ({
        ...prev,
        [currentQ.id]: finalUserAns,
      }));
      if (!isCorrect) {
        setWrongQuestionIds((prev) => new Set(prev).add(currentQ.id));
      }
    }

    if (isCorrect) {
      setSolvedQuestionIds((prev) => new Set(prev).add(currentQ.id));
    } else {
      setSolvedQuestionIds((prev) => {
        const nextSet = new Set(prev);
        nextSet.delete(currentQ.id);
        return nextSet;
      });
    }

    setUserAnswers((prev) => ({ ...prev, [currentQ.id]: finalUserAns }));

    const completedQuestion = getCompletedQuestion(currentQ);
    if (
      (activeMode === "standard_mc" || activeMode === "simulation" || activeMode === "standard_mc_practice") &&
      !getQuestionTranslation(currentQ) &&
      completedQuestion
    ) {
      setTranslatingQuestionIds((prev) => new Set(prev).add(currentQ.id));

      void translateText(completedQuestion, "en", "vi")
        .then((translatedText) => {
          if (translatedText) {
            setAutoTranslations((prev) => ({
              ...prev,
              [currentQ.id]: translatedText,
            }));
          }
        })
        .catch(() => undefined)
        .finally(() => {
          setTranslatingQuestionIds((prev) => {
            const next = new Set(prev);
            next.delete(currentQ.id);
            return next;
          });
        });
    }

    if (englishWord) {
      setTimeout(() => playAudio(englishWord), 100);
    }
  };

  // 🚀 CHUYỂN SANG CÂU TIẾP THEO (Chế độ Practice)
  const handleNextQuestion = () => {
    if (!currentQ) return;

    const isCorrect = isCurrentCorrect;

    // Trong dạng bài từ vựng: làm sai thì lặp lại ở cuối hàng đợi (trừ Quiz phản xạ)
    if (!isCorrect && isVocabExercise && activeMode !== "quiz") {
      setQuestionsQueue((prev) => [...prev, currentQ]);
    }

    const nextIndex = currentQuestionIndex + 1;
    const shouldExtendQueue = !isCorrect && isVocabExercise && activeMode !== "quiz";

    if (nextIndex >= questionsQueue.length + (shouldExtendQueue ? 1 : 0)) {
      void handleFinishExam();
      return;
    }

    setCurrentQuestionIndex(nextIndex);
    setInternalSelectedChoice(null);
    setTypedAnswer("");
    setIsAnswerConfirmed(false);
    setIsCurrentCorrect(null);
  };
  useEffect(() => {
    handleNextQuestionRef.current = handleNextQuestion;
  });

  // Phím tắt điều khiển bàn phím
  useEffect(() => {
    if (!isExamActive || isFinished) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement
        ? document.activeElement.tagName.toLowerCase()
        : "";
      const isInputActive = tag === "input" || tag === "textarea" || tag === "select";

      // Phím Space để lật Flashcard
      if (e.code === "Space" && isFlashcardMode && !isInputActive) {
        e.preventDefault();
        handleFlipCard();
        return;
      }

      if (e.key === "Control" && isVocabExercise) {
        playAudio();
        return;
      }

      if (isFlashcardMode && !isInputActive) {
        if (e.key === "z" || e.key === "Z" || e.key === "Backspace") {
          e.preventDefault();
          handleFlashcardUndo();
          return;
        }
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          handleFlipCard();
          return;
        }
        if (e.key === "1" || e.key === "ArrowLeft") {
          e.preventDefault();
          handleFlashcardGrade(false);
          return;
        }
        if (e.key === "2" || e.key === "ArrowRight") {
          e.preventDefault();
          handleFlashcardGrade(true);
          return;
        }
      }

      if (isSimulationMode && !isInputActive) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          handlePrevQuestion();
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          handleNextDirectQuestion();
          return;
        }
      }

      if (e.key === "Enter" && !isSimulationMode && !isFlashcardMode) {
        if (!isAnswerConfirmed) {
          handleConfirmAnswer();
        } else {
          handleNextQuestion();
        }
        return;
      }

      if (isInputActive) return;

      if (e.key.toLowerCase() === "f") {
        if (currentQ) toggleFlag(currentQ.id);
      } else if (
        currentQ &&
        currentQ.options &&
        currentQ.options.length > 0 &&
        (!isAnswerConfirmed || isSimulationMode)
      ) {
        if (e.key === "1" || e.key.toLowerCase() === "a") {
          if (currentQ.options.length >= 1) handleSelectChoice(0);
        } else if (e.key === "2" || e.key.toLowerCase() === "b") {
          if (currentQ.options.length >= 2) handleSelectChoice(1);
        } else if (e.key === "3" || e.key.toLowerCase() === "c") {
          if (currentQ.options.length >= 3) handleSelectChoice(2);
        } else if (e.key === "4" || e.key.toLowerCase() === "d") {
          if (currentQ.options.length >= 4) handleSelectChoice(3);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isExamActive,
    isFinished,
    isFlashcardMode,
    isSimulationMode,
    currentQ,
    isAnswerConfirmed,
    playAudio,
    isVocabExercise
  ]);

  const handleRetake = () => {
    const baseList =
      initialDeckQuestionsRef.current.length > 0
        ? [...initialDeckQuestionsRef.current]
        : testData?.questions
        ? transformQuestionsForMode(testData.questions, activeMode, testData.questions)
        : [];

    if (baseList.length === 0) return;

    if (shouldShuffleRef.current) {
      for (let i = baseList.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [baseList[i], baseList[j]] = [baseList[j], baseList[i]];
      }
    }

    setQuestionsQueue(baseList);
    setOriginalQuestionsList(baseList);
    setOriginalTotalQuestions(baseList.length);
    setUserAnswers({});
    setFlaggedQuestions({});
    setCurrentQuestionIndex(0);
    setWrongQuestionIds(new Set());
    setFirstAttemptAnswers({});
    setAttemptCountByQuestion({});
    setSolvedQuestionIds(new Set());
    setFlashcardHistory([]);

    const calculatedDuration =
      configuredDurationRef.current > 0
        ? configuredDurationRef.current
        : Math.max(600, baseList.length * 45);
    setTotalTimeAllowed(calculatedDuration);
    setTimeLeft(calculatedDuration);
    sessionStartTimeRef.current = Date.now();
    setFinalTimeSpent(0);

    setInternalSelectedChoice(null);
    setTypedAnswer("");
    setIsAnswerConfirmed(false);
    setIsCurrentCorrect(null);
    setIsCardFlipped(false);
    setIsExamActive(true);
    setIsFinished(false);
  };

  const handleRetakeWrongOnly = async () => {
    if (!testData) return;
    setIsRetakeSession(true);

    let wrongList: TransformedQuestion[] = [];

    // Nếu đã nộp bài và có mã kết quả, thử tải danh sách câu sai từ API Backend (FE-54 / BE-23)
    if (submittedResult?.id) {
      try {
        const apiRes = await getWrongQuestions(submittedResult.id);
        if (apiRes?.data?.questions && apiRes.data.questions.length > 0) {
          const apiWrongIds = new Set(apiRes.data.questions.map((q) => q.id));
          const matched = originalQuestionsList.filter((q) => apiWrongIds.has(q.id));
          if (matched.length > 0) {
            wrongList = matched;
          }
        }
      } catch (err) {
        console.warn("Failed to fetch wrong questions from API, falling back to local session state:", err);
      }
    }

    if (wrongList.length === 0) {
      wrongList = originalQuestionsList.filter(
        (q) => wrongQuestionIds.has(q.id) || !solvedQuestionIds.has(q.id),
      );
    }
    if (wrongList.length === 0) return;

    const shuffledWrong = [...wrongList];
    for (let i = shuffledWrong.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledWrong[i], shuffledWrong[j]] = [shuffledWrong[j], shuffledWrong[i]];
    }

    setQuestionsQueue(shuffledWrong);
    setOriginalQuestionsList(shuffledWrong);
    setOriginalTotalQuestions(shuffledWrong.length);
    setUserAnswers({});
    setFlaggedQuestions({});
    setCurrentQuestionIndex(0);
    setWrongQuestionIds(new Set());
    setFirstAttemptAnswers({});
    setAttemptCountByQuestion({});
    setSolvedQuestionIds(new Set());
    setFlashcardHistory([]);

    const calculatedDuration = Math.max(300, shuffledWrong.length * 45);
    setTotalTimeAllowed(calculatedDuration);
    setTimeLeft(calculatedDuration);
    sessionStartTimeRef.current = Date.now();
    setFinalTimeSpent(0);

    setInternalSelectedChoice(null);
    setTypedAnswer("");
    setIsAnswerConfirmed(false);
    setIsCurrentCorrect(null);
    setIsCardFlipped(false);
    setIsExamActive(true);
    setIsFinished(false);
  };

  const handlePromptStopExam = () => {
    if (isSimulationMode) {
      handleSubmitSimulation();
      return;
    }

    const total = originalTotalQuestions;
    const completed = solvedQuestionIds.size;
    const attemptedCount = Object.keys(firstAttemptAnswers).length;
    const wrongCount = wrongQuestionIds.size;
    const correctCount = completed;
    const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    setConfirmModalConfig({
      isOpen: true,
      title: "Dừng bài luyện tập?",
      message: (
        <div style={{ textAlign: "left" }}>
          <p style={{ margin: "0 0 12px 0", fontSize: "0.95rem", color: "#333" }}>
            Bạn có chắc chắn muốn nộp bài sớm không? Dưới đây là tiến độ làm bài hiện tại:
          </p>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-600">🎯 Hoàn thành:</span>
              <span className="font-bold text-[var(--color-primary)]">
                {completed}/{total} ({progressPercent}%)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Đã làm</span>
                <span className="font-bold text-slate-800">{attemptedCount}/{total}</span>
              </div>
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-emerald-600 block text-[11px]">Đúng</span>
                <span className="font-bold text-emerald-700">{correctCount} câu</span>
              </div>
            </div>
            {wrongCount > 0 && (
              <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex justify-between">
                <span>Cần ôn lại:</span>
                <span>{wrongCount} câu</span>
              </div>
            )}
          </div>
        </div>
      ),
      onClose: () => setConfirmModalConfig(null),
      onConfirm: () => {
        setConfirmModalConfig(null);
        void handleFinishExam();
      },
    });
  };

  const remainingInQueue = isSimulationMode
    ? originalTotalQuestions - Object.keys(userAnswers).length
    : isFlashcardMode
    ? Math.max(0, originalTotalQuestions - (currentQuestionIndex + 1))
    : questionsQueue.length - currentQuestionIndex;

  const answeredPracticeCount = Object.keys(userAnswers).length;
  const masteredCount =
    activeMode === "standard_mc_practice"
      ? answeredPracticeCount
      : solvedQuestionIds.size;

  const progressPercent =
    originalTotalQuestions > 0
      ? Math.round(
          (isSimulationMode || activeMode === "standard_mc_practice"
            ? Object.keys(userAnswers).length / originalTotalQuestions
            : isFlashcardMode
            ? Math.min(1, (currentQuestionIndex + 1) / originalTotalQuestions)
            : masteredCount / originalTotalQuestions) * 100,
        )
      : 0;

  return {
    testData,
    loading,
    studyMode,
    activeMode,
    isSimulationMode,
    isFlashcardMode,
    isPracticeMode,
    isTestSheetMode,
    testSheetQuestions,
    testSheetGradingResult,
    isTestConfigModalOpen,
    setIsTestConfigModalOpen,
    questionsQueue,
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
    submittedResult,
    filterType,
    playbackRate,
    confirmModalConfig,
    essayInputRef,
    // Flashcard & Timer states
    isCardFlipped,
    questionTimeLeft,
    quizQuestionDuration: 12,
    timeLeft,
    formattedTime: formatSeconds(timeLeft),
    timeSpentSeconds:
      finalTimeSpent > 0 ? finalTimeSpent : Math.max(0, totalTimeAllowed - timeLeft),
    isPaletteOpen,
    setIsPaletteOpen,
    // Computeds
    isVocabExercise,
    englishWord,
    promptText,
    remainingInQueue,
    masteredCount,
    progressPercent,
    // Actions
    playAudio,
    toggleFlag,
    setSelectedChoice: setInternalSelectedChoice,
    setTypedAnswer,
    setFilterType,
    setPlaybackRate,
    setConfirmModalConfig,
    handleSelectChoice,
    handlePrevQuestion,
    handleNextDirectQuestion,
    handleJumpToQuestion,
    handleFlipCard,
    handleFlashcardGrade,
    handleFlashcardUndo,
    canFlashcardUndo: flashcardHistory.length > 0,
    handleConfirmAnswer,
    handleNextQuestion,
    handleFinishExam,
    handleSubmitSimulation,
    handlePromptStopExam,
    handleRetake,
    handleRetakeWrongOnly,
    isRetakeSession,
    selectedPartsFilter,
    handleSubmitTestSheet,
    handleRetakeTestSheetAll,
    handleRetakeTestSheetWrong,
    handleNewTestSheet,
  };
}
