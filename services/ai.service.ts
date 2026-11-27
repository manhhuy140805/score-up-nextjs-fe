import { api } from "@/lib/api-client";
import { generateEnglishDistractors } from "@/features/exam/utils/distractorGenerator";
import { ReadingArticle, ReadingLevel, ReadingProvider } from "@/types";

export const AI_READING_TIMEOUT_MS = 65000;
export const AI_DISTRACTORS_TIMEOUT_MS = 35000;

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
    const res = await api.post<Record<string, unknown> | string[]>(
      "/ai/generate-distractors",
      {
        word: cleanWord,
        partOfSpeech,
        exampleSentence,
      },
      { timeout: AI_DISTRACTORS_TIMEOUT_MS }
    );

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
 * Chuẩn hóa tên AI provider từ phản hồi của Backend
 */
export function resolveReadingProvider(value: unknown, fallback: ReadingProvider = "ai"): ReadingProvider {
  if (typeof value !== "string" || !value.trim()) return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === "openrouter" || normalized.includes("openrouter")) return "openrouter";
  if (normalized === "groq" || normalized.includes("groq")) return "groq";
  if (normalized === "gemini" || normalized.includes("gemini")) return "gemini";
  if (normalized === "manual") return "manual";
  if (normalized === "ai") return "ai";
  return fallback;
}

/**
 * Định dạng nhãn hiển thị AI Provider trên giao diện
 */
export function formatReadingProviderLabel(generatedBy?: ReadingProvider | string): string {
  switch (generatedBy) {
    case "openrouter":
      return "Được tạo bởi OpenRouter AI";
    case "groq":
      return "Được tạo bởi Groq AI";
    case "gemini":
      return "Được tạo bởi Gemini AI";
    case "ai":
      return "Được tạo bởi AI";
    case "manual":
    default:
      return "Biên soạn thủ công";
  }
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

  const rawProvider =
    raw.generatedBy ??
    raw.provider ??
    res.data?.provider ??
    res.data?.generatedBy ??
    res.provider ??
    res.generatedBy;

  return {
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : "Reading Comprehension",
    content,
    summary: typeof raw.summary === "string" && raw.summary.trim() ? raw.summary.trim() : undefined,
    targetWords: Array.isArray(raw.targetWords)
      ? raw.targetWords.map((w: any) => String(w || "").trim()).filter(Boolean)
      : [],
    level: (raw.level || defaultLevel) as ReadingLevel,
    generatedBy: resolveReadingProvider(rawProvider, "ai"),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export interface GenerateReadingDetailedResult {
  article: ReadingArticle | null;
  errorMessage?: string;
  promptFallback?: string;
  isRateLimited?: boolean;
  rateLimit?: {
    limitMinute: number;
    remainingMinute: number;
    limitDay: number;
    remainingDay: number;
    retryAfterSeconds?: number;
    period?: "minute" | "day";
  };
}

function buildFriendlyAiErrorMessage(rawMessage?: string, status?: number, code?: string): {
  message: string;
  isRateLimited: boolean;
} {
  const msg = (rawMessage || "").trim();
  const isRateLimited =
    status === 429 ||
    /rate.?limit|too many requests|429|quota/i.test(msg);

  if (isRateLimited) {
    return {
      isRateLimited: true,
      message:
        msg ||
        "Hệ thống AI đang quá tải hoặc đạt giới hạn tốc độ (Rate Limit). Vui lòng đợi ít giây rồi thử lại hoặc sao chép Prompt mẫu bên dưới.",
    };
  }

  if (code === "ECONNABORTED" || /timeout/i.test(msg)) {
    return {
      isRateLimited: false,
      message:
        "Kết nối tới AI mất quá nhiều thời gian phản hồi. Vui lòng thử lại hoặc sao chép Prompt mẫu để tạo thủ công.",
    };
  }

  return {
    isRateLimited: false,
    message:
      msg ||
      "Không thể tạo bài đọc bằng AI (có thể model miễn phí đang bận). Bạn có thể thử lại hoặc sao chép Prompt để tạo bên ngoài.",
  };
}

/**
 * 1. TỰ ĐỘNG SINH BÀI ĐỌC HIỂU TOEIC (TRẢ VỀ KÈM CHI TIẾT LỖI / PROMPT FALLBACK)
 * Endpoint: POST /api/v1/ai/generate-reading
 */
export async function generateReadingArticleDetailedApi(
  payload: GenerateReadingPayload
): Promise<GenerateReadingDetailedResult> {
  try {
    const body: Record<string, any> = {
      topic: payload.topic?.trim() || "English Reading Comprehension",
      level: payload.level || "A1-B2",
      vocabs: cleanVocabs(payload.vocabs),
    };
    if (payload.userId?.trim()) body.userId = payload.userId.trim();

    const res = await api.post<any>("/ai/generate-reading", body, {
      timeout: AI_READING_TIMEOUT_MS,
    });

    const isExplicitFailure =
      res && typeof res === "object" && (res.success === false || res.data?.success === false);
    if (isExplicitFailure) {
      const promptFallback =
        typeof res.promptFallback === "string"
          ? res.promptFallback
          : typeof res.data?.promptFallback === "string"
          ? res.data.promptFallback
          : undefined;
      const rateLimit = res.rateLimit || res.data?.rateLimit;
      const rawMsg = res.message || res.data?.message;
      const friendly = buildFriendlyAiErrorMessage(rawMsg, res.statusCode);
      return {
        article: null,
        errorMessage: friendly.message,
        promptFallback,
        isRateLimited: friendly.isRateLimited || Boolean(rateLimit),
        rateLimit,
      };
    }

    const article = normalizeReadingArticleResponse(res, payload.level);
    if (!article) {
      const promptFallback =
        typeof res?.promptFallback === "string"
          ? res.promptFallback
          : typeof res?.data?.promptFallback === "string"
          ? res.data.promptFallback
          : undefined;
      return {
        article: null,
        errorMessage: buildFriendlyAiErrorMessage(res?.message || res?.data?.message).message,
        promptFallback,
      };
    }

    return { article };
  } catch (err: any) {
    console.warn("Backend generateReadingArticleApi failed:", err);
    const errData = err?.data && typeof err.data === "object" ? err.data : undefined;
    const promptFallback =
      typeof errData?.promptFallback === "string" ? errData.promptFallback : undefined;
    const rateLimit = errData?.rateLimit;
    const friendly = buildFriendlyAiErrorMessage(err?.message, err?.status, err?.code);
    return {
      article: null,
      errorMessage: friendly.message,
      promptFallback,
      isRateLimited: friendly.isRateLimited || Boolean(rateLimit),
      rateLimit,
    };
  }
}

/**
 * 1b. TỰ ĐỘNG SINH BÀI ĐỌC HIỂU TOEIC TỪ TỪ VỰNG MỤC TIÊU BẰNG AI (FE-48)
 * Endpoint: POST /api/v1/ai/generate-reading
 */
export async function generateReadingArticleApi(
  payload: GenerateReadingPayload
): Promise<ReadingArticle | null> {
  const result = await generateReadingArticleDetailedApi(payload);
  return result.article;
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
      Object.keys(body).length > 0 ? body : undefined,
      { timeout: AI_READING_TIMEOUT_MS }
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
  generateReadingArticleDetailedApi,
  autoGenerateReadingArticleForModuleApi,
  generateReading: generateReadingArticleApi,
  autoGenerateReadingArticle: autoGenerateReadingArticleForModuleApi,
  normalizeReadingArticleResponse,
  resolveReadingProvider,
  formatReadingProviderLabel,
};
