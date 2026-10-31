import {
  ToeicTest,
  Question,
  UserStudyModule,
  ExamProgress,
  ExamResultHistory,
  ReadingArticle,
  ReadingLevel
} from "@/types";
import { moduleToToeicTest } from "./module.service";
import { DEFAULT_TOEIC_TESTS } from "@/data";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit
} from "firebase/firestore";
import {
  getFromMemoryCache,
  setToMemoryCache,
  invalidateMemoryCache,
  getLocalCachedTests,
  saveLocalCachedTests,
  updateSingleLocalTest,
  deleteSingleLocalTest,
  removeUndefinedFields
} from "./cache.service";
import { extractReadingArticlesMap } from "@/features/reading/types";

/**
 * 1. LẤY TẤT CẢ ĐỀ THI (Bộ nhớ RAM -> LocalStorage -> Firestore Background Revalidate)
 */
export async function fetchAllTestsFromFirebase(forceRefresh = false): Promise<ToeicTest[]> {
  // 1. Kiểm tra RAM cache nếu không yêu cầu refresh cưỡng bức
  if (!forceRefresh) {
    const memCached = getFromMemoryCache<ToeicTest[]>("all_tests");
    if (memCached && memCached.length > 0) {
      return memCached;
    }
  }

  // 2. Kiểm tra LocalStorage cache
  const localCached = getLocalCachedTests();

  // 3. Tải từ Firestore và hợp nhất vào cache
  try {
    const testsCol = collection(db, "tests");
    const snapshot = await getDocs(testsCol);

    if (!snapshot.empty) {
      const firestoreTests: ToeicTest[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as any;
        const isPersonalCustomTest =
          d.id.startsWith("custom_folder_test_") ||
          d.id.startsWith("custom_module_test_") ||
          Boolean(data.folderId) ||
          Boolean(data.moduleSetId) ||
          data.category === "Từ vựng cá nhân" ||
          Boolean(data.authorId && data.authorRole !== "admin" && data.isAdmin !== true);

        if (!isPersonalCustomTest && data.isPublic !== false) {
          firestoreTests.push({ id: d.id, ...data });
        }
      });

      // Hợp nhất đề mặc định với đề đã tạo trên Firestore để không bao giờ bị mất
      const testMap = new Map<string, ToeicTest>();
      DEFAULT_TOEIC_TESTS.forEach((t) => testMap.set(t.id, t));
      firestoreTests.forEach((t) => {
        const def = testMap.get(t.id);
        if (def && (!t.questions || t.questions.length === 0) && def.questions && def.questions.length > 0) {
          testMap.set(t.id, { ...def, ...t, questions: def.questions });
        } else {
          testMap.set(t.id, t);
        }
      });

      const mergedTests = Array.from(testMap.values());
      saveLocalCachedTests(mergedTests);
      return mergedTests;
    }
  } catch (err) {
    console.warn("Could not fetch tests from Firestore, using local cached tests:", err);
  }

  return localCached;
}

/**
 * 2. LẤY CHI TIẾT ĐỀ THI THEO ID (RAM -> Firestore -> Local Fallback)
 */
export async function fetchTestById(id: string): Promise<ToeicTest | undefined> {
  const defaultTest = DEFAULT_TOEIC_TESTS.find((t) => t.id === id);

  // 1. Kiểm tra RAM cache
  const mem = getFromMemoryCache<ToeicTest>(`test_${id}`);
  if (mem && Array.isArray(mem.questions) && mem.questions.length > 0) return mem;

  try {
    const testDocRef = doc(db, "tests", id);
    const testSnap = await getDoc(testDocRef);

    if (testSnap.exists()) {
      const raw = testSnap.data();
      const byLevel = extractReadingArticlesMap(raw);
      const questions =
        Array.isArray(raw.questions) && raw.questions.length > 0
          ? raw.questions
          : defaultTest?.questions || [];

      const testData = {
        ...defaultTest,
        ...raw,
        id: testSnap.id,
        questions,
        readingArticles: byLevel,
        readingArticle: raw.readingArticle || byLevel["A1-B2"] || Object.values(byLevel)[0] || defaultTest?.readingArticle || undefined,
      } as ToeicTest;
      updateSingleLocalTest(testData);
      return testData;
    }
  } catch (err) {
    console.warn(`Could not fetch test ${id} from Firestore:`, err);
  }

  // Fallback: Nếu là học phần tùy biến (custom_module_test_<id>), truy vấn từ collection user_modules
  if (id.startsWith("custom_module_test_")) {
    const moduleId = id.replace("custom_module_test_", "");
    try {
      const modDocRef = doc(db, "user_modules", moduleId);
      const modSnap = await getDoc(modDocRef);
      if (modSnap.exists()) {
        const modData = { ...modSnap.data(), id: modSnap.id } as UserStudyModule;
        const converted = moduleToToeicTest(modData);
        setToMemoryCache(`test_${id}`, converted);
        updateSingleLocalTest(converted);
        return converted;
      }
    } catch (err) {
      console.warn(`Could not fetch user module ${moduleId} for test ${id}:`, err);
    }
  }

  const localList = getLocalCachedTests();
  const found = localList.find((t) => t.id === id);
  if (found && Array.isArray(found.questions) && found.questions.length > 0) {
    setToMemoryCache(`test_${id}`, found);
    return found;
  }

  if (defaultTest) {
    setToMemoryCache(`test_${id}`, defaultTest);
    updateSingleLocalTest(defaultTest);
    return defaultTest;
  }

  return found || undefined;
}

