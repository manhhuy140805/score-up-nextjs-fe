import {
  UserStudyModule,
  VocabularyItem,
  McQuestionItem,
  ToeicTest,
  StudyMode
} from "@/types";

export interface ParsedExamItem {
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
  part?: number;
  partName?: string;
}

export interface ParsedVocabItem {
  word: string;
  pos: string;
  meaning: string;
  example?: string;
  exampleVi?: string;
  ipa?: string;
  distractors?: string[];
}

export interface VocabFormData {
  word: string;
  pos: string;
  ipa?: string;
  meaning: string;
  example?: string;
  exampleVi?: string;
  distractors?: string[];
}

export interface McFormData {
  question: string;
  optA: string;
  optB: string;
  optC: string;
  optD: string;
  answer: number;
  explanation?: string;
  part?: number;
  partName?: string;
  passage?: string;
  passageTitle?: string;
  imageUrl?: string;
  audioUrl?: string;
}

export type VocabViewMode = "cards" | "table" | "compact";

export type {
  UserStudyModule,
  VocabularyItem,
  McQuestionItem,
  ToeicTest,
  StudyMode
};
