import { ToeicTest, CategoryItem } from "@/types";
import { isVocabularyTest, isAdminTest } from "@/features/test-library/utils/filterTests";

/**
 * Danh mục chủ đề chuẩn hóa cho trang Từ Vựng:
 * - Giao tiếp đời sống / Hội thoại thường nhật
 * - TOEIC Chuyên đề (Kinh doanh, Hợp đồng, Đàm phán)
 * - Giao tiếp công sở (Hội họp, Email, Đồng nghiệp)
 * - Du lịch & Dịch vụ (Khách sạn, Sân bay, Lữ hành)
 */
export const DEFAULT_VOCABULARY_CATEGORIES: CategoryItem[] = [
  { id: "giao-tiep", name: "Giao tiếp đời sống", order: 1 },
  { id: "toeic", name: "TOEIC Chuyên đề", order: 2 },
  { id: "cong-so", name: "Giao tiếp công sở", order: 3 },
  { id: "du-lich", name: "Du lịch & Dịch vụ", order: 4 },
];

/**
 * Kiểm tra xem bài test có phải là học phần từ vựng hệ thống do Admin cung cấp hay không
 */
export function isSystemVocabularyTest(test: ToeicTest): boolean {
  const category = (test.category || "").toLowerCase().trim();
  const lowerTitle = (test.title || "").toLowerCase().trim();
  const catType = (test.categoryType || test.lessonType || "").toLowerCase().trim();
  const id = (test.id || "").toLowerCase().trim();
  const lesson = (test.lesson || "").toLowerCase().trim();

  // Tuyệt đối không đưa đề thi thử Full Test / Ngữ pháp / Đề thi vào trang từ vựng
  if (
    category.includes("full test") ||
    category.includes("thi thử") ||
    category.includes("đề thi") ||
    category === "word form" ||
    category === "đuôi từ loại" ||
    category === "câu bị động" ||
    lowerTitle.includes("full test") ||
    lowerTitle.includes("thi thử") ||
    lowerTitle.includes("đề thi") ||
    lowerTitle.includes("phân biệt loại từ") ||
    lowerTitle.includes("đuôi loại từ") ||
    lowerTitle.includes("bẫy đề thi") ||
    catType === "full-test" ||
    catType.includes("wordform") ||
    id.includes("full-test") ||
    lesson.includes("full test") ||
    lesson.includes("thi thử")
  ) {
    return false;
  }

  // Học phần custom load từ BE (id custom_module_test_*) do admin tạo cũng là
  // học phần hệ thống — isAdminTest không nhận diện được vì id là custom.
  const testRecord = test as unknown as Record<string, unknown>;
  const isAdminCustomModule =
    id.startsWith("custom_module_test_") && testRecord.authorRole === "admin";

  return isVocabularyTest(test) && (isAdminTest(test) || isAdminCustomModule);
}

/**
 * Trích xuất danh mục chuyên đề từ vựng dựa trên các học phần hiện có và danh mục trong hệ thống
 */
export function extractVocabularyCategories(
  vocabTests: ToeicTest[],
  allCategories: CategoryItem[]
): CategoryItem[] {
  const categoryMap = new Map<string, CategoryItem>();

  // 1. Luôn ưu tiên nạp các danh mục chủ đề hội thoại & giao tiếp & TOEIC chuẩn hóa
  DEFAULT_VOCABULARY_CATEGORIES.forEach((cat) => {
    categoryMap.set(cat.id, cat);
  });

  // 2. Thêm các danh mục liên quan đến từ vựng có trong Firestore/DB (loại trừ các danh mục ngữ pháp, đề thi thử full test)
  allCategories.forEach((cat) => {
    const id = (cat.id || "").toLowerCase().trim();
    const name = (cat.name || "").toLowerCase().trim();

    // Bỏ qua các danh mục ngữ pháp / đề thi / đề thi thử full test
    if (
      id === "word-form" ||
      id === "grammar" ||
      id === "passive-voice" ||
      id === "suffix" ||
      id === "full-test" ||
      id.includes("full-test") ||
      id.includes("exam") ||
      name.includes("word form") ||
      name.includes("ngữ pháp") ||
      name.includes("bị động") ||
      name.includes("full test") ||
      name.includes("thi thử") ||
      name.includes("đề thi")
    ) {
      return;
    }

    if (
      id === "vocabulary" ||
      id.includes("vocab") ||
      id.includes("giao-tiep") ||
      id.includes("communication") ||
      name.includes("từ vựng") ||
      name.includes("giao tiếp")
    ) {
      if (!categoryMap.has(id)) {
        categoryMap.set(id, cat);
      }
    }
  });

  // 3. Thêm các chuyên đề/category thực tế xuất hiện trong danh sách học phần từ vựng
  vocabTests.forEach((test) => {
    const rawCategory = (test.category || "").trim();
    const catType = (test.categoryType || "").trim();
    if (!rawCategory) return;

    // Bỏ qua nếu là danh mục ngữ pháp hoặc đề thi / full test
    const lowerRaw = rawCategory.toLowerCase();
    if (
      lowerRaw === "word form" ||
      lowerRaw === "ngữ pháp toeic" ||
      lowerRaw === "câu bị động" ||
      lowerRaw === "đuôi từ loại" ||
      lowerRaw.includes("word form") ||
      lowerRaw.includes("ngữ pháp") ||
      lowerRaw.includes("bị động") ||
      lowerRaw.includes("full test") ||
      lowerRaw.includes("thi thử") ||
      lowerRaw.includes("đề thi") ||
      catType === "full-test"
    ) {
      return;
    }

    const slugId =
      catType ||
      rawCategory
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    if (!categoryMap.has(slugId)) {
      categoryMap.set(slugId, {
        id: slugId,
        name: rawCategory,
        order: 10,
      });
    }
  });

  return Array.from(categoryMap.values()).sort(
    (a, b) => (a.order || 99) - (b.order || 99)
  );
}

