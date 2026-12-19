// ============================================================
// 🛡️ ADMIN PORTAL & SYSTEM DASHBOARD SERVICE (FE-16)
// ============================================================

import { api, AppException } from "@/lib/api-client";
import {
  UserProfile,
  ToeicTest,
  ExamResultHistory,
  CategoryItem,
  UserStudyModule,
  UserRole,
  Question,
  ReadingArticle,
  ReadingLevel,
} from "@/types";
import { AdminStats } from "@/features/admin/types";
import { isVocabularyTest } from "@/features/test-library/utils/filterTests";
import { normalizeUserProfile } from "./auth.service";
import { categoryService } from "@/services/category.service";
import {
  createTest,
  updateTest,
  deleteTest,
  updateTestQuestions,
  updateTestReading,
} from "./test.service";

export interface AdminActivityChartPoint {
  label: string;
  fullDateLabel?: string;
  usageCount: number;
  usersCount: number;
  modulesCount: number;
  date?: string;
}

export interface AdminDashboardCharts {
  daily?: AdminActivityChartPoint[];
  monthly?: AdminActivityChartPoint[];
  yearly?: AdminActivityChartPoint[];
}

export interface RawAdminDashboardResponse {
  stats?: Partial<AdminStats> & {
    totalUsers?: number;
    totalExams?: number;
    totalResults?: number;
  };
  totalUsersCount?: number;
  totalTestsCount?: number;
  totalVocabCount?: number;
  totalCategoriesCount?: number;
  totalQuestionsCount?: number;
  totalSubmissions?: number;
  avgAccuracy?: number;
  totalModulesCount?: number;
  users?: UserProfile[];
  recentUsers?: UserProfile[];
  tests?: ToeicTest[];
  results?: ExamResultHistory[];
  recentResults?: ExamResultHistory[];
  categories?: CategoryItem[];
  modules?: UserStudyModule[];
  charts?: AdminDashboardCharts | AdminActivityChartPoint[];
  leaderboard?: Array<{
    userId: string;
    displayName: string;
    username: string;
    email?: string;
    photoURL?: string;
    usageCount: number;
    avgAccuracy: number;
  }>;
}

export interface NormalizedAdminDashboardData {
  stats: AdminStats;
  users: UserProfile[];
  tests: ToeicTest[];
  results: ExamResultHistory[];
  categories: CategoryItem[];
  modules: UserStudyModule[];
  charts?: AdminDashboardCharts | AdminActivityChartPoint[];
}

/**
 * Chuẩn hóa dữ liệu thống kê tổng quan hệ thống cho Admin Dashboard
 */
export function normalizeAdminDashboardData(
  raw?: RawAdminDashboardResponse | null
): NormalizedAdminDashboardData {
  const users = Array.isArray(raw?.users)
    ? raw.users
    : Array.isArray(raw?.recentUsers)
    ? raw.recentUsers
    : [];

  const tests = Array.isArray(raw?.tests) ? raw.tests : [];
  const results = Array.isArray(raw?.results)
    ? raw.results
    : Array.isArray(raw?.recentResults)
    ? raw.recentResults
    : [];

  const categories = Array.isArray(raw?.categories) ? raw.categories : [];
  const modules = Array.isArray(raw?.modules) ? raw.modules : [];

  const examTests = tests.filter((t) => !isVocabularyTest(t));
  const vocabTests = tests.filter((t) => isVocabularyTest(t));

  const totalCategoriesCount =
    raw?.stats?.totalCategoriesCount ??
    raw?.totalCategoriesCount ??
    categories.length;

  const totalTestsCount =
    raw?.stats?.totalTestsCount ??
    raw?.totalTestsCount ??
    raw?.stats?.totalExams ??
    tests.length;

  const totalVocabCount =
    raw?.stats?.totalVocabCount ??
    raw?.totalVocabCount ??
    vocabTests.length;

  const totalQuestionsCount =
    raw?.stats?.totalQuestionsCount ??
    raw?.totalQuestionsCount ??
    tests.reduce((acc, t) => acc + (t.questions?.length || 0), 0);

  const totalUsersCount =
    raw?.stats?.totalUsersCount ??
    raw?.totalUsersCount ??
    raw?.stats?.totalUsers ??
    users.length;

  const totalModulesCount =
    raw?.stats?.totalModulesCount ??
    raw?.totalModulesCount ??
    modules.length;

  const totalSubmissions =
    raw?.stats?.totalSubmissions ??
    raw?.totalSubmissions ??
    raw?.stats?.totalResults ??
    results.length;

  const avgAccuracy =
    raw?.stats?.avgAccuracy ??
    raw?.avgAccuracy ??
    (results.length > 0
      ? Math.round(
          results.reduce((acc, r) => acc + (r.accuracyPct || 0), 0) /
            results.length
        )
      : 0);

  return {
    stats: {
      totalCategoriesCount,
      totalTestsCount,
      totalVocabCount,
      totalQuestionsCount,
      totalUsersCount,
      totalModulesCount,
      totalSubmissions,
      avgAccuracy,
    },
    users,
    tests,
    results,
    categories,
    modules,
    charts: raw?.charts,
  };
}

