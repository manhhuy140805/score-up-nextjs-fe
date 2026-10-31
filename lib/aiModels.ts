/**
 * AI MODEL REGISTRY & GROQ ARCHITECTURE CONFIGURATION
 * ----------------------------------------------------
 * Định nghĩa danh mục mô hình AI chuẩn hóa cho hệ sinh thái ScoreUp TOEIC.
 */

export type AIModelType = "text_reasoning" | "speech_to_text" | "text_to_speech" | "prompt_guard";

export interface AIModelDefinition {
  name: string;
  id: string;
  type: AIModelType;
  description: string;
  capabilities: string[];
}

export const GROQ_AI_MODELS = {
  /**
   * Qwen 3.8 27B
   * Vai trò: Giải thích đáp án, sinh câu hỏi, phân tích lỗi sai, đưa ra ví dụ và giải thích bằng tiếng Việt.
   */
  TEXT_REASONING: {
    name: "Qwen 3.8 27B",
    id: "qwen/qwen3.8-27b",
    type: "text_reasoning",
    description: "Giải thích đáp án, sinh câu hỏi, phân tích lỗi sai, đưa ra ví dụ và giải thích bằng tiếng Việt.",
    capabilities: [
      "Giải thích đáp án đề thi chi tiết bằng tiếng Việt",
      "Sinh câu hỏi trắc nghiệm và bài đọc ngữ cảnh CEFR (A1-A2, A1-B2, B2-C1)",
      "Phân tích lỗi sai và bẫy ngữ pháp TOEIC",
      "Đưa ra ví dụ minh họa ngữ cảnh phong phú",
    ],
  },

  /**
   * Whisper Large V3 Turbo
   * Vai trò: Âm thanh → văn bản (Speech-to-Text).
   */
  SPEECH_TO_TEXT: {
    name: "Whisper Large V3 Turbo",
    id: "whisper-large-v3-turbo",
    type: "speech_to_text",
    description: "Âm thanh → văn bản",
    capabilities: [
      "Nhận diện giọng nói học viên khi luyện phát âm",
      "Transcribe bài nghe TOEIC Listening sang văn bản",
      "Hỗ trợ luyện nói và hội thoại tương tác",
    ],
  },

  /**
   * Orpheus V1 English
   * Vai trò: Văn bản → âm thanh (Text-to-Speech).
   */
  TEXT_TO_SPEECH: {
    name: "Orpheus V1 English",
    id: "orpheus-v1-en",
    type: "text_to_speech",
    description: "Văn bản → âm thanh",
    capabilities: [
      "Phát âm từ vựng chuẩn giọng bản xứ",
      "Đọc câu và bài văn đọc hiểu ngữ cảnh tự nhiên",
      "Tự động tạo audio cho đề thi TOEIC",
    ],
  },

  /**
   * Llama Prompt Guard 2 86M
   * Vai trò: Phát hiện prompt injection và jailbreak; không thay thế xác thực, phân quyền hay kiểm duyệt toàn diện.
   */
  PROMPT_GUARD: {
    name: "Llama Prompt Guard 2 86M",
    id: "meta-llama/llama-prompt-guard-2-86m",
    type: "prompt_guard",
    description: "Phát hiện prompt injection và jailbreak; không thay thế xác thực, phân quyền hay kiểm duyệt toàn diện.",
    capabilities: [
      "Phát hiện và ngăn chặn prompt injection vào AI prompt",
      "Ngăn chặn kỹ thuật jailbreak khai thác hệ thống",
      "Lớp phòng thủ vòng ngoài (outer guardrail) bảo vệ token và tài nguyên",
    ],
  },
} as const;

/**
 * Lấy model ID mặc định theo vai trò
 */
export function getAIModelId(key: keyof typeof GROQ_AI_MODELS): string {
  return GROQ_AI_MODELS[key].id;
}
