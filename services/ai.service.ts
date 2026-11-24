import { api } from "@/lib/api-client";
import { generateEnglishDistractors } from "@/features/exam/utils/distractorGenerator";
import { ReadingArticle, ReadingLevel } from "@/types";

export interface GenerateDistractorsPayload {
  word: string;
  partOfSpeech?: string;
  pos?: string;
  exampleSentence?: string;
  example?: string;
}

export interface GenerateDistractorsResponse {
  distractors?: string[];
  success?: boolean;
}

/**
 * TỰ ĐỘNG SINH ĐÁP ÁN GÂY NHIỄU BẰNG AI (FE-47)
 * Endpoint: POST /api/v1/ai/generate-distractors
 * Payload: { word, partOfSpeech, exampleSentence }
 */
export async function generateDistractorsViaAi(
  payload: GenerateDistractorsPayload
): Promise<string[]> {
  const cleanWord = (payload?.word || "").trim();
  if (!cleanWord) return [];

  const partOfSpeech = payload.partOfSpeech || payload.pos || "n";
  const exampleSentence = payload.exampleSentence || payload.example || "";

  try {
    const res = await api.post<Record<string, unknown> | string[]>("/ai/generate-distractors", {
      word: cleanWord,
      partOfSpeech,
      exampleSentence,
    });

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? res.data
        : res;

    let distractors: string[] = [];

    if (Array.isArray(data)) {
      distractors = (data as unknown[])
        .map((d) => String(d || "").trim())
        .filter(Boolean);
    } else if (data && typeof data === "object") {
      const distractorRecord = data as Record<string, unknown>;
      if (Array.isArray(distractorRecord.distractors)) {
        distractors = (distractorRecord.distractors as unknown[])
          .map((d) => String(d || "").trim())
          .filter(Boolean);
      }
    }

    if (distractors.length >= 3) {
      return distractors.slice(0, 3);
    }

    if (distractors.length > 0) {
      // Bổ sung nếu thiếu từ để đảm bảo đủ 3 từ
      const localFill = generateEnglishDistractors(cleanWord, partOfSpeech);
      const combined = [...distractors];
      for (const item of localFill) {
        if (combined.length >= 3) break;
        if (!combined.some((c) => c.toLowerCase() === item.toLowerCase())) {
          combined.push(item);
        }
      }
      return combined.slice(0, 3);
    }
  } catch (err) {
    console.warn("Backend generateDistractorsViaAi failed, falling back to local generator:", err);
  }

  // Fallback an toàn khi API lỗi hoặc mất mạng
  const localFallback = generateEnglishDistractors(cleanWord, partOfSpeech);
  return localFallback.slice(0, 3);
}

export interface VocabInputItem {
  word: string;
  meaning?: string;
  pos?: string;
}

export interface GenerateReadingPayload {
  topic?: string;
  level?: ReadingLevel;
  vocabs?: (VocabInputItem | string)[];
  userId?: string;
}

function cleanVocabs(vocabs?: (VocabInputItem | string)[]): VocabInputItem[] {
  if (!Array.isArray(vocabs)) return [];
  return vocabs
    .map((v) =>
      typeof v === "string"
        ? { word: v.trim() }
        : { word: String(v?.word || "").trim(), meaning: v?.meaning?.trim(), pos: v?.pos?.trim() }
    )
    .filter((v) => v.word.length > 0);
}

/**
 * Chuẩn hóa đối tượng ReadingArticle từ bất kỳ định dạng phản hồi nào của Backend
 */
export function normalizeReadingArticleResponse(
  res: any,
  defaultLevel: ReadingLevel = "A1-B2"
): ReadingArticle | null {
  if (!res || typeof res !== "object") return null;
  const raw = res.data?.article || res.data || res.article || res;
  if (!raw || typeof raw !== "object") return null;
  const content = typeof raw.content === "string" ? raw.content.trim() : "";
  if (!content) return null;

  return {
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : "Reading Comprehension",
    content,
    summary: typeof raw.summary === "string" && raw.summary.trim() ? raw.summary.trim() : undefined,
    targetWords: Array.isArray(raw.targetWords)
      ? raw.targetWords.map((w: any) => String(w || "").trim()).filter(Boolean)
      : [],
    level: (raw.level || defaultLevel) as ReadingLevel,
    generatedBy: raw.generatedBy === "manual" ? "manual" : "groq",
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

/**
 * 1. TỰ ĐỘNG SINH BÀI ĐỌC HIỂU TOEIC TỪ TỪ VỰNG MỤC TIÊU BẰNG AI (FE-48)
 * Endpoint: POST /api/v1/ai/generate-reading
 */
export async function generateReadingArticleApi(
  payload: GenerateReadingPayload
): Promise<ReadingArticle | null> {
  try {
    const body: Record<string, any> = {
      topic: payload.topic?.trim() || "English Reading Comprehension",
      level: payload.level || "A1-B2",
      vocabs: cleanVocabs(payload.vocabs),
    };
    if (payload.userId?.trim()) body.userId = payload.userId.trim();
    const res = await api.post<any>("/ai/generate-reading", body);
    return normalizeReadingArticleResponse(res, payload.level);
  } catch (err) {
    console.warn("Backend generateReadingArticleApi failed:", err);
    return null;
  }
}

/**
 * 2. TỰ ĐỘNG SINH BÀI ĐỌC VÀ LƯU TRỰC TIẾP VÀO HỌC PHẦN (FE-48)
 * Endpoint: POST /api/v1/study-modules/:id/reading-articles/auto-generate
 */
export async function autoGenerateReadingArticleForModuleApi(
  moduleId: string,
  payload?: GenerateReadingPayload
): Promise<ReadingArticle | null> {
  const cleanId = moduleId?.trim();
  if (!cleanId) return null;

  try {
    const body: Record<string, any> = {};
    if (payload?.topic?.trim()) body.topic = payload.topic.trim();
    if (payload?.level) body.level = payload.level;
    if (payload?.userId?.trim()) body.userId = payload.userId.trim();
    if (payload?.vocabs) body.vocabs = cleanVocabs(payload.vocabs);

    const res = await api.post<any>(
      `/study-modules/${encodeURIComponent(cleanId)}/reading-articles/auto-generate`,
      Object.keys(body).length > 0 ? body : undefined
    );
    return normalizeReadingArticleResponse(res, payload?.level);
  } catch (err) {
    console.warn("Backend autoGenerateReadingArticleForModuleApi failed:", err);
    return null;
  }
}

/**
 * Namespace export
 */
export const aiService = {
  generateDistractorsViaAi,
  generateReadingArticleApi,
  autoGenerateReadingArticleForModuleApi,
  generateReading: generateReadingArticleApi,
  autoGenerateReadingArticle: autoGenerateReadingArticleForModuleApi,
  normalizeReadingArticleResponse,
};
