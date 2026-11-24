// ============================================================
// SCORE UP TOEIC - CATEGORIES & TAXONOMY SERVICE (FE-19, FE-24)
// ============================================================

import { CategoryItem } from "@/types";
import { api } from "@/lib/api-client";

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "word-form", name: "Word Form (Từ Loại)", icon: "🏷️", description: "Nhận diện danh từ, động từ, tính từ, trạng từ", order: 1 },
  { id: "grammar", name: "Ngữ pháp TOEIC", icon: "📐", description: "Các chủ điểm ngữ pháp trọng tâm đề thi TOEIC Part 5", order: 2 },
  { id: "passive-voice", name: "Câu bị động", icon: "🔄", description: "Cấu trúc và bài tập câu bị động thường gặp", order: 3 },
  { id: "suffix", name: "Đuôi từ loại", icon: "🔤", description: "Quy tắc nhận diện hậu tố từ vựng TOEIC", order: 4 },
  { id: "vocabulary", name: "Từ vựng TOEIC", icon: "📚", description: "Bộ từ vựng trọng tâm 600+ và 900+ TOEIC", order: 5 },
  { id: "full-test", name: "Đề thi thử Full Test", icon: "🎯", description: "Đề thi thử mô phỏng thời gian và cấu trúc chuẩn", order: 6 }
];

/**
 * Lấy toàn bộ danh sách danh mục đề thi từ Backend
 * - Endpoint: GET /api/v1/categories
 * - Tự động sắp xếp tăng dần theo trường order
 * - Graceful Fallback: Trả về DEFAULT_CATEGORIES nếu lỗi mạng hoặc backend chưa có dữ liệu
 */
export async function fetchCategories(): Promise<CategoryItem[]> {
  try {
    const list = await api.get<CategoryItem[] | { data?: CategoryItem[]; categories?: CategoryItem[] }>("/categories");

    let items: CategoryItem[] = [];
    if (Array.isArray(list)) {
      items = list;
    } else if (list && typeof list === "object") {
      if (Array.isArray(list.data)) {
        items = list.data;
      } else if (Array.isArray(list.categories)) {
        items = list.categories;
      }
    }

    if (items.length > 0) {
      return [...items].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    }

    return DEFAULT_CATEGORIES;
  } catch (err) {
    console.warn("Failed to fetch categories from backend, using default fallback:", err);
    return DEFAULT_CATEGORIES;
  }
}

/**
 * Lấy chi tiết một danh mục theo ID
 * - Endpoint: GET /api/v1/categories/:id
 */
export async function fetchCategoryById(id: string): Promise<CategoryItem | null> {
  const cleanId = (id || "").trim();
  if (!cleanId) return null;

  try {
    const category = await api.get<CategoryItem | { data?: CategoryItem; category?: CategoryItem }>(`/categories/${encodeURIComponent(cleanId)}`);
    if (!category) return null;
    if ("id" in category && category.id) return category as CategoryItem;
    if ("data" in category && category.data && category.data.id) return category.data;
    if ("category" in category && category.category && category.category.id) return category.category;
    return category as CategoryItem;
  } catch (err) {
    console.warn(`Failed to fetch category by id "${cleanId}":`, err);
    return null;
  }
}

/**
 * Tạo mới một danh mục đề thi (Dành cho Quản trị viên)
 * - Endpoint: POST /api/v1/categories
 */
export async function createCategory(
  category: Omit<CategoryItem, "id"> & { id?: string }
): Promise<CategoryItem | null> {
  try {
    const payload: Omit<CategoryItem, "id"> & { id?: string } = {
      ...category,
      name: (category.name || "").trim(),
    };
    if (category.id && category.id.trim()) {
      payload.id = category.id.trim();
    } else {
      delete payload.id;
    }

    const result = await api.post<CategoryItem | { data?: CategoryItem; category?: CategoryItem }>("/categories", payload);
    if (!result) return null;
    if ("id" in result && result.id) return result as CategoryItem;
    if ("data" in result && result.data && result.data.id) return result.data;
    if ("category" in result && result.category && result.category.id) return result.category;
    return result as CategoryItem;
  } catch (err) {
    console.error("Failed to create category via backend:", err);
    return null;
  }
}

/**
 * Cập nhật thông tin danh mục đề thi (Dành cho Quản trị viên)
 * - Endpoint: PUT /api/v1/categories/:id
 */
export async function updateCategory(
  id: string,
  data: Partial<CategoryItem>
): Promise<boolean> {
  const cleanId = (id || "").trim();
  if (!cleanId) return false;

  try {
    await api.put<CategoryItem>(`/categories/${encodeURIComponent(cleanId)}`, data);
    return true;
  } catch (err) {
    console.error(`Failed to update category "${cleanId}":`, err);
    return false;
  }
}

/**
 * Xóa danh mục đề thi (Dành cho Quản trị viên)
 * - Endpoint: DELETE /api/v1/categories/:id
 */
export async function deleteCategory(id: string): Promise<boolean> {
  const cleanId = (id || "").trim();
  if (!cleanId) return false;

  try {
    await api.delete(`/categories/${encodeURIComponent(cleanId)}`);
    return true;
  } catch (err) {
    console.error(`Failed to delete category "${cleanId}":`, err);
    return false;
  }
}

/**
 * Đồng bộ danh mục mặc định chuẩn TOEIC lên Backend (Dành cho Quản trị viên)
 * - Endpoint: POST /api/v1/categories/sync-defaults
 */
export async function syncDefaultCategories(): Promise<{ success: number; total: number }> {
  try {
    const result = await api.post<
      CategoryItem[] | { success?: number; count?: number; total?: number; data?: CategoryItem[] }
    >("/categories/sync-defaults");

    let count = DEFAULT_CATEGORIES.length;
    if (Array.isArray(result)) {
      count = result.length;
    } else if (result && typeof result === "object") {
      if (typeof result.success === "number") count = result.success;
      else if (typeof result.count === "number") count = result.count;
      else if (Array.isArray(result.data)) count = result.data.length;
    }

    return { success: count, total: DEFAULT_CATEGORIES.length };
  } catch (err) {
    console.error("Failed to sync default categories via backend:", err);
    return { success: 0, total: DEFAULT_CATEGORIES.length };
  }
}

// ============================================================
// 🔄 BACKWARD-COMPATIBLE ALIASES FOR EXISTING HOOKS
// ============================================================
export const fetchAllCategoriesFromFirestore = fetchCategories;
export const createCategoryInFirestore = createCategory;
export const updateCategoryInFirestore = updateCategory;
export const deleteCategoryFromFirestore = deleteCategory;
export const syncDefaultCategoriesToFirestore = syncDefaultCategories;

export const categoryService = {
  fetchCategories,
  fetchCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  syncDefaultCategories,
  fetchAllCategoriesFromFirestore,
  createCategoryInFirestore,
  updateCategoryInFirestore,
  deleteCategoryFromFirestore,
  syncDefaultCategoriesToFirestore,
};
