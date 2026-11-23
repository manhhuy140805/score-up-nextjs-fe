# FE-24 Tests — Điều hướng & Lọc Danh mục Đề thi TOEIC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Viết lại toàn bộ `services/category.service.ts` kết nối trực tiếp với Backend API (`GET /api/v1/categories`, `GET /api/v1/categories/:id`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`, `POST /categories/sync-defaults`), loại bỏ 100% Firebase Client SDK và duy trì các alias tương thích ngược.

**Architecture:** Sử dụng `api` từ `lib/api-client.ts` để thực hiện tất cả các thao tác danh mục qua REST API. Đảm bảo hàm lấy danh mục tự động sắp xếp theo trường `order` và có cơ chế fallback về `DEFAULT_CATEGORIES` khi mạng gặp sự cố. Cung cấp các alias trùng tên hàm Firestore cũ để các hook tiêu thụ không phát sinh breaking change.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Axios client (`lib/api-client.ts`), Node.js Test Runner (`tsx --test`).

**Spec:** [`docs/superpowers/specs/2026-11-23-fe-24-tests-categories-filtering-design.md`](file:///D:/HK126\NoSQL\BTCK\score-up-nextjs-fe\docs\superpowers\specs\2026-11-23-fe-24-tests-categories-filtering-design.md)

## Global Constraints

- **Backend APIs**:
  - `GET /api/v1/categories` -> `CategoryItem[]`
  - `GET /api/v1/categories/:id` -> `CategoryItem`
  - `POST /api/v1/categories` -> `CategoryItem`
  - `PUT /api/v1/categories/:id` -> `CategoryItem`
  - `DELETE /api/v1/categories/:id` -> `void` (204 No Content)
  - `POST /api/v1/categories/sync-defaults` -> `CategoryItem[]`
- **Zero Firebase**: Không còn bất kỳ import `@/lib/firebase` hay hàm Firestore SDK nào trong `services/category.service.ts`.
- **PR Scope Limit**: Tổng số file ≤ 15 files, product code diff ≤ 400 lines (ước tính ~130 dòng).

## Review Focus

1. **Backend lỗi mạng hoặc trả về mảng rỗng**: `fetchCategories` phải graceful fallback trả về `DEFAULT_CATEGORIES` an toàn, không làm crash giao diện thư viện đề thi.
2. **Sắp xếp thứ tự danh mục**: Danh mục trả về từ `fetchCategories` phải luôn được sort theo `order` tăng dần (`(a.order || 99) - (b.order || 99)`).
3. **Tra cứu danh mục theo ID không tồn tại**: `fetchCategoryById` phải trả về `null` thay vì throw unhandled error khi API trả về 404.
4. **Tương thích ngược 100%**: `fetchAllCategoriesFromFirestore`, `createCategoryInFirestore`, `updateCategoryInFirestore`, `deleteCategoryFromFirestore`, `syncDefaultCategoriesToFirestore` phải hoạt động đồng nhất với các hàm API mới.
5. **Đồng bộ mặc định (Admin)**: `syncDefaultCategories()` trả về `{ success: number, total: number }` đúng định dạng mà `useAdminDashboard` đang chờ đợi.

---

### Task 1: Write Unit Tests for `category.service.ts`

**Files:**
- Create: `tests/category-service.test.ts`
- Modify: `services/category.service.ts` (chuẩn bị interface)

**Interfaces:**
- Consumes: `api` từ `@/lib/api-client`
- Produces: Test suite kiểm thử toàn diện các hàm API và alias của `categoryService`.

- [ ] **Step 1: Write the unit test file `tests/category-service.test.ts`**

Tạo `tests/category-service.test.ts` kiểm thử các kịch bản:
1. `fetchCategories`: gọi `GET /categories`, unwrap danh sách và sort theo `order`.
2. `fetchCategories`: khi API fail (throw AppException), graceful fallback trả về `DEFAULT_CATEGORIES`.
3. `fetchCategoryById`: gọi `GET /categories/:id` và trả về chi tiết danh mục.
4. `fetchCategoryById`: trả về `null` khi API trả về 404 hoặc lỗi mạng.
5. `createCategory`: gọi `POST /categories` với payload và trả về bản ghi tạo mới.
6. `updateCategory`: gọi `PUT /categories/:id` và trả về `true` khi thành công, `false` khi lỗi.
7. `deleteCategory`: gọi `DELETE /categories/:id` và trả về `true` khi thành công, `false` khi lỗi.
8. `syncDefaultCategories`: gọi `POST /categories/sync-defaults` và trả về `{ success, total }`.
9. Backward compatibility: xác minh gọi `fetchAllCategoriesFromFirestore()` trả về kết quả giống `fetchCategories()`.

- [ ] **Step 2: Run test to observe current behavior / failures**

Run: `npx tsx --test tests/category-service.test.ts`  
Expected: Test sẽ fail hoặc gọi vào Firestore cũ (do chưa viết lại service).

- [ ] **Step 3: Commit test file**

```bash
git add tests/category-service.test.ts
git commit -m "test(categories): add comprehensive unit test suite for category service"
```

---

### Task 2: Rewrite `services/category.service.ts` with Zero Firebase & Backward Aliases

**Files:**
- Modify: `services/category.service.ts`
- Modify: `services/index.ts`

**Interfaces:**
- Consumes: `api` từ `@/lib/api-client`, `CategoryItem` từ `@/types`
- Produces:
  ```ts
  export const DEFAULT_CATEGORIES: CategoryItem[];
  export async function fetchCategories(): Promise<CategoryItem[]>;
  export async function fetchCategoryById(id: string): Promise<CategoryItem | null>;
  export async function createCategory(category: Omit<CategoryItem, "id"> & { id?: string }): Promise<CategoryItem | null>;
  export async function updateCategory(id: string, data: Partial<CategoryItem>): Promise<boolean>;
  export async function deleteCategory(id: string): Promise<boolean>;
  export async function syncDefaultCategories(): Promise<{ success: number; total: number }>;

  // Aliases
  export const fetchAllCategoriesFromFirestore = fetchCategories;
  export const createCategoryInFirestore = createCategory;
  export const updateCategoryInFirestore = updateCategory;
  export const deleteCategoryFromFirestore = deleteCategory;
  export const syncDefaultCategoriesToFirestore = syncDefaultCategories;

  export const categoryService = { ... };
  ```

- [ ] **Step 1: Rewrite `services/category.service.ts`**
  - Xóa bỏ hoàn toàn import `db` từ `@/lib/firebase` và Firestore SDK (`collection, doc, getDocs, setDoc, deleteDoc`).
  - Import `api` từ `@/lib/api-client`.
  - Triển khai `fetchCategories`: gọi `api.get<CategoryItem[]>("/categories")`, sắp xếp theo `order`, bọc `try ... catch` fallback `DEFAULT_CATEGORIES`.
  - Triển khai `fetchCategoryById`: gọi `api.get<CategoryItem>(`/categories/${id}`)`.
  - Triển khai `createCategory`: gọi `api.post<CategoryItem>("/categories", category)`.
  - Triển khai `updateCategory`: gọi `api.put<CategoryItem>(`/categories/${id}`, data)`.
  - Triển khai `deleteCategory`: gọi `api.delete(`/categories/${id}`)`.
  - Triển khai `syncDefaultCategories`: gọi `api.post<CategoryItem[]>("/categories/sync-defaults")`, trả về `{ success: res.length, total: DEFAULT_CATEGORIES.length }`.
  - Khai báo các alias tương thích ngược 100%.

- [ ] **Step 2: Run unit tests to verify all tests pass**

Run: `npx tsx --test tests/category-service.test.ts`  
Expected: PASS toàn bộ 9 tests.

- [ ] **Step 3: Run full project test suite**

Run: `npm test`  
Expected: PASS toàn bộ 96+ tests trong project (`0 fail`).

- [ ] **Step 4: Commit Task 2**

```bash
git add services/category.service.ts
git commit -m "feat(categories): rewrite category service using backend API with zero firebase"
```

---

### Task 3: Full Verification, Clean Build, PR Audit & Final Review

**Files:**
- All files across the repository.

- [ ] **Step 1: Verify type check & production build**
  - Run: `npx tsc --noEmit` -> PASS với 0 lỗi.
  - Run: `npm run build` -> PASS toàn bộ static pages và dynamic routes.

- [ ] **Step 2: Audit PR limits & zero Firebase verification**
  - Check diff stats: `git diff --stat main..HEAD` (≤ 15 files, ≤ 400 lines diff).
  - Check Firebase decoupling: `git grep "firebase" services/category.service.ts` -> 0 kết quả.

- [ ] **Step 3: Whole-branch code review via subagent**
  - Dispatch fresh `research` subagent to perform an independent code review of `feat/FE-24-tests-categories-filtering` against `main`.
  - Verify acceptance criteria and confirm status: APPROVED.

- [ ] **Step 4: Push branch and create Pull Request**
  - Run: `git push -u origin feat/FE-24-tests-categories-filtering`
  - Create PR with title: `[FE] FE-24 - Điều hướng & Lọc Danh mục Đề thi TOEIC` và gán label `enhancement`.