/**
 * Lấy toàn bộ số liệu thống kê tổng quan hệ thống cho Admin Dashboard
 * Endpoint: GET /api/v1/admin/dashboard
 */
export async function getAdminDashboard(): Promise<NormalizedAdminDashboardData> {
  const data = await api.get<RawAdminDashboardResponse>("/admin/dashboard");
  return normalizeAdminDashboardData(data);
}

export interface QueryAdminUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  q?: string;
  role?: string;
  status?: string;
  isLocked?: boolean;
}

export interface PaginatedAdminUsersResponse {
  data: UserProfile[];
  total: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
}

/**
 * Lấy danh sách toàn bộ người dùng cho Admin Portal (hỗ trợ tìm kiếm, lọc vai trò & phân trang)
 * Endpoint: GET /api/v1/admin/users
 */
export async function getAdminUsers(
  params?: QueryAdminUsersParams
): Promise<UserProfile[]> {
  const queryParams: Record<string, unknown> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.search || params?.q) queryParams.search = params?.search || params?.q;
  if (params?.role && params.role !== "all") queryParams.role = params.role;
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.isLocked !== undefined) queryParams.isLocked = params.isLocked;

  const res = await api.get<UserProfile[] | PaginatedAdminUsersResponse | { users?: UserProfile[] }>(
    "/admin/users",
    Object.keys(queryParams).length > 0 ? { params: queryParams } : undefined
  );

  if (Array.isArray(res)) {
    return res.map(normalizeUserProfile);
  }
  if (res && typeof res === "object") {
    if (Array.isArray((res as PaginatedAdminUsersResponse).data)) {
      return (res as PaginatedAdminUsersResponse).data.map(normalizeUserProfile);
    }
    if (Array.isArray((res as { users?: UserProfile[] }).users)) {
      return (res as { users: UserProfile[] }).users.map(normalizeUserProfile);
    }
  }
  return [];
}

/**
 * Lấy danh sách người dùng phân trang chi tiết cho Admin Portal
 * Endpoint: GET /api/v1/admin/users
 */
