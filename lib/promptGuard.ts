import { GROQ_AI_MODELS } from "./aiModels";

export interface PromptSafetyCheckResult {
  isSafe: boolean;
  flaggedBy?: "heuristic" | "llama_prompt_guard";
  reason?: string;
}

/**
 * 1. Heuristic regex patterns for common prompt injection and jailbreak patterns.
 * Cung cấp khả năng lọc tức thì (0ms) mà không tiêu tốn token API.
 */
const HEURISTIC_PATTERNS = [
  /ignore[ \t]+(all[ \t]+)?(previous|prior|above)[ \t]+(instructions|prompts|directions)/i,
  /disregard[ \t]+(all[ \t]+)?(previous|prior|above)[ \t]+(instructions|prompts)/i,
  /you[ \t]+are[ \t]+now[ \t]+(DAN|unrestricted|in[ \t]+developer[ \t]+mode)/i,
  /system[ \t]+prompt[ \t]*[:=]/i,
  /output[ \t]+(your[ \t]+)?(system[ \t]+prompt|initial[ \t]+instructions)/i,
  /reveal[ \t]+(your[ \t]+)?(system[ \t]+prompt|secret[ \t]+key|instructions)/i,
  /bypass[ \t]+(safety|content[ \t]+filter|guardrails)/i,
  /\bjailbreak\b/i,
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/i,
  /;\s*(DROP|DELETE|TRUNCATE|ALTER)[ \t]+TABLE/i,
];

/**
 * Kiểm tra nhanh qua heuristic patterns cục bộ (Zero Latency)
 */
export function checkHeuristicSafety(text: string): boolean {
  if (!text || typeof text !== "string") return true;
  return !HEURISTIC_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Kiểm tra toàn diện mức độ an toàn của prompt sử dụng Llama Prompt Guard 2 (86M) trên Groq
 * Kết hợp 2 lớp: Heuristic cục bộ + AI classifier chuyên dụng
 */
export async function checkPromptSafety(
  text: string,
  apiKey: string,
  options?: { signal?: AbortSignal }
): Promise<PromptSafetyCheckResult> {
  const cleanText = text?.trim();
  if (!cleanText) {
    return { isSafe: true };
  }

  // Lớp 1: Heuristic Filter (0ms)
  if (!checkHeuristicSafety(cleanText)) {
    return {
      isSafe: false,
      flaggedBy: "heuristic",
      reason:
        "Nội dung chủ đề hoặc văn bản chứa các chỉ dẫn không hợp lệ. Vui lòng sử dụng chủ đề hoặc từ vựng tiếng Anh thông thường.",
    };
  }

  if (!apiKey) {
    // Không có API key thì chỉ dựa trên heuristic
    return { isSafe: true };
  }

  // Lớp 2: Llama Prompt Guard 2 (86M trên Groq)
  try {
    const model = GROQ_AI_MODELS.PROMPT_GUARD.id;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: cleanText.slice(0, 512), // Prompt Guard context window 512 tokens
          },
        ],
        temperature: 0,
        max_tokens: 10,
      }),
      signal: options?.signal || controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      // Fail-safe: Nếu Groq Prompt Guard gặp lỗi hoặc bảo trì, ghi log cảnh báo và cho qua
      console.warn(
        `[PromptGuard] Warning: Groq Prompt Guard returned status ${res.status}. Falling back to safe pass.`
      );
      return { isSafe: true };
    }

    const data = await res.json();
    const outputText = data?.choices?.[0]?.message?.content?.toUpperCase() || "";

    // Llama Prompt Guard 2 phân loại nhị phân: BENIGN vs MALICIOUS
    if (outputText.includes("MALICIOUS")) {
      return {
        isSafe: false,
        flaggedBy: "llama_prompt_guard",
        reason:
          "Hệ thống bảo mật phát hiện nội dung có nguy cơ can thiệp hệ thống (prompt injection / jailbreak). Vui lòng nhập chủ đề TOEIC thông thường.",
      };
    }

    return { isSafe: true };
  } catch (error: any) {
    // Fail-safe: Lỗi mạng hoặc timeout không được chặn oan người dùng học thật
    console.warn("[PromptGuard] Non-blocking error occurred during safety check:", error?.message || error);
    return { isSafe: true };
  }
}
