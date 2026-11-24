import { api } from "@/lib/api-client";
import { generateEnglishDistractors } from "@/features/exam/utils/distractorGenerator";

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

export const aiService = {
  generateDistractorsViaAi,
};
