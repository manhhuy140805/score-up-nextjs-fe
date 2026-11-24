# Technical Design Spec: FE-32 CRUD Thư mục Học tập Cá nhân & Công khai

**Ticket:** FE-32: Folders — CRUD Thư mục Học tập Cá nhân & Công khai  
**Module:** `folders`  
**Branch:** `feat/FE-32-user-folders-management`  
**Pull Request:** `[FE] FE-32 - CRUD Thư mục Học tập Cá nhân & Công khai`  
**Labels:** `module: folders`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `GET /folders, POST /folders, PUT /folders/:id, DELETE /folders/:id, PATCH /folders/:id/public` (tương ứng tiền tố `/api/v1/folders`)

---

## 1. Intent & The Why

Trong nền tảng ScoreUp TOEIC, **Thư mục (Folders)** đóng vai trò là container cấp cao nhất để học viên gom nhóm, phân loại các Học phần từ vựng và Đề thi trắc nghiệm theo lộ trình học tập (ví dụ: "ETS 2024", "Từ vựng 600+", "Part 5 Intensive").
Trước đây, các thao tác liên quan tới thư mục:
1. Đang phụ thuộc trực tiếp vào **Firebase Client Firestore SDK** (`collection(db, "user_folders")`), nằm lẫn trong `services/module.service.ts`.
2. Chưa có tính năng **Chỉnh sửa thông tin thư mục** (đổi tên, sửa mô tả) trên giao diện.
3. Thao tác **Xóa thư mục** mới chỉ tồn tại ở sidebar cũ, chưa hỗ trợ trực quan ngay trên trang Chi tiết thư mục `/folder/:id`.
4. Việc bật/tắt chia sẻ công khai (`PATCH /folders/:id/public`) cũng truy vấn thẳng vào Firestore thay vì đi qua Backend REST API chuẩn.

Mục tiêu của **FE-32** là xây dựng dịch vụ chuyên biệt `services/folder.service.ts`, kết nối toàn diện với Backend REST API theo chuẩn RESTful, xóa sạch 100% Firestore queries cho `user_folders`, và hoàn thiện trải nghiệm CRUD (Tạo, Sửa, Xóa, Bật/Tắt công khai) mượt mà cho học viên.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Xây dựng module dịch vụ mới [services/folder.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/folder.service.ts):
  - `fetchUserFolders(): Promise<UserFolder[]>` -> `GET /api/v1/folders`
  - `fetchFolderById(folderId: string): Promise<UserFolder | null>` -> `GET /api/v1/folders/:id`
  - `createUserFolder(payload: CreateFolderPayload): Promise<UserFolder | null>` -> `POST /api/v1/folders`
  - `updateUserFolder(folderId: string, payload: UpdateFolderPayload): Promise<boolean>` -> `PUT /api/v1/folders/:id`
  - `deleteUserFolder(folderId: string): Promise<boolean>` -> `DELETE /api/v1/folders/:id`
  - `updateFolderPublicStatus(folderId: string, isPublic: boolean): Promise<boolean>` -> `PATCH /api/v1/folders/:id/public`
  - Tích hợp cơ chế fallback `localStorage` dự phòng ngoại tuyến khi API bảo trì.
- Cập nhật [services/module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts) và [services/index.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/index.ts) để ủy quyền (delegate) sang `folder.service.ts`, bảo đảm 100% tương thích ngược cho các màn hình hiện tại.
- Nâng cấp [CreateFolderModal.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/my-space/components/CreateFolderModal.tsx) hỗ trợ cả 2 chế độ:
  - `mode="create"`: Tạo thư mục mới.
  - `mode="edit"`: Chỉnh sửa thông tin thư mục (tên, mô tả, quyền riêng tư) với dữ liệu ban đầu `initialData`.
- Bổ sung thanh công cụ thao tác trên Hero Banner trang [app/folder/[id]/page.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/folder/[id]/page.tsx):
  - Nút **Sửa** (icon `Pencil`): Mở modal cập nhật thông tin thư mục.
  - Nút **Xóa** (icon `Trash2`): Mở `ConfirmModal` cảnh báo nguy hiểm, khi đồng ý sẽ gọi `DELETE /api/v1/folders/:id` và redirect ngay về `/my-space`.
  - Cập nhật nút **Công khai / Riêng tư**: Gọi trực tiếp `PATCH /api/v1/folders/:id/public`.
