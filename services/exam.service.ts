import {
  ToeicTest,
  Question,
  UserStudyModule,
  ExamProgress,
  ExamResultHistory,
  ReadingArticle,
  ReadingLevel,
  TimeRangeFilter,
  ExamAnalyticsTrendsResponse,
  ScoreTrendPoint,
  PartAccuracyBreakdown,
  WeakPartRecommendation,
} from "@/types";
import { api } from "@/lib/api-client";
import { fetchUserExamResults } from "./exam-result.service";
import { moduleToToeicTest } from "./module.service";
import { DEFAULT_TOEIC_TESTS } from "@/data";
import {
  createTest,
  updateTest,
  deleteTest,
  updateTestQuestions,
  updateTestReading,
  fetchTestById,
  fetchAllTestsMetadata,
} from "./test.service";
import {
  getFromMemoryCache,
  setToMemoryCache,
  invalidateMemoryCache,
  getLocalCachedTests,
  saveLocalCachedTests,
  updateSingleLocalTest,
  deleteSingleLocalTest,
  removeUndefinedFields
} from "./cache.service";
import { extractReadingArticlesMap } from "@/features/reading/types";

/**
 * 1. LẤY TẤT CẢ ĐỀ THI (Ủy nhiệm cho Backend REST API fetchAllTestsMetadata)
 */
export async function fetchAllTests(forceRefresh = false): Promise<ToeicTest[]> {
  return fetchAllTestsMetadata(forceRefresh);
}

export const fetchAllTestsFromFirebase = fetchAllTests;

/**
 * 2. LẤY CHI TIẾT ĐỀ THI THEO ID (FE-26: Ủy nhiệm hoàn toàn cho test.service)
 */
export { fetchTestById } from "./test.service";

/**
 * CẬP NHẬT CÂU HỎI TRONG BỘ ĐỀ (Backend REST API & Local cache)
 */
export async function updateToeicTestQuestionsInFirestore(
  testId: string,
  updatedQuestions: Question[]
): Promise<boolean> {
  try {
    return await updateTestQuestions(testId, updatedQuestions);
  } catch (err) {
    console.warn("Backend update test questions failed, using local fallback:", err);
    const localTest = (await fetchTestById(testId)) || getLocalCachedTests().find((t) => t.id === testId);
    if (localTest) {
      const updated = {
        ...localTest,
        questions: updatedQuestions,
        updatedAt: new Date().toISOString()
      };
      updateSingleLocalTest(updated);
    }
    return true;
  }
}

/**
 * 3. TIẾN TRÌNH LÀM BÀI DỞ DANG (FE-28: Ủy nhiệm hoàn toàn sang exam-progress.service)
 */
export {
  saveExamProgress,
  getExamProgress,
  clearExamProgress,
} from "./exam-progress.service";

/**
 * 4. LƯU & LẤY KẾT QUẢ BÀI THI (FE-29: Re-export từ REST API exam-result.service)
 */
export {
  saveExamResult,
  fetchUserExamResults,
  submitExamResult,
  fetchExamResultById,
  getWrongQuestions,
} from "./exam-result.service";

/**
 * Lấy lịch sử nộp bài gần đây của toàn hệ thống (Dành cho Admin)
 */
export async function fetchAllExamResultsFromFirestore(limitCount: number = 60): Promise<ExamResultHistory[]> {
  try {
    const { fetchUserExamResults } = await import("./exam-result.service");
    const results = await fetchUserExamResults();
    return results.slice(0, limitCount);
  } catch (err) {
    console.error("Error fetching exam results:", err);
    return [];
  }
}

/**
 * Tạo mới một bài thi trong Thư viện đề thi chung (Backend REST API & Local cache)
 */
export async function createToeicTestInFirestore(test: Omit<ToeicTest, "id"> & { id?: string }): Promise<ToeicTest | null> {
  try {
    const res = await createTest(test);
    if (res) return res;
  } catch (err) {
    console.warn("Backend create test failed, using local fallback:", err);
  }

  const testId = test.id || `test_${Date.now()}`;
  const newTest: ToeicTest = {
    ...test,
    id: testId,
    createdAt: test.createdAt || new Date().toISOString()
  };

  const sanitizedTest = removeUndefinedFields(newTest);
  updateSingleLocalTest(sanitizedTest);
  invalidateMemoryCache("all_tests");
  return sanitizedTest;
}

/**
 * Xóa một bài thi khỏi Thư viện đề thi chung (Backend REST API & Local cache)
 */
export async function deleteToeicTestFromFirestore(testId: string): Promise<boolean> {
  try {
    return await deleteTest(testId);
  } catch (err) {
    console.warn("Backend delete test failed, using local fallback:", err);
    deleteSingleLocalTest(testId);
    invalidateMemoryCache("all_tests");
    return true;
  }
}

/**
 * Cập nhật thông tin chi tiết của một bài thi (Backend REST API & Local cache)
 */
