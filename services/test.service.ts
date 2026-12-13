import { api, AppException } from "@/lib/api-client";
import { ToeicTest, Question, ReadingArticle, ReadingLevel } from "@/types";
import { DEFAULT_TOEIC_TESTS } from "@/data";
import {
  fetchCommunityModules,
  moduleToToeicTest,
} from "@/services/module.service";
import {
  getFromMemoryCache,
  setToMemoryCache,
  invalidateMemoryCache,
  getLocalCachedTests,
  saveLocalCachedTests,
  updateSingleLocalTest,
  deleteSingleLocalTest,
} from "./cache.service";

export interface QueryToeicTestParams {
  page?: number;
  limit?: number;
  category?: string;
  difficulty?: string;
  moduleType?: string;
  search?: string;
}

export interface PaginatedTestsResponse {
  data: ToeicTest[];
  hasNextPage: boolean;
}

/**
 * 1. LẤY DANH SÁCH ĐỀ THI PHÂN TRANG VÀ LỌC TỪ BACKEND
 * Gọi endpoint GET /api/v1/tests kèm query params.
 */
export async function fetchTests(
  query?: QueryToeicTestParams
): Promise<PaginatedTestsResponse> {
  const params: Record<string, unknown> = {
    page: query?.page ?? 1,
    limit: query?.limit ?? 20,
  };

  if (query?.category) params.category = query.category;
  if (query?.difficulty) params.difficulty = query.difficulty;
  if (query?.moduleType) params.moduleType = query.moduleType;
  if (query?.search) params.search = query.search;

  try {
    const response = await api.get<PaginatedTestsResponse | ToeicTest[]>("/tests", { params });

    const data: ToeicTest[] = Array.isArray(response)
      ? response
      : Array.isArray((response as PaginatedTestsResponse)?.data)
      ? (response as PaginatedTestsResponse).data
      : [];

    const hasNextPage = Array.isArray(response)
      ? false
      : Boolean((response as any)?.hasNextPage || (response as any)?.pagination?.hasNextPage);

    return {
      data,
      hasNextPage,
    };
  } catch (error) {
    console.warn("Failed to fetch tests from backend API:", error);
    return {
      data: [],
      hasNextPage: false,
    };
  }
}

/**
 * 2. LẤY TOÀN BỘ METADATA ĐỀ THI PHỤC VỤ THƯ VIỆN & TRANG CỘNG ĐỒNG
 * Thứ tự ưu tiên: RAM Cache (nếu không forceRefresh) -> Backend API -> Merge DEFAULT_TOEIC_TESTS -> Cache Local.
 * Fallback an toàn về LocalStorage / DEFAULT_TOEIC_TESTS khi offline hoặc API lỗi.
 */
export async function fetchAllTestsMetadata(
  forceRefresh = false
): Promise<ToeicTest[]> {
  // 1. Kiểm tra RAM cache nếu không yêu cầu nạp mới cưỡng bức
  if (!forceRefresh) {
    const memCached = getFromMemoryCache<ToeicTest[]>("all_tests");
    if (memCached && memCached.length > 0) {
      return memCached;
    }
  }

  // 2. Tải từ Backend REST API
  try {
    const response = await fetchTests({ limit: 50 });
    if (response.data && response.data.length > 0) {
      const testMap = new Map<string, ToeicTest>();
      DEFAULT_TOEIC_TESTS.forEach((t) => testMap.set(t.id, t));

      response.data.forEach((t) => {
        const def = testMap.get(t.id);
        if (
          def &&
          (!t.questions || t.questions.length === 0) &&
          def.questions &&
          def.questions.length > 0
        ) {
          testMap.set(t.id, { ...def, ...t, questions: def.questions });
        } else {
          testMap.set(t.id, t);
        }
      });

      // Gộp học phần công khai (study_modules) vào danh sách đề thi để mọi
      // trang dùng fetchAllTestsMetadata đều hiển thị học phần từ BE.
      try {
        const modules = await fetchCommunityModules();
        (modules || [])
          .filter((m) => m.isPublic !== false)
          .map((m) => moduleToToeicTest(m))
          .forEach((t) => {
            if (!testMap.has(t.id)) testMap.set(t.id, t);
          });
      } catch {
        // Không chặn danh sách đề thi nếu học phần lỗi
      }

      const mergedTests = Array.from(testMap.values());
      saveLocalCachedTests(mergedTests);
      setToMemoryCache("all_tests", mergedTests);
      return mergedTests;
    }
  } catch (err) {
    console.warn("Failed to fetch tests metadata from API, using fallback:", err);
  }

  // 3. Fallback sang bộ nhớ LocalStorage / DEFAULT_TOEIC_TESTS
  return getLocalCachedTests();
}

