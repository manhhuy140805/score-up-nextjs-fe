import { api, AppException } from "@/lib/api-client";
import { ExamProgress, UserAnswers, FlaggedQuestions } from "@/types";

export interface SaveExamProgressPayload {
  userAnswers: UserAnswers;
  flaggedQuestions?: FlaggedQuestions;
  currentIndex?: number;
  currentQuestionIndex?: number;
  timeLeft?: number;
  timeSpentSeconds?: number;
  studyMode?: string;
  questions?: unknown[];
}

const LOCAL_PROGRESS_KEY_PREFIX = "exam_progress_";

function getLocalProgress(testId: string): ExamProgress | null {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(`${LOCAL_PROGRESS_KEY_PREFIX}${testId}`);
      if (raw) {
        return JSON.parse(raw) as ExamProgress;
      }
    }
  } catch (err) {
    console.warn("Failed to read progress from localStorage:", err);
  }
  return null;
}

function setLocalProgress(testId: string, progress: SaveExamProgressPayload): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(
        `${LOCAL_PROGRESS_KEY_PREFIX}${testId}`,
        JSON.stringify({
          ...progress,
          updatedAt: new Date().toISOString(),
        })
      );
    }
  } catch (err) {
    console.warn("Failed to write progress to localStorage:", err);
  }
}

function removeLocalProgress(testId: string): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(`${LOCAL_PROGRESS_KEY_PREFIX}${testId}`);
    }
  } catch (err) {
    console.warn("Failed to remove progress from localStorage:", err);
  }
}

/**
 * 1. LƯU TẠM TIẾN TRÌNH LÀM BÀI DỞ DANG (FE-28)
 * Endpoint: PUT /api/v1/exam-progress/:testId
 */
export async function saveExamProgress(
  testId: string,
  progress: SaveExamProgressPayload
): Promise<boolean> {
  if (!testId || !testId.trim()) {
    return false;
  }

  const cleanId = testId.trim();
  const normalizedPayload: SaveExamProgressPayload = {
    ...progress,
    currentIndex: progress.currentIndex ?? progress.currentQuestionIndex ?? 0,
    currentQuestionIndex: progress.currentQuestionIndex ?? progress.currentIndex ?? 0,
  };

  // 1. Luôn lưu dự phòng LocalStorage ngay lập tức
  setLocalProgress(cleanId, normalizedPayload);

  // 2. Gửi request PUT lên Backend REST API
  try {
    const encodedId = encodeURIComponent(cleanId);
    await api.put(`/exam-progress/${encodedId}`, normalizedPayload);
    return true;
  } catch (err) {
    console.warn(`Failed to save exam progress for ${cleanId} to backend API, cached locally:`, err);
    return true;
  }
}

/**
 * 2. LẤY TIẾN TRÌNH LÀM BÀI DỞ DANG (FE-28)
 * Endpoint: GET /api/v1/exam-progress/:testId
 */
export async function getExamProgress(testId: string): Promise<ExamProgress | null> {
  if (!testId || !testId.trim()) {
    return null;
  }

  const cleanId = testId.trim();

  // 1. Thử tải từ Backend REST API
  try {
    const encodedId = encodeURIComponent(cleanId);
    const res = await api.get<ExamProgress>(`/exam-progress/${encodedId}`);
    if (res && (Object.keys(res.userAnswers || {}).length > 0 || (res.timeLeft !== undefined && res.timeLeft > 0))) {
      const normalized: ExamProgress = {
        ...res,
        currentIndex: res.currentIndex ?? res.currentQuestionIndex ?? 0,
        currentQuestionIndex: res.currentQuestionIndex ?? res.currentIndex ?? 0,
      };
      setLocalProgress(cleanId, normalized as unknown as SaveExamProgressPayload);
      return normalized;
    }
  } catch (err) {
    console.warn(`Failed to fetch exam progress for ${cleanId} from backend API, checking local:`, err);
  }

  // 2. Fallback sang LocalStorage
  return getLocalProgress(cleanId);
}

/**
 * 3. XÓA TIẾN TRÌNH LÀM BÀI DỞ DANG KHI HOÀN THÀNH HOẶC RESET (FE-28)
 * Endpoint: DELETE /api/v1/exam-progress/:testId
 */
export async function clearExamProgress(testId: string): Promise<boolean> {
  if (!testId || !testId.trim()) {
    return false;
  }

  const cleanId = testId.trim();

  // 1. Xóa trong LocalStorage
  removeLocalProgress(cleanId);

  // 2. Gọi API DELETE lên Backend
  try {
    const encodedId = encodeURIComponent(cleanId);
    await api.delete(`/exam-progress/${encodedId}`);
    return true;
  } catch (err) {
    console.warn(`Failed to clear exam progress for ${cleanId} on backend API:`, err);
    return true;
  }
}

export const examProgressService = {
  saveExamProgress,
  getExamProgress,
  clearExamProgress,
};
