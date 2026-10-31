import {
  Question,
  UserAnswers,
  FlaggedQuestions,
  FilterType,
  StudyMode,
  ToeicTest,
  TestConfig,
} from "@/types";
import { ReactNode } from "react";

export interface TransformedQuestion extends Question {
  displayPrompt: string;
  targetWord?: string;
  targetMeaning?: string;
  partLabel: string;
  expectedAnswer?: string;
  rawOptionWords?: string[];
  translation?: string;
  modeDirection?: 'en_vi' | 'vi_en';
}

export interface TestSheetQuestion extends TransformedQuestion {
  questionType: 'mc' | 'essay';
  itemIndex: number;
  sectionTitle?: string;
}

export interface TestSheetSubmission {
  answers: Record<number, string | number>;
  timeSpentSeconds: number;
}

export interface GradedQuestionItem {
  id: number;
  isCorrect: boolean;
  status: 'correct' | 'wrong' | 'unanswered';
  userAnswer: string | number | undefined;
  correctAnswer: string | number;
  explanation: string;
}

export interface TestGradingResult {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  scorePercentage: number;
  timeSpentSeconds: number;
  gradedQuestions: GradedQuestionItem[];
}

export interface GradeInfo {
  badge: string;
  color: string;
  bg: string;
  title: string;
  desc: string;
  icon: ReactNode;
}

export interface ResultMetrics {
  total: number;
  solvedCount: number;
  correctFirstCount: number;
  correctRetryCount: number;
  uncorrectedWrongCount: number;
  unlearnedCount: number;
  accuracyPct: number;
  firstTryPct: number;
  totalNeedingPractice: number;
  gradeInfo: GradeInfo;
}

export type {
  Question,
  UserAnswers,
  FlaggedQuestions,
  FilterType,
  StudyMode,
  ToeicTest,
  TestConfig,
};
