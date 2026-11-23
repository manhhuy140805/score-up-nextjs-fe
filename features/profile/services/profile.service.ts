import {
  fetchUserLearningStats,
  fetchUserProfile,
  updateUserProfile as updateProfileApi,
  patchUserProfile as patchProfileApi,
  searchUsers as searchUsersApi,
  fetchPublicProfile as fetchPublicProfileApi,
} from "@/services/user.service";
import { UserLearningStats, UserProfile } from "@/types";

export interface UpdateProfileServicePayload {
  nickname: string;
  fullPhotoURL: string;
  fullName: string;
  bio?: string;
  userId?: string;
}

export const profileService = {
  /**
   * Truy vấn thống kê học tập của người dùng từ Backend REST API
   * GET /api/v1/users/stats
   */
  fetchLearningStats: async (userId?: string): Promise<UserLearningStats> => {
    return await fetchUserLearningStats(userId);
  },

  /**
   * Truy vấn chi tiết hồ sơ người dùng từ Backend REST API
   * GET /api/v1/users/profile
   */
  fetchProfile: async (userId?: string): Promise<UserProfile> => {
    return await fetchUserProfile(userId);
  },

  /**
   * Cập nhật thông tin hồ sơ người dùng qua Backend REST API
   * PUT /api/v1/users/profile và PATCH /api/v1/users/:id
   */
  updateUserProfile: async (
    updateProfileFn: (
      displayName: string,
      photoURL?: string,
      fullName?: string,
      bio?: string
    ) => Promise<void> | void,
    payload: UpdateProfileServicePayload
  ): Promise<UserProfile | void> => {
    // 1. Gửi request PUT /api/v1/users/profile
    const updated = await updateProfileApi({
      nickname: payload.nickname,
      displayName: payload.nickname,
      fullName: payload.fullName,
      photoURL: payload.fullPhotoURL,
      avatarUrl: payload.fullPhotoURL,
      bio: payload.bio,
    });

    // 2. Gửi request PATCH /api/v1/users/:id nếu có userId
    if (payload.userId) {
      try {
        await patchProfileApi(payload.userId, {
          nickname: payload.nickname,
          fullName: payload.fullName,
          photoURL: payload.fullPhotoURL,
          bio: payload.bio,
        });
      } catch (err) {
        console.warn("Could not patch user by ID:", err);
      }
    }

    // 3. Cập nhật state context trong ứng dụng
    await updateProfileFn(
      payload.nickname,
      payload.fullPhotoURL,
      payload.fullName,
      payload.bio
    );

    return updated;
  },

  /**
   * Tìm kiếm người dùng trong hệ thống
   * GET /api/v1/users/search?q=...
   */
  searchUsers: async (query: string): Promise<UserProfile[]> => {
    return await searchUsersApi(query);
  },

  /**
   * Xem hồ sơ công khai của người dùng khác
   * GET /api/v1/users/:id/profile
   */
  fetchPublicProfile: async (userId: string): Promise<UserProfile> => {
    return await fetchPublicProfileApi(userId);
  },
};
