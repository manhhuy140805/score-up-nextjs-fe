import { UserLearningStats, UserProfile, UserRole } from "@/types";
import { api } from "@/lib/api-client";
import { db, auth } from "@/lib/firebase";
import { collection, doc, getDocs, setDoc } from "firebase/firestore";

// ============================================================
// 👤 QUẢN LÝ THỐNG KÊ VÀ NGƯỜI DÙNG (USER & STATS) - REST API
// ============================================================

export interface RawUserStatsResponse {
  completedExamsCount?: number;
  totalExams?: number;
  totalQuestionsPracticed?: number;
  practicedQuestions?: number;
  totalVocabCount?: number;
  vocabCount?: number;
  totalQuestionsStudied?: number;
  averageAccuracy?: number;
  accuracyAvg?: number;
  totalModulesCount?: number;
  modulesCount?: number;
  totalFoldersCount?: number;
  foldersCount?: number;
  recentResults?: UserLearningStats["recentResults"];
  history?: UserLearningStats["recentResults"];
}

/**
 * Chuẩn hóa payload thống kê học tập với giá trị an toàn
 */
export function normalizeUserLearningStats(
  raw?: Partial<RawUserStatsResponse> | null
): UserLearningStats {
  const completedExamsCount = raw?.completedExamsCount ?? raw?.totalExams ?? 0;
  const totalQuestionsPracticed =
    raw?.totalQuestionsPracticed ?? raw?.practicedQuestions ?? 0;
  const totalVocabCount = raw?.totalVocabCount ?? raw?.vocabCount ?? 0;
  const totalQuestionsStudied =
    raw?.totalQuestionsStudied ?? (totalQuestionsPracticed + totalVocabCount);
  const averageAccuracy = raw?.averageAccuracy ?? raw?.accuracyAvg ?? 0;
  const totalModulesCount = raw?.totalModulesCount ?? raw?.modulesCount ?? 0;
  const totalFoldersCount = raw?.totalFoldersCount ?? raw?.foldersCount ?? 0;
  const recentResults = raw?.recentResults ?? raw?.history ?? [];

  return {
    completedExamsCount,
    totalQuestionsPracticed,
    totalVocabCount,
    totalQuestionsStudied,
    averageAccuracy,
    totalModulesCount,
    totalFoldersCount,
    recentResults: Array.isArray(recentResults) ? recentResults : [],
  };
}

/**
 * Tổng hợp thống kê học tập của người dùng qua Backend REST API
 * GET /api/v1/users/stats hoặc GET /api/v1/users/:id/stats
 */
export async function fetchUserLearningStats(userId?: string): Promise<UserLearningStats> {
  const endpoint = userId ? `/users/${encodeURIComponent(userId)}/stats` : "/users/stats";
  const data = await api.get<Partial<RawUserStatsResponse>>(endpoint);
  return normalizeUserLearningStats(data);
}

export const userService = {
  getLearningStats: fetchUserLearningStats,
  getUserStats: fetchUserLearningStats,
};

// ============================================================
// 👑 QUẢN TRỊ VIÊN (ADMIN OPERATIONS FOR USERS)
// ============================================================

/**
 * Lấy danh sách tất cả người dùng trong hệ thống
 */
export async function fetchAllUsersFromFirestore(): Promise<UserProfile[]> {
  try {
    const usersCol = collection(db, "users");
    const snapshot = await getDocs(usersCol);

    const usersList: UserProfile[] = [];
    snapshot.forEach((d) => {
      usersList.push({ uid: d.id, ...(d.data() as Omit<UserProfile, "uid">) });
    });

    return usersList.sort((a, b) => {
      const timeA = a.lastActive ? new Date(a.lastActive).getTime() : 0;
      const timeB = b.lastActive ? new Date(b.lastActive).getTime() : 0;
      return timeB - timeA;
    });
  } catch (err) {
    console.error("Error fetching all users from Firestore:", err);
    return [];
  }
}

/**
 * Cập nhật vai trò (Role) của người dùng (Admin / Teacher / User)
 */
export async function updateUserRoleInFirestore(uid: string, newRole: UserRole): Promise<boolean> {
  try {
    const userDocRef = doc(db, "users", uid);
    await setDoc(
      userDocRef,
      {
        role: newRole,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error updating user role:", err);
    return false;
  }
}

/**
 * Khóa tài khoản người dùng kèm lý do cụ thể
 */
export async function lockUserAccountInFirestore(
  uid: string,
  reason: string,
  lockedByUid?: string
): Promise<boolean> {
  try {
    const userDocRef = doc(db, "users", uid);
    await setDoc(
      userDocRef,
      {
        isLocked: true,
        lockReason: reason.trim() || "Vi phạm quy chế hệ thống",
        lockedAt: new Date().toISOString(),
        lockedBy: lockedByUid || auth.currentUser?.uid || "admin",
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error locking user account:", err);
    return false;
  }
}

/**
 * Mở khóa tài khoản người dùng
 */
export async function unlockUserAccountInFirestore(uid: string): Promise<boolean> {
  try {
    const userDocRef = doc(db, "users", uid);
    await setDoc(
      userDocRef,
      {
        isLocked: false,
        lockReason: null,
        lockedAt: null,
        lockedBy: null,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error unlocking user account:", err);
    return false;
  }
}

