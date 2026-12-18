import { api, AppException } from "@/lib/api-client";
import { auth } from "@/lib/local-db";
import { getSampleModulesForSeedFolder } from "./folder.service";
import { extractReadingArticlesMap } from "@/features/reading/types";
import {
  UserStudyModule,
  StudyMode,
  ReadingArticle,
  ReadingLevel,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES,
  ModuleMasteryResponseDto,
  ModuleMasteryDataDto,
  UpdateMasteryPayload,
  UpdateMasteryItemDto,
} from "@/types";

const LOCAL_USER_MODULES_KEY_PREFIX = "scoreup_user_modules_";

function getLocalModuleCacheKey(userId?: string): string {
  if (userId) return `${LOCAL_USER_MODULES_KEY_PREFIX}${userId}`;
  const currentUid = auth.currentUser?.uid;
  return currentUid ? `${LOCAL_USER_MODULES_KEY_PREFIX}${currentUid}` : `${LOCAL_USER_MODULES_KEY_PREFIX}anon`;
}

function saveLocalUserModules(list: UserStudyModule[], userId?: string): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    const key = getLocalModuleCacheKey(userId);
    localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache study modules in localStorage:", err);
  }
}

function getLocalUserModules(userId?: string): UserStudyModule[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const key = getLocalModuleCacheKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read study modules from localStorage:", err);
  }
  return [];
}

export interface CreateVocabularyPayload {
  word: string;
  pos: string;
  meaning: string;
  example?: string;
  exampleVi?: string;
  note?: string;
  ipa?: string;
  distractors?: string[];
}

export interface UpdateVocabularyPayload {
  word?: string;
  pos?: string;
  meaning?: string;
  example?: string;
  exampleVi?: string;
  note?: string;
  ipa?: string;
  distractors?: string[];
}

export interface CreateMcQuestionPayload {
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
  part?: number;
  partName?: string;
  groupId?: string;
  passage?: string;
  passageTitle?: string;
  imageUrl?: string;
  audioUrl?: string;
  transcript?: string | null;
}

export interface UpdateMcQuestionPayload {
  question?: string;
  options?: string[];
  answer?: number;
  explanation?: string;
  part?: number;
  partName?: string;
  groupId?: string;
  passage?: string;
  passageTitle?: string;
  imageUrl?: string;
  audioUrl?: string;
  transcript?: string | null;
}

export interface CreateStudyModulePayload {
  title: string;
  description?: string;
  folderId?: string;
  moduleType?: "vocabulary" | "real_exam";
  isPublic?: boolean;
  allowedModes?: StudyMode[];
}

export interface UpdateStudyModulePayload {
  title?: string;
  description?: string;
  folderId?: string;
  moduleType?: "vocabulary" | "real_exam";
  isPublic?: boolean;
  allowedModes?: StudyMode[];
}

export interface CloneTestToStudyModulePayload {
  testId: string;
  targetFolderId?: string;
  customTitle?: string;
}

export interface CloneStudyModulePayload {
  folderId?: string;
  title?: string;
}

export interface CommunityStudyModulesQueryParams {
  search?: string;
  author?: string;
  minVocab?: number;
}

const LOCAL_COMMUNITY_MODULES_KEY = "scoreup_community_study_modules";

function saveLocalCommunityModules(list: UserStudyModule[]): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_COMMUNITY_MODULES_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache community study modules in localStorage:", err);
  }
}

function getLocalCommunityModules(): UserStudyModule[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_COMMUNITY_MODULES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read community study modules from localStorage:", err);
  }
  return [];
}

/**
 * Chuẩn hóa dữ liệu học phần từ Backend DTO (author: { id, displayName }, folderId: null)
 * sang định dạng UserStudyModule của Frontend (userId, authorName, folderId, readingArticles).
 */
