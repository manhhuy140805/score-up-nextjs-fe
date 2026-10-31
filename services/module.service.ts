import {
  UserFolder,
  UserStudyModule,
  VocabularyItem,
  McQuestionItem,
  Question,
  ToeicTest,
  StudyMode,
  ReadingArticle,
  ReadingLevel,
  ALL_VOCAB_STUDY_MODES,
  ALL_REAL_EXAM_STUDY_MODES
} from "@/types";
import { db, auth } from "@/lib/firebase";
import { fetchWordIPA } from "@/lib/ipa";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where
} from "firebase/firestore";
import { removeUndefinedFields } from "./cache.service";
import { extractReadingArticlesMap } from "@/features/reading/types";

// ============================================================
// 📁 CẤU TRÚC: THƯ MỤC -> HỌC PHẦN -> TỪ VỰNG / ĐỀ THI TRẮC NGHIỆM
// ============================================================

export async function fetchUserFolders(): Promise<UserFolder[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  try {
    const foldersCol = collection(db, "user_folders");
    const q = query(foldersCol, where("userId", "==", currentUser.uid));
    const snapshot = await getDocs(q);

    const folders: UserFolder[] = [];
    snapshot.forEach((d) => {
      folders.push({ ...(d.data() as UserFolder), id: d.id });
    });

    return folders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.error("Error fetching user folders:", err);
    return [];
  }
}

export async function createUserFolder(
  name: string,
  description?: string,
  isPublic: boolean = true
): Promise<UserFolder | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  try {
    const folderId = `folder_${Date.now()}`;
    const authorName = currentUser.displayName || currentUser.email?.split("@")[0] || "Học viên TOEIC";
    const newFolder: UserFolder = {
      id: folderId,
      userId: currentUser.uid,
      authorName,
      name: name.trim(),
      description: description?.trim() || "",
      isPublic,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const folderDocRef = doc(db, "user_folders", folderId);
    await setDoc(folderDocRef, removeUndefinedFields(newFolder));
    return newFolder;
  } catch (err) {
    console.error("Error creating user folder:", err);
    return null;
  }
}