/**
 * CẬP NHẬT CÂU HỎI TRONG BỘ ĐỀ (Cập nhật đồng thời vào Local & Firestore)
 */
export async function updateToeicTestQuestionsInFirestore(
  testId: string,
  updatedQuestions: Question[]
): Promise<boolean> {
  try {
    // 1. Cập nhật vào Local cache
    const localTest = (await fetchTestById(testId)) || getLocalCachedTests().find((t) => t.id === testId);
    if (localTest) {
      const updated = {
        ...localTest,
        questions: updatedQuestions,
        updatedAt: new Date().toISOString()
      };
      updateSingleLocalTest(updated);
    }

    // 2. Cập nhật vào Firestore
    const testDocRef = doc(db, "tests", testId);
    await setDoc(
      testDocRef,
      {
        questions: updatedQuestions,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error updating test questions in Firestore:", err);
    return false;
  }
}

/**
 * Helper ID tiến trình
 */
function getProgressDocId(testId: string): string {
  const currentUser = auth.currentUser;
  const userIdentifier = currentUser ? currentUser.uid : "guest_session";
  return `${userIdentifier}_${testId}`;
}

/**
 * 3. LƯU TIẾN TRÌNH LÀM BÀI DỞ DANG
 */
export async function saveExamProgress(testId: string, progress: ExamProgress): Promise<void> {
  try {
    const docId = getProgressDocId(testId);
    const progressDocRef = doc(db, "exam_progress", docId);
    const currentUser = auth.currentUser;

    await setDoc(progressDocRef, {
      testId,
      userId: currentUser ? currentUser.uid : "guest",
      ...progress,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.warn("Error saving exam progress to Firebase:", err);
  }
}

export async function getExamProgress(testId: string): Promise<ExamProgress | null> {
  try {
    const docId = getProgressDocId(testId);
    const progressDocRef = doc(db, "exam_progress", docId);
    const snap = await getDoc(progressDocRef);

    if (snap.exists()) {
      return snap.data() as ExamProgress;
    }
  } catch (err) {
    console.warn("Error reading exam progress from Firebase:", err);
  }
  return null;
}

export async function clearExamProgress(testId: string): Promise<void> {
  try {
    const docId = getProgressDocId(testId);
    const progressDocRef = doc(db, "exam_progress", docId);
    await deleteDoc(progressDocRef);
  } catch (err) {
    console.warn("Error clearing exam progress on Firebase:", err);
  }
}

/**
 * 4. LƯU KẾT QUẢ BÀI THI
 */
export async function saveExamResult(result: ExamResultHistory): Promise<void> {
  const currentUser = auth.currentUser;

  try {
    const resultsCol = collection(db, "exam_results");
    await addDoc(resultsCol, {
      ...result,
      userId: currentUser ? currentUser.uid : "anonymous",
      userEmail: currentUser ? currentUser.email : null,
      userName: currentUser ? (currentUser.displayName || currentUser.email?.split("@")[0]) : "Khách",
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("Error saving exam result to Firebase Firestore:", err);
  }

  // Lưu cache localStorage để hiển thị tức thì trên Profile / Offline
  if (typeof window !== "undefined") {
    try {
      const cacheKey = currentUser ? `scoreup_user_results_${currentUser.uid}` : "scoreup_user_results_anon";
      const existing = localStorage.getItem(cacheKey);
      const list: ExamResultHistory[] = existing ? JSON.parse(existing) : [];
      list.unshift({ ...result, createdAt: new Date().toISOString() });
      localStorage.setItem(cacheKey, JSON.stringify(list.slice(0, 100)));
    } catch {
      // ignore
    }
  }
}

/**
 * 4.1. LẤY LỊCH SỬ LÀM BÀI CỦA NGƯỜI DÙNG CỤ THỂ
 */
export async function fetchUserExamResults(userId?: string): Promise<ExamResultHistory[]> {
  const currentUid = userId || auth.currentUser?.uid;
  if (!currentUid) return [];

  try {
    const resultsCol = collection(db, "exam_results");
    try {
      const q = query(
        resultsCol,
        where("userId", "==", currentUid),
        orderBy("createdAt", "desc"),
        firestoreLimit(100)
      );
      const snapshot = await getDocs(q);
      const results: ExamResultHistory[] = [];
      snapshot.forEach((d) => {
        results.push({ id: d.id, ...(d.data() as ExamResultHistory) });
      });
      if (results.length > 0) return results;
    } catch {
      // Fallback khi chưa có index kép
      const qSimple = query(resultsCol, where("userId", "==", currentUid));
      const snapshot = await getDocs(qSimple);
      const results: ExamResultHistory[] = [];
      snapshot.forEach((d) => {
        results.push({ id: d.id, ...(d.data() as ExamResultHistory) });
      });
      if (results.length > 0) {
        return results.sort(
          (a, b) =>
            new Date(b.completedAt || b.createdAt || 0).getTime() -
            new Date(a.completedAt || a.createdAt || 0).getTime()
        );
      }
    }
  } catch (err) {
    console.warn("Could not query Firestore exam_results for user:", err);
  }

  // Fallback từ localStorage
  if (typeof window !== "undefined") {
    try {
      const cacheKey = `scoreup_user_results_${currentUid}`;
      const saved = localStorage.getItem(cacheKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }

  return [];
}

/**
 * 5. ĐỒNG BỘ ĐỀ THI TỪ LOCAL LÊN FIREBASE FIRESTORE (DÀNH CHO ADMIN)
 */
export async function syncAllDefaultTestsToFirestore(): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  const testsToSync = getLocalCachedTests();

  for (const test of testsToSync) {
    try {
      const testDocRef = doc(db, "tests", test.id);
      await setDoc(testDocRef, {
        ...test,
        syncedAt: new Date().toISOString()
      }, { merge: true });
      success++;
    } catch {
      failed++;
    }
  }

  return { success, failed };
}

/**
 * Lấy lịch sử nộp bài gần đây của toàn hệ thống (Dành cho Admin)
 */
export async function fetchAllExamResultsFromFirestore(limitCount: number = 60): Promise<ExamResultHistory[]> {
  try {
    const resultsCol = collection(db, "exam_results");
    const q = query(resultsCol, orderBy("createdAt", "desc"), firestoreLimit(limitCount));
    const snapshot = await getDocs(q);

    const results: ExamResultHistory[] = [];
    snapshot.forEach((d) => {
      results.push({ id: d.id, ...(d.data() as any) });
    });

    return results;
  } catch (err) {
    console.warn("Could not order exam results by createdAt, falling back to simple fetch:", err);
    try {
      const snapshot = await getDocs(collection(db, "exam_results"));
      const results: ExamResultHistory[] = [];
      snapshot.forEach((d) => {
        results.push({ id: d.id, ...(d.data() as any) });
      });
      return results
        .sort((a, b) => new Date(b.completedAt || "").getTime() - new Date(a.completedAt || "").getTime())
        .slice(0, limitCount);
    } catch (fallbackErr) {
      console.error("Error fetching exam results:", fallbackErr);
      return [];
    }
  }
}

/**
 * Tạo mới một bài thi trong Thư viện đề thi chung (Cập nhật đồng thời vào Local & Firestore)
 */
export async function createToeicTestInFirestore(test: Omit<ToeicTest, "id"> & { id?: string }): Promise<ToeicTest | null> {
  try {
    const testId = test.id || `test_${Date.now()}`;
    const newTest: ToeicTest = {
      ...test,
      id: testId,
      createdAt: test.createdAt || new Date().toISOString()
    };

    const sanitizedTest = removeUndefinedFields(newTest);

    // 1. Cập nhật vào Local cache
    updateSingleLocalTest(sanitizedTest);
    invalidateMemoryCache("all_tests");

    // 2. Cập nhật vào Firestore
    const testDocRef = doc(db, "tests", testId);
    await setDoc(testDocRef, sanitizedTest);
    return sanitizedTest;
  } catch (err) {
    console.error("Error creating test in Firestore:", err);
    return null;
  }
}

/**
 * Xóa một bài thi khỏi Thư viện đề thi chung (Xóa đồng thời khỏi Local & Firestore)
 */
export async function deleteToeicTestFromFirestore(testId: string): Promise<boolean> {
  try {
    // 1. Xóa khỏi Local cache
    deleteSingleLocalTest(testId);
    invalidateMemoryCache("all_tests");

    // 2. Xóa khỏi Firestore
    const testDocRef = doc(db, "tests", testId);
    await deleteDoc(testDocRef);
    return true;
  } catch (err) {
    console.error("Error deleting test from Firestore:", err);
    return false;
  }
}

/**
 * Cập nhật thông tin chi tiết của một bài thi (Cập nhật đồng thời vào Local & Firestore)
 */
export async function updateToeicTestMetadataInFirestore(
  testId: string,
  metadata: Partial<ToeicTest>
): Promise<boolean> {
  try {
    const sanitizedMetadata = removeUndefinedFields(metadata);

    // 1. Cập nhật vào Local cache
    const currentTest = (await fetchTestById(testId)) || getLocalCachedTests().find((t) => t.id === testId);
    if (currentTest) {
      updateSingleLocalTest({
        ...currentTest,
        ...sanitizedMetadata,
        updatedAt: new Date().toISOString()
      });
      invalidateMemoryCache("all_tests");
    }

    // 2. Cập nhật vào Firestore
    const testDocRef = doc(db, "tests", testId);
    await setDoc(testDocRef, sanitizedMetadata, { merge: true });
    return true;
  } catch (err) {
    console.error("Error updating test metadata in Firestore:", err);
    return false;
  }
}

/**
 * Lưu bài đọc (ReadingArticle) cho bài thi TOEIC (Cập nhật đồng thời vào Local & Firestore theo cấp độ)
 */
export async function saveToeicTestReadingArticle(
  testId: string,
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

    const testDocRef = doc(db, "tests", testId);
    let existingMap: Partial<Record<ReadingLevel, ReadingArticle>> = {};

    try {
      const testSnap = await getDoc(testDocRef);
      if (testSnap.exists()) {
        existingMap = extractReadingArticlesMap(testSnap.data());
      }
    } catch (e) {
      console.warn("Could not read test doc prior to saving reading article:", e);
    }

    const cleanModuleId = testId.startsWith("custom_module_test_")
      ? testId.replace("custom_module_test_", "")
      : "";

    if (cleanModuleId) {
      try {
        const modSnap = await getDoc(doc(db, "user_modules", cleanModuleId));
        if (modSnap.exists()) {
          const modMap = extractReadingArticlesMap(modSnap.data());
          existingMap = { ...modMap, ...existingMap };
        }
      } catch {
        // ignore
      }
    }

    existingMap[level] = articleWithLevel;

    // 1. Cập nhật vào Local cache
    const currentTest = (await fetchTestById(testId)) || getLocalCachedTests().find((t) => t.id === testId);
    if (currentTest) {
      updateSingleLocalTest({
        ...currentTest,
        readingArticle: articleWithLevel,
        readingArticles: existingMap,
        updatedAt,
      });
      invalidateMemoryCache("all_tests");
      invalidateMemoryCache(`test_${testId}`);
    }

    // 2. Cập nhật vào Firestore
    const payload = removeUndefinedFields({
      readingArticles: existingMap,
      [`readingArticles.${level}`]: articleWithLevel,
      readingArticle: articleWithLevel,
      updatedAt,
    });

    await setDoc(testDocRef, payload, { merge: true });

    // Đồng bộ sang user_modules nếu là custom module test
    if (cleanModuleId) {
      try {
        await setDoc(doc(db, "user_modules", cleanModuleId), payload, { merge: true });
      } catch {
        // ignore
      }
    }

    return true;
  } catch (err) {
    console.error("Error saving reading article for test in Firestore:", err);
    return false;
  }
}