export async function getAdminUsersPaginated(
  params?: QueryAdminUsersParams
): Promise<PaginatedAdminUsersResponse> {
  const queryParams: Record<string, unknown> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.search || params?.q) queryParams.search = params?.search || params?.q;
  if (params?.role && params.role !== "all") queryParams.role = params.role;
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.isLocked !== undefined) queryParams.isLocked = params.isLocked;

  const res = await api.get<UserProfile[] | PaginatedAdminUsersResponse | { users?: UserProfile[]; total?: number }>(
    "/admin/users",
    Object.keys(queryParams).length > 0 ? { params: queryParams } : undefined
  );

  if (Array.isArray(res)) {
    const normalized = res.map(normalizeUserProfile);
    return {
      data: normalized,
      total: normalized.length,
      page: params?.page ?? 1,
      limit: params?.limit ?? normalized.length,
      hasNextPage: false,
    };
  }

  if (res && typeof res === "object") {
    const rawList = Array.isArray((res as PaginatedAdminUsersResponse).data)
      ? (res as PaginatedAdminUsersResponse).data
      : Array.isArray((res as { users?: UserProfile[] }).users)
      ? (res as { users: UserProfile[] }).users
      : [];
    const dataList = rawList.map(normalizeUserProfile);

    const total =
      (res as PaginatedAdminUsersResponse).total ??
      (res as { total?: number }).total ??
      dataList.length;

    const page = (res as PaginatedAdminUsersResponse).page ?? params?.page ?? 1;
    const limit = (res as PaginatedAdminUsersResponse).limit ?? params?.limit ?? 20;
    const hasNextPage = Boolean((res as PaginatedAdminUsersResponse).hasNextPage) || page * limit < total;

    return {
      data: dataList,
      total,
      page,
      limit,
      hasNextPage,
    };
  }

  return {
    data: [],
    total: 0,
    page: params?.page ?? 1,
    limit: params?.limit ?? 20,
    hasNextPage: false,
  };
}

/**
 * Phân quyền tài khoản người dùng
 * Endpoint: PATCH /api/v1/admin/users/:userId/role
 */
export async function updateAdminUserRole(
  userId: string,
  role: UserRole
): Promise<boolean> {
  await api.patch(`/admin/users/${encodeURIComponent(userId)}/role`, { role });
  return true;
}

/**
 * Khóa tài khoản người dùng
 * Endpoint: POST /api/v1/admin/users/:userId/lock
 */
export async function lockAdminUser(
  userId: string,
  reason?: string
): Promise<boolean> {
  const cleanReason = (reason || "").trim();
  await api.post(`/admin/users/${encodeURIComponent(userId)}/lock`, {
    reason: cleanReason || "Vi phạm tiêu chuẩn cộng đồng",
  });
  return true;
}

/**
 * Mở khóa tài khoản người dùng
 * Endpoint: POST /api/v1/admin/users/:userId/unlock
 */
export async function unlockAdminUser(userId: string): Promise<boolean> {
  await api.post(`/admin/users/${encodeURIComponent(userId)}/unlock`);
  return true;
}

export interface GetAdminExamResultsParams {
  limit?: number;
  page?: number;
  search?: string;
  testId?: string;
  userId?: string;
  [key: string]: unknown;
}

export interface GetAdminStudyModulesParams {
  limit?: number;
  page?: number;
  search?: string;
  isPublic?: boolean;
  [key: string]: unknown;
}

/**
 * Lấy danh sách lịch sử làm bài thi toàn hệ thống (FE-18)
 * Endpoint: GET /api/v1/admin/exam-results
 */
export async function getAdminExamResults(
  optionsOrLimit: number | GetAdminExamResultsParams = 80
): Promise<ExamResultHistory[]> {
  const params =
    typeof optionsOrLimit === "number"
      ? { limit: optionsOrLimit }
      : optionsOrLimit;

  const res = await api.get<
    | ExamResultHistory[]
    | { results?: ExamResultHistory[]; data?: ExamResultHistory[] }
  >("/admin/exam-results", { params });

  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    if (Array.isArray(res.results)) return res.results;
    if (Array.isArray(res.data)) return res.data;
  }
  return [];
}

/**
 * Lấy danh sách học phần công khai toàn hệ thống (FE-18)
 * Endpoint: GET /api/v1/admin/study-modules
 */
export async function getAdminStudyModules(
  params?: GetAdminStudyModulesParams
): Promise<UserStudyModule[]> {
  const res = await api.get<
    | UserStudyModule[]
    | { modules?: UserStudyModule[]; data?: UserStudyModule[] }
  >("/admin/study-modules", { params });

  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    if (Array.isArray(res.modules)) return res.modules;
    if (Array.isArray(res.data)) return res.data;
  }
  return [];
}

/**
 * Xóa hoặc gỡ học phần vi phạm khỏi hệ thống (FE-18)
 * Endpoint: DELETE /api/v1/admin/study-modules/:id
 */