export async function updateFolderPublicStatus(
  folderId: string,
  isPublic: boolean
): Promise<boolean> {
  try {
    const folderDocRef = doc(db, "user_folders", folderId);
    await setDoc(
      folderDocRef,
      removeUndefinedFields({
        isPublic,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error updating folder public status:", err);
    return false;
  }
}

export async function updateUserFolder(
  folderId: string,
  data: Partial<UserFolder>
): Promise<boolean> {
  try {
    const folderDocRef = doc(db, "user_folders", folderId);
    await setDoc(
      folderDocRef,
      removeUndefinedFields({
        ...data,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error updating user folder:", err);
    return false;
  }
}

export async function deleteUserFolder(folderId: string): Promise<boolean> {
  try {
    const folderDocRef = doc(db, "user_folders", folderId);
    await deleteDoc(folderDocRef);

    const modulesCol = collection(db, "user_modules");
    const q = query(modulesCol, where("folderId", "==", folderId));
    const snap = await getDocs(q);

    for (const d of snap.docs) {
      await deleteDoc(doc(db, "user_modules", d.id));
      await deleteDoc(doc(db, "tests", `custom_module_test_${d.id}`));
    }

    return true;
  } catch (err) {
    console.error("Error deleting folder:", err);
    return false;
  }
}

export async function fetchModulesByFolder(folderId: string): Promise<UserStudyModule[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  try {
    const modulesCol = collection(db, "user_modules");
    const q = query(modulesCol, where("folderId", "==", folderId));
    const snapshot = await getDocs(q);

    const modules: UserStudyModule[] = [];
    snapshot.forEach((d) => {
      modules.push({ ...(d.data() as UserStudyModule), id: d.id });
    });

    return modules.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.error("Error fetching modules by folder:", err);
    return [];
  }
}

/**
 * NẠP TOÀN BỘ HỌC PHẦN CỦA NGƯỜI DÙNG HIỆN TẠI
 */
export async function fetchUserModules(): Promise<UserStudyModule[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  try {
    const modulesCol = collection(db, "user_modules");
    const q = query(modulesCol, where("userId", "==", currentUser.uid));
    const snapshot = await getDocs(q);

    const modules: UserStudyModule[] = [];
    snapshot.forEach((d) => {
      modules.push({ ...(d.data() as UserStudyModule), id: d.id });
    });

    return modules.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.error("Error fetching all user modules:", err);
    return [];
  }
}

export async function createStudyModule(
  folderId: string,
  title: string,
  allowedModes: StudyMode[],
  description?: string,
  moduleType: "vocabulary" | "real_exam" = "vocabulary",
  isPublic: boolean = true
): Promise<UserStudyModule | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  try {
    const moduleId = `module_${Date.now()}`;
    const authorName =
      currentUser.displayName || currentUser.email?.split("@")[0] || "Cá nhân";
    const newModule: UserStudyModule = {
      id: moduleId,
      folderId,
      userId: currentUser.uid,
      authorName,
      title: title.trim(),
      description: description?.trim() || "",
      moduleType,
      isPublic: isPublic !== false,
      allowedModes:
        allowedModes && allowedModes.length > 0
          ? allowedModes
          : moduleType === "real_exam"
            ? ALL_REAL_EXAM_STUDY_MODES
            : ALL_VOCAB_STUDY_MODES,
      vocabularies: [],
      mcQuestions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(moduleDocRef, removeUndefinedFields(newModule));
    return newModule;
  } catch (err) {
    console.error("Error creating study module:", err);
    return null;
  }
}

export async function updateModulePublicStatus(
  moduleId: string,
  isPublic: boolean
): Promise<boolean> {
  try {
    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        isPublic,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    // Cập nhật cả đề thi synced nếu có
    const testDocRef = doc(db, "tests", `custom_module_test_${moduleId}`);
    await setDoc(
      testDocRef,
      removeUndefinedFields({
        isPublic,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    return true;
  } catch (err) {
    console.error("Error updating module public status:", err);
    return false;
  }
}

export async function updateStudyModuleMetadata(
  moduleId: string,
  data: {
    title?: string;
    description?: string;
    isPublic?: boolean;
    allowedModes?: StudyMode[];
  }
): Promise<boolean> {
  try {
    const payload = removeUndefinedFields({
      ...data,
      updatedAt: new Date().toISOString()
    });

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(moduleDocRef, payload, { merge: true });

    // Cập nhật cả đề thi synced nếu có
    const testDocRef = doc(db, "tests", `custom_module_test_${moduleId}`);
    await setDoc(testDocRef, payload, { merge: true });

    return true;
  } catch (err) {
    console.error("Error updating study module metadata:", err);
    return false;
  }
}

/**
 * LƯU BÀI ĐỌC (READING ARTICLE) CHO HỌC PHẦN (THEO CẤP ĐỘ A1-A2, A1-B2, B2-C1)
 */
export async function saveStudyModuleReadingArticle(
  moduleId: string,
  article: ReadingArticle,
  level: ReadingLevel = "A1-B2"
): Promise<boolean> {
  try {
    const updatedAt = new Date().toISOString();
    const articleWithLevel: ReadingArticle = {
      ...article,
      level,
      updatedAt,
    };

    const moduleDocRef = doc(db, "user_modules", moduleId);
    const testDocRef = doc(db, "tests", `custom_module_test_${moduleId}`);

    // Đọc toàn bộ bài đọc hiện có từ module và test để bảo tồn tất cả các cấp độ
    let existingMap: Partial<Record<ReadingLevel, ReadingArticle>> = {};
    try {
      const snap = await getDoc(moduleDocRef);
      if (snap.exists()) {
        existingMap = extractReadingArticlesMap(snap.data());
      }
    } catch (e) {
      console.warn("Could not read module doc prior to saving reading article:", e);
    }

    try {
      const testSnap = await getDoc(testDocRef);
      if (testSnap.exists()) {
        const testMap = extractReadingArticlesMap(testSnap.data());
        existingMap = { ...testMap, ...existingMap };
      }
    } catch {
      // ignore
    }

    // Ghép bài đọc mới vào map chuẩn
    existingMap[level] = articleWithLevel;

    const payload = removeUndefinedFields({
      readingArticles: existingMap,
      [`readingArticles.${level}`]: articleWithLevel,
      readingArticle: articleWithLevel,
      updatedAt,
    });

    await setDoc(moduleDocRef, payload, { merge: true });

    // Đồng bộ sang test custom_module_test_${moduleId} nếu đã có
    try {
      const testSnap = await getDoc(testDocRef);
      if (testSnap.exists()) {
        await setDoc(testDocRef, payload, { merge: true });
      }
    } catch {
      // Bỏ qua nếu chưa tồn tại đề thi tương ứng
    }

    return true;
  } catch (err) {
    console.error("Error saving reading article for study module:", err);
    return false;
  }
}

/**
 * TỰ ĐỘNG KHỞI TẠO BÀI ĐỌC NGỮ CẢNH BẰNG AI (CHO MỨC ĐỘ MẶC ĐỊNH A1-B2 HOẶC CẤP ĐỘ KHÁC)
 */
export async function autoGenerateAndSaveReadingArticle(
  moduleId: string,
  topic: string,
  vocabs: { word: string; meaning: string; pos?: string }[],
  level: ReadingLevel = "A1-B2",
  userId?: string
): Promise<ReadingArticle | null> {
  if (!vocabs || vocabs.length === 0) return null;
  try {
    const res = await fetch("/api/ai/generate-reading", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic,
        vocabs,
        level,
        userId,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data.success && data.article) {
      const article: ReadingArticle = {
        title: data.article.title || `Reading (${level}): ${topic}`,
        content: data.article.content,
        summary: data.article.summary,
        targetWords: data.article.targetWords || vocabs.map((v) => v.word.trim()),
        level,
        generatedBy: "groq",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await saveStudyModuleReadingArticle(moduleId, article, level);
      return article;
    }
    return null;
  } catch (e) {
    console.error("autoGenerateAndSaveReadingArticle error:", e);
    return null;
  }
}

export async function deleteStudyModule(moduleId: string): Promise<boolean> {
  try {
    const moduleDocRef = doc(db, "user_modules", moduleId);
    await deleteDoc(moduleDocRef);

    const testDocRef = doc(db, "tests", `custom_module_test_${moduleId}`);
    await deleteDoc(testDocRef);
    return true;
  } catch (err) {
    console.error("Error deleting study module:", err);
    return false;
  }
}

export async function fetchStudyModuleById(moduleId: string): Promise<UserStudyModule | null> {
  try {
    const moduleDocRef = doc(db, "user_modules", moduleId);
    const snap = await getDoc(moduleDocRef);

    if (snap.exists()) {
      const data = snap.data() as UserStudyModule;
      const byLevel = extractReadingArticlesMap(data);
      return {
        ...data,
        id: snap.id,
        isPublic: data.isPublic !== false,
        readingArticles: byLevel,
        readingArticle: data.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0] || undefined,
      };
    }
  } catch (err) {
    console.error("Error fetching study module by ID:", err);
  }
  return null;
}

/**
 * CẬP NHẬT TỪ VỰNG TRONG HỌC PHẦN (CHO ADMIN / OWNER)
 */
export async function updateVocabularyInModule(
  moduleId: string,
  vocabId: string,
  updatedData: {
    word: string;
    pos: string;
    meaning: string;
    example?: string;
    exampleVi?: string;
    note?: string;
    ipa?: string;
    distractors?: string[];
  }
): Promise<boolean> {
  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const updatedVocabs = (studyModule.vocabularies || []).map((v) => {
      if (v.id === vocabId) {
        return {
          ...v,
          word: updatedData.word.trim(),
          pos: updatedData.pos.trim(),
          meaning: updatedData.meaning.trim(),
          example: updatedData.example !== undefined ? updatedData.example.trim() : (v.example || ""),
          exampleVi: updatedData.exampleVi !== undefined ? updatedData.exampleVi.trim() : (v.exampleVi || ""),
          note: updatedData.note !== undefined ? updatedData.note.trim() : (v.note || ""),
          ipa: updatedData.ipa !== undefined ? updatedData.ipa.trim() : (v.ipa || ""),
          distractors: updatedData.distractors !== undefined ? updatedData.distractors : (v.distractors || []),
        };
      }
      return v;
    });

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        vocabularies: updatedVocabs,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, updatedVocabs, studyModule.mcQuestions || []);
    return true;
  } catch (err) {
    console.error("Error updating vocabulary:", err);
    return false;
  }
}

/**
 * CẬP NHẬT CÂU HỎI TRẮC NGHIỆM TRONG HỌC PHẦN (CHO ADMIN / OWNER)
 */
export async function updateMcQuestionInModule(
  moduleId: string,
  mcId: string,
  updatedData: { question: string; options: string[]; answer: number; explanation?: string }
): Promise<boolean> {
  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const updatedMcQuestions = (studyModule.mcQuestions || []).map((q) => {
      if (q.id === mcId) {
        return {
          ...q,
          question: updatedData.question.trim(),
          options: updatedData.options,
          answer: updatedData.answer,
          explanation: updatedData.explanation?.trim() || ""
        };
      }
      return q;
    });

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        mcQuestions: updatedMcQuestions,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, studyModule.vocabularies || [], updatedMcQuestions);
    return true;
  } catch (err) {
    console.error("Error updating MC question:", err);
    return false;
  }
}

export async function addVocabularyToModule(
  moduleId: string,
  vocab: {
    word: string;
    pos: string;
    meaning: string;
    example?: string;
    exampleVi?: string;
    note?: string;
    ipa?: string;
    distractors?: string[];
  }
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;

  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const newVocabItem: VocabularyItem = {
      id: `vocab_${Date.now()}`,
      word: vocab.word.trim(),
      pos: vocab.pos.trim(),
      meaning: vocab.meaning.trim(),
      example: vocab.example?.trim() || "",
      exampleVi: vocab.exampleVi?.trim() || "",
      note: vocab.note?.trim() || "",
      ipa: vocab.ipa?.trim() || "",
      distractors: vocab.distractors && vocab.distractors.length > 0 ? vocab.distractors : [],
      createdAt: new Date().toISOString()
    };

    const updatedVocabs = [newVocabItem, ...(studyModule.vocabularies || [])];

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        vocabularies: updatedVocabs,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, updatedVocabs, studyModule.mcQuestions || []);
    return true;
  } catch (err) {
    console.error("Error adding vocabulary to module:", err);
    return false;
  }
}

export async function addMultipleVocabulariesToModule(
  moduleId: string,
  vocabList: Array<{
    word: string;
    pos: string;
    meaning: string;
    example?: string;
    exampleVi?: string;
    note?: string;
    ipa?: string;
    distractors?: string[];
  }>
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser || vocabList.length === 0) return false;

  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const newVocabItems: VocabularyItem[] = vocabList.map((vocab, i) => {
      const item: VocabularyItem = {
        id: `vocab_${Date.now()}_${i}`,
        word: vocab.word.trim(),
        pos: vocab.pos.trim(),
        meaning: vocab.meaning.trim(),
        example: vocab.example?.trim() || "",
        exampleVi: vocab.exampleVi?.trim() || "",
        note: vocab.note?.trim() || "",
        ipa: vocab.ipa?.trim() || "",
        createdAt: new Date().toISOString()
      };
      if (vocab.distractors && vocab.distractors.length > 0) {
        item.distractors = vocab.distractors;
      }
      return item;
    });

    const updatedVocabs = [...newVocabItems, ...(studyModule.vocabularies || [])];

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        vocabularies: updatedVocabs,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, updatedVocabs, studyModule.mcQuestions || []);
    return true;
  } catch (err) {
    console.error("Error adding multiple vocabularies to module:", err);
    return false;
  }
}

