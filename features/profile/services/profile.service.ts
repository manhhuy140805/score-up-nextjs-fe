import { fetchUserLearningStats } from "@/services/user.service";
import { UserLearningStats } from "@/types";

export const profileService = {
  /**
   * Truy vấn thống kê học tập của người dùng từ Backend REST API
   */
  fetchLearningStats: async (userId?: string): Promise<UserLearningStats> => {
    return await fetchUserLearningStats(userId);
  },

  /**
   * Cập nhật thông tin hồ sơ người dùng (nickname, avatar, fullName)
   */
  updateUserProfile: async (
    updateProfileFn: (displayName: string, photoURL?: string, fullName?: string) => Promise<void>,
    payload: { nickname: string; fullPhotoURL: string; fullName: string }
  ): Promise<void> => {
    await updateProfileFn(payload.nickname, payload.fullPhotoURL, payload.fullName);
  }
};