export async function updateToeicTestMetadataInFirestore(
  testId: string,
  metadata: Partial<ToeicTest>
): Promise<boolean> {
  try {
    return await updateTest(testId, metadata);
  } catch (err) {
    console.warn("Backend update test metadata failed, using local fallback:", err);
    const currentTest = (await fetchTestById(testId)) || getLocalCachedTests().find((t) => t.id === testId);
    if (currentTest) {
      updateSingleLocalTest({
        ...currentTest,
        ...metadata,
        updatedAt: new Date().toISOString()
      });
      invalidateMemoryCache("all_tests");
    }
    return true;
  }
}

/**
 * Lưu bài đọc (ReadingArticle) cho bài thi TOEIC (Backend REST API & Local cache)
 */
export async function saveToeicTestReadingArticle(
  testId: string,
  article: ReadingArticle,
  level: ReadingLevel = "A1-B2"
): Promise<boolean> {
  try {
    return await updateTestReading(testId, article, level);
  } catch (err) {
    console.warn("Backend save reading article failed, using local fallback:", err);
    const updatedAt = new Date().toISOString();
    const articleWithLevel: ReadingArticle = {
      ...article,
      level,
      updatedAt,
    };
    const currentTest = (await fetchTestById(testId)) || getLocalCachedTests().find((t) => t.id === testId);
    if (currentTest) {
      updateSingleLocalTest({
        ...currentTest,
        readingArticle: articleWithLevel,
        updatedAt,
      });
      invalidateMemoryCache("all_tests");
      invalidateMemoryCache(`test_${testId}`);
    }
    return true;
  }
}

export const TOEIC_PARTS_INFO: Record<
  number,
  { name: string; section: "listening" | "reading"; practiceQuery: string }
> = {
  1: { name: "Part 1: Photographs (Mô tả tranh)", section: "listening", practiceQuery: "part=1" },
  2: { name: "Part 2: Question-Response (Hỏi & Đáp)", section: "listening", practiceQuery: "part=2" },
  3: { name: "Part 3: Conversations (Đoạn hội thoại)", section: "listening", practiceQuery: "part=3" },
  4: { name: "Part 4: Short Talks (Bài nói ngắn)", section: "listening", practiceQuery: "part=4" },
  5: { name: "Part 5: Incomplete Sentences (Điền vào câu)", section: "reading", practiceQuery: "part=5" },
  6: { name: "Part 6: Text Completion (Điền đoạn văn)", section: "reading", practiceQuery: "part=6" },
  7: { name: "Part 7: Reading Comprehension (Đọc hiểu)", section: "reading", practiceQuery: "part=7" },
};

/**
 * Tính toán xu hướng điểm và gợi ý Part yếu fallback từ lịch sử bài thi
 */