export function normalizeStudyModule(raw: any): UserStudyModule {
  if (!raw || typeof raw !== "object") return raw;

  const normalized: any = { ...raw };

  if (raw.id !== undefined || raw._id !== undefined) {
    normalized.id = String(raw.id || raw._id);
  }

  if ("folderId" in raw) {
    normalized.folderId = raw.folderId ? String(raw.folderId) : "";
  }

  const resolvedUserId =
    raw.userId ||
    raw.author?.id ||
    (typeof raw.user === "string" ? raw.user : raw.user?.id || raw.user?._id);
  if (resolvedUserId) {
    normalized.userId = String(resolvedUserId);
  }

  const resolvedAuthorName =
    raw.authorName ||
    raw.author?.displayName ||
    (raw.user?.firstName || raw.user?.lastName
      ? `${raw.user.firstName || ""} ${raw.user.lastName || ""}`.trim()
      : "");
  if (resolvedAuthorName) {
    normalized.authorName = resolvedAuthorName;
  }

  // Role của tác giả để các trang phân biệt học phần hệ thống (admin) vs cộng đồng
  const resolvedAuthorRole =
    raw.authorRole ?? raw.author?.role ?? raw.user?.role?.id ?? raw.user?.role;
  if (resolvedAuthorRole !== undefined && resolvedAuthorRole !== null) {
    normalized.authorRole =
      Number(resolvedAuthorRole) === 1 ? "admin" : String(resolvedAuthorRole);
  }

  if (Array.isArray(raw.mcQuestions)) {
    normalized.mcQuestions = raw.mcQuestions.map((q: any, idx: number) => {
      const partNum =
        typeof q?.part === "number" && q.part >= 1 && q.part <= 7 ? q.part : undefined;
      return {
        ...q,
        id: q?.id !== undefined && q?.id !== null ? String(q.id) : `mc_${idx + 1}`,
        ...(partNum !== undefined ? { part: partNum } : {}),
        ...(q?.partName ? { partName: String(q.partName) } : {}),
        ...(q?.groupId ? { groupId: String(q.groupId) } : {}),
        ...(q?.passage ? { passage: String(q.passage) } : {}),
        ...(q?.passageTitle ? { passageTitle: String(q.passageTitle) } : {}),
        ...(q?.imageUrl ? { imageUrl: String(q.imageUrl) } : {}),
        ...(q?.audioUrl ? { audioUrl: String(q.audioUrl) } : {}),
        ...(q?.transcript !== undefined ? { transcript: q.transcript } : {}),
      };
    });
  }

  const byLevel = extractReadingArticlesMap(raw);
  if (Object.keys(byLevel).length > 0) {
    normalized.readingArticles = byLevel;
    normalized.readingArticle =
      raw.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0];
  }

  return normalized as UserStudyModule;
}

/**
 * 1. NẠP TOÀN BỘ HỌC PHẦN CỦA NGƯỜI DÙNG HIỆN TẠI (FE-35)
 * Endpoint: GET /api/v1/study-modules
 */
