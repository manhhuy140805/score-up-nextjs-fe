# Design Spec: FE-24 Tests — Điều hướng & Lọc Danh mục Đề thi TOEIC

**Date**: 2026-11-23  
**Status**: DRAFT FOR APPROVAL  
**Branch**: `feat/FE-24-tests-categories-filtering`  
**PR**: `[FE] FE-24 - Điều hướng & Lọc Danh mục Đề thi TOEIC`  
**Assignee**: Han  
**Backend API**: `GET /api/v1/categories, GET /api/v1/categories/:id` (cùng các API admin: `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`, `POST /categories/sync-defaults`)  

---

## 1. Intent & The Why

Danh mục đề thi (`categories`) là nền tảng phân loại trọng tâm cho toàn bộ thư viện đề thi TOEIC, màn hình học từ vựng và bảng điều khiển quản trị. 

Hiện tại:
- File `services/category.service.ts` đang phụ thuộc trực tiếp vào Firebase Client SDK (`firebase/firestore`, `@/lib/firebase`), vi phạm nguyên tắc kiến trúc tách biệt (Decoupling) và chuyển đổi sang Backend NestJS.
- Backend NestJS (`score-up-toeic-be`) đã có sẵn module `CategoriesController` cung cấp đầy đủ các REST endpoint chuẩn:
  + Lấy danh sách danh mục đã sắp xếp theo `order`: `GET /api/v1/categories`.
  + Xem chi tiết 1 danh mục theo ID: `GET /api/v1/categories/:id`.
  + Quản trị danh mục (Admin): `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`, `POST /categories/sync-defaults`.
- Cần viết lại toàn diện `services/category.service.ts` sang sử dụng `lib/api-client.ts`, loại bỏ 100% Firebase khỏi file service, đồng thời duy trì các tên hàm cũ dưới dạng alias để đảm bảo tính tương thích ngược hoàn hảo cho các hook hiện hành (`useTestLibrary`, `useVocabulary`, `useUnifiedTestDetail`, `useAdminDashboard`).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **G-1**: Viết lại `services/category.service.ts` kết nối trực tiếp với Backend API qua `lib/api-client.ts`.
- **G-2**: Cung cấp hàm `fetchCategories()` gọi `GET /api/v1/categories`, tự động đảm bảo danh sách được sắp xếp theo thứ tự `order` tăng dần.
- **G-3**: Cung cấp hàm `fetchCategoryById(id)` gọi `GET /api/v1/categories/:id`.
- **G-4**: Chuyển đổi trọn gói các hàm quản trị danh mục sang Backend API: `createCategory()`, `updateCategory()`, `deleteCategory()`, `syncDefaultCategories()`.
- **G-5**: Bảo toàn khả năng tương thích ngược 100% bằng cách re-export các alias:
  + `fetchAllCategoriesFromFirestore`
  + `createCategoryInFirestore`
  + `updateCategoryInFirestore`
  + `deleteCategoryFromFirestore`
  + `syncDefaultCategoriesToFirestore`
- **G-6**: Cơ chế Graceful Fallback: Nếu backend gặp sự cố mạng hoặc chưa khởi tạo, `fetchCategories()` trả về danh sách `DEFAULT_CATEGORIES` an toàn, ngăn ngừa crash giao diện.
- **G-7**: Loại bỏ 100% import `@/lib/firebase` và Firestore SDK trong `services/category.service.ts`.
- **G-8**: Giới hạn PR: ≤ 15 files, diff sản phẩm ≤ 400 lines (ước tính ~130 dòng).

### Non-Goals
- Không thay đổi logic lọc danh mục client trong `features/test-library/utils/filterTests.ts` (`filterExamCategories`, `matchesExamCategory`) vì logic này đã hoàn thiện và hoạt động ổn định.
- Không can thiệp sửa đổi backend NestJS.

### Anti-Goals
- Không phá vỡ (breaking change) chữ ký hàm hiện tại của `fetchAllCategoriesFromFirestore` để tránh phải sửa đổi lan man nhiều files ngoài phạm vi PR.

---

## 3. Constraints & PR Sizing

