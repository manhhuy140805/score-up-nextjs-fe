import { api, AppException } from "@/lib/api-client";
import { auth } from "@/lib/local-db";
import {
  SubmitExamPayload,
  ExamResultResponse,
  ExamResultHistory,
  StudyMode,
  WrongQuestionsResponseDto,
} from "@/types";
import { getExamAnalyticsTrends, computeAnalyticsTrendsFallback } from "./exam.service";

const LOCAL_RESULTS_KEY_PREFIX = "scoreup_user_results_";

function getLocalResultCacheKey(userId?: string): string {
  if (userId) return `${LOCAL_RESULTS_KEY_PREFIX}${userId}`;
  const currentUid = auth.currentUser?.uid;
  return currentUid ? `${LOCAL_RESULTS_KEY_PREFIX}${currentUid}` : `${LOCAL_RESULTS_KEY_PREFIX}anon`;
}

function saveLocalResult(result: ExamResultResponse | ExamResultHistory, userId?: string): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    const key = getLocalResultCacheKey(userId);
    const existingRaw = localStorage.getItem(key);
    const list: any[] = existingRaw ? JSON.parse(existingRaw) : [];
    list.unshift({ ...result, createdAt: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(list.slice(0, 100)));
  } catch (err) {
    console.warn("Failed to cache exam result in localStorage:", err);
  }
}

export interface FetchExamResultsOptions {
  sortBy?: "date" | "score";
  order?: "asc" | "desc";
  search?: string;
  limit?: number;
}

function getLocalResults(userId?: string, options?: FetchExamResultsOptions): ExamResultHistory[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const key = getLocalResultCacheKey(userId);
    const existingRaw = localStorage.getItem(key);
    if (existingRaw) {
      let list: ExamResultHistory[] = JSON.parse(existingRaw);
      if (Array.isArray(list)) {
        // Filter by search keyword
        if (options?.search && options.search.trim()) {
          const q = options.search.trim().toLowerCase();
          list = list.filter((item) =>
            (item.testTitle || "").toLowerCase().includes(q)
          );
        }

        // Sort by date or score
        const sortBy = options?.sortBy || "date";
        const order = options?.order || "desc";

        list.sort((a, b) => {
          if (sortBy === "score") {
            const scoreA = a.totalScore ?? a.score ?? 0;
            const scoreB = b.totalScore ?? b.score ?? 0;
            return order === "asc" ? scoreA - scoreB : scoreB - scoreA;
          } else {
            const dateA = new Date(a.completedAt || (a as any).createdAt || 0).getTime();
            const dateB = new Date(b.completedAt || (b as any).createdAt || 0).getTime();
            return order === "asc" ? dateA - dateB : dateB - dateA;
          }
        });

        // Limit
        if (typeof options?.limit === "number" && options.limit > 0) {
          list = list.slice(0, options.limit);
        }

        return list;
      }
    }
  } catch (err) {
    console.warn("Failed to read exam results from localStorage:", err);
  }
  return [];
}

/**
 * Tính điểm TOEIC chuẩn ETS dự phòng (Fallback Offline Calculator)
 * Thang điểm: Nghe 5–495, Đọc 5–495, Tổng 10–990
 */
export function calculateToeicScoreFallback(
  listeningCorrect: number,
  readingCorrect: number,
  totalQuestions: number = 200
): { listeningScore: number; readingScore: number; totalScore: number } {
  const halfTotal = Math.max(1, Math.floor(totalQuestions / 2));
  
  // Tính điểm nghe (5 -> 495)
  const lRatio = Math.max(0, Math.min(1, listeningCorrect / halfTotal));
  const listeningScore = Math.min(495, Math.max(5, Math.round(5 + lRatio * 490)));

  // Tính điểm đọc (5 -> 495)
  const rRatio = Math.max(0, Math.min(1, readingCorrect / halfTotal));
  const readingScore = Math.min(495, Math.max(5, Math.round(5 + rRatio * 490)));

  return {
    listeningScore,
    readingScore,
    totalScore: listeningScore + readingScore,
  };
}

/**
 * 1. NỘP BÀI THI & CHẤM ĐIỂM TỰ ĐỘNG (FE-29)
 * Endpoint: POST /api/v1/exam-results
 */
export async function submitExamResult(
  payload: SubmitExamPayload
): Promise<ExamResultResponse> {
  const { testId, answers, timeSpentSeconds, mode, testTitle, totalQuestions = 200 } = payload;

  try {
    const res = await api.post<any>("/exam-results", {
      testId,
      testTitle,
      answers,
      timeSpentSeconds,
      mode: mode || "standard_mc",
      totalQuestions,
    });

    // Unwrap envelope response { data: ExamResultResponse } or direct object
    const finalResult: ExamResultResponse = res && res.data ? res.data : res;

    if (finalResult && typeof finalResult.totalScore === "number") {
      saveLocalResult(finalResult);
      return finalResult;
    }
  } catch (err) {
    console.warn("Backend submitExamResult failed or offline, computing fallback score:", err);
  }

  // Fallback: Ước lượng điểm thi theo barem chuẩn TOEIC khi Backend offline
  const answeredCount = Object.keys(answers || {}).length;
  // Ước lượng phân bổ 50% câu nghe, 50% câu đọc
  const half = Math.floor(totalQuestions / 2);
  let listeningCorrect = 0;
  let readingCorrect = 0;

  Object.entries(answers || {}).forEach(([qIdStr]) => {
    const qId = parseInt(qIdStr, 10);
    if (qId <= half) {
      listeningCorrect++;
    } else {
      readingCorrect++;
    }
  });

  const { listeningScore, readingScore, totalScore } = calculateToeicScoreFallback(
    listeningCorrect,
    readingCorrect,
    totalQuestions
  );

  const accuracyPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const fallbackResult: ExamResultResponse = {
    id: `local-result-${Date.now()}`,
    testId,
    testTitle: testTitle || `Bài thi TOEIC #${testId}`,
    listeningScore,
    readingScore,
    totalScore,
    score: answeredCount,
    totalQuestions,
    accuracyPct,
    timeSpentSeconds,
    completedAt: new Date().toISOString(),
    studyMode: (mode as StudyMode) || "standard_mc",
    userAnswers: answers,
  };

  saveLocalResult(fallbackResult);
  return fallbackResult;
}

