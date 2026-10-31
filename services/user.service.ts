import { UserLearningStats, UserProfile, UserRole } from "@/types";
import { db, auth } from "@/lib/firebase";
import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { fetchUserExamResults } from "./exam.service";
import { fetchUserFolders, fetchModulesByFolder } from "./module.service";

// ============================================================
// 👤 QUẢN LÝ THỐNG KÊ VÀ NGƯỜI DÙNG (USER & STATS)
// ============================================================

/**
 * Tổng hợp thống kê học tập của người dùng (số đề đã làm, câu hỏi đã học, độ chính xác)
 */
export async function fetchUserLearningStats(userId?: string): Promise<UserLearningStats> {
  const currentUid = userId || auth.currentUser?.uid;
  if (!currentUid) {
    return {
      completedExamsCount: 0,
      totalQuestionsPracticed: 0,
      totalVocabCount: 0,
      totalQuestionsStudied: 0,
      averageAccuracy: 0,
      totalModulesCount: 0,
      totalFoldersCount: 0,
      recentResults: []
    };
  }

  // 1. Lấy kết quả bài thi đã làm
  const results = await fetchUserExamResults(currentUid);
  const completedExamsCount = results.length;

  let totalQuestionsPracticed = 0;
  let totalAccuracySum = 0;

  for (const r of results) {
    const answeredCount = r.userAnswers ? Object.keys(r.userAnswers).length : 0;
    const qCount = r.totalQuestions || answeredCount;
    totalQuestionsPracticed += qCount;
    totalAccuracySum += (typeof r.accuracyPct === "number" ? r.accuracyPct : 0);
  }

  const averageAccuracy = completedExamsCount > 0 ? Math.round(totalAccuracySum / completedExamsCount) : 0;

  // 2. Lấy thông tin thư mục và học phần của người dùng
  let totalFoldersCount = 0;
  let totalModulesCount = 0;
  let totalVocabCount = 0;

  try {
    const folders = await fetchUserFolders();
    totalFoldersCount = folders.length;

    for (const f of folders) {
      const mods = await fetchModulesByFolder(f.id);
      totalModulesCount += mods.length;
      for (const m of mods) {
        totalVocabCount += (m.vocabularies?.length || 0) + (m.mcQuestions?.length || 0);
      }
    }
  } catch (err) {
    console.warn("Could not calculate user modules count:", err);
  }

  const totalQuestionsStudied = totalQuestionsPracticed + totalVocabCount;

  return {
    completedExamsCount,
    totalQuestionsPracticed,
    totalVocabCount,
    totalQuestionsStudied,
    averageAccuracy,
    totalModulesCount,
    totalFoldersCount,
    recentResults: results.slice(0, 10)
  };
}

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

