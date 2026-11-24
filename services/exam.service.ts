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
} from "./test.service";
import {
  db,
  auth,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit
} from "@/lib/local-db";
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
 * 1. LẤY TẤT CẢ ĐỀ THI (Bộ nhớ RAM -> LocalStorage -> Firestore Background Revalidate)
 */
export async function fetchAllTestsFromFirebase(forceRefresh = false): Promise<ToeicTest[]> {
  // 1. Kiểm tra RAM cache nếu không yêu cầu refresh cưỡng bức
  if (!forceRefresh) {
    const memCached = getFromMemoryCache<ToeicTest[]>("all_tests");
    if (memCached && memCached.length > 0) {
      return memCached;
    }
  }

  // 2. Kiểm tra LocalStorage cache
  const localCached = getLocalCachedTests();

  // 3. Tải từ Firestore và hợp nhất vào cache
  try {
    const testsCol = collection(db, "tests");
    const snapshot = await getDocs(testsCol);

    if (!snapshot.empty) {
      const firestoreTests: ToeicTest[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as any;
        const isPersonalCustomTest =
          d.id.startsWith("custom_folder_test_") ||
          d.id.startsWith("custom_module_test_") ||
          Boolean(data.folderId) ||
          Boolean(data.moduleSetId) ||
          data.category === "Từ vựng cá nhân" ||
          Boolean(data.authorId && data.authorRole !== "admin" && data.isAdmin !== true);

        if (!isPersonalCustomTest && data.isPublic !== false) {
          firestoreTests.push({ id: d.id, ...data });
        }
      });

      // Hợp nhất đề mặc định với đề đã tạo trên Firestore để không bao giờ bị mất
      const testMap = new Map<string, ToeicTest>();
      DEFAULT_TOEIC_TESTS.forEach((t) => testMap.set(t.id, t));
      firestoreTests.forEach((t) => {
        const def = testMap.get(t.id);
        if (def && (!t.questions || t.questions.length === 0) && def.questions && def.questions.length > 0) {
          testMap.set(t.id, { ...def, ...t, questions: def.questions });
        } else {
          testMap.set(t.id, t);
        }
      });

      const mergedTests = Array.from(testMap.values());
      saveLocalCachedTests(mergedTests);
      return mergedTests;
    }
  } catch (err) {
    console.warn("Could not fetch tests from Firestore, using local cached tests:", err);
  }

  return localCached;
}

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