- **File Count Limit**: ≤ 15 files.
- **Product Code Diff Limit**: ≤ 400 lines (ước tính ~130 dòng diff).
- **Decoupling**: 0 direct queries to Firebase Client SDK trong luồng danh mục.
- **Type Safety**: `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage**: 100% pass với unit tests cho `categoryService`.

---

## 4. Approaches & Selected Direction

1. **Phương án 1 (ĐƯỢC CHỌN) - Viết lại trọn gói `category.service.ts` + Backward-Compatible Aliases:**
   - Thay thế toàn bộ Firebase bằng `api` từ `@/lib/api-client`.
   - Kết nối đầy đủ:
     + `GET /categories` -> `fetchCategories`
     + `GET /categories/:id` -> `fetchCategoryById`
     + `POST /categories` -> `createCategory`
     + `PUT /categories/:id` -> `updateCategory`
     + `DELETE /categories/:id` -> `deleteCategory`
     + `POST /categories/sync-defaults` -> `syncDefaultCategories`
   - Khai báo alias trỏ về các hàm mới.
   - *Lý do chọn:* Xóa sạch 100% Firebase khỏi service, không làm vỡ bất kỳ hook nào, kích thước PR cực kỳ nhỏ gọn (~130 dòng diff).

2. **Phương án 2 - Tách service người dùng và service admin riêng:**
   - *Hạn chế:* Phức tạp hóa cấu trúc không cần thiết, tăng số file và dòng diff của PR.

---

## 5. Technical Architecture & Data Contract

### 5.1. Backend Contract (`score-up-toeic-be`)
- **GET `/api/v1/categories`**:
  - Response: Mảng các đối tượng `CategoryItem[]`, đã được backend sort theo `order`.
- **GET `/api/v1/categories/:id`**:
  - Response: Đối tượng `CategoryItem`.
- **POST `/api/v1/categories`**:
  - Request body: `{ name: string, icon?: string, description?: string, order?: number, slug?: string }`.
  - Response: `CategoryItem`.
- **PUT `/api/v1/categories/:id`**:
  - Request body: `Partial<CreateCategoryDto>`.
  - Response: `CategoryItem`.
- **DELETE `/api/v1/categories/:id`**:
  - Response: HTTP 204 No Content.
- **POST `/api/v1/categories/sync-defaults`**:
  - Response: `CategoryItem[]`.

### 5.2. Service Architecture (`services/category.service.ts`)
```ts
export interface CategoryItem {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  order?: number;
  slug?: string;
  isDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_CATEGORIES: CategoryItem[] = [ ... ];

// New Standard API Methods
export async function fetchCategories(): Promise<CategoryItem[]>;
export async function fetchCategoryById(id: string): Promise<CategoryItem | null>;
export async function createCategory(category: Omit<CategoryItem, "id"> & { id?: string }): Promise<CategoryItem | null>;
export async function updateCategory(id: string, data: Partial<CategoryItem>): Promise<boolean>;
export async function deleteCategory(id: string): Promise<boolean>;
export async function syncDefaultCategories(): Promise<{ success: number; total: number }>;

// Backward-Compatible Aliases
export const fetchAllCategoriesFromFirestore = fetchCategories;
export const createCategoryInFirestore = createCategory;
export const updateCategoryInFirestore = updateCategory;
export const deleteCategoryFromFirestore = deleteCategory;
export const syncDefaultCategoriesToFirestore = syncDefaultCategories;
```

---

## 6. Verification & Test Plan

- **Unit Tests (`tests/category-service.test.ts`)**:
  - Test 1: `fetchCategories` gọi `GET /categories` thành công và trả về danh sách được sắp xếp.
  - Test 2: `fetchCategories` graceful fallback về `DEFAULT_CATEGORIES` khi API backend gặp lỗi mạng.
  - Test 3: `fetchCategoryById` gọi `GET /categories/:id` và trả về chi tiết danh mục.
  - Test 4: `fetchCategoryById` trả về `null` khi ID không tồn tại hoặc lỗi.
  - Test 5: `createCategory` gọi `POST /categories` và trả về bản ghi tạo mới.
  - Test 6: `updateCategory` gọi `PUT /categories/:id` và trả về `true`.
  - Test 7: `deleteCategory` gọi `DELETE /categories/:id` và trả về `true`.
  - Test 8: `syncDefaultCategories` gọi `POST /categories/sync-defaults` và trả về `{ success, total }`.
  - Test 9: Xác minh tất cả alias (`fetchAllCategoriesFromFirestore`, v.v.) hoạt động đồng nhất với hàm chuẩn.
- **TypeScript Typecheck**: `npx tsc --noEmit` đạt 0 lỗi.
- **Suite Test Runner**: `npm test` pass 100%.
- **Production Build**: `npm run build` hoàn thành không lỗi.
- **Firebase Audit**: Kiểm tra không còn chuỗi `firebase` nào trong `services/category.service.ts`.
