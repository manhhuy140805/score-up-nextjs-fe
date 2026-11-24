import { api, AppException } from "@/lib/api-client";
import { auth } from "@/lib/local-db";
import {
  UserFolder,
  UserStudyModule,
  ALL_REAL_EXAM_STUDY_MODES,
  ALL_VOCAB_STUDY_MODES,
} from "@/types";

const LOCAL_FOLDERS_KEY_PREFIX = "scoreup_user_folders_";

function getLocalFolderCacheKey(userId?: string): string {
  if (userId) return `${LOCAL_FOLDERS_KEY_PREFIX}${userId}`;
  const currentUid = auth.currentUser?.uid;
  return currentUid ? `${LOCAL_FOLDERS_KEY_PREFIX}${currentUid}` : `${LOCAL_FOLDERS_KEY_PREFIX}anon`;
}

function saveLocalFolders(list: UserFolder[], userId?: string): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    const key = getLocalFolderCacheKey(userId);
    localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache folders in localStorage:", err);
  }
}

function getLocalFolders(userId?: string): UserFolder[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const key = getLocalFolderCacheKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read folders from localStorage:", err);
  }
  return [];
}

export interface CreateFolderPayload {
  name: string;
  description?: string;
  isPublic?: boolean;
  color?: string;
}

export interface UpdateFolderPayload {
  name?: string;
  description?: string;
  isPublic?: boolean;
  color?: string;
}

/**
 * 1. LẤY DANH SÁCH THƯ MỤC HỌC TẬP CỦA NGƯỜI DÙNG (FE-32)
 * Endpoint: GET /api/v1/folders
 */
export async function fetchUserFolders(): Promise<UserFolder[]> {
  try {
    const res = await api.get<any>("/folders");
    const list: UserFolder[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list)) {
      saveLocalFolders(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchUserFolders failed, reading from local cache:", err);
  }

  // Fallback từ LocalStorage
  return getLocalFolders();
}

/**
 * 2. LẤY CHI TIẾT MỘT THƯ MỤC THEO ID (FE-32)
 * Endpoint: GET /api/v1/folders/:id
 */
export async function fetchFolderById(
  folderId: string
): Promise<(UserFolder & { authorName?: string; modulesCount?: number; questionsCount?: number }) | null> {
  if (!folderId || !folderId.trim()) return null;

  const cleanId = folderId.trim();

  try {
    const res = await api.get<any>(`/folders/${encodeURIComponent(cleanId)}`);
    const data: UserFolder = res && res.data ? res.data : res;

    if (data && (data.id || data.name)) {
      return {
        ...data,
        id: data.id || cleanId,
        isPublic: data.isPublic !== false,
        authorName: data.authorName || "Học viên TOEIC",
      };
    }
  } catch (err) {
    console.warn(`Backend fetchFolderById for ${cleanId} failed, checking local cache:`, err);
  }

  // Fallback từ LocalStorage
  const localList = getLocalFolders();
  const found = localList.find((f) => f.id === cleanId);
  if (found) {
    return {
      ...found,
      authorName: found.authorName || "Học viên TOEIC",
    };
  }

  return null;
}

/**
 * 3. TẠO THƯ MỤC MỚI (FE-32)
 * Endpoint: POST /api/v1/folders
 */
export async function createUserFolder(
  payloadOrName: CreateFolderPayload | string,
  description?: string,
  isPublic: boolean = true
): Promise<UserFolder | null> {
  const payload: CreateFolderPayload =
    typeof payloadOrName === "string"
      ? { name: payloadOrName, description, isPublic }
      : payloadOrName;

  if (!payload.name || !payload.name.trim()) return null;

  const currentUser = auth.currentUser;
  const authorName =
    currentUser?.displayName || currentUser?.email?.split("@")[0] || "Học viên TOEIC";

  try {
    const res = await api.post<any>("/folders", {
      name: payload.name.trim(),
      description: payload.description?.trim() || "",
      isPublic: payload.isPublic !== false,
      color: payload.color,
    });

    const created: UserFolder = res && res.data ? res.data : res;
    if (created && created.id) {
      const currentList = getLocalFolders();
      saveLocalFolders([created, ...currentList.filter((f) => f.id !== created.id)]);
      return created;
    }
  } catch (err) {
    console.warn("Backend createUserFolder failed, saving fallback folder locally:", err);
  }

  // Fallback Local Storage
  const fallbackFolder: UserFolder = {
    id: `folder_${Date.now()}`,
    userId: currentUser?.uid || "anon",
    authorName,
    name: payload.name.trim(),
    description: payload.description?.trim() || "",
    isPublic: payload.isPublic !== false,
    color: payload.color,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const currentList = getLocalFolders();
  saveLocalFolders([fallbackFolder, ...currentList]);
  return fallbackFolder;
}

/**
 * 4. CẬP NHẬT THÔNG TIN THƯ MỤC (FE-32)
 * Endpoint: PUT /api/v1/folders/:id
 */
export async function updateUserFolder(
  folderId: string,
  payload: UpdateFolderPayload
): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;

  const cleanId = folderId.trim();

  try {
    const res = await api.put<any>(`/folders/${encodeURIComponent(cleanId)}`, payload);
    const success = res?.success !== false;

    // Cập nhật local storage
    const list = getLocalFolders();
    const updated = list.map((f) => (f.id === cleanId ? { ...f, ...payload, updatedAt: new Date().toISOString() } : f));
    saveLocalFolders(updated);

    return success;
  } catch (err) {
    console.warn(`Backend updateUserFolder failed for ${cleanId}:`, err);
    // Cập nhật offline fallback
    const list = getLocalFolders();
    const updated = list.map((f) => (f.id === cleanId ? { ...f, ...payload, updatedAt: new Date().toISOString() } : f));
    saveLocalFolders(updated);
    return true;
  }
}

/**
 * 5. XÓA THƯ MỤC (FE-32)
 * Endpoint: DELETE /api/v1/folders/:id
 */
export async function deleteUserFolder(folderId: string): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;

  const cleanId = folderId.trim();

  try {
    const res = await api.delete<any>(`/folders/${encodeURIComponent(cleanId)}`);
    const success = res?.success !== false;

    const list = getLocalFolders();
    saveLocalFolders(list.filter((f) => f.id !== cleanId));
    return success;
  } catch (err) {
    console.warn(`Backend deleteUserFolder failed for ${cleanId}:`, err);
    // Xóa offline fallback
    const list = getLocalFolders();
    saveLocalFolders(list.filter((f) => f.id !== cleanId));
    return true;
  }
}