/**
 * 3. TẠO MỚI ĐỀ THI TOEIC HOẶC BỘ TỪ VỰNG HỆ THỐNG (FE-20)
 * Endpoint: POST /api/v1/tests
 */
export async function createTest(
  payload: Omit<ToeicTest, "id"> | Partial<ToeicTest>
): Promise<ToeicTest | null> {
  if (!payload || !payload.title?.trim()) {
    throw new AppException("Tiêu đề bài thi không được để trống", {
      status: 400,
      code: "INVALID_TEST_PAYLOAD",
    });
  }

  const res = await api.post<ToeicTest>("/tests", payload);
  if (res) {
    updateSingleLocalTest(res);
  }
  invalidateMemoryCache("all_tests");
  return res || null;
}

/**
 * 4. CẬP NHẬT THÔNG TIN METADATA BÀI THI (FE-20)
 * Endpoint: PUT /api/v1/tests/:id
 */
export async function updateTest(
  testId: string,
  payload: Partial<ToeicTest>
): Promise<boolean> {
  if (!testId || !testId.trim()) {
    throw new AppException("Mã đề thi không hợp lệ", {
      status: 400,
      code: "INVALID_TEST_ID",
    });
  }

  const cleanId = encodeURIComponent(testId.trim());
  await api.put(`/tests/${cleanId}`, payload);

  const localList = getLocalCachedTests();
  const currentTest = localList.find((t) => t.id === testId.trim());
  if (currentTest) {
    updateSingleLocalTest({
      ...currentTest,
      ...payload,
      updatedAt: new Date().toISOString(),
    });
  }
  invalidateMemoryCache("all_tests");
  invalidateMemoryCache(`test_${testId.trim()}`);
  return true;
}

/**
 * 5. XÓA ĐỀ THI KHỎI HỆ THỐNG (FE-20)
 * Endpoint: DELETE /api/v1/tests/:id
 */
export async function deleteTest(testId: string): Promise<boolean> {
  if (!testId || !testId.trim()) {
    throw new AppException("Mã đề thi không hợp lệ", {
      status: 400,
      code: "INVALID_TEST_ID",
    });
  }

  const cleanId = encodeURIComponent(testId.trim());
  await api.delete(`/tests/${cleanId}`);

  deleteSingleLocalTest(testId.trim());
  invalidateMemoryCache("all_tests");
  invalidateMemoryCache(`test_${testId.trim()}`);
  return true;
}

/**
 * 6. CẬP NHẬT NGÂN HÀNG CÂU HỎI PART 1-7 CỦA ĐỀ THI (FE-20)
 * Endpoint: PUT /api/v1/tests/:id/questions
 */
export async function updateTestQuestions(
  testId: string,
  questions: Question[]
): Promise<boolean> {
  if (!testId || !testId.trim()) {
    throw new AppException("Mã đề thi không hợp lệ", {
      status: 400,
      code: "INVALID_TEST_ID",
    });
  }

  const cleanId = encodeURIComponent(testId.trim());
  await api.put(`/tests/${cleanId}/questions`, { questions });

  const localList = getLocalCachedTests();
  const currentTest = localList.find((t) => t.id === testId.trim());
  if (currentTest) {
    updateSingleLocalTest({
      ...currentTest,
      questions,
      updatedAt: new Date().toISOString(),
    });
  }
  invalidateMemoryCache("all_tests");
  invalidateMemoryCache(`test_${testId.trim()}`);
  return true;
}

