import { ToeicTest } from "@/types";

export type WordMasteryStage = 'not_studied' | 'familiar' | 'mastered';

export type LearnQuestionType = 'mc' | 'written';

export type LearnQuestionFormat = 'mc_only' | 'written_only' | 'smart_hybrid';

export interface LearnConfig {
  questionFormat: LearnQuestionFormat;
  roundSize: number; // Default: 5 (range 3-10)
  audioAutoplay: boolean; // Default: true
  promptDirection: 'vi_to_en' | 'en_to_vi' | 'bilingual'; // Default: 'vi_to_en'
}

export const DEFAULT_LEARN_CONFIG: LearnConfig = {
  questionFormat: 'smart_hybrid',
  roundSize: 5,
  audioAutoplay: true,
  promptDirection: 'vi_to_en',
};

export type LearnSessionPhase =
  | 'config'
  | 'learning'
  | 'correction'
  | 'round_summary'
  | 'completed';

export interface LearnQueueItem {
  questionId: number;
  questionType: LearnQuestionType;
  prompt: string;
  correctAnswer: string;
  options?: string[]; // for mc
  pos?: string;
  ipa?: string;
  meaning?: string;
  example?: string;
  exampleVi?: string;
  isRetry?: boolean;
  isPreviouslyWrong?: boolean;
}

export interface LearnWordProgress {
  stage: WordMasteryStage;
  correctStreak: number;
  lastAttemptWrong: boolean;
  history: { isCorrect: boolean; timestamp: number }[];
}

export interface LearnRoundSummaryWordItem {
  questionId: number;
  word: string;
  meaning?: string;
  pos?: string;
  ipa?: string;
  example?: string;
  exampleVi?: string;
  audioUrl?: string;
  stage: WordMasteryStage;
  wasCorrectFirstTry?: boolean;
}

export interface LearnRoundSummaryData {
  roundIndex: number;
  totalRounds: number;
  wordsStudied: LearnRoundSummaryWordItem[];
  masteredCount: number;
  familiarCount: number;
  notStudiedCount: number;
  hasNextRound: boolean;
}

export interface UseLearnSessionReturn {
  loading: boolean;
  testData: ToeicTest | null;
  phase: LearnSessionPhase;
  config: LearnConfig;
  currentRoundIndex: number;
  totalRounds: number;
  currentItem: LearnQueueItem | null;
  currentWordProgress: LearnWordProgress | null;
  overallStats: {
    notStudiedCount: number;
    familiarCount: number;
    masteredCount: number;
    totalCount: number;
    progressPercent: number;
    accuracyPct: number;
    timeSpentSeconds: number;
  };
  roundStats: LearnRoundSummaryData | null;
  lastUserAnswer: string | null;
  isCorrect: boolean | null;
  consecutiveStreak: number;
  lastStreakBroken: number | null;
  isPreviouslyWrong?: boolean;
  accuracyPct?: number;
  timeSpentSeconds?: number;
  updateConfig: (newConfig: Partial<LearnConfig>) => void;
  startSession: (
    overrideConfig?: LearnConfig,
    overrideProgress?: Record<number, LearnWordProgress>
  ) => void;
  submitAnswer: (answer: string) => void;
  skipAsUnknown: () => void;
  acknowledgeCorrection: () => void;
  proceedToNextRound: () => void;
  retryMissedInRound: () => void;
  restartModule: () => void;
  playCurrentAudio: () => void;
}