/**
 * 6. BẬT/TẮT CHIA SẺ CÔNG KHAI THƯ MỤC (FE-32)
 * Endpoint: PATCH /api/v1/folders/:id/public
 */
export async function updateFolderPublicStatus(
  folderId: string,
  isPublic: boolean
): Promise<boolean> {
  if (!folderId || !folderId.trim()) return false;

  const cleanId = folderId.trim();

  try {
    const res = await api.patch<any>(`/folders/${encodeURIComponent(cleanId)}/public`, {
      isPublic,
    });
    const success = res?.success !== false;

    const list = getLocalFolders();
    saveLocalFolders(list.map((f) => (f.id === cleanId ? { ...f, isPublic, updatedAt: new Date().toISOString() } : f)));
    return success;
  } catch (err) {
    console.warn(`Backend updateFolderPublicStatus failed for ${cleanId}:`, err);
    const list = getLocalFolders();
    saveLocalFolders(list.map((f) => (f.id === cleanId ? { ...f, isPublic, updatedAt: new Date().toISOString() } : f)));
    return true;
  }
}

/**
 * Cache storage helpers cho học phần trong thư mục
 */
const LOCAL_FOLDER_MODULES_KEY_PREFIX = "scoreup_folder_modules_";

function saveLocalFolderModules(folderId: string, list: UserStudyModule[]): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    const key = `${LOCAL_FOLDER_MODULES_KEY_PREFIX}${folderId}`;
    localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache folder modules in localStorage:", err);
  }
}

