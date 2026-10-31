import { Question } from "@/types";

export type AdminTab =
  | "overview"
  | "categories"
  | "tests"
  | "vocabulary"
  | "modules"
  | "users"
  | "results";

export interface AdminStats {
  totalCategoriesCount: number;
  totalTestsCount: number;
  totalVocabCount?: number;
  totalQuestionsCount: number;
  totalUsersCount: number;
  totalModulesCount?: number;
  totalSubmissions: number;
  avgAccuracy: number;
}

export interface DeleteModalData {
  type: "test" | "module" | "category" | "vocabulary";
  id: string;
  title: string;
}

export interface ActionMessage {
  type: "success" | "error" | "info";
  text: string;
}

export interface ParseExamResult {
  questions: Question[];
  suggestedTitle?: string;
  suggestedDesc?: string;
  error?: string;
}
