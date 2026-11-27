
export interface ParsedVocabItem {
  word: string;
  pos: string;
  meaning: string;
  example?: string;
  exampleVi?: string;
  ipa?: string;
  distractors?: string[];
}

export interface ParsedExamQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
  part?: number;
  partName?: string;
}

export type ModuleType = "vocabulary" | "real_exam";

export interface CreateFolderFormData {
  name: string;
  description?: string;
  isPublic?: boolean;
}

export interface CreateModuleFormData {
  title: string;
  description?: string;
  moduleType: ModuleType;
  selectedModes?: string[];
  rawText?: string;
  parsedVocabList?: ParsedVocabItem[];
  parsedQuestionList?: ParsedExamQuestion[];
  isPublic?: boolean;
}

export type MySpaceActiveTab = "my-content" | "saved-content";
export type MySpaceModuleTypeFilter = "all" | "vocabulary" | "real_exam";
