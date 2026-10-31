import { ToeicTest, CategoryItem } from "@/types";

/**
 * Kiểm tra xem một bài test có phải là học phần / bộ từ vựng hay không
 */
export function isVocabularyTest(test: ToeicTest): boolean {
  // 1. Nếu khai báo rõ ràng moduleType là real_exam -> ĐÂY LÀ ĐỀ THI, KHÔNG PHẢI TỪ VỰNG!
  if (test.moduleType === "real_exam") return false;

  // 2. Nếu khai báo rõ ràng moduleType là vocabulary -> CHẮC CHẮN LÀ TỪ VỰNG!
  if (test.moduleType === "vocabulary") return true;

  const id = (test.id || "").toLowerCase();
  const lowerTitle = (test.title || "").toLowerCase().trim();
  const category = (test.category || "").toLowerCase().trim();
  const lesson = (test.lesson || "").toLowerCase().trim();
  const catType = (test.categoryType || test.lessonType || "").toLowerCase().trim();

  // 3. Nếu là các bộ đề học từ vựng / hậu tố / loại từ chuyên sâu có câu hỏi từ vựng
  if (
    id.includes("suffix-rules") ||
    id.includes("wordform") ||
    id.includes("special-pos")
  ) {
    return true;
  }

  // 4. Đề từ vựng có cấu trúc từ flashcard / danh sách từ (có trường word và meaning)
  if (
    test.questions &&
    test.questions.length > 0 &&
    test.questions.some((q) => Boolean(q.word && q.meaning))
  ) {
    if (!id.includes("passive-voice") && !id.includes("full-test") && !category.includes("câu bị động")) {
      return true;
    }
  }

  // 5. Các bộ đề chuyên đề Câu bị động / Đề thi thử Full Test / Đề thi trắc nghiệm thuần túy
  const isExamNotVocab =
    id.includes("passive-voice") ||
    id.includes("full-test") ||
    category === "câu bị động" ||
    category === "đề thi thử full test" ||
    category.includes("full test") ||
    category.includes("thi thử") ||
    category.includes("đề thi") ||
    catType === "full-test" ||
    lesson === "passive voice" ||
    lesson.includes("full test") ||
    lesson.includes("thi thử") ||
    lowerTitle.includes("full test") ||
    lowerTitle.includes("đề thi thử") ||
    lowerTitle.includes("thi thử") ||
    lowerTitle.includes("câu bị động");

  if (isExamNotVocab) {
    return false;
  }

  // 6. Nếu category hoặc lesson là từ vựng
  if (
    category === "từ vựng" ||
    category === "từ vựng toeic" ||
    category === "vocabulary" ||
    lesson === "từ vựng" ||
    lesson === "vocabulary" ||
    category.includes("từ vựng") ||
    category.includes("vocabulary")
  ) {
    return true;
  }

  // 7. Nếu tiêu đề chứa từ khóa từ vựng rõ ràng (ví dụ: "11 Từ Vựng TOEIC...", "Từ vựng chuyên đề...")
  if (
    lowerTitle.includes("từ vựng") ||
    lowerTitle.includes("vocabulary") ||
    lowerTitle.includes("flashcard")
  ) {
    return true;
  }

  // 8. Nhóm danh mục từ vựng theo chủ đề
  if (
    catType === "vocabulary" ||
    catType.includes("vocab") ||
    catType === "giao-tiep" ||
    catType === "cong-so" ||
    catType === "du-lich" ||
    catType === "toeic" ||
    category === "giao tiếp" ||
    category === "giao tiếp công sở" ||
    category === "du lịch & dịch vụ"
  ) {
    return true;
  }

  return false;
}

/**
 * Kiểm tra xem bài test có phải do người dùng tạo hay không (không phân biệt public/private)
 */
export function isUserCreatedTest(test: ToeicTest): boolean {
  const isCustomId =
    test.id.startsWith("custom_module_test_") ||
    test.id.startsWith("custom_folder_test_");
  const hasUserRef = Boolean(test.folderId) || Boolean(test.moduleSetId);
  const isPersonalCategory = test.category === "Từ vựng cá nhân";

  const testRecord = test as unknown as Record<string, unknown>;
  const isAdmin =
    testRecord.authorRole === "admin" ||
    testRecord.isAdmin === true ||
    testRecord.creatorRole === "admin";

  if (isCustomId || hasUserRef || isPersonalCategory) return true;
  if (test.authorId && !isAdmin) return true;

  return false;
}

/**
 * Kiểm tra xem bài test có phải do người dùng tạo và được chia sẻ công khai hay không
 */
export function isUserPublicTest(test: ToeicTest): boolean {
  if (test.isPublic === false) return false;
  return isUserCreatedTest(test);
}

/**
 * Kiểm tra xem bài test có phải là đề thi chính thức từ Admin (Hệ thống) hay không
 */
export function isAdminTest(test: ToeicTest): boolean {
  return !isUserCreatedTest(test);
}

/**
 * Lọc danh mục dành riêng cho đề thi (loại bỏ danh mục từ vựng)
 */
export function filterExamCategories(categories: CategoryItem[]): CategoryItem[] {
  return categories.filter((c) => {
    const id = (c.id || "").toLowerCase().trim();
    const name = (c.name || "").toLowerCase().trim();
    return id !== "vocabulary" && !name.includes("từ vựng") && !name.includes("vocabulary");
  });
}

/**
 * Kiểm tra đề thi có khớp với danh mục đang chọn hay không
 */
export function matchesExamCategory(
  test: ToeicTest,
  selectedCategory: string,
  categories: CategoryItem[],
): boolean {
  if (!selectedCategory || selectedCategory === "all") return true;

  const catType = (test.categoryType || test.lessonType || "").toLowerCase().trim();
  const lesson = (test.lesson || test.category || "").toLowerCase().trim();
  const target = selectedCategory.toLowerCase().trim();

  const matchedCat = categories.find(
    (c) => c.id.toLowerCase() === target || c.name.toLowerCase() === target,
  );
  const targetName = matchedCat ? matchedCat.name.toLowerCase() : target;

  if (catType === target || lesson === target || lesson === targetName) return true;

  if (target === "word-form") {
    return (
      catType === "word-form" ||
      catType.includes("wordform") ||
      catType.includes("suffix") ||
      catType.includes("special-pos") ||
      lesson.includes("word form") ||
      lesson.includes("loại từ")
    );
  }

  if (target === "passive-voice") {
    return (
      catType === "passive-voice" ||
      catType.includes("passive") ||
      lesson.includes("bị động") ||
      lesson.includes("passive")
    );
  }

  return (
    catType.includes(target) ||
    lesson.includes(target) ||
    lesson.includes(targetName)
  );
}

/**
 * Làm sạch tiêu đề bài test: loại bỏ icon 📖 và số câu/từ thừa ở cuối tiêu đề (ví dụ: " (107 câu/từ)")
 */
export function cleanExamTitle(title?: string): string {
  if (!title) return "";
  return title
    .replace(/^📖\s*/, "")
    .replace(/\s*\(\d+\s*(câu\/từ|câu|từ)\)\s*$/i, "")
    .trim();
}