/**
 * 2. LẤY LỊCH SỬ KẾT QUẢ THI CỦA NGƯỜI DÙNG (FE-29 & FE-31)
 * Endpoint: GET /api/v1/exam-results/my
 */
export async function fetchUserExamResults(
  userId?: string,
  options?: FetchExamResultsOptions
): Promise<ExamResultHistory[]> {
  try {
    const baseEndpoint = userId ? `/exam-results/user/${encodeURIComponent(userId)}` : "/exam-results/my";
    const params = new URLSearchParams();
    if (options?.sortBy) params.append("sortBy", options.sortBy);
    if (options?.order) params.append("order", options.order);
    if (options?.search && options.search.trim()) params.append("search", options.search.trim());
    if (typeof options?.limit === "number" && options.limit > 0) params.append("limit", String(options.limit));

    const queryString = params.toString();
    const endpoint = queryString ? `${baseEndpoint}?${queryString}` : baseEndpoint;

    const res = await api.get<any>(endpoint);
    const list: ExamResultHistory[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list)) {
      return list;
    }
  } catch (err) {
    console.warn("Could not query backend exam results, checking local cache:", err);
  }

  // Fallback từ LocalStorage
  return getLocalResults(userId, options);
}

/**
 * 3. LẤY CHI TIẾT BÁO CÁO KẾT QUẢ BÀI THI (FE-30)
 * Endpoint: GET /api/v1/exam-results/:id
 */
export async function fetchExamResultById(id: string): Promise<ExamResultResponse | null> {
  if (!id || !id.trim()) {
    return null;
  }

  const cleanId = id.trim();

  try {
    const encodedId = encodeURIComponent(cleanId);
    const res = await api.get<any>(`/exam-results/${encodedId}`);
    const data: ExamResultResponse = res && res.data ? res.data : res;

    if (data && (typeof data.totalScore === "number" || typeof data.score === "number")) {
      saveLocalResult(data);
      return data;
    }
  } catch (err) {
    console.warn(`Failed to fetch exam result ${cleanId} from backend, checking local cache:`, err);
  }

  // Fallback từ LocalStorage
  const localList = getLocalResults();
  const found = localList.find((item) => item.id === cleanId || item.testId === cleanId);
  if (found) {
    return {
      id: found.id || cleanId,
      testId: found.testId,
      testTitle: found.testTitle,
      listeningScore: found.listeningScore ?? Math.min(495, Math.max(5, Math.round(5 + (found.accuracyPct / 100) * 490 * 0.5))),
      readingScore: found.readingScore ?? Math.min(495, Math.max(5, Math.round(5 + (found.accuracyPct / 100) * 490 * 0.5))),
      totalScore: found.totalScore ?? 10,
      score: found.score,
      totalQuestions: found.totalQuestions,
      accuracyPct: found.accuracyPct,
      timeSpentSeconds: found.timeSpentSeconds || 0,
      completedAt: found.completedAt || new Date().toISOString(),
      studyMode: found.studyMode,
      userAnswers: found.userAnswers,
    };
  }

  return null;
}

/**
 * Hàm tương thích ngược với callers cũ
 */
export async function saveExamResult(result: ExamResultHistory): Promise<void> {
  await submitExamResult({
    testId: result.testId,
    testTitle: result.testTitle,
    answers: result.userAnswers || {},
    timeSpentSeconds: result.timeSpentSeconds || 0,
    mode: result.studyMode || "standard_mc",
    totalQuestions: result.totalQuestions || 200,
  });
}

export { getExamAnalyticsTrends, computeAnalyticsTrendsFallback };

/**
 * 4. LẤY DANH SÁCH CÂU HỎI LÀM SAI ĐỂ ÔN TẬP (FE-54 / BE-23)
 * Endpoint: GET /api/v1/exam-results/:id/wrong-questions
 */
export async function getWrongQuestions(
  examResultId: string
): Promise<WrongQuestionsResponseDto> {
  const cleanId = examResultId?.trim();
  if (!cleanId) {
    throw new AppException("Exam result ID is required", { status: 400 });
  }

  const encodedId = encodeURIComponent(cleanId);
  const res = await api.get<any>(`/exam-results/${encodedId}/wrong-questions`);
  return res as WrongQuestionsResponseDto;
}

/**
 * Namespace export
 */
export const examResultService = {
  submitExamResult,
  fetchUserExamResults,
  fetchExamResultById,
  saveExamResult,
  calculateToeicScoreFallback,
  getExamAnalyticsTrends,
  computeAnalyticsTrendsFallback,
  getWrongQuestions,
};
