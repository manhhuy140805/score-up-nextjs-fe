import {
  ToeicTest,
  Question,
  UserStudyModule,
  ExamProgress,
  ExamResultHistory,
  ReadingArticle,
  ReadingLevel
} from "@/types";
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

export const examService = {
  fetchAllTests,
  fetchAllTestsFromFirebase,
  fetchTestById,
  updateToeicTestQuestionsInFirestore,
  createToeicTestInFirestore,
  deleteToeicTestFromFirestore,
  updateToeicTestMetadataInFirestore,
  saveToeicTestReadingArticle,
};