/**
 * Kiểm tra học phần từ vựng có khớp với danh mục chuyên đề đang chọn hay không
 */
export function matchesVocabularyCategory(
  test: ToeicTest,
  selectedCategory: string,
  categories: CategoryItem[]
): boolean {
  if (!selectedCategory || selectedCategory === "all") return true;

  const target = selectedCategory.toLowerCase().trim();
  const testCatType = (test.categoryType || "").toLowerCase().trim();
  const testCategory = (test.category || "").toLowerCase().trim();
  const testSubtopic = (test.subtopic || "").toLowerCase().trim();
  const testTitle = (test.title || "").toLowerCase().trim();

  // 1. Phân loại chuẩn theo tab Giao tiếp đời sống (giao-tiep)
  if (target === "giao-tiep") {
    // Chỉ khớp các bài giao tiếp đời sống / thường nhật, loại trừ giao tiếp công sở
    if (testCatType === "cong-so" || testCategory.includes("công sở")) return false;
    return (
      testCatType === "giao-tiep" ||
      testCategory === "giao tiếp" ||
      testSubtopic.includes("đời sống") ||
      testSubtopic.includes("kết bạn") ||
      testSubtopic.includes("hội thoại") ||
      testTitle.includes("hàng ngày") ||
      testTitle.includes("bắt chuyện")
    );
  }

  // 2. Phân loại chuẩn theo tab TOEIC Chuyên đề (toeic)
  if (target === "toeic") {
    return (
      testCatType === "toeic" ||
      testCategory === "toeic" ||
      testCategory === "từ vựng toeic" ||
      testSubtopic.includes("hợp đồng") ||
      testSubtopic.includes("đàm phán") ||
      testSubtopic.includes("marketing") ||
      testTitle.includes("toeic trọng tâm") ||
      testTitle.includes("toeic chuyên đề")
    );
  }

  // 3. Phân loại chuẩn theo tab Giao tiếp công sở (cong-so)
  if (target === "cong-so") {
    return (
      testCatType === "cong-so" ||
      testCategory.includes("công sở") ||
      testSubtopic.includes("họp hành") ||
      testSubtopic.includes("hội họp") ||
      testSubtopic.includes("email") ||
      testTitle.includes("công sở") ||
      testTitle.includes("email công việc")
    );
  }

  // 4. Phân loại chuẩn theo tab Du lịch & Dịch vụ (du-lich)
  if (target === "du-lich") {
    return (
      testCatType === "du-lich" ||
      testCategory.includes("du lịch") ||
      testSubtopic.includes("du lịch") ||
      testSubtopic.includes("khách sạn") ||
      testSubtopic.includes("sân bay") ||
      testTitle.includes("du lịch") ||
      testTitle.includes("khách sạn")
    );
  }

  // 5. Khớp theo danh mục tùy chỉnh khác
  const matchedCat = categories.find(
    (c) => c.id.toLowerCase() === target || c.name.toLowerCase() === target
  );
  const targetName = matchedCat ? matchedCat.name.toLowerCase() : target;

  return (
    testCatType === target ||
    testCategory === target ||
    testCategory === targetName ||
    testSubtopic === target ||
    testSubtopic === targetName ||
    testCategory.includes(target) ||
    testCategory.includes(targetName)
  );
}