export async function deleteAdminStudyModule(moduleId: string): Promise<boolean> {
  const trimmed = moduleId ? moduleId.trim() : "";
  if (!trimmed) {
    throw new AppException("Module ID is required to delete", {
      status: 400,
      code: "INVALID_MODULE_ID",
    });
  }
  await api.delete(`/admin/study-modules/${encodeURIComponent(trimmed)}`);
  return true;
}

/**
 * Tạo mới đề thi hoặc bộ từ vựng hệ thống (FE-20)
 * Endpoint: POST /api/v1/tests
 */
export const createAdminTest = createTest;

/**
 * Cập nhật thông tin đề thi hệ thống (FE-20)
 * Endpoint: PUT /api/v1/tests/:id
 */
export const updateAdminTestMetadata = updateTest;

/**
 * Xóa đề thi hệ thống (FE-20)
 * Endpoint: DELETE /api/v1/tests/:id
 */
export const deleteAdminTest = deleteTest;

/**
 * Cập nhật ngân hàng câu hỏi Part 1-7 của đề thi (FE-20)
 * Endpoint: PUT /api/v1/tests/:id/questions
 */
export const updateAdminTestQuestions = updateTestQuestions;

/**
 * Cập nhật nội dung bài đọc hiểu của đề thi (FE-20)
 * Endpoint: PUT /api/v1/tests/:id/reading
 */
export const updateAdminTestReading = updateTestReading;

/**
 * Đồng bộ danh sách đề thi mặc định
 * Endpoint: POST /api/v1/tests/sync-defaults
 */
export async function syncAdminDefaultTests(): Promise<{
  success: number;
  total: number;
}> {
  try {
    const res = await api.post<{ success?: number; count?: number }>(
      "/tests/sync-defaults"
    );
    const count = res?.success ?? res?.count ?? 4;
    return { success: count, total: 4 };
  } catch (err) {
    console.error("Failed to sync default tests via backend:", err);
    return { success: 0, total: 4 };
  }
}

/**
 * Đồng bộ phiên âm IPA hàng loạt cho toàn bộ từ vựng
 * Endpoint: POST /api/v1/tools/ipa/batch
 */
export async function syncAdminVocabularyIpa(): Promise<{
  updatedVocabsCount: number;
  updatedModules: number;
  updatedTests: number;
}> {
  try {
    const res = await api.post<{
      updatedVocabsCount?: number;
      updatedModules?: number;
      updatedTests?: number;
    }>("/tools/ipa/batch", { mode: "all" });
    return {
      updatedVocabsCount: res?.updatedVocabsCount ?? 0,
      updatedModules: res?.updatedModules ?? 0,
      updatedTests: res?.updatedTests ?? 0,
    };
  } catch (err) {
    console.error("Failed to sync vocabulary IPA via backend:", err);
    return { updatedVocabsCount: 0, updatedModules: 0, updatedTests: 0 };
  }
}

export const adminService = {
  getDashboard: getAdminDashboard,
  getUsers: getAdminUsers,
  getUsersPaginated: getAdminUsersPaginated,
  updateUserRole: updateAdminUserRole,
  lockUser: lockAdminUser,
  unlockUser: unlockAdminUser,
  getExamResults: getAdminExamResults,
  getStudyModules: getAdminStudyModules,
  deleteStudyModule: deleteAdminStudyModule,
  createTest: createAdminTest,
  updateTestMetadata: updateAdminTestMetadata,
  deleteTest: deleteAdminTest,
  updateTestQuestions: updateAdminTestQuestions,
  updateTestReading: updateAdminTestReading,
  syncDefaultTests: syncAdminDefaultTests,
  syncVocabularyIpa: syncAdminVocabularyIpa,

  // Category management delegations (FE-19)
  getCategories: categoryService.fetchCategories,
  getCategoryById: categoryService.fetchCategoryById,
  createCategory: categoryService.createCategory,
  updateCategory: categoryService.updateCategory,
  deleteCategory: categoryService.deleteCategory,
  syncDefaultCategories: categoryService.syncDefaultCategories,
};

export default adminService;