export async function fetchUserModules(): Promise<UserStudyModule[]> {
  try {
    const res = await api.get<any>("/study-modules");
    const rawList: any[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(rawList)) {
      const list = rawList.map(normalizeStudyModule);
      saveLocalUserModules(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchUserModules failed, reading from local cache:", err);
  }

  // Fallback từ LocalStorage Cache
  return getLocalUserModules();
}

/**
 * 2. TẠO MỚI HỌC PHẦN (FE-35)
 * Endpoint: POST /api/v1/study-modules
 * Hỗ trợ cả Object Payload lẫn tham số vị trí cũ (folderId, title, allowedModes, description, moduleType, isPublic)
 */
export async function createStudyModule(
  payloadOrFolderId: CreateStudyModulePayload | string,
  title?: string,
  allowedModes?: StudyMode[],
  description?: string,
  moduleType: "vocabulary" | "real_exam" = "vocabulary",
  isPublic: boolean = true
): Promise<UserStudyModule | null> {
  const payload: CreateStudyModulePayload =
    typeof payloadOrFolderId === "object"
      ? payloadOrFolderId
      : {
          folderId: payloadOrFolderId,
          title: title || "",
          allowedModes,
          description,
          moduleType,
          isPublic,
        };

  if (!payload.title || !payload.title.trim()) return null;

  const currentUser = auth.currentUser;
  const authorName =
    currentUser?.displayName || currentUser?.email?.split("@")[0] || "Cá nhân";

  const cleanModuleType = payload.moduleType || "vocabulary";
  const defaultModes =
    cleanModuleType === "real_exam"
      ? ALL_REAL_EXAM_STUDY_MODES
      : ALL_VOCAB_STUDY_MODES;

  const requestBody = {
    title: payload.title.trim(),
    description: payload.description?.trim() || "",
    folderId: payload.folderId,
    moduleType: cleanModuleType,
    isPublic: payload.isPublic !== false,
    allowedModes:
      payload.allowedModes && payload.allowedModes.length > 0
        ? payload.allowedModes
        : defaultModes,
  };

  try {
    const res = await api.post<any>("/study-modules", requestBody);
    const rawCreated = res && res.data ? res.data : res;

    if (rawCreated && (rawCreated.id || rawCreated._id)) {
      const created = normalizeStudyModule(rawCreated);
      const currentList = getLocalUserModules();
      saveLocalUserModules([created, ...currentList.filter((m) => m.id !== created.id)]);
      return created;
    }
  } catch (err) {
    console.warn("Backend createStudyModule failed, creating local fallback module:", err);
  }

  // Local fallback nếu offline
  const fallbackModule: UserStudyModule = {
    id: `local_mod_${Date.now()}`,
    folderId: payload.folderId || "",
    userId: currentUser?.uid || "local_user",
    authorName,
    title: requestBody.title,
    description: requestBody.description,
    moduleType: requestBody.moduleType,
    isPublic: requestBody.isPublic,
    allowedModes: requestBody.allowedModes,
    vocabularies: [],
    mcQuestions: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const currentList = getLocalUserModules();
  saveLocalUserModules([fallbackModule, ...currentList]);
  return fallbackModule;
}

/**
 * 3. CẬP NHẬT THÔNG TIN HỌC PHẦN (FE-35)
 * Endpoint: PUT /api/v1/study-modules/:id
 */
export async function updateStudyModule(
  moduleId: string,
  payload: UpdateStudyModulePayload
): Promise<boolean> {
  if (!moduleId || !moduleId.trim()) return false;

  const cleanId = moduleId.trim();

  try {
    const res = await api.put<any>(`/study-modules/${encodeURIComponent(cleanId)}`, payload);
    const success = res?.success !== false;

    // Đồng bộ LocalStorage Cache
    const list = getLocalUserModules();
    saveLocalUserModules(
      list.map((m) =>
        m.id === cleanId
          ? {
              ...m,
              ...payload,
              updatedAt: new Date().toISOString(),
            }
          : m
      )
    );
    return success;
  } catch (err) {
    console.warn(`Backend updateStudyModule failed for ${cleanId}:`, err);
    // Vẫn cập nhật cache cục bộ để giữ trải nghiệm mượt mà
    const list = getLocalUserModules();
    saveLocalUserModules(
      list.map((m) =>
        m.id === cleanId
          ? {
              ...m,
              ...payload,
              updatedAt: new Date().toISOString(),
            }
          : m
      )
    );
    return true;
  }
}

/**
 * Bí danh tương thích ngược cho updateStudyModule
 */
export const updateStudyModuleMetadata = updateStudyModule;

/**
 * CẬP NHẬT THÔNG TIN HỌC PHẦN (PATCH /api/v1/study-modules/:id)
 */
export async function patchStudyModule(
  moduleId: string,
  payload: UpdateStudyModulePayload
): Promise<boolean> {
  if (!moduleId || !moduleId.trim()) return false;
  const cleanId = moduleId.trim();
  try {
    const res = await api.patch<any>(`/study-modules/${encodeURIComponent(cleanId)}`, payload);
    const success = res?.success !== false;

    // Đồng bộ LocalStorage Cache
    const list = getLocalUserModules();
    saveLocalUserModules(
      list.map((m) =>
        m.id === cleanId
          ? {
              ...m,
              ...payload,
              updatedAt: new Date().toISOString(),
            }
          : m
      )
    );
    return success;
  } catch {
    return updateStudyModule(cleanId, payload);
  }
}

/**
 * 4. XÓA HỌC PHẦN (FE-35)
 * Endpoint: DELETE /api/v1/study-modules/:id
 */
export async function deleteStudyModule(moduleId: string): Promise<boolean> {
  if (!moduleId || !moduleId.trim()) return false;

  const cleanId = moduleId.trim();

  try {
    const res = await api.delete<any>(`/study-modules/${encodeURIComponent(cleanId)}`);
    const success = res?.success !== false;

    const list = getLocalUserModules();
    saveLocalUserModules(list.filter((m) => m.id !== cleanId));
    return success;
  } catch (err) {
    console.warn(`Backend deleteStudyModule failed for ${cleanId}:`, err);
    const list = getLocalUserModules();
    saveLocalUserModules(list.filter((m) => m.id !== cleanId));
    return true;
  }
}

/**
 * 5. BẬT/TẮT CHIA SẺ CÔNG KHAI HỌC PHẦN (FE-35)
 * Endpoint: PATCH /api/v1/study-modules/:id/public
 */
export async function updateModulePublicStatus(
  moduleId: string,
  isPublic: boolean
): Promise<boolean> {
  if (!moduleId || !moduleId.trim()) return false;

  const cleanId = moduleId.trim();

  try {
    const res = await api.patch<any>(`/study-modules/${encodeURIComponent(cleanId)}/public`, {
      isPublic,
    });
    const success = res?.success !== false;

    const list = getLocalUserModules();
    saveLocalUserModules(
      list.map((m) => (m.id === cleanId ? { ...m, isPublic, updatedAt: new Date().toISOString() } : m))
    );
    return success;
  } catch (err) {
    console.warn(`Backend updateModulePublicStatus failed for ${cleanId}:`, err);
    const list = getLocalUserModules();
    saveLocalUserModules(
      list.map((m) => (m.id === cleanId ? { ...m, isPublic, updatedAt: new Date().toISOString() } : m))
    );
    return true;
  }
}

/**
 * 6. SAO CHÉP ĐỀ THI THÀNH HỌC PHẦN CÁ NHÂN (FE-36)
 * Endpoint: POST /api/v1/study-modules/clone-from-test
 */
export async function cloneTestToStudyModule(
  payload: CloneTestToStudyModulePayload
): Promise<UserStudyModule | null> {
  if (!payload || !payload.testId || !payload.testId.trim()) return null;

  try {
    const res = await api.post<any>("/study-modules/clone-from-test", {
      testId: payload.testId.trim(),
      targetFolderId: payload.targetFolderId?.trim() || undefined,
      customTitle: payload.customTitle?.trim() || undefined,
    });

    const rawCreated = res && res.data ? res.data : res;

    if (rawCreated && (rawCreated.id || rawCreated._id)) {
      const created = normalizeStudyModule(rawCreated);
      const currentList = getLocalUserModules();
      saveLocalUserModules([created, ...currentList.filter((m) => m.id !== created.id)]);
      return created;
    }
  } catch (err) {
    console.warn("Backend cloneTestToStudyModule failed:", err);
  }

  return null;
}

/**
 * 8. SAO CHÉP HỌC PHẦN CỘNG ĐỒNG VỀ KHÔNG GIAN CÁ NHÂN (FE-60)
 * Endpoint: POST /api/v1/study-modules/:id/clone
 */
export async function cloneStudyModule(
  moduleId: string,
  payload?: CloneStudyModulePayload
): Promise<UserStudyModule> {
  const cleanId = moduleId?.trim().replace(/^custom_module_test_/, "");
  if (!cleanId) {
    throw new AppException("Module ID không hợp lệ", { status: 400 });
  }

  const currentUser = auth.currentUser;
  const currentUserId = currentUser?.uid;
  const authorName = currentUser?.displayName || currentUser?.email?.split("@")[0] || "Tôi";

  // 1. Thử gọi REST API endpoint: POST /api/v1/study-modules/:id/clone
  try {
    const res = await api.post<any>(`/study-modules/${encodeURIComponent(cleanId)}/clone`, {
      folderId: payload?.folderId?.trim() || undefined,
      title: payload?.title?.trim() || undefined,
    });

    const rawCloned = res && res.data ? res.data : res;

    if (rawCloned && (rawCloned.id || rawCloned._id)) {
      const clonedModule = normalizeStudyModule(rawCloned);
      const currentList = getLocalUserModules(currentUserId);
      saveLocalUserModules(
        [clonedModule, ...currentList.filter((m) => m.id !== clonedModule.id)],
        currentUserId
      );
      return clonedModule;
    }
  } catch (err: any) {
    console.warn(`Backend POST /study-modules/${cleanId}/clone failed, falling back to local clone:`, err);
  }

  // 2. Fallback: Lấy dữ liệu học phần nguồn từ cache hoặc API
  let sourceModule: UserStudyModule | null = null;
  const communityList = getLocalCommunityModules();
  sourceModule = communityList.find((m) => m.id === cleanId) || null;

  if (!sourceModule) {
    const userModules = getLocalUserModules(currentUserId);
    sourceModule = userModules.find((m) => m.id === cleanId) || null;
  }

  if (!sourceModule) {
    try {
      const res = await api.get<any>(`/study-modules/${encodeURIComponent(cleanId)}`);
      sourceModule = (res && res.data ? res.data : res) as UserStudyModule;
    } catch {}
  }

  if (!sourceModule) {
    const seed1 = getSampleModulesForSeedFolder("community_folder_part5");
    const seed2 = getSampleModulesForSeedFolder("community_folder_vocab600");
    sourceModule = [...seed1, ...seed2].find((m) => m.id === cleanId) || null;
  }

  const defaultTitle = sourceModule
    ? `${sourceModule.title} (Bản sao)`
    : `Bản sao học phần ${cleanId}`;
  const targetTitle = payload?.title?.trim() || defaultTitle;

  const newModulePayload: CreateStudyModulePayload = {
    title: targetTitle,
    description: sourceModule?.description || "Học phần được sao chép từ cộng đồng",
    folderId: payload?.folderId || "",
    moduleType: sourceModule?.moduleType || "vocabulary",
    isPublic: false,
    allowedModes: sourceModule?.allowedModes,
  };

  const createdModule = await createStudyModule(newModulePayload);

  const clonedVocabs = (sourceModule?.vocabularies || []).map((v, i) => ({
    ...v,
    id: `cloned_vocab_${Date.now()}_${i}`,
  }));

  const clonedMcQuestions = (sourceModule?.mcQuestions || []).map((q, i) => ({
    ...q,
    id: `cloned_mc_${Date.now()}_${i}`,
  }));

  const fallbackId = `local_mod_${Date.now()}`;
  const baseModule: UserStudyModule = createdModule || {
    id: fallbackId,
    folderId: payload?.folderId || "",
    userId: currentUserId || "local_user",
    authorName,
    title: targetTitle,
    description: sourceModule?.description || "Học phần được sao chép từ cộng đồng",
    moduleType: sourceModule?.moduleType || "vocabulary",
    isPublic: false,
    allowedModes:
      sourceModule?.allowedModes ||
      (sourceModule?.moduleType === "real_exam"
        ? ALL_REAL_EXAM_STUDY_MODES
        : ALL_VOCAB_STUDY_MODES),
    vocabularies: [],
    mcQuestions: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const fullClonedModule: UserStudyModule = {
    ...baseModule,
    id: baseModule.id || fallbackId,
    authorName,
    userId: currentUserId || "current_user",
    vocabularies: clonedVocabs,
    mcQuestions: clonedMcQuestions,
    readingArticles: sourceModule?.readingArticles,
    readingArticle: sourceModule?.readingArticle,
    updatedAt: new Date().toISOString(),
  };

  const currentList = getLocalUserModules(currentUserId);
  saveLocalUserModules(
    [fullClonedModule, ...currentList.filter((m) => m.id !== fullClonedModule.id)],
    currentUserId
  );

  return fullClonedModule;
}

/**
 * 7. NẠP DANH SÁCH HỌC PHẦN CỘNG ĐỒNG (FE-37)
 * Endpoint: GET /api/v1/community/study-modules
 */
export async function fetchCommunityModules(
  params?: CommunityStudyModulesQueryParams
): Promise<UserStudyModule[]> {
  try {
    const queryParams: Record<string, any> = {};
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.author?.trim()) queryParams.author = params.author.trim();
    if (params?.minVocab !== undefined && params.minVocab > 0) queryParams.minVocab = params.minVocab;

    const res = await api.get<any>("/community/study-modules", {
      params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
    });

    const rawList: any[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(rawList) && rawList.length > 0) {
      const list = rawList.map(normalizeStudyModule);
      saveLocalCommunityModules(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchCommunityModules failed, falling back to cache/seed:", err);
  }

  // Fallback 1: LocalStorage Cache
  const cached = getLocalCommunityModules();
  if (cached.length > 0) return cached;

  // Fallback 2: Default seed modules
  const seed1 = getSampleModulesForSeedFolder("community_folder_part5").map((m) => ({
    ...m,
    authorName: "ScoreUp Teacher",
    isPublic: true,
  }));
  const seed2 = getSampleModulesForSeedFolder("community_folder_vocab600").map((m) => ({
    ...m,
    authorName: "Alex Nguyễn",
    isPublic: true,
  }));
  return [...seed1, ...seed2];
}

/**
 * LẤY CHI TIẾT HỌC PHẦN THEO ID (Hỗ trợ cả cá nhân, cộng đồng & khách vãng lai)
 * Endpoint: GET /api/v1/study-modules/:id
 */
export async function fetchStudyModuleById(
  moduleId: string
): Promise<UserStudyModule | null> {
  const cleanId = moduleId?.trim().replace(/^custom_module_test_/, "");
  if (!cleanId) return null;

  try {
    const res = await api.get<any>(`/study-modules/${encodeURIComponent(cleanId)}`);
    const raw = res && res.data ? res.data : res;
    if (raw && (raw.id || raw._id)) {
      return normalizeStudyModule(raw);
    }
  } catch (err: any) {
    if (err?.status !== 404 && err?.response?.status !== 404) {
      console.warn(`Backend fetchStudyModuleById failed for ${cleanId}:`, err);
    }
  }

  // Fallback 1: Local user modules cache
  const localUser = getLocalUserModules().find((m) => m.id === cleanId);
  if (localUser) return normalizeStudyModule(localUser);

  // Fallback 2: Local community modules cache
  const localCommunity = getLocalCommunityModules().find((m) => m.id === cleanId);
  if (localCommunity) return normalizeStudyModule(localCommunity);

  // Fallback 3: Default community seed modules
  const seedModules = [
    ...getSampleModulesForSeedFolder("community_folder_part5"),
    ...getSampleModulesForSeedFolder("community_folder_vocab600"),
  ];
  const foundSeed = seedModules.find((m) => m.id === cleanId);
  if (foundSeed) return normalizeStudyModule(foundSeed);

  return null;
}

/**
 * LƯU BÀI ĐỌC HIỂU (READING ARTICLE) CHO HỌC PHẦN QUA REST API
 * PUT /api/v1/study-modules/:id/reading-articles
 */
export async function saveStudyModuleReadingArticleApi(
  moduleId: string,
  article: ReadingArticle,
  level: ReadingLevel = "A1-B2"
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  if (!cleanId) return false;

  const updatedAt = new Date().toISOString();
  const articleWithLevel: ReadingArticle = {
    ...article,
    level,
    updatedAt,
  };

  try {
    const cleanSummary = articleWithLevel.summary?.trim();
    const payload = {
      level,
      article: {
        title: (articleWithLevel.title || "").trim(),
        content: (articleWithLevel.content || "").trim(),
        targetWords: Array.isArray(articleWithLevel.targetWords)
          ? articleWithLevel.targetWords
          : [],
        ...(cleanSummary ? { summary: cleanSummary } : {}),
        ...(articleWithLevel.generatedBy ? { generatedBy: articleWithLevel.generatedBy } : {}),
      },
    };
    await api.put(`/study-modules/${encodeURIComponent(cleanId)}/reading-articles`, payload);
    return true;
  } catch (err) {
    console.warn("Backend saveStudyModuleReadingArticleApi failed:", err);
    return false;
  }
}

/**
 * THÊM THẺ TỪ VỰNG MỚI VÀO HỌC PHẦN QUA REST API
 * POST /api/v1/study-modules/:id/vocabularies
 */
export async function addVocabularyToModuleApi(
  moduleId: string,
  vocab: CreateVocabularyPayload
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanWord = vocab?.word?.trim();
  if (!cleanId || !cleanWord) return false;

  const payload: CreateVocabularyPayload = {
    word: cleanWord,
    pos: vocab.pos?.trim() || "n.",
    meaning: vocab.meaning?.trim() || "",
    example: vocab.example?.trim() || "",
    exampleVi: vocab.exampleVi?.trim() || "",
    note: vocab.note?.trim() || "",
    ipa: vocab.ipa?.trim() || "",
    distractors: Array.isArray(vocab.distractors) && vocab.distractors.length > 0 ? vocab.distractors : [],
  };

  try {
    await api.post(`/study-modules/${encodeURIComponent(cleanId)}/vocabularies`, payload);
    return true;
  } catch (err) {
    console.warn("Backend addVocabularyToModuleApi failed:", err);
    return false;
  }
}

/**
 * CẬP NHẬT THẺ TỪ VỰNG TRONG HỌC PHẦN QUA REST API
 * PUT /api/v1/study-modules/:id/vocabularies/:vocabId
 */
export async function updateVocabularyInModuleApi(
  moduleId: string,
  vocabId: string,
  updatedData: UpdateVocabularyPayload
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanVocabId = vocabId?.trim();
  if (!cleanId || !cleanVocabId) return false;

  const payload: UpdateVocabularyPayload = {};
  if (updatedData.word !== undefined) payload.word = updatedData.word.trim();
  if (updatedData.pos !== undefined) payload.pos = updatedData.pos.trim();
  if (updatedData.meaning !== undefined) payload.meaning = updatedData.meaning.trim();
  if (updatedData.example !== undefined) payload.example = updatedData.example.trim();
  if (updatedData.exampleVi !== undefined) payload.exampleVi = updatedData.exampleVi.trim();
  if (updatedData.note !== undefined) payload.note = updatedData.note.trim();
  if (updatedData.ipa !== undefined) payload.ipa = updatedData.ipa.trim();
  if (updatedData.distractors !== undefined) payload.distractors = updatedData.distractors;

  try {
    await api.put(
      `/study-modules/${encodeURIComponent(cleanId)}/vocabularies/${encodeURIComponent(cleanVocabId)}`,
      payload
    );
    return true;
  } catch (err) {
    console.warn("Backend updateVocabularyInModuleApi failed:", err);
    return false;
  }
}

/**
 * CẬP NHẬT THẺ TỪ VỰNG TRONG HỌC PHẦN QUA REST API (PATCH /api/v1/study-modules/:id/vocabularies/:vocabId)
 */
export async function patchVocabularyInModuleApi(
  moduleId: string,
  vocabId: string,
  updatedData: UpdateVocabularyPayload
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanVocabId = vocabId?.trim();
  if (!cleanId || !cleanVocabId) return false;

  try {
    await api.patch(
      `/study-modules/${encodeURIComponent(cleanId)}/vocabularies/${encodeURIComponent(cleanVocabId)}`,
      updatedData
    );
    return true;
  } catch {
    return updateVocabularyInModuleApi(cleanId, cleanVocabId, updatedData);
  }
}

/**
 * XÓA THẺ TỪ VỰNG KHỎI HỌC PHẦN QUA REST API
 * DELETE /api/v1/study-modules/:id/vocabularies/:vocabId
 */
export async function deleteVocabularyFromModuleApi(
  moduleId: string,
  vocabId: string
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanVocabId = vocabId?.trim();
  if (!cleanId || !cleanVocabId) return false;

  try {
    await api.delete(
      `/study-modules/${encodeURIComponent(cleanId)}/vocabularies/${encodeURIComponent(cleanVocabId)}`
    );
    return true;
  } catch (err) {
    console.warn("Backend deleteVocabularyFromModuleApi failed:", err);
    return false;
  }
}

/**
 * THÊM HÀNG LOẠT THẺ TỪ VỰNG VÀO HỌC PHẦN QUA REST API
 * POST /api/v1/study-modules/:id/vocabularies/batch
 */
export async function addBatchVocabulariesToModuleApi(
  moduleId: string,
  vocabularies: CreateVocabularyPayload[]
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  if (!cleanId || !Array.isArray(vocabularies) || vocabularies.length === 0) return false;

  const cleanList = vocabularies
    .map((v) => ({
      word: v.word?.trim() || "",
      pos: v.pos?.trim() || "n.",
      meaning: v.meaning?.trim() || "",
      example: v.example?.trim() || "",
      exampleVi: v.exampleVi?.trim() || "",
      note: v.note?.trim() || "",
      ipa: v.ipa?.trim() || "",
      distractors: Array.isArray(v.distractors) && v.distractors.length > 0 ? v.distractors : [],
    }))
    .filter((v) => v.word.length > 0);

  if (cleanList.length === 0) return false;

  try {
    await api.post(`/study-modules/${encodeURIComponent(cleanId)}/vocabularies/batch`, {
      vocabularies: cleanList,
    });
    return true;
  } catch (err) {
    console.warn("Backend addBatchVocabulariesToModuleApi failed:", err);
    return false;
  }
}

/**
 * THÊM 1 CÂU HỎI TRẮC NGHIỆM ĐƠN LẺ VÀO HỌC PHẦN QUA REST API
 * POST /api/v1/study-modules/:id/questions
 */
export async function addMcQuestionToModuleApi(
  moduleId: string,
  payload: CreateMcQuestionPayload
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanQuestion = payload?.question?.trim();
  if (!cleanId || !cleanQuestion) return false;

  const body: CreateMcQuestionPayload = {
    question: cleanQuestion,
    options: Array.isArray(payload.options) ? payload.options : [],
    answer: typeof payload.answer === "number" ? payload.answer : 0,
    explanation: payload.explanation?.trim() || "",
  };
  if (typeof payload.part === "number" && payload.part >= 1 && payload.part <= 7) {
    body.part = payload.part;
    body.partName = payload.partName?.trim() || `Part ${payload.part}`;
  } else if (payload.partName?.trim()) {
    body.partName = payload.partName.trim();
  }
  if (payload.groupId?.trim()) body.groupId = payload.groupId.trim();
  if (payload.passage?.trim()) body.passage = payload.passage.trim();
  if (payload.passageTitle?.trim()) body.passageTitle = payload.passageTitle.trim();
  if (payload.imageUrl?.trim()) body.imageUrl = payload.imageUrl.trim();
  if (payload.audioUrl?.trim()) body.audioUrl = payload.audioUrl.trim();
  if (payload.transcript !== undefined) body.transcript = payload.transcript;

  try {
    await api.post(`/study-modules/${encodeURIComponent(cleanId)}/questions`, body);
    return true;
  } catch (err) {
    console.warn("Backend addMcQuestionToModuleApi failed:", err);
    return false;
  }
}

/**
 * CẬP NHẬT CÂU HỎI TRẮC NGHIỆM TRONG HỌC PHẦN QUA REST API
 * PUT /api/v1/study-modules/:id/questions/:mcId
 */
export async function updateMcQuestionInModuleApi(
  moduleId: string,
  mcId: string,
  payload: UpdateMcQuestionPayload
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanMcId = mcId?.trim();
  if (!cleanId || !cleanMcId) return false;

  const body: UpdateMcQuestionPayload = {};
  if (payload.question !== undefined) body.question = payload.question.trim();
  if (payload.options !== undefined) body.options = payload.options;
  if (payload.answer !== undefined) body.answer = payload.answer;
  if (payload.explanation !== undefined) body.explanation = payload.explanation.trim();
  if (typeof payload.part === "number" && payload.part >= 1 && payload.part <= 7) {
    body.part = payload.part;
    if (payload.partName === undefined) {
      body.partName = `Part ${payload.part}`;
    }
  }
  if (payload.partName !== undefined) body.partName = payload.partName.trim();
  if (payload.groupId !== undefined) body.groupId = payload.groupId;
  if (payload.passage !== undefined) body.passage = payload.passage;
  if (payload.passageTitle !== undefined) body.passageTitle = payload.passageTitle;
  if (payload.imageUrl !== undefined) body.imageUrl = payload.imageUrl;
  if (payload.audioUrl !== undefined) body.audioUrl = payload.audioUrl;
  if (payload.transcript !== undefined) body.transcript = payload.transcript;

  try {
    await api.put(
      `/study-modules/${encodeURIComponent(cleanId)}/questions/${encodeURIComponent(cleanMcId)}`,
      body
    );
    return true;
  } catch (err) {
    console.warn("Backend updateMcQuestionInModuleApi failed:", err);
    return false;
  }
}

/**
 * XÓA CÂU HỎI TRẮC NGHIỆM KHỎI HỌC PHẦN QUA REST API
 * DELETE /api/v1/study-modules/:id/questions/:mcId
 */
export async function deleteMcQuestionFromModuleApi(
  moduleId: string,
  mcId: string
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  const cleanMcId = mcId?.trim();
  if (!cleanId || !cleanMcId) return false;

  try {
    await api.delete(
      `/study-modules/${encodeURIComponent(cleanId)}/questions/${encodeURIComponent(cleanMcId)}`
    );
    return true;
  } catch (err) {
    console.warn("Backend deleteMcQuestionFromModuleApi failed:", err);
    return false;
  }
}

/**
 * THÊM HÀNG LOẠT CÂU HỎI TRẮC NGHIỆM VÀO HỌC PHẦN QUA REST API (FE-44)
 * POST /api/v1/study-modules/:id/questions/batch
 */
export async function addBatchQuestionsToModuleApi(
  moduleId: string,
  questions: CreateMcQuestionPayload[]
): Promise<boolean> {
  const cleanId = moduleId?.trim();
  if (!cleanId || !Array.isArray(questions) || questions.length === 0) return false;

  const cleanList = questions
    .map((q) => {
      const question = q.question?.trim() || "";
      const options = Array.isArray(q.options)
        ? q.options.map((opt) => String(opt ?? "").trim())
        : [];
      const answer =
        typeof q.answer === "number" && q.answer >= 0 && q.answer < options.length
          ? q.answer
          : 0;
      const explanation = q.explanation?.trim() || "";
      const item: CreateMcQuestionPayload = { question, options, answer, explanation };
      if (typeof q.part === "number" && q.part >= 1 && q.part <= 7) {
        item.part = q.part;
        item.partName = q.partName?.trim() || `Part ${q.part}`;
      } else if (q.partName?.trim()) {
        item.partName = q.partName.trim();
      }
      if (q.groupId?.trim()) item.groupId = q.groupId.trim();
      if (q.passage?.trim()) item.passage = q.passage.trim();
      if (q.passageTitle?.trim()) item.passageTitle = q.passageTitle.trim();
      if (q.imageUrl?.trim()) item.imageUrl = q.imageUrl.trim();
      if (q.audioUrl?.trim()) item.audioUrl = q.audioUrl.trim();
      if (q.transcript !== undefined) item.transcript = q.transcript;
      return item;
    })
    .filter((q) => q.question.length > 0 && q.options.length >= 2);

  if (cleanList.length === 0) return false;

  try {
    await api.post(`/study-modules/${encodeURIComponent(cleanId)}/questions/batch`, {
      questions: cleanList,
    });
    return true;
  } catch (err) {
    console.warn("Backend addBatchQuestionsToModuleApi failed:", err);
    return false;
  }
}

/**
 * Lấy tiến độ làm chủ từ vựng của học phần (GET /api/v1/study-modules/:id/mastery)
 */
export async function getModuleMastery(
  moduleId: string
): Promise<ModuleMasteryResponseDto | null> {
  const cleanId = moduleId.replace(/^custom_module_test_/, "").trim();
  if (!cleanId) return null;

  try {
    const res = await api.get<ModuleMasteryResponseDto>(
      `/study-modules/${encodeURIComponent(cleanId)}/mastery`
    );
    return res;
  } catch (err: any) {
    if (err?.status !== 404 && err?.response?.status !== 404) {
      console.warn(`Failed to get module mastery for ${cleanId}:`, err);
    }
    return null;
  }
}

/**
 * Bí danh cho getModuleMastery
 */
export const fetchModuleMastery = getModuleMastery;

/**
 * Cập nhật tiến độ làm chủ từ vựng của học phần (PUT /api/v1/study-modules/:id/mastery)
 */
export async function updateModuleMastery(
  moduleId: string,
  payload: UpdateMasteryPayload | UpdateMasteryItemDto[]
): Promise<ModuleMasteryResponseDto | null> {
  const cleanId = moduleId.replace(/^custom_module_test_/, "").trim();
  if (!cleanId) return null;

  const body: UpdateMasteryPayload = Array.isArray(payload)
    ? { items: payload }
    : payload;

  try {
    const res = await api.put<ModuleMasteryResponseDto>(
      `/study-modules/${encodeURIComponent(cleanId)}/mastery`,
      body
    );
    return res;
  } catch (err) {
    console.warn(`Failed to update module mastery for ${cleanId}:`, err);
    return null;
  }
}

/**
 * Bí danh cho updateModuleMastery
 */
export const updateMastery = updateModuleMastery;

import { autoGenerateReadingArticleForModuleApi } from "./ai.service";

/**
 * Namespace export
 */
export const studyModuleService = {
  fetchUserModules,
  fetchStudyModuleById,
  createStudyModule,
  updateStudyModule,
  updateStudyModuleMetadata,
  patchStudyModule,
  deleteStudyModule,
  updateModulePublicStatus,
  cloneTestToStudyModule,
  cloneStudyModule,
  fetchCommunityModules,
  saveStudyModuleReadingArticleApi,
  autoGenerateReadingArticleForModuleApi,
  addVocabularyToModuleApi,
  updateVocabularyInModuleApi,
  patchVocabularyInModuleApi,
  deleteVocabularyFromModuleApi,
  addBatchVocabulariesToModuleApi,
  addMcQuestionToModuleApi,
  updateMcQuestionInModuleApi,
  deleteMcQuestionFromModuleApi,
  addBatchQuestionsToModuleApi,
  getModuleMastery,
  fetchModuleMastery,
  updateModuleMastery,
  updateMastery,
};

export { autoGenerateReadingArticleForModuleApi };

export type {
  ModuleMasteryResponseDto,
  ModuleMasteryDataDto,
  UpdateMasteryPayload,
  UpdateMasteryItemDto,
};
