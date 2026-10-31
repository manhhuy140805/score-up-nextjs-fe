import type { VocabularyItem } from "@/types";
import type { DictionaryEntry } from "@/lib/dictionary/types";

export interface ParsedToken {
  id: string;
  text: string;
  cleanWord: string;
  isTargetVocab: boolean;
  vocabData?: VocabularyItem;
  sentenceIndex: number;
  isPunctuation?: boolean;
  isWhitespace?: boolean;
}

export interface ParsedSentence {
  index: number;
  text: string;
  tokens: ParsedToken[];
  startOffset: number;
  endOffset: number;
}

export interface ParsedParagraph {
  index: number;
  sentences: ParsedSentence[];
  rawText: string;
}

export interface SubWordItem {
  word: string;
  pos?: string;
  meaning?: string;
}

export interface LookupTarget {
  word: string;
  cleanWord: string;
  pos?: string;
  meaning?: string;
  ipa?: string;
  isModuleVocab: boolean;
  vocabData?: VocabularyItem;
  subWords?: SubWordItem[];
  sentenceIndex: number;
  sentenceText: string;
  boundingBox?: {
    top: number;
    left: number;
    bottom: number;
    right: number;
    width?: number;
    height?: number;
  };
  dictionaryEntry?: DictionaryEntry;
  selectedSenseMeaning?: string;
}

/**
 * Trích xuất đầy đủ và nhất quán danh sách bài đọc theo cấp độ (A1-A2, A1-B2, B2-C1)
 * từ bất kỳ định dạng tài liệu nào trong Firestore (nested map readingArticles,
 * legacy flat fields "readingArticles.A1-A2", hoặc trường đơn readingArticle).
 */
export function extractReadingArticlesMap(
  docData: any
): Partial<Record<import("@/types").ReadingLevel, import("@/types").ReadingArticle>> {
  const result: Partial<Record<import("@/types").ReadingLevel, import("@/types").ReadingArticle>> = {};
  if (!docData || typeof docData !== "object") return result;

  // 1. Nested map: readingArticles: { "A1-A2": { ... }, "A1-B2": { ... } }
  if (docData.readingArticles && typeof docData.readingArticles === "object") {
    for (const [key, val] of Object.entries(docData.readingArticles)) {
      if (
        val &&
        typeof val === "object" &&
        typeof (val as any).content === "string" &&
        (val as any).content.trim()
      ) {
        const lvl = ((val as any).level || key) as import("@/types").ReadingLevel;
        result[lvl] = {
          ...(val as import("@/types").ReadingArticle),
          level: lvl,
        };
      }
    }
  }

  // 2. Flat dot-notation fields: "readingArticles.A1-A2", "readingArticles.A1-B2", "readingArticles.B2-C1"
  const possibleLevels: import("@/types").ReadingLevel[] = ["A1-A2", "A1-B2", "B2-C1"];
  for (const lvl of possibleLevels) {
    const flatKey = `readingArticles.${lvl}`;
    const flatVal = docData[flatKey];
    if (
      !result[lvl] &&
      flatVal &&
      typeof flatVal === "object" &&
      typeof flatVal.content === "string" &&
      flatVal.content.trim()
    ) {
      result[lvl] = {
        ...(flatVal as import("@/types").ReadingArticle),
        level: flatVal.level || lvl,
      };
    }
  }

  // 3. Fallback to single readingArticle field
  if (
    docData.readingArticle &&
    typeof docData.readingArticle === "object" &&
    typeof docData.readingArticle.content === "string" &&
    docData.readingArticle.content.trim()
  ) {
    const lvl = (docData.readingArticle.level || "A1-B2") as import("@/types").ReadingLevel;
    if (!result[lvl]) {
      result[lvl] = {
        ...(docData.readingArticle as import("@/types").ReadingArticle),
        level: lvl,
      };
    }
  }

  return result;
}