function getLocalFolderModules(folderId: string): UserStudyModule[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const key = `${LOCAL_FOLDER_MODULES_KEY_PREFIX}${folderId}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read folder modules from localStorage:", err);
  }
  return [];
}

/**
 * Trả về các học phần mẫu khi bấm vào các thư mục cộng đồng seed
 */
export function getSampleModulesForSeedFolder(folderId: string): UserStudyModule[] {
  const now = new Date().toISOString();
  if (folderId === "community_folder_part5") {
    return [
      {
        id: "sample_mod_p5_1",
        folderId,
        userId: "admin_seed",
        title: "ETS 2024 - Test 1 (Part 5 - Câu hỏi ngữ pháp căn bản)",
        description: "Bộ 30 câu trắc nghiệm ngữ pháp Part 5 chọn lọc từ đề thi ETS mới nhất.",
        moduleType: "real_exam",
        allowedModes: ALL_REAL_EXAM_STUDY_MODES,
        vocabularies: [],
        mcQuestions: Array.from({ length: 30 }, (_, i) => ({
          id: String(i + 1),
          question: `Câu hỏi trắc nghiệm ngữ pháp #${i + 1}`,
          options: ["A. option", "B. optional", "C. optionally", "D. opt"],
          answer: 0,
          explanation: "Giải thích đáp án ngữ pháp mẫu.",
          createdAt: now,
        })),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "sample_mod_p5_2",
        folderId,
        userId: "admin_seed",
        title: "ETS 2024 - Test 2 (Part 5 - Từ loại & Giới từ)",
        description: "Chuyên đề phân biệt danh từ, tính từ và giới từ đi kèm hay bẫy điểm.",
        moduleType: "real_exam",
        allowedModes: ALL_REAL_EXAM_STUDY_MODES,
        vocabularies: [],
        mcQuestions: Array.from({ length: 30 }, (_, i) => ({
          id: String(i + 1),
          question: `Câu hỏi từ loại & giới từ #${i + 1}`,
          options: ["A. significant", "B. significantly", "C. significance", "D. signify"],
          answer: 1,
          explanation: "Vị trí trước tính từ cần một trạng từ bổ nghĩa.",
          createdAt: now,
        })),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "sample_mod_p5_3",
        folderId,
        userId: "admin_seed",
        title: "Chuyên Đề Mệnh Đề Quan Hệ & Rút Gọn",
        description: "30 câu rút gọn mệnh đề quan hệ chủ động (V-ing) và bị động (V-ed/P2).",
        moduleType: "real_exam",
        allowedModes: ALL_REAL_EXAM_STUDY_MODES,
        vocabularies: [],
        mcQuestions: Array.from({ length: 30 }, (_, i) => ({
          id: String(i + 1),
          question: `Rút gọn mệnh đề quan hệ câu #${i + 1}`,
          options: ["A. which", "B. who", "C. whose", "D. whom"],
          answer: 0,
          explanation: "Đại từ quan hệ thay thế cho danh từ chỉ vật.",
          createdAt: now,
        })),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "sample_mod_p5_4",
        folderId,
        userId: "admin_seed",
        title: "Tuyển Chọn Câu Điểm Liệt Part 5",
        description: "Các câu hỏi cấu trúc đặc biệt, đảo ngữ và liên từ dễ gây nhầm lẫn.",
        moduleType: "real_exam",
        allowedModes: ALL_REAL_EXAM_STUDY_MODES,
        vocabularies: [],
        mcQuestions: Array.from({ length: 30 }, (_, i) => ({
          id: String(i + 1),
          question: `Câu phân loại nâng cao #${i + 1}`,
          options: ["A. Although", "B. Despite", "C. Because", "D. Due to"],
          answer: 0,
          explanation: "Phía sau là một mệnh đề hoàn chỉnh (S + V).",
          createdAt: now,
        })),
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  if (folderId === "community_folder_vocab600") {
    return [
      {
        id: "sample_mod_v600_1",
        folderId,
        userId: "community_alex",
        title: "Chủ Đề 1: Hợp Đồng & Đàm Phán (Contracts)",
        description: "30 từ vựng cốt lõi về điều khoản hợp đồng, thỏa thuận và nghĩa vụ pháp lý.",
        moduleType: "vocabulary",
        allowedModes: ALL_VOCAB_STUDY_MODES,
        mcQuestions: [],
        vocabularies: [
          { id: "v1", word: "agreement", pos: "n", meaning: "hợp đồng, thỏa thuận", ipa: "/əˈɡriːmənt/", createdAt: now },
          { id: "v2", word: "assurance", pos: "n", meaning: "sự đảm bảo, cam đoan", ipa: "/əˈʃʊərəns/", createdAt: now },
          { id: "v3", word: "cancellation", pos: "n", meaning: "sự hủy bỏ", ipa: "/ˌkænsəˈleɪʃn/", createdAt: now },
          { id: "v4", word: "determine", pos: "v", meaning: "xác định, quyết định", ipa: "/dɪˈtɜːmɪn/", createdAt: now },
          { id: "v5", word: "engage", pos: "v", meaning: "tham gia, cam kết", ipa: "/ɪnˈɡeɪdʒ/", createdAt: now },
          { id: "v6", word: "establish", pos: "v", meaning: "thành lập, củng cố", ipa: "/ɪˈstæblɪʃ/", createdAt: now },
          { id: "v7", word: "obligate", pos: "v", meaning: "bắt buộc", ipa: "/ˈɒblɪɡeɪt/", createdAt: now },
          { id: "v8", word: "party", pos: "n", meaning: "bên tham gia hợp đồng", ipa: "/ˈpɑːti/", createdAt: now },
          { id: "v9", word: "provision", pos: "n", meaning: "điều khoản", ipa: "/prəˈvɪʒn/", createdAt: now },
          { id: "v10", word: "resolve", pos: "v", meaning: "giải quyết", ipa: "/rɪˈzɒlv/", createdAt: now },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "sample_mod_v600_2",
        folderId,
        userId: "community_alex",
        title: "Chủ Đề 2: Tiếp Thị & Khách Hàng (Marketing)",
        description: "Từ vựng về chiến dịch quảng cáo, nghiên cứu thị trường và thu hút khách hàng.",
        moduleType: "vocabulary",
        allowedModes: ALL_VOCAB_STUDY_MODES,
        mcQuestions: [],
        vocabularies: [
          { id: "v11", word: "attract", pos: "v", meaning: "thu hút", ipa: "/əˈtrækt/", createdAt: now },
          { id: "v12", word: "consume", pos: "v", meaning: "tiêu thụ", ipa: "/kənˈsjuːm/", createdAt: now },
          { id: "v13", word: "convince", pos: "v", meaning: "thuyết phục", ipa: "/kənˈvɪns/", createdAt: now },
          { id: "v14", word: "fad", pos: "n", meaning: "mốt nhất thời", ipa: "/fæd/", createdAt: now },
          { id: "v15", word: "inspire", pos: "v", meaning: "truyền cảm hứng", ipa: "/ɪnˈspaɪər/", createdAt: now },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  return [
    {
      id: `sample_mod_${folderId}_1`,
      folderId,
      userId: "community_seed",
      title: "Học Phần Trọng Tâm 1 - Căn Bản",
      description: "Học phần căn bản được biên soạn đầy đủ câu hỏi và giải thích chi tiết.",
      moduleType: "real_exam",
      allowedModes: ALL_REAL_EXAM_STUDY_MODES,
      vocabularies: [],
      mcQuestions: Array.from({ length: 25 }, (_, i) => ({
        id: String(i + 1),
        question: `Câu hỏi mẫu luyện tập #${i + 1}`,
        options: ["A. lựa chọn 1", "B. lựa chọn 2", "C. lựa chọn 3", "D. lựa chọn 4"],
        answer: 0,
        explanation: "Đáp án mẫu cho học phần trong thư mục cộng đồng.",
        createdAt: now,
      })),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `sample_mod_${folderId}_2`,
      folderId,
      userId: "community_seed",
      title: "Học Phần Trọng Tâm 2 - Nâng Cao",
      description: "Tuyển tập các câu hỏi điểm 800+ thử thách độ chính xác.",
      moduleType: "real_exam",
      allowedModes: ALL_REAL_EXAM_STUDY_MODES,
      vocabularies: [],
      mcQuestions: Array.from({ length: 25 }, (_, i) => ({
        id: String(i + 1),
        question: `Câu hỏi nâng cao #${i + 1}`,
        options: ["A. lựa chọn 1", "B. lựa chọn 2", "C. lựa chọn 3", "D. lựa chọn 4"],
        answer: 1,
        explanation: "Đáp án nâng cao.",
        createdAt: now,
      })),
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * 7. LẤY DANH SÁCH HỌC PHẦN TRONG THƯ MỤC (FE-33)
 * Endpoint: GET /api/v1/folders/:id/study-modules
 */
export async function fetchFolderModules(folderId: string): Promise<UserStudyModule[]> {
  if (!folderId || !folderId.trim()) return [];

  const cleanId = folderId.trim();

  try {
    const res = await api.get<any>(`/folders/${encodeURIComponent(cleanId)}/study-modules`);
    const list: UserStudyModule[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list)) {
      saveLocalFolderModules(cleanId, list);
      return list;
    }
  } catch (err) {
    console.warn(`Backend fetchFolderModules failed for ${cleanId}, checking local cache:`, err);
  }

  // Fallback từ LocalStorage Cache
  const localList = getLocalFolderModules(cleanId);
  if (localList.length > 0) return localList;

  // Fallback từ Community Seed Modules nếu là community_folder_*
  if (cleanId.startsWith("community_folder_")) {
    return getSampleModulesForSeedFolder(cleanId);
  }

  return [];
}

export interface CommunityFolderItem extends UserFolder {
  modulesCount?: number;
  questionsCount?: number;
  authorName?: string;
}

const LOCAL_COMMUNITY_FOLDERS_KEY = "scoreup_community_folders";

function saveLocalCommunityFolders(list: CommunityFolderItem[]): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_COMMUNITY_FOLDERS_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache community folders in localStorage:", err);
  }
}

function getLocalCommunityFolders(): CommunityFolderItem[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_COMMUNITY_FOLDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read community folders from localStorage:", err);
  }
  return [];
}

/**
 * Danh sách 5 thư mục cộng đồng mẫu hạt giống
 */
export function getDefaultCommunitySeedFolders(): CommunityFolderItem[] {
  const now = Date.now();
  return [
    {
      id: "community_folder_part5",
      userId: "admin_seed",
      name: "Chuyên Đề Part 5 Cấp Tốc 2026",
      description: "Tuyển tập các học phần trắc nghiệm ngữ pháp & từ loại trọng điểm hay gặp trong bài thi TOEIC thực tế.",
      modulesCount: 4,
      questionsCount: 120,
      authorName: "ScoreUp Teacher",
      isPublic: true,
      createdAt: new Date(now - 3600000 * 2).toISOString(),
      updatedAt: new Date(now - 3600000 * 2).toISOString(),
    },
    {
      id: "community_folder_vocab600",
      userId: "community_alex",
      name: "Bộ 600 Từ Vựng TOEIC Căn Bản",
      description: "Tổng hợp từ vựng TOEIC chia theo 50 chủ đề thiết yếu kèm ví dụ và phiên âm IPA chuẩn.",
      modulesCount: 6,
      questionsCount: 180,
      authorName: "Alex Nguyễn",
      isPublic: true,
      createdAt: new Date(now - 3600000 * 12).toISOString(),
      updatedAt: new Date(now - 3600000 * 12).toISOString(),
    },
    {
      id: "community_folder_collocations",
      userId: "community_mai",
      name: "Cụm Từ Cố Định & Collocations Hay Gặp",
      description: "Các cụm từ đi liền nhau thường xuyên xuất hiện ở câu hỏi Part 5 & Part 6 trong đề thi thật.",
      modulesCount: 3,
      questionsCount: 90,
      authorName: "Mai Phương",
      isPublic: true,
      createdAt: new Date(now - 3600000 * 24).toISOString(),
      updatedAt: new Date(now - 3600000 * 24).toISOString(),
    },
    {
      id: "community_folder_office_biz",
      userId: "community_nam",
      name: "Giao Tiếp & Tiếng Anh Công Sở",
      description: "Học phần tổng hợp từ vựng chuyên ngành nhân sự, tài chính, hợp đồng và đặt chỗ du lịch.",
      modulesCount: 5,
      questionsCount: 150,
      authorName: "Hoàng Nam",
      isPublic: true,
      createdAt: new Date(now - 3600000 * 48).toISOString(),
      updatedAt: new Date(now - 3600000 * 48).toISOString(),
    },
    {
      id: "community_folder_advanced_grammar",
      userId: "community_huy",
      name: "Ngữ Pháp Nâng Cao 800+ TOEIC",
      description: "Mệnh đề đảo ngữ, câu điều kiện hỗn hợp và thể giả định thường gặp trong bài thi mục tiêu 800+.",
      modulesCount: 3,
      questionsCount: 75,
      authorName: "Minh Huy",
      isPublic: true,
      createdAt: new Date(now - 3600000 * 72).toISOString(),
      updatedAt: new Date(now - 3600000 * 72).toISOString(),
    },
  ];
}

/**
 * 8. LẤY DANH SÁCH THƯ MỤC HỌC TẬP CỘNG ĐỒNG (FE-34)
 * Endpoint: GET /api/v1/community/folders
 */
export async function fetchCommunityFolders(): Promise<CommunityFolderItem[]> {
  try {
    const res = await api.get<any>("/community/folders");
    const list: CommunityFolderItem[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list) && list.length > 0) {
      saveLocalCommunityFolders(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchCommunityFolders failed, checking local cache:", err);
  }

  // Fallback từ LocalStorage Cache
  const localList = getLocalCommunityFolders();
  if (localList.length > 0) return localList;

  // Fallback từ Danh sách Thư mục Hạt giống Mẫu
  return getDefaultCommunitySeedFolders();
}

/**
 * Namespace export
 */
export const folderService = {
  fetchUserFolders,
  fetchFolderById,
  createUserFolder,
  updateUserFolder,
  deleteUserFolder,
  updateFolderPublicStatus,
  fetchFolderModules,
  getSampleModulesForSeedFolder,
  fetchCommunityFolders,
  getDefaultCommunitySeedFolders,
};