- Viết bộ unit tests hoàn chỉnh trong [tests/folder.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/folder.test.ts) đạt 100% pass, 0 lỗi TypeScript, 0 Firestore calls.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ quản lý Học phần (`user_modules` / `study-modules`) bên trong thư mục (sẽ thuộc về ticket riêng).
- Không thay đổi trang thư viện cộng đồng `/community-tests`.

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, "user_folders")` hoặc `doc(db, "user_folders", ...)`).
- **Không nhồi nhét nút Sửa/Xóa lên từng thẻ link ở My Space** để tránh lỗi nổi bọt sự kiện (event bubbling) và nguy cơ bấm nhầm khi lướt xem.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines, tổng số files ≤ 15.
- **Backend API Endpoints:**
  - `GET /api/v1/folders`
  - `GET /api/v1/folders/:id`
  - `POST /api/v1/folders`
  - `PUT /api/v1/folders/:id`
  - `DELETE /api/v1/folders/:id`
  - `PATCH /api/v1/folders/:id/public`
- **Envelope Handling:** Hỗ trợ linh hoạt cả phản hồi bọc `{ data: ... }` lẫn phản hồi đối tượng trực tiếp.
- **Zero Firebase:** Loại bỏ triệt để các tham chiếu `db` tới `user_folders`.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tái sử dụng `CreateFolderModal` (Create/Edit mode) + Xây dựng `services/folder.service.ts` chuẩn REST
- **Mô tả:** 
  - Khởi tạo `services/folder.service.ts` quản lý toàn bộ các hàm REST API thư mục.
  - Tái sử dụng `CreateFolderModal` linh hoạt với prop `initialData` & `mode`, tránh code trùng lặp.
  - Đặt nút Sửa và Xóa trên Hero Banner của `/folder/:id`.
- **Ưu điểm:**
  - DRY, tinh gọn, diff PR rất nhỏ (~220 dòng).
  - An toàn tối đa về mặt UX (thao tác phá hủy như Xóa đòi hỏi vào trang chi tiết và xác nhận ConfirmModal).
  - Tương thích ngược 100% với các tính năng Bookmark và My Space hiện hữu.

### Phương án 2: Tách riêng component `EditFolderModal.tsx`
- **Mô tả:** Tạo thêm 1 component modal riêng chỉ để chỉnh sửa thư mục.
- **Lý do loại bỏ:** Trùng lặp 90% giao diện với `CreateFolderModal` (tên, mô tả, nút lưu), làm tăng diff không cần thiết.

---

## 5. Detailed Technical Specifications

### 5.1 Service: `services/folder.service.ts`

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

### 5.2 Component Updates: `CreateFolderModal.tsx`
- **Props mở rộng:**
  ```typescript
  interface CreateFolderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: CreateFolderFormData) => void;
    initialData?: UserFolder | null;
    mode?: "create" | "edit";
  }
  ```
- Khi `mode === "edit"`:
  - Tiêu đề modal: "Chỉnh Sửa Thư Mục".
  - Nút bấm chính: "Lưu thay đổi".
  - State mặc định được điền tự động từ `initialData`.

### 5.3 Page Updates: `app/folder/[id]/page.tsx`
- Thêm state `isEditFolderOpen: boolean`.
- Thêm hàm `handleUpdateFolder(data: CreateFolderFormData)`:
  - Gọi `updateUserFolder(folderId, { name: data.name, description: data.description, isPublic: data.isPublic })`.
  - Cập nhật state `folder` cục bộ và đóng modal.
- Thêm hàm `handleDeleteFolder()`:
  - Mở `ConfirmModal` loại `danger` ("Xóa thư mục học tập?").
  - Khi xác nhận: gọi `deleteUserFolder(folderId)` -> hiển thị toast/thông báo -> `router.push("/my-space")`.
- Nút "Sửa" và "Xóa" chỉ hiển thị khi `isOwner === true`.

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/folder.test.ts`)**
   - Viết test suite cho tất cả 6 endpoints (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`).
   - Kiểm tra xử lý envelope, URI encoding ID, và fallback offline `localStorage`.
2. **Task 2: Implement `services/folder.service.ts` & Cleanup `module.service.ts`**
   - Triển khai `services/folder.service.ts`.
   - Chuyển tiếp (delegate) các hàm trong `services/module.service.ts` sang `folder.service.ts`.
   - Xóa bỏ triệt để các lệnh gọi Firestore `collection(db, "user_folders")`.
3. **Task 3: Upgrade `CreateFolderModal` & Integrate Edit/Delete into `/folder/[id]/page.tsx`**
   - Thêm `mode` & `initialData` vào `CreateFolderModal`.
   - Bổ sung nút Sửa và Xóa trên Hero Banner của trang chi tiết thư mục.
4. **Task 4: Full Verification & PR Creation**
   - Chạy `npm test` và `npx tsc --noEmit`.
   - Kiểm tra `git grep` 0 Firestore calls và diff size (≤ 15 files, ≤ 400 lines diff).
   - Đẩy branch `feat/FE-32-user-folders-management` và mở PR.
