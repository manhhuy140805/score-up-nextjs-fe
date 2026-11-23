// ============================================================
// 🛡️ ADMIN PORTAL & SYSTEM DASHBOARD SERVICE (FE-16)
// ============================================================

import { api } from "@/lib/api-client";
import {
  UserProfile,
  ToeicTest,
  ExamResultHistory,
  CategoryItem,
  UserStudyModule,
  UserRole,
} from "@/types";
import { AdminStats } from "@/features/admin/types";
import { isVocabularyTest } from "@/features/test-library/utils/filterTests";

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

/**
 * Lấy danh sách toàn bộ người dùng cho Admin Portal
 * Endpoint: GET /api/v1/admin/users
 */
export async function getAdminUsers(): Promise<UserProfile[]> {
  const users = await api.get<UserProfile[]>("/admin/users");
  return Array.isArray(users) ? users : [];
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
  await api.post(`/admin/users/${encodeURIComponent(userId)}/lock`, {
    reason: reason || "Vi phạm tiêu chuẩn cộng đồng",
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

/**
 * Lấy danh sách lịch sử làm bài thi toàn hệ thống
 * Endpoint: GET /api/v1/admin/exam-results
 */
export async function getAdminExamResults(
  limit = 80
): Promise<ExamResultHistory[]> {
  const results = await api.get<ExamResultHistory[]>("/admin/exam-results", {
    params: { limit },
  });
  return Array.isArray(results) ? results : [];
}

/**
 * Lấy danh sách học phần công khai toàn hệ thống
 * Endpoint: GET /api/v1/admin/study-modules
 */
export async function getAdminStudyModules(): Promise<UserStudyModule[]> {
  const modules = await api.get<UserStudyModule[]>("/admin/study-modules");
  return Array.isArray(modules) ? modules : [];
}

/**
 * Tạo mới đề thi hoặc bộ từ vựng hệ thống
 * Endpoint: POST /api/v1/tests
 */
export async function createAdminTest(
  payload: Omit<ToeicTest, "id">
): Promise<ToeicTest | null> {
  const res = await api.post<ToeicTest>("/tests", payload);
  return res || null;
}

/**
 * Cập nhật thông tin đề thi hệ thống
 * Endpoint: PUT /api/v1/tests/:id
 */
export async function updateAdminTestMetadata(
  testId: string,
  payload: Partial<ToeicTest>
): Promise<boolean> {
  await api.put(`/tests/${encodeURIComponent(testId)}`, payload);
  return true;
}

/**
 * Xóa đề thi hệ thống
 * Endpoint: DELETE /api/v1/tests/:id
 */
export async function deleteAdminTest(testId: string): Promise<boolean> {
  await api.delete(`/tests/${encodeURIComponent(testId)}`);
  return true;
}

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
  updateUserRole: updateAdminUserRole,
  lockUser: lockAdminUser,
  unlockUser: unlockAdminUser,
  getExamResults: getAdminExamResults,
  getStudyModules: getAdminStudyModules,
  createTest: createAdminTest,
  updateTestMetadata: updateAdminTestMetadata,
  deleteTest: deleteAdminTest,
  syncDefaultTests: syncAdminDefaultTests,
  syncVocabularyIpa: syncAdminVocabularyIpa,
};

export default adminService;
