import { CategoryItem } from "@/types";
import { db } from "@/lib/firebase";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc
} from "firebase/firestore";

// ============================================================
// 🏷️ QUẢN LÝ DANH MỤC ĐỀ THI & BÀI HỌC (CATEGORIES)
// ============================================================

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "word-form", name: "Word Form (Từ Loại)", icon: "🏷️", description: "Nhận diện danh từ, động từ, tính từ, trạng từ", order: 1 },
  { id: "grammar", name: "Ngữ pháp TOEIC", icon: "📐", description: "Các chủ điểm ngữ pháp trọng tâm đề thi TOEIC Part 5", order: 2 },
  { id: "passive-voice", name: "Câu bị động", icon: "🔄", description: "Cấu trúc và bài tập câu bị động thường gặp", order: 3 },
  { id: "suffix", name: "Đuôi từ loại", icon: "🔤", description: "Quy tắc nhận diện hậu tố từ vựng TOEIC", order: 4 },
  { id: "vocabulary", name: "Từ vựng TOEIC", icon: "📚", description: "Bộ từ vựng trọng tâm 600+ và 900+ TOEIC", order: 5 },
  { id: "full-test", name: "Đề thi thử Full Test", icon: "🎯", description: "Đề thi thử mô phỏng thời gian và cấu trúc chuẩn", order: 6 }
];

/**
 * Lấy tất cả danh mục bài học từ Firestore (Tự động nạp danh mục mặc định nếu chưa có)
 */
export async function fetchAllCategoriesFromFirestore(): Promise<CategoryItem[]> {
  try {
    const categoriesCol = collection(db, "categories");
    const snapshot = await getDocs(categoriesCol);

    if (snapshot.empty) {
      for (const cat of DEFAULT_CATEGORIES) {
        await setDoc(doc(db, "categories", cat.id), {
          ...cat,
          createdAt: new Date().toISOString()
        });
      }
      return DEFAULT_CATEGORIES;
    }

    const list: CategoryItem[] = [];
    snapshot.forEach((d) => {
      list.push({ id: d.id, ...(d.data() as any) });
    });

    return list.sort((a, b) => (a.order || 99) - (b.order || 99));
  } catch (err) {
    console.error("Error fetching categories from Firestore:", err);
    return DEFAULT_CATEGORIES;
  }
}

/**
 * Tạo mới danh mục trong Firestore
 */
export async function createCategoryInFirestore(category: Omit<CategoryItem, "id"> & { id?: string }): Promise<CategoryItem | null> {
  try {
    const slug = (category.name || "danh-muc")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const catId = category.id?.trim() || (slug ? slug : `cat_${Date.now()}`);

    const newCategory: CategoryItem = {
      ...category,
      id: catId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const docRef = doc(db, "categories", catId);
    await setDoc(docRef, newCategory);
    return newCategory;
  } catch (err) {
    console.error("Error creating category in Firestore:", err);
    return null;
  }
}

/**
 * Cập nhật thông tin danh mục
 */
export async function updateCategoryInFirestore(id: string, data: Partial<CategoryItem>): Promise<boolean> {
  try {
    const docRef = doc(db, "categories", id);
    await setDoc(
      docRef,
      {
        ...data,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.error("Error updating category in Firestore:", err);
    return false;
  }
}

/**
 * Xóa danh mục khỏi Firestore
 */
export async function deleteCategoryFromFirestore(id: string): Promise<boolean> {
  try {
    const docRef = doc(db, "categories", id);
    await deleteDoc(docRef);
    return true;
  } catch (err) {
    console.error("Error deleting category from Firestore:", err);
    return false;
  }
}

/**
 * Đồng bộ danh mục mặc định lên Firestore
 */
export async function syncDefaultCategoriesToFirestore(): Promise<{ success: number; total: number }> {
  try {
    let success = 0;
    for (const cat of DEFAULT_CATEGORIES) {
      await setDoc(doc(db, "categories", cat.id), {
        ...cat,
        createdAt: new Date().toISOString()
      });
      success++;
    }
    return { success, total: DEFAULT_CATEGORIES.length };
  } catch (err) {
    console.error("Error syncing default categories:", err);
    return { success: 0, total: DEFAULT_CATEGORIES.length };
  }
}
