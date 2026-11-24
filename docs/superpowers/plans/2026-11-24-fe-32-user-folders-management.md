# [FE-32: Folders] CRUD Thư mục Học tập Cá nhân & Công khai Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi toàn bộ quản lý Thư mục học tập (Folders) sang Backend REST API (`GET /folders`, `POST /folders`, `PUT /folders/:id`, `DELETE /folders/:id`, `PATCH /folders/:id/public`), xóa sạch 100% truy vấn Firestore và hoàn thiện chức năng Sửa/Xóa thư mục tại trang Chi tiết `/folder/:id`.

**Architecture:** Xây dựng `services/folder.service.ts` chuẩn mực để gọi REST API qua `api` client với cơ chế offline fallback vào `localStorage`. Cập nhật `services/module.service.ts` để ủy quyền sang `folder.service.ts`. Nâng cấp `CreateFolderModal.tsx` hỗ trợ cả 2 chế độ tạo mới và chỉnh sửa. Bổ sung nút Sửa (mở modal cập nhật) và nút Xóa (mở `ConfirmModal` rồi chuyển hướng về `/my-space`) trên Hero Banner trang `app/folder/[id]/page.tsx`.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Node.js Native Test Runner (`node:test`, `node:assert/strict`).

**Spec:** [docs/superpowers/specs/2026-11-24-fe-32-user-folders-management-design.md](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-32-user-folders-management-design.md)

## Global Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines, tổng số files ≤ 15.
- **Backend API Endpoints:** `GET /folders`, `GET /folders/:id`, `POST /folders`, `PUT /folders/:id`, `DELETE /folders/:id`, `PATCH /folders/:id/public`.
- **Zero Firebase SDK:** 100% không còn lệnh gọi `collection(db, "user_folders")` hoặc Firebase Client Firestore SDK cho thư mục.
- **Resilience:** Fallback sang `localStorage` mượt mà khi Backend API tạm thời ngắt kết nối hoặc bảo trì.
- **Strict Quality:** 100% unit tests pass (`npm test`) và zero lỗi TypeScript compilation (`npx tsc --noEmit`).

## Review Focus

1. **Unwrapping Envelope Responses:** Các API có thể trả về trực tiếp đối tượng hoặc bọc trong `{ data: ... }` / `{ success: true, ... }`, service cần xử lý cả 2 trường hợp an toàn.
2. **URI Encoding Folder IDs:** Mã ID của thư mục có thể chứa ký tự đặc biệt hoặc dấu gạch nối, cần luôn `encodeURIComponent` khi gửi trên path URL.
3. **Offline Fallback Storage:** Khi offline, các thao tác tạo/sửa/xóa thư mục trong `localStorage` phải đồng bộ với cache của người dùng hiện tại (`auth.currentUser?.uid`).
4. **Owner Guarding on Actions:** Nút "Sửa" và "Xóa" trên trang `/folder/:id` chỉ được hiển thị khi người xem chính là chủ sở hữu (`isOwner === true`).
5. **Safe Redirect on Deletion:** Sau khi xóa thư mục thành công, ứng dụng phải đóng modal và chuyển hướng ngay về `/my-space` mà không gây gián đoạn hay lỗi 404.

---

### Task 1: Unit Tests First for Folder Service

**Files:**
- Create: `tests/folder.test.ts`

**Interfaces:**
- Consumes: `services/folder.service.ts`
- Produces: Test suite bao phủ toàn bộ 6 endpoints: `GET /folders`, `GET /folders/:id`, `POST /folders`, `PUT /folders/:id`, `DELETE /folders/:id`, `PATCH /folders/:id/public`, envelope handling và offline fallback.

- [ ] **Step 1: Write the failing unit tests in `tests/folder.test.ts`**