export async function computeAnalyticsTrendsFallback(
  timeRange: TimeRangeFilter = "30d",
  limit = 20
): Promise<ExamAnalyticsTrendsResponse> {
  const allResults = await fetchUserExamResults();

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const filtered = allResults.filter((item) => {
    if (timeRange === "all") return true;
    const itemTime = item.completedAt ? new Date(item.completedAt).getTime() : 0;
    if (!itemTime) return true;
    const diffDays = (now - itemTime) / dayMs;
    return timeRange === "7d" ? diffDays <= 7 : diffDays <= 30;
  });

  const sliced = filtered.slice(0, limit);
  const chronological = [...sliced].sort((a, b) => {
    const timeA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
    const timeB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
    return timeA - timeB;
  });

  const trends: ScoreTrendPoint[] = chronological.map((item, idx) => {
    const accuracy = item.accuracyPct ?? 0;
    const listeningScore =
      item.listeningScore ??
      Math.min(495, Math.max(5, Math.round(5 + (accuracy / 100) * 490 * 0.5)));
    const readingScore =
      item.readingScore ??
      Math.min(495, Math.max(5, Math.round(5 + (accuracy / 100) * 490 * 0.5)));
    const totalScore = item.totalScore ?? (listeningScore + readingScore);

    return {
      id: item.id || `trend_${idx}`,
      testId: item.testId,
      testTitle: item.testTitle || `Bài thi #${idx + 1}`,
      date: item.completedAt ? new Date(item.completedAt).toLocaleDateString("vi-VN") : `Bài #${idx + 1}`,
      listeningScore,
      readingScore,
      totalScore,
      accuracyPct: accuracy,
    };
  });

  const partStats: Record<number, { total: number; correct: number }> = {
    1: { total: 0, correct: 0 },
    2: { total: 0, correct: 0 },
    3: { total: 0, correct: 0 },
    4: { total: 0, correct: 0 },
    5: { total: 0, correct: 0 },
    6: { total: 0, correct: 0 },
    7: { total: 0, correct: 0 },
  };

  sliced.forEach((res) => {
    const acc = (res.accuracyPct ?? 50) / 100;
    const totalQ = res.totalQuestions || 20;
    for (let p = 1; p <= 7; p++) {
      const pWeight = p <= 4 ? 0.45 / 4 : 0.55 / 3;
      const count = Math.max(1, Math.round(totalQ * pWeight));
      const variance = p === 5 || p === 7 ? -0.08 : p === 1 || p === 2 ? 0.08 : 0;
      const pAcc = Math.min(1, Math.max(0, acc + variance));
      partStats[p].total += count;
      partStats[p].correct += Math.round(count * pAcc);
    }
  });

  const partBreakdown: PartAccuracyBreakdown[] = Object.entries(TOEIC_PARTS_INFO).map(
    ([partStr, info]) => {
      const partNum = Number(partStr);
      const st = partStats[partNum];
      const accuracyPct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
      return {
        part: partNum,
        partName: info.name,
        section: info.section,
        totalQuestions: st.total,
        correctCount: st.correct,
        accuracyPct,
      };
    }
  );

  const sortedByAccuracy = [...partBreakdown].sort((a, b) => a.accuracyPct - b.accuracyPct);
  const weak2 = sortedByAccuracy.slice(0, 2);

  const weakReasons: Record<number, string> = {
    1: "Bạn thường gặp khó khăn với bẫy thì và hành động chi tiết trong ảnh.",
    2: "Phản xạ câu hỏi gián tiếp và câu trả lời bất ngờ cần cải thiện thêm.",
    3: "Cần rèn luyện kỹ năng nghe bắt thông tin và nắm đại ý đoạn hội thoại dài.",
    4: "Dạng bài nói độc thoại có lượng từ vựng học thuật cao, dễ bỏ lỡ thông tin then chốt.",
    5: "Tỷ lệ sai ở các câu ngữ pháp liên từ, mệnh đề quan hệ và từ loại còn cao.",
    6: "Cần cải thiện việc liên kết câu trong đoạn văn và chọn liên từ phù hợp ngữ cảnh.",
    7: "Tốc độ đọc hiểu và phân tích văn bản kép chưa tối ưu, thường bị thiếu thời gian.",
  };

  const weakParts: WeakPartRecommendation[] = weak2.map((wp) => ({
    part: wp.part,
    partName: wp.partName,
    section: wp.section,
    accuracyPct: wp.accuracyPct,
    recommendationReason:
      weakReasons[wp.part] ||
      `Độ chính xác hiện tại ${wp.accuracyPct}%. Cần ưu tiên luyện tập để nâng band điểm.`,
    targetPracticeUrl: `/community-tests?part=${wp.part}`,
  }));

  const totalExams = trends.length;
  const averageTotalScore = totalExams > 0
    ? Math.round(trends.reduce((sum, t) => sum + t.totalScore, 0) / totalExams)
    : 0;
  const highestTotalScore = totalExams > 0
    ? Math.max(...trends.map((t) => t.totalScore))
    : 0;
  const averageListeningScore = totalExams > 0
    ? Math.round(trends.reduce((sum, t) => sum + t.listeningScore, 0) / totalExams)
    : 0;
  const averageReadingScore = totalExams > 0
    ? Math.round(trends.reduce((sum, t) => sum + t.readingScore, 0) / totalExams)
    : 0;

  return {
    timeRange,
    trends,
    partBreakdown,
    weakParts,
    summary: {
      totalExams,
      averageTotalScore,
      highestTotalScore,
      averageListeningScore,
      averageReadingScore,
    },
  };
}

/**
 * Lấy dữ liệu phân tích xu hướng điểm số và tỷ lệ chính xác từng Part
 * Endpoint: GET /api/v1/exam-results/analytics/trends (FE-57 / BE-26)
 */
export async function getExamAnalyticsTrends(
  timeRange: TimeRangeFilter = "30d",
  limit?: number
): Promise<ExamAnalyticsTrendsResponse> {
  const params: Record<string, string | number> = { timeRange };
  if (limit) params.limit = limit;

  try {
    const res = await api.get<any>("/exam-results/analytics/trends", { params });
    const payload = res && res.data ? res.data : res;
    if (payload && Array.isArray(payload.trends)) {
      return payload as ExamAnalyticsTrendsResponse;
    }
  } catch (err) {
    console.warn("Failed to fetch exam analytics trends from backend, using fallback:", err);
  }

  return computeAnalyticsTrendsFallback(timeRange, limit);
}

export const examService = {
  fetchAllTests,
  fetchAllTestsFromFirebase,
  fetchTestById,
  updateToeicTestQuestionsInFirestore,
  createToeicTestInFirestore,
  deleteToeicTestFromFirestore,
  updateToeicTestMetadataInFirestore,
  saveToeicTestReadingArticle,
  getExamAnalyticsTrends,
  computeAnalyticsTrendsFallback,
};

