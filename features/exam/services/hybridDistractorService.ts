import {
  generateEnglishDistractors,
  isSameWordFamily,
} from "../utils/distractorGenerator";

export interface GenerateHybridDistractorsParams {
  word: string;
  pos?: string;
  meaning?: string;
  siblingWords?: string[];
  allowAiFallback?: boolean;
  fetchFn?: typeof fetch;
}

export interface HybridDistractorResult {
  distractors: string[];
  tier: "local" | "ai" | "hybrid";
}

/**
 * Sinh đáp án nhiễu hybrid kết hợp thuật toán Local (0 token) và Groq AI fallback.
 * - Tầng 1: Quét từ điển TOEIC look-alikes và sibling pool có confusable score cao.
 * - Tầng 2: Nếu thiếu từ (< 3 từ) và allowAiFallback !== false, gọi API `/api/ai/generate-distractors`.
 * - Tầng 3 (An toàn): Nếu API lỗi hoặc offline, fallback trả về danh sách local (bổ sung generic nếu cần) mà không crash.
 */
export async function generateHybridDistractors({
  word,
  pos,
  meaning,
  siblingWords = [],
  allowAiFallback = true,
  fetchFn = typeof fetch !== "undefined" ? fetch : undefined,
}: GenerateHybridDistractorsParams): Promise<HybridDistractorResult> {
  const cleanWord = (word || "").trim();
  if (!cleanWord) {
    return { distractors: [], tier: "local" };
  }

  // 1. Tầng 1: Chạy local engine không generic fallback để lấy các từ bẫy chất lượng cao (look-alikes, high confusable score)
  const qualityLocalDistractors = generateEnglishDistractors(
    cleanWord,
    pos,
    siblingWords,
    false // Không lấy fallback ngẫu nhiên từ core dictionary
  );

  // Nếu đã tìm đủ >= 3 từ chất lượng cao từ Local:
  if (qualityLocalDistractors.length >= 3) {
    return {
      distractors: qualityLocalDistractors.slice(0, 3),
      tier: "local",
    };
  }

  // 2. Tầng 2: Nếu chưa đủ 3 từ và người dùng cho phép AI Fallback
  if (allowAiFallback && fetchFn) {
    const neededCount = 3 - qualityLocalDistractors.length;
    try {
      const response = await fetchFn("/api/ai/generate-distractors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: cleanWord,
          pos,
          meaning,
          count: neededCount,
          existingDistractors: qualityLocalDistractors,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data && data.success && Array.isArray(data.distractors)) {
          const lowerWord = cleanWord.toLowerCase();
          const combined = [...qualityLocalDistractors];

          for (const rawAiWord of data.distractors) {
            const aiWord = (rawAiWord || "").trim();
            const lowerAi = aiWord.toLowerCase();

            if (
              aiWord &&
              lowerAi !== lowerWord &&
              !combined.some((d) => d.toLowerCase() === lowerAi) &&
              !isSameWordFamily(lowerWord, lowerAi) &&
              !combined.some((d) => isSameWordFamily(d, lowerAi))
            ) {
              combined.push(aiWord);
            }
          }

          if (combined.length > qualityLocalDistractors.length) {
            // Nếu AI trả về nhưng chưa đủ 3 từ, tiếp tục bù từ pool local
            if (combined.length < 3) {
              const fullLocal = generateEnglishDistractors(
                cleanWord,
                pos,
                siblingWords,
                true
              );
              for (const fb of fullLocal) {
                const lowerFb = fb.toLowerCase().trim();
                if (
                  lowerFb !== lowerWord &&
                  !combined.some((d) => d.toLowerCase() === lowerFb) &&
                  !isSameWordFamily(lowerWord, lowerFb) &&
                  !combined.some((d) => isSameWordFamily(d, lowerFb))
                ) {
                  combined.push(fb);
                  if (combined.length >= 3) break;
                }
              }
            }

            return {
              distractors: combined.slice(0, 3),
              tier: qualityLocalDistractors.length > 0 ? "hybrid" : "ai",
            };
          }
        }
      }
    } catch (err) {
      console.warn("generateHybridDistractors: AI fallback request failed, falling back to local pool:", err);
    }
  }

  // 3. Nếu AI fallback không được dùng, hoặc thất bại, hoặc không đủ từ:
  // Lấy thêm từ local generic fallback để đảm bảo người dùng có gợi ý đầy đủ
  const fullLocalDistractors = generateEnglishDistractors(
    cleanWord,
    pos,
    siblingWords,
    true // Cho phép generic fallback từ Core Dictionary
  );

  return {
    distractors: fullLocalDistractors.slice(0, 3),
    tier: "local",
  };
}