/**
 * 7. CẬP NHẬT NỘI DUNG BÀI ĐỌC HIỂU (READING PASSAGES) CỦA ĐỀ THI (FE-20)
 * Endpoint: PUT /api/v1/tests/:id/reading
 */
export async function updateTestReading(
  testId: string,
  reading: ReadingArticle | Record<string, unknown>,
  level?: ReadingLevel
): Promise<boolean> {
  if (!testId || !testId.trim()) {
    throw new AppException("Mã đề thi không hợp lệ", {
      status: 400,
      code: "INVALID_TEST_ID",
    });
  }

  const cleanId = encodeURIComponent(testId.trim());
  const body =
    reading && typeof reading === "object" && "reading" in reading
      ? { ...reading, level: level ?? (reading as Record<string, unknown>).level }
      : { reading, ...reading, level: level ?? (reading as Record<string, unknown>).level };

  await api.put(`/tests/${cleanId}/reading`, body);

  const localList = getLocalCachedTests();
  const currentTest = localList.find((t) => t.id === testId.trim());
  if (currentTest) {
    const updatedReadingArticle = (reading as ReadingArticle).content
      ? (reading as ReadingArticle)
      : currentTest.readingArticle;
    updateSingleLocalTest({
      ...currentTest,
      readingArticle: updatedReadingArticle,
      updatedAt: new Date().toISOString(),
    });
  }
  invalidateMemoryCache("all_tests");
  invalidateMemoryCache(`test_${testId.trim()}`);
  return true;
}

/**
 * 8. LẤY CHI TIẾT ĐỀ THI THEO ID (FE-26)
 * Endpoint: GET /api/v1/tests/:id
 * Ưu tiên: In-Memory RAM Cache (`test_${id}`) -> Backend REST API -> Fallback LocalStorage / DEFAULT_TOEIC_TESTS.
 */
export async function fetchTestById(id: string): Promise<ToeicTest | null> {
  if (!id || !id.trim()) {
    return null;
  }

  const cleanId = id.trim();

  // 1. Kiểm tra RAM cache
  const cached = getFromMemoryCache<ToeicTest>(`test_${cleanId}`);
  if (cached) {
    return cached;
  }

  // 2. Tải từ Backend REST API
  try {
    const encodedId = encodeURIComponent(cleanId);
    const testData = await api.get<ToeicTest>(`/tests/${encodedId}`);
    if (testData && testData.id) {
      setToMemoryCache(`test_${cleanId}`, testData);
      updateSingleLocalTest(testData);
      return testData;
    }
  } catch (err: any) {
    if (err?.status !== 404 && err?.response?.status !== 404) {
      console.warn(`Failed to fetch test ${cleanId} from backend API, using fallback:`, err);
    }
  }

  // 3. Fallback sang LocalStorage Cache hoặc bộ đề mặc định DEFAULT_TOEIC_TESTS
  const localList = getLocalCachedTests();
  const foundLocal = localList.find((t) => t.id === cleanId);
  if (foundLocal) {
    setToMemoryCache(`test_${cleanId}`, foundLocal);
    return foundLocal;
  }

  const defaultTest = DEFAULT_TOEIC_TESTS.find((t) => t.id === cleanId);
  if (defaultTest) {
    setToMemoryCache(`test_${cleanId}`, defaultTest);
    return defaultTest;
  }

  return null;
}

export const testService = {
  fetchTests,
  fetchAllTestsMetadata,
  fetchTestById,
  createTest,
  updateTest,
  deleteTest,
  updateTestQuestions,
  updateTestReading,
};
