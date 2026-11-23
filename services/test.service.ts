import { api } from "@/lib/api-client";
import { ToeicTest } from "@/types";
import { DEFAULT_TOEIC_TESTS } from "@/data";
import {
  getFromMemoryCache,
  setToMemoryCache,
  getLocalCachedTests,
  saveLocalCachedTests,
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
  const params: Record<string, any> = {
    page: query?.page ?? 1,
    limit: query?.limit ?? 20,
  };

  if (query?.category) params.category = query.category;
  if (query?.difficulty) params.difficulty = query.difficulty;
  if (query?.moduleType) params.moduleType = query.moduleType;
  if (query?.search) params.search = query.search;

  try {
    const response = await api.get<PaginatedTestsResponse>("/tests", { params });
    return {
      data: Array.isArray(response?.data) ? response.data : [],
      hasNextPage: Boolean(response?.hasNextPage),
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

export const testService = {
  fetchTests,
  fetchAllTestsMetadata,
};