Viết test suite kiểm tra:
- `fetchUserFolders()`: gửi request `GET /folders`, unwrap mảng thư mục.
- `fetchFolderById(id)`: gửi request `GET /folders/:id` với URI-encoded ID, unwrap `UserFolder`.
- `createUserFolder(payload)`: gửi request `POST /folders` với payload `{ name, description, isPublic }`.
- `updateUserFolder(id, payload)`: gửi request `PUT /folders/:id` với payload cập nhật và trả về `true`.
- `deleteUserFolder(id)`: gửi request `DELETE /folders/:id` và trả về `true`.
- `updateFolderPublicStatus(id, isPublic)`: gửi request `PATCH /folders/:id/public` với `{ isPublic }` và trả về `true`.
- Offline fallback: khi API ném `AppException`, đọc và ghi dữ liệu dự phòng từ `localStorage`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/folder.test.ts`  
Expected: FAIL ("Cannot find module '../services/folder.service'").

- [ ] **Step 3: Commit initial test scaffolding**

```bash
git add tests/folder.test.ts
git commit -m "test: add unit test suite for folder service REST API and offline fallback"
```

---

### Task 2: Implement `services/folder.service.ts` & Eradicate Firestore in `module.service.ts`

**Files:**
- Create: `services/folder.service.ts`
- Modify: `services/module.service.ts`
- Modify: `services/index.ts`

**Interfaces:**
- Produces:
  ```typescript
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
  export async function fetchUserFolders(): Promise<UserFolder[]>;
  export async function fetchFolderById(folderId: string): Promise<UserFolder | null>;
  export async function createUserFolder(payload: CreateFolderPayload | string, description?: string, isPublic?: boolean): Promise<UserFolder | null>;
  export async function updateUserFolder(folderId: string, payload: UpdateFolderPayload): Promise<boolean>;
  export async function deleteUserFolder(folderId: string): Promise<boolean>;
  export async function updateFolderPublicStatus(folderId: string, isPublic: boolean): Promise<boolean>;
  ```

- [ ] **Step 1: Create `services/folder.service.ts`**

Triển khai các hàm kết nối REST API qua `api.get`, `api.post`, `api.put`, `api.delete`, `api.patch` với tiền tố `/folders`. Tích hợp helper `saveLocalFolder`, `getLocalFolders`, `getLocalFolderById` lưu trữ dự phòng `localStorage`.

- [ ] **Step 2: Update `services/module.service.ts` and `services/index.ts`**

- Thay thế toàn bộ mã truy vấn Firestore `user_folders` trong `services/module.service.ts` bằng việc gọi và ủy thác sang `services/folder.service.ts`.
- Re-export `folder.service.ts` trong `services/index.ts`.

- [ ] **Step 3: Run unit tests to verify they pass**

Run: `npx tsx --test tests/folder.test.ts`  
Expected: PASS (all tests pass).

- [ ] **Step 4: Run full test suite to guarantee zero regression**

Run: `npm test`  
Expected: PASS (toàn bộ tests pass, 0 regressions).

- [ ] **Step 5: Commit service implementation**

```bash
git add services/folder.service.ts services/module.service.ts services/index.ts
git commit -m "feat(folders): implement folder.service REST API and eradicate Firestore user_folders queries"
```

---

### Task 3: Upgrade `CreateFolderModal` & Integrate Edit/Delete Actions in `/folder/[id]/page.tsx`

**Files:**
- Modify: `features/my-space/components/CreateFolderModal.tsx`
- Modify: `app/folder/[id]/page.tsx`

**Interfaces:**
- `CreateFolderModalProps`:
  ```typescript
  interface CreateFolderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: CreateFolderFormData) => void;
    initialData?: UserFolder | null;
    mode?: "create" | "edit";
  }
  ```

- [ ] **Step 1: Upgrade `CreateFolderModal.tsx`**

- Bổ sung `initialData?: UserFolder | null` và `mode?: "create" | "edit"`.
- Điền dữ liệu mặc định vào `name`, `description`, `isPublic` từ `initialData` khi `mode === "edit"`.
- Cập nhật tiêu đề dialog: "Tạo Thư Mục Mới" vs "Chỉnh Sửa Thư Mục".
- Cập nhật text nút bấm: "Tạo Thư Mục" vs "Lưu Thay Đổi".

- [ ] **Step 2: Update `app/folder/[id]/page.tsx`**

- Thêm state `isEditFolderOpen` và `isDeletingFolder`.
- Thêm modal `CreateFolderModal` với `mode="edit"`, `initialData={folder}`, `onSubmit={handleUpdateFolder}`.
- Thêm hàm `handleUpdateFolder(data)`: gọi `updateUserFolder(folderId, ...)` và cập nhật state `folder`.
- Thêm hàm `handleDeleteFolder()`: mở `ConfirmModal` danger ("Xóa thư mục học tập?"), khi bấm xác nhận sẽ gọi `deleteUserFolder(folderId)` rồi `router.push("/my-space")`.
- Tại Hero Banner: bên cạnh nút Công khai, thêm nút **Sửa** (icon `Pencil`) và **Xóa** (icon `Trash2`) cho chủ sở hữu (`isOwner`).

- [ ] **Step 3: Run TypeScript check & Unit tests**

Run: `npx tsc --noEmit ; npm test`  
Expected: 0 errors, 100% tests pass.

- [ ] **Step 4: Commit UI changes**

```bash
git add features/my-space/components/CreateFolderModal.tsx app/folder/[id]/page.tsx
git commit -m "feat(folders): add edit and delete actions to folder detail page and upgrade folder modal"
```

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Review: All modified/created files

- [ ] **Step 1: Verify constraints and clean tree**

Run:
```bash
git diff --stat origin/main...HEAD
git grep 'collection(db, "user_folders")'
```
Expected:
- ≤ 15 files changed.
- Product code diff ≤ 400 lines.
- 0 matches for Firestore `user_folders`.

- [ ] **Step 2: Run full build and test verification**

Run: `npx tsc --noEmit ; npm test`  
Expected: Clean build and 100% unit tests pass.

- [ ] **Step 3: Push branch to GitHub**

```bash
git push -u origin feat/FE-32-user-folders-management
```

- [ ] **Step 4: Create Pull Request with `gh pr create`**

Tạo PR với tiêu đề:
`[FE] FE-32 - CRUD Thư mục Học tập Cá nhân & Công khai`  
kèm nội dung mô tả chi tiết, nghiệm thu đầy đủ.