export async function deleteVocabularyFromModule(moduleId: string, vocabId: string): Promise<boolean> {
  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const updatedVocabs = (studyModule.vocabularies || []).filter((v) => v.id !== vocabId);

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        vocabularies: updatedVocabs,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, updatedVocabs, studyModule.mcQuestions || []);
    return true;
  } catch (err) {
    console.error("Error deleting vocabulary from module:", err);
    return false;
  }
}

export async function deleteMultipleVocabulariesFromModule(moduleId: string, vocabIds: string[]): Promise<boolean> {
  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const idSet = new Set(vocabIds);
    const updatedVocabs = (studyModule.vocabularies || []).filter((v) => !idSet.has(v.id));

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        vocabularies: updatedVocabs,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, updatedVocabs, studyModule.mcQuestions || []);
    return true;
  } catch (err) {
    console.error("Error deleting multiple vocabularies from module:", err);
    return false;
  }
}

/**
 * THÊM 1 CÂU HỎI TRẮC NGHIỆM ĐƠN LẺ VÀO HỌC PHẦN
 */
export async function addMcQuestionToModule(
  moduleId: string,
  questionData: { question: string; options: string[]; answer: number; explanation?: string }
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser || !questionData.question.trim()) return false;

  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const newMcItem: McQuestionItem = {
      id: `mc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      question: questionData.question.trim(),
      options: questionData.options,
      answer: questionData.answer,
      explanation: questionData.explanation?.trim() || "",
      createdAt: new Date().toISOString()
    };

    const updatedMcQuestions = [newMcItem, ...(studyModule.mcQuestions || [])];

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        mcQuestions: updatedMcQuestions,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, studyModule.vocabularies || [], updatedMcQuestions);
    return true;
  } catch (err) {
    console.error("Error adding single MC question to module:", err);
    return false;
  }
}

/**
 * THÊM NHIỀU CÂU HỎI TRẮC NGHIỆM TỪ SMART PARSER VÀO HỌC PHẦN
 */
export async function addParsedQuestionsToModule(
  moduleId: string,
  questions: Array<{ question: string; options: string[]; answer: number; explanation?: string }>
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser || questions.length === 0) return false;

  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const newMcItems: McQuestionItem[] = questions.map((q, i) => ({
      id: `mc_${Date.now()}_${i}`,
      question: q.question.trim(),
      options: q.options,
      answer: q.answer,
      explanation: q.explanation?.trim() || "",
      createdAt: new Date().toISOString()
    }));

    const updatedMcQuestions = [...newMcItems, ...(studyModule.mcQuestions || [])];

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        mcQuestions: updatedMcQuestions,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, studyModule.vocabularies || [], updatedMcQuestions);
    return true;
  } catch (err) {
    console.error("Error adding parsed questions to module:", err);
    return false;
  }
}

/**
 * XÓA CÂU HỎI TRẮC NGHIỆM KHỎI HỌC PHẦN
 */
export async function deleteMcQuestionFromModule(moduleId: string, mcId: string): Promise<boolean> {
  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const updatedMcQuestions = (studyModule.mcQuestions || []).filter((q) => q.id !== mcId);

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        mcQuestions: updatedMcQuestions,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, studyModule.vocabularies || [], updatedMcQuestions);
    return true;
  } catch (err) {
    console.error("Error deleting MC question from module:", err);
    return false;
  }
}

export async function deleteMultipleMcQuestionsFromModule(moduleId: string, mcIds: string[]): Promise<boolean> {
  try {
    const studyModule = await fetchStudyModuleById(moduleId);
    if (!studyModule) return false;

    const idSet = new Set(mcIds);
    const updatedMcQuestions = (studyModule.mcQuestions || []).filter((q) => !idSet.has(q.id));

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(
      moduleDocRef,
      removeUndefinedFields({
        mcQuestions: updatedMcQuestions,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );

    await syncModuleToToeicTest(studyModule, studyModule.vocabularies || [], updatedMcQuestions);
    return true;
  } catch (err) {
    console.error("Error deleting multiple MC questions from module:", err);
    return false;
  }
}

/**
 * Tự động chuyển đổi toàn bộ Từ vựng & Câu hỏi trắc nghiệm của Học Phần thành 1 Đề Thi TOEIC
 */
async function syncModuleToToeicTest(
  studyModule: UserStudyModule,
  vocabList: VocabularyItem[],
  mcList: McQuestionItem[]
): Promise<void> {
  const currentUser = auth.currentUser;
  const testId = `custom_module_test_${studyModule.id}`;
  const testDocRef = doc(db, "tests", testId);

  const totalItems = vocabList.length + mcList.length;
  if (totalItems === 0) {
    await deleteDoc(testDocRef);
    return;
  }

  const questions: Question[] = [];

  // 1. Chuyển đổi MC Questions (Trắc nghiệm Part 5 tiêu chuẩn)
  mcList.forEach((item, idx) => {
    questions.push({
      id: idx + 1,
      part: 5,
      partName: `Part 5 / ${studyModule.title}`,
      question: item.question,
      options: item.options,
      answer: item.answer,
      explanation: item.explanation || `Đáp án đúng là ${["A", "B", "C", "D"][item.answer]}.`,
      transcript: null
    });
  });

  // 2. Chuyển đổi Từ Vựng (Vocabulary)
  const posOptions = [
    "A. Noun (Danh từ)",
    "B. Verb (Động từ)",
    "C. Adjective (Tính từ)",
    "D. Adverb (Trạng từ)"
  ];
  const posMap: Record<string, number> = {
    n: 0, noun: 0, v: 1, verb: 1, adj: 2, adjective: 2, adv: 3, adverb: 3
  };

  vocabList.forEach((item, idx) => {
    const cleanPos = (item.pos || "n").toLowerCase().trim();
    const correctAnsIndex = posMap[cleanPos] !== undefined ? posMap[cleanPos] : 0;

    questions.push({
      id: mcList.length + idx + 1,
      part: 5,
      partName: `Từ vựng / ${studyModule.title}`,
      word: item.word,
      pos: item.pos,
      meaning: item.meaning,
      ipa: item.ipa || "",
      distractors: item.distractors || [],
      question: item.word,
      options: posOptions,
      answer: correctAnsIndex,
      explanation: `Từ "${item.word}" mang nghĩa "${item.meaning}". Loại từ: ${item.pos.toUpperCase()}.${item.example ? ` Ví dụ: ${item.example}` : ""}${item.exampleVi ? ` (Dịch: ${item.exampleVi})` : ""}`,
      example: item.example ? item.example.trim() : "",
      exampleVi: item.exampleVi ? item.exampleVi.trim() : "",
      transcript: null
    });
  });

  const customTest: ToeicTest = {
    id: testId,
    title: studyModule.title,
    description: studyModule.description || `Học phần cá nhân "${studyModule.title}".`,
    timeLimit: Math.max(10, Math.ceil(totalItems * 0.8)),
    lesson: studyModule.moduleType === "real_exam" ? "Đề thi" : "Từ vựng",
    subtopic: `Học phần của ${currentUser?.displayName || "tôi"}`,
    category: studyModule.moduleType === "real_exam" ? "Đề thi" : "Từ vựng",
    categoryType: mcList.length > 0 ? "part5-mc" : "word-form",
    lessonType: mcList.length > 0 ? "part5-mc" : "word-form",
    testType: "multiple_choice",
    difficulty: "Cá nhân",
    questions,
    authorId: currentUser?.uid || "",
    authorName: currentUser?.displayName || "Tôi",
    folderId: studyModule.folderId || "",
    moduleSetId: studyModule.id,
    moduleType:
      studyModule.moduleType ||
      (mcList.length > 0 && vocabList.length === 0
        ? "real_exam"
        : "vocabulary"),
    allowedModes:
      studyModule.allowedModes && studyModule.allowedModes.length > 0
        ? studyModule.allowedModes
        : studyModule.moduleType === "real_exam"
          ? ALL_REAL_EXAM_STUDY_MODES
          : ALL_VOCAB_STUDY_MODES,
    readingArticle: studyModule.readingArticle,
    readingArticles: studyModule.readingArticles || (studyModule.readingArticle ? { [studyModule.readingArticle.level || "A1-B2"]: studyModule.readingArticle } : undefined),
    createdAt: new Date().toISOString(),
    isPublic: studyModule.isPublic !== false,
  };

  await setDoc(testDocRef, removeUndefinedFields(customTest), { merge: true });
}

/**
 * ⚡ TỰ ĐỘNG CẬP NHẬT IPA CHO TOÀN BỘ TỪ VỰNG, HỌC PHẦN & ĐỀ THI TRONG FIRESTORE
 */
export async function syncAllVocabularyIpaInFirestore(
  onProgress?: (msg: string) => void
): Promise<{ updatedModules: number; updatedTests: number; updatedVocabsCount: number }> {
  let updatedModules = 0;
  let updatedTests = 0;
  let updatedVocabsCount = 0;

  try {
    // 1. Cập nhật tất cả từ vựng trong user_modules
    onProgress?.("⏳ Đang quét danh sách Học phần...");
    const modulesCol = collection(db, "user_modules");
    const modSnap = await getDocs(modulesCol);

    for (const d of modSnap.docs) {
      const modData = d.data() as UserStudyModule;
      if (modData.vocabularies && modData.vocabularies.length > 0) {
        let hasChanges = false;
        const newVocabs = await Promise.all(
          modData.vocabularies.map(async (v) => {
            if (!v.ipa) {
              const ipa = await fetchWordIPA(v.word);
              if (ipa) {
                hasChanges = true;
                updatedVocabsCount++;
                return { ...v, ipa };
              }
            }
            return v;
          })
        );

        if (hasChanges) {
          await setDoc(
            doc(db, "user_modules", d.id),
            removeUndefinedFields({ vocabularies: newVocabs, updatedAt: new Date().toISOString() }),
            { merge: true }
          );
          await syncModuleToToeicTest(modData, newVocabs, modData.mcQuestions || []);
          updatedModules++;
          onProgress?.(`✅ Đã cập nhật học phần: ${modData.title}`);
        }
      }
    }

    // 2. Cập nhật tất cả câu hỏi từ vựng trong tests
    onProgress?.("⏳ Đang quét danh sách Đề thi thư viện...");
    const testsCol = collection(db, "tests");
    const testsSnap = await getDocs(testsCol);

    for (const d of testsSnap.docs) {
      const testData = d.data() as ToeicTest;
      if (testData.questions && testData.questions.length > 0) {
        let hasChanges = false;
        const newQuestions = await Promise.all(
          testData.questions.map(async (q) => {
            const targetWord = q.word || q.targetWord;
            if (targetWord && !q.ipa) {
              const ipa = await fetchWordIPA(targetWord);
              if (ipa) {
                hasChanges = true;
                return { ...q, ipa };
              }
            }
            return q;
          })
        );

        if (hasChanges) {
          await setDoc(
            doc(db, "tests", d.id),
            removeUndefinedFields({ questions: newQuestions, updatedAt: new Date().toISOString() }),
            { merge: true }
          );
          updatedTests++;
          onProgress?.(`✅ Đã cập nhật đề thi: ${testData.title}`);
        }
      }
    }
  } catch (err) {
    console.error("Error syncing IPA in Firestore:", err);
  }

  return { updatedModules, updatedTests, updatedVocabsCount };
}

/**
 * Lấy tất cả các học phần của toàn bộ người dùng trong hệ thống (Dành cho Admin)
 */
export async function fetchAllModulesFromFirestore(): Promise<UserStudyModule[]> {
  try {
    const modulesCol = collection(db, "user_modules");
    const snapshot = await getDocs(modulesCol);

    const modules: UserStudyModule[] = [];
    snapshot.forEach((d) => {
      modules.push({ ...(d.data() as UserStudyModule), id: d.id });
    });

    return modules.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  } catch (err) {
    console.error("Error fetching all modules from Firestore:", err);
    return [];
  }
}

/**
 * Lấy danh sách các thư mục học tập cộng đồng và thống kê số học phần bên trong
 */
export async function fetchCommunityFolders(): Promise<Array<UserFolder & { modulesCount: number; questionsCount: number; authorName?: string }>> {
  try {
    const foldersCol = collection(db, "user_folders");
    const snapshot = await getDocs(foldersCol);

    const foldersMap = new Map<string, UserFolder & { modulesCount: number; questionsCount: number; authorName?: string }>();
    snapshot.forEach((d) => {
      const data = d.data() as UserFolder;
      // Chỉ lấy các thư mục công khai (mặc định true nếu chưa set)
      if (data.isPublic !== false) {
        foldersMap.set(d.id, {
          ...data,
          id: d.id,
          isPublic: true,
          authorName: data.authorName || "",
          modulesCount: 0,
          questionsCount: 0
        });
      }
    });

    const modulesCol = collection(db, "user_modules");
    const modulesSnap = await getDocs(modulesCol);

    modulesSnap.forEach((mDoc) => {
      const mData = mDoc.data() as UserStudyModule;
      if (mData.folderId && foldersMap.has(mData.folderId)) {
        const f = foldersMap.get(mData.folderId)!;
        f.modulesCount = (f.modulesCount || 0) + 1;
        const qCount = (mData.mcQuestions?.length || 0) + (mData.vocabularies?.length || 0);
        f.questionsCount = (f.questionsCount || 0) + qCount;
        if (!f.authorName && mData.authorName) {
          f.authorName = mData.authorName;
        }
      }
    });

    // Bổ sung authorName cho các folder nếu chưa có bằng cách truy vấn collection users
    const missingAuthorUserIds = new Set<string>();
    foldersMap.forEach((f) => {
      if (!f.authorName && f.userId) {
        missingAuthorUserIds.add(f.userId);
      }
    });

    if (missingAuthorUserIds.size > 0) {
      await Promise.all(
        Array.from(missingAuthorUserIds).map(async (uId) => {
          try {
            const uDoc = await getDoc(doc(db, "users", uId));
            if (uDoc.exists()) {
              const uData = uDoc.data();
              const name = uData?.displayName || uData?.nickname || uData?.email?.split("@")[0];
              if (name) {
                foldersMap.forEach((f) => {
                  if (f.userId === uId && !f.authorName) {
                    f.authorName = name;
                  }
                });
              }
            }
          } catch {
            // Ignore error
          }
        })
      );
    }

    // Đảm bảo tất cả folders đều có authorName hợp lý
    foldersMap.forEach((f) => {
      if (!f.authorName) {
        f.authorName = "Học viên TOEIC";
      }
    });

    const result = Array.from(foldersMap.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );

    if (result.length === 0) {
      return [
        {
          id: "community_folder_part5",
          userId: "admin_seed",
          name: "Chuyên Đề Part 5 Cấp Tốc 2026",
          description: "Tuyển tập các học phần trắc nghiệm ngữ pháp & từ loại trọng điểm hay gặp trong bài thi TOEIC thực tế.",
          modulesCount: 4,
          questionsCount: 120,
          authorName: "ScoreUp Teacher",
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          updatedAt: new Date(Date.now() - 3600000 * 2).toISOString()
        },
        {
          id: "community_folder_vocab600",
          userId: "community_alex",
          name: "Bộ 600 Từ Vựng TOEIC Căn Bản",
          description: "Tổng hợp từ vựng TOEIC chia theo 50 chủ đề thiết yếu kèm ví dụ và phiên âm IPA chuẩn.",
          modulesCount: 6,
          questionsCount: 180,
          authorName: "Alex Nguyễn",
          createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
          updatedAt: new Date(Date.now() - 3600000 * 12).toISOString()
        },
        {
          id: "community_folder_collocations",
          userId: "community_mai",
          name: "Cụm Từ Cố Định & Collocations Hay Gặp",
          description: "Các cụm từ đi liền nhau thường xuyên xuất hiện ở câu hỏi Part 5 & Part 6 trong đề thi thật.",
          modulesCount: 3,
          questionsCount: 90,
          authorName: "Mai Phương",
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          updatedAt: new Date(Date.now() - 3600000 * 24).toISOString()
        },
        {
          id: "community_folder_office_biz",
          userId: "community_nam",
          name: "Giao Tiếp & Tiếng Anh Công Sở",
          description: "Học phần tổng hợp từ vựng chuyên ngành nhân sự, tài chính, hợp đồng và đặt chỗ du lịch.",
          modulesCount: 5,
          questionsCount: 150,
          authorName: "Hoàng Nam",
          createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
          updatedAt: new Date(Date.now() - 3600000 * 48).toISOString()
        },
        {
          id: "community_folder_advanced_grammar",
          userId: "community_huy",
          name: "Ngữ Pháp Nâng Cao 800+ TOEIC",
          description: "Mệnh đề đảo ngữ, câu điều kiện hỗn hợp và thể giả định thường gặp trong bài thi mục tiêu 800+.",
          modulesCount: 3,
          questionsCount: 75,
          authorName: "Minh Huy",
          createdAt: new Date(Date.now() - 3600000 * 72).toISOString(),
          updatedAt: new Date(Date.now() - 3600000 * 72).toISOString()
        }
      ];
    }

    return result;
  } catch (err) {
    console.error("Error fetching community folders:", err);
    return [];
  }
}

/**
 * Lấy thông tin một thư mục theo ID (hỗ trợ cả thư mục Firestore và thư mục mẫu)
 */
export async function fetchFolderById(
  folderId: string
): Promise<(UserFolder & { authorName?: string; modulesCount?: number; questionsCount?: number }) | null> {
  try {
    const folderDocRef = doc(db, "user_folders", folderId);
    const snap = await getDoc(folderDocRef);
    if (snap.exists()) {
      const data = snap.data() as UserFolder;
      let authorName = data.authorName;
      if (!authorName && data.userId) {
        try {
          const uDoc = await getDoc(doc(db, "users", data.userId));
          if (uDoc.exists()) {
            const uData = uDoc.data();
            authorName = uData?.displayName || uData?.nickname || uData?.email?.split("@")[0];
          }
        } catch {
          // ignore
        }
      }
      return {
        ...data,
        id: snap.id,
        isPublic: data.isPublic !== false,
        authorName: authorName || "Học viên TOEIC"
      };
    }

    // Fallback: Tìm trong danh sách thư mục cộng đồng
    const communityFolders = await fetchCommunityFolders();
    const found = communityFolders.find((f) => f.id === folderId);
    return found || null;
  } catch (err) {
    console.error("Error fetching folder by ID:", err);
    return null;
  }
}

/**
 * LƯU TOÀN BỘ ĐỀ THI VÀO HỌC PHẦN CÁ NHÂN CỦA NGƯỜI DÙNG
 */
export async function saveTestToUserModule(
  folderId: string,
  test: ToeicTest,
  customTitle?: string
): Promise<UserStudyModule | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  try {
    const moduleId = `module_${Date.now()}`;
    const rawQuestions = test.questions || [];

    const vocabularies: VocabularyItem[] = [];
    const mcQuestions: McQuestionItem[] = [];

    rawQuestions.forEach((q, idx) => {
      const qWithNote = q as Question & { note?: string };
      if (q.word && q.meaning) {
        vocabularies.push({
          id: `vocab_${Date.now()}_${idx}`,
          word: q.word.trim(),
          pos: (q.pos || "n").trim(),
          meaning: q.meaning.trim(),
          example: q.example?.trim() || "",
          exampleVi: q.exampleVi?.trim() || "",
          note: qWithNote.note?.trim() || "",
          ipa: q.ipa?.trim() || "",
          createdAt: new Date().toISOString()
        });
      } else if (q.options && q.options.length > 0) {
        mcQuestions.push({
          id: `mc_${Date.now()}_${idx}`,
          question: q.question.trim(),
          options: q.options,
          answer: q.answer !== undefined ? q.answer : 0,
          explanation: q.explanation?.trim() || "",
          createdAt: new Date().toISOString()
        });
      }
    });

    const isVocab =
      vocabularies.length > 0 &&
      (mcQuestions.length === 0 || vocabularies.length >= mcQuestions.length);

    const moduleType: "vocabulary" | "real_exam" =
      test.moduleType || (isVocab ? "vocabulary" : "real_exam");

    const allowedModes =
      test.allowedModes && test.allowedModes.length > 0
        ? test.allowedModes
        : moduleType === "real_exam"
          ? ALL_REAL_EXAM_STUDY_MODES
          : ALL_VOCAB_STUDY_MODES;

    const newModule: UserStudyModule = {
      id: moduleId,
      folderId,
      userId: currentUser.uid,
      title: (customTitle || test.title).trim(),
      description: test.description?.trim() || `Học phần được lưu từ "${test.title}"`,
      moduleType,
      allowedModes,
      vocabularies,
      mcQuestions,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const moduleDocRef = doc(db, "user_modules", moduleId);
    await setDoc(moduleDocRef, removeUndefinedFields(newModule));

    await syncModuleToToeicTest(newModule, vocabularies, mcQuestions);

    return newModule;
  } catch (err) {
    console.error("Error saving test to user module:", err);
    return null;
  }
}

/**
 * Trả về các học phần mẫu khi bấm vào các thư mục cộng đồng seed
 */
function getSampleModulesForSeedFolder(folderId: string): UserStudyModule[] {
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
          createdAt: now
        })),
        createdAt: now,
        updatedAt: now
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
          createdAt: now
        })),
        createdAt: now,
        updatedAt: now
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
          createdAt: now
        })),
        createdAt: now,
        updatedAt: now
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
          createdAt: now
        })),
        createdAt: now,
        updatedAt: now
      }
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
          { id: "v10", word: "resolve", pos: "v", meaning: "giải quyết", ipa: "/rɪˈzɒlv/", createdAt: now }
        ],
        createdAt: now,
        updatedAt: now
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
          { id: "v15", word: "inspire", pos: "v", meaning: "truyền cảm hứng", ipa: "/ɪnˈspaɪər/", createdAt: now }
        ],
        createdAt: now,
        updatedAt: now
      }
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
        createdAt: now
      })),
      createdAt: now,
      updatedAt: now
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
        createdAt: now
      })),
      createdAt: now,
      updatedAt: now
    }
  ];
}

/**
 * Lấy danh sách các học phần trong một thư mục công khai (hỗ trợ cả khách vãng lai)
 */
export async function fetchPublicModulesByFolder(folderId: string): Promise<UserStudyModule[]> {
  try {
    const modulesCol = collection(db, "user_modules");
    const q = query(modulesCol, where("folderId", "==", folderId));
    const snapshot = await getDocs(q);

    const modules: UserStudyModule[] = [];
    snapshot.forEach((d) => {
      modules.push({ ...(d.data() as UserStudyModule), id: d.id });
    });

    if (modules.length > 0) {
      return modules.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    }

    if (folderId.startsWith("community_folder_")) {
      return getSampleModulesForSeedFolder(folderId);
    }

    return [];
  } catch (err) {
    console.error("Error fetching public modules by folder:", err);
    if (folderId.startsWith("community_folder_")) {
      return getSampleModulesForSeedFolder(folderId);
    }
    return [];
  }
}

/**
 * Chuyển đổi UserStudyModule sang cấu trúc chuẩn của ToeicTest
 * Dùng chung giữa Thư viện cộng đồng, Thư mục, Không gian cá nhân và màn hình thi/học
 */
export function moduleToToeicTest(m: UserStudyModule): ToeicTest {
  const isRealExam =
    m.moduleType === "real_exam" ||
    (Boolean(m.mcQuestions && m.mcQuestions.length > 0) &&
      (!m.vocabularies || m.vocabularies.length === 0));

  const totalCount = (m.vocabularies?.length || 0) + (m.mcQuestions?.length || 0);
  const questions: Question[] = [];

  if (m.vocabularies && m.vocabularies.length > 0) {
    m.vocabularies.forEach((v, idx) => {
      questions.push({
        id: idx + 1,
        part: 5,
        partName: "Vocabulary",
        question: `Nghĩa của từ: "${v.word}" là gì?`,
        options: [v.meaning],
        answer: 0,
        explanation: v.note || v.example || "",
        word: v.word,
        pos: v.pos,
        meaning: v.meaning,
        ipa: v.ipa,
        example: v.example,
        exampleVi: v.exampleVi,
        distractors: v.distractors,
      });
    });
  }

  if (m.mcQuestions && m.mcQuestions.length > 0) {
    m.mcQuestions.forEach((q, idx) => {
      questions.push({
        id: questions.length + idx + 1,
        part: 5,
        partName: "Incomplete Sentences",
        question: q.question,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation || "",
      });
    });
  }

  if (questions.length === 0 && totalCount > 0) {
    for (let i = 0; i < totalCount; i++) {
      questions.push({} as Question);
    }
  }

  const byLevel = extractReadingArticlesMap(m);

  return {
    id: `custom_module_test_${m.id}`,
    title: m.title,
    description: m.description,
    authorName: m.authorName || "Học viên TOEIC",
    authorId: m.userId,
    folderId: m.folderId,
    moduleSetId: m.id,
    lesson: isRealExam ? "Đề thi" : "Từ vựng",
    subtopic: `Học phần của ${m.authorName || "Học viên"}`,
    category: isRealExam ? "Đề thi" : "Từ vựng",
    categoryType: isRealExam ? "part5-mc" : "vocabulary",
    lessonType: isRealExam ? "part5-mc" : "vocabulary",
    testType: "multiple_choice",
    moduleType: isRealExam ? "real_exam" : "vocabulary",
    difficulty: "Cá nhân",
    questions,
    timeLimit: Math.max(10, Math.ceil((totalCount || 10) * 0.8)),
    allowedModes:
      m.allowedModes && m.allowedModes.length > 0
        ? m.allowedModes
        : isRealExam
          ? ALL_REAL_EXAM_STUDY_MODES
          : ALL_VOCAB_STUDY_MODES,
    readingArticle: m.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0] || undefined,
    readingArticles: Object.keys(byLevel).length > 0 ? byLevel : undefined,
    isPublic: m.isPublic !== false,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

/**
 * Lấy tất cả các học phần được người dùng chia sẻ công khai lên cộng đồng (isPublic !== false)
 */
export async function fetchCommunityModules(): Promise<UserStudyModule[]> {
  try {
    const modulesCol = collection(db, "user_modules");
    const snapshot = await getDocs(modulesCol);

    const modules: UserStudyModule[] = [];
    const missingAuthorUserIds = new Set<string>();

    snapshot.forEach((d) => {
      const data = d.data() as UserStudyModule;
      if (data.isPublic !== false) {
        const byLevel = extractReadingArticlesMap(data);
        const mod: UserStudyModule = {
          ...data,
          id: d.id,
          isPublic: true,
          readingArticles: byLevel,
          readingArticle: data.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0] || undefined,
        };
        if (!mod.authorName || mod.authorName === "Cá nhân") {
          if (mod.userId) {
            missingAuthorUserIds.add(mod.userId);
          }
        }
        modules.push(mod);
      }
    });

    // Bổ sung authorName nếu chưa có hoặc đang là "Cá nhân"
    if (missingAuthorUserIds.size > 0) {
      const userNamesMap = new Map<string, string>();
      await Promise.all(
        Array.from(missingAuthorUserIds).map(async (uId) => {
          try {
            const uDoc = await getDoc(doc(db, "users", uId));
            if (uDoc.exists()) {
              const uData = uDoc.data();
              const name = uData?.displayName || uData?.nickname || uData?.email?.split("@")[0];
              if (name) {
                userNamesMap.set(uId, name);
              }
            }
          } catch {
            // Ignore error
          }
        })
      );

      modules.forEach((m) => {
        if ((!m.authorName || m.authorName === "Cá nhân") && m.userId && userNamesMap.has(m.userId)) {
          m.authorName = userNamesMap.get(m.userId);
        } else if (!m.authorName || m.authorName === "Cá nhân") {
          m.authorName = "Học viên TOEIC";
        }
      });
    } else {
      modules.forEach((m) => {
        if (!m.authorName || m.authorName === "Cá nhân") {
          m.authorName = "Học viên TOEIC";
        }
      });
    }

    // Nếu không có học phần nào trong Firestore, nạp học phần mẫu từ các seed folder công khai
    if (modules.length === 0) {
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

    return modules.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  } catch (err) {
    console.error("Error fetching community modules:", err);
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
}

