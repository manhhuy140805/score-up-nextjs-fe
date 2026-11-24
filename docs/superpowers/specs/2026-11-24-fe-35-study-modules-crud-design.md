# Technical Design Spec: FE-35 CRUD Học phần Flashcard Cá nhân & Công khai

**Ticket:** FE-35: StudyModules — CRUD Học phần Flashcard Cá nhân & Công khai  
**Module:** `studymodules`  
**Branch:** `feat/FE-35-study-modules-crud`  
**Pull Request:** `[FE] FE-35 - CRUD Học phần Flashcard Cá nhân & Công khai`  
**Labels:** `module: studymodules`, `type: feature`, `priority: high`  
**Backend API tương ứng:** `GET /study-modules, POST /study-modules, PUT /:id, DELETE /:id, PATCH /:id/public`

---

## 1. Intent & The Why

Học phần (Study Module) là đơn vị cốt lõi của ScoreUp, chứa danh sách từ vựng Flashcard kèm ngữ cảnh hoặc đề luyện thi trắc nghiệm theo chuyên đề. Học viên quản lý học phần cá nhân tại trang Không gian cá nhân [`app/my-space/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/my-space/page.tsx), tạo mới trong thư mục [`app/folder/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/folder/[id]/page.tsx), và tùy chỉnh trạng thái công khai trong trang chi tiết đề thi [`features/test-detail/hooks/useUnifiedTestDetail.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/test-detail/hooks/useUnifiedTestDetail.ts).

Trước đây:
1. Toàn bộ thao tác CRUD và đổi trạng thái công khai của học phần đều được viết trực tiếp bằng Firebase Client SDK trong [`services/module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts), thao tác trực tiếp trên collection Firestore `user_modules`.
2. Thiếu cơ chế lưu đệm ngoại tuyến (Offline Caching) cho danh sách học phần cá nhân, khiến học viên không thể xem lại các học phần của mình khi mạng chập chờn.
3. Mã nguồn tập trung quá lớn trong file `module.service.ts` (>1.300 dòng), gây khó khăn cho việc bảo trì và viết kiểm thử cô lập.

Mục tiêu của **FE-35** là:
- Tách riêng module chuẩn mực [`services/study-module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts) kết nối thông suốt với 5 endpoints REST API Backend:
  - `GET /api/v1/study-modules`: Lấy danh sách học phần cá nhân.
  - `POST /api/v1/study-modules`: Tạo mới học phần.
  - `PUT /api/v1/study-modules/:id`: Cập nhật tiêu đề, mô tả, thư mục hoặc chế độ học.
  - `DELETE /api/v1/study-modules/:id`: Xóa học phần.
  - `PATCH /api/v1/study-modules/:id/public`: Bật/tắt chia sẻ công khai lên cộng đồng.
- Tích hợp bộ nhớ đệm `localStorage` (`scoreup_user_modules_${userId}`) cho dữ liệu học phần cá nhân.
- Xóa bỏ 100% các câu lệnh Firestore `collection(db, "user_modules")`, `setDoc`, `deleteDoc` trong các hàm CRUD này, chuyển tiếp từ `module.service.ts` để bảo đảm tương thích ngược 100%.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Tạo mới [services/study-module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts):
  - Hỗ trợ đầy đủ các interface: `CreateStudyModulePayload`, `UpdateStudyModulePayload`.
  - Triển khai `fetchUserModules(): Promise<UserStudyModule[]>`.
  - Triển khai `createStudyModule(...)`: hỗ trợ cả dạng object payload lẫn các tham số vị trí cũ.
  - Triển khai `updateStudyModule(...)` và alias `updateStudyModuleMetadata(...)`.
  - Triển khai `deleteStudyModule(moduleId: string): Promise<boolean>`.
  - Triển khai `updateModulePublicStatus(moduleId: string, isPublic: boolean): Promise<boolean>`.
  - Tự động unwrap envelope `{ data: [...] }` hoặc mảng trực tiếp.
  - Mã hóa an toàn tham số URL với `encodeURIComponent`.
  - Cơ chế đồng bộ hóa bộ nhớ đệm `localStorage` theo `userId` (hoặc `anon`).
  - Xuất khẩu namespace `studyModuleService`.
- Cập nhật [services/module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts):
  - Chuyển tiếp các hàm CRUD học phần sang `study-module.service.ts`.
  - Xóa bỏ triệt để các câu lệnh Firestore `collection(db, "user_modules")`.
- Cập nhật [services/index.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/index.ts):
  - Re-export toàn bộ hàm và kiểu dữ liệu mới từ `study-module.service.ts`.
- Viết test suite toàn diện trong [tests/study-module.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/study-module.test.ts) đạt 100% pass, 0 lỗi TypeScript, 0 Firestore calls.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ thêm từ vựng chi tiết (`addVocabularyToModule`) hay thêm câu hỏi trắc nghiệm chi tiết (`addParsedQuestionsToModule`) — sẽ được hoàn thiện ở các ticket tiếp theo nếu có.
- Không thay đổi giao diện các Modal tạo/sửa học phần.

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, "user_modules")` đối với các thao tác CRUD danh sách học phần).
- **Không phá vỡ bất kỳ interface hay import nào hiện có:** Giữ nguyên tên hàm và tham số truyền vào thông qua chuyển tiếp.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines (dự kiến ~200 lines), tổng số files ≤ 15.
- **Backend API Endpoints:**
  - `GET /api/v1/study-modules`
  - `POST /api/v1/study-modules`
  - `PUT /api/v1/study-modules/:id`
  - `DELETE /api/v1/study-modules/:id`
  - `PATCH /api/v1/study-modules/:id/public`
- **Envelope Handling:** Hỗ trợ cả `{ data: [...] }` và raw array `[...]`.
- **Zero Firebase:** 100% không còn lệnh gọi `collection(db, "user_modules")` trong 5 hàm CRUD này.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tách `services/study-module.service.ts` & Chuyển tiếp trong `services/module.service.ts`
- **Mô tả:** 
  - Tạo `services/study-module.service.ts` chịu trách nhiệm duy nhất cho tài nguyên StudyModule REST API.
  - Tích hợp cache `localStorage` cho danh sách học phần cá nhân.
  - `services/module.service.ts` chuyển tiếp để bảo đảm tương thích ngược 100%.
- **Ưu điểm:**
  - Kiến trúc phân lớp cực kỳ sạch sẽ theo nguyên lý Single Responsibility.
  - Dễ viết unit test độc lập với mock storage và mock API.
  - PR diff rất gọn (~200 dòng).
  - Tái sử dụng trọn vẹn mô hình thành công của `folder.service.ts`.

### Phương án 2: Viết chồng trực tiếp toàn bộ code REST mới vào `services/module.service.ts`
- **Mô tả:** Thay thế trực tiếp trong `services/module.service.ts` mà không tách file.
- **Lý do loại bỏ:** Tiếp tục duy trì file `module.service.ts` cồng kềnh, vi phạm cấu trúc mô-đun hóa của dự án.

---

## 5. Detailed Technical Specifications

### 5.1 Service: `services/study-module.service.ts`

```typescript
export interface CreateStudyModulePayload {
  title: string;
  description?: string;
  folderId?: string;
  moduleType?: "vocabulary" | "real_exam";
  isPublic?: boolean;
  allowedModes?: StudyMode[];
}

export interface UpdateStudyModulePayload {
  title?: string;
  description?: string;
  folderId?: string;
  isPublic?: boolean;
  allowedModes?: StudyMode[];
}

// 1. GET /study-modules
export async function fetchUserModules(): Promise<UserStudyModule[]>

// 2. POST /study-modules
export async function createStudyModule(
  payloadOrFolderId: CreateStudyModulePayload | string,
  title?: string,
  allowedModes?: StudyMode[],
  description?: string,
  moduleType?: "vocabulary" | "real_exam",
  isPublic?: boolean
): Promise<UserStudyModule | null>

// 3. PUT /study-modules/:id
export async function updateStudyModule(
  moduleId: string,
  payload: UpdateStudyModulePayload
): Promise<boolean>

export const updateStudyModuleMetadata = updateStudyModule;

// 4. DELETE /study-modules/:id
export async function deleteStudyModule(moduleId: string): Promise<boolean>

// 5. PATCH /study-modules/:id/public
export async function updateModulePublicStatus(
  moduleId: string,
  isPublic: boolean
): Promise<boolean>
```

### 5.2 Storage Helpers in `services/study-module.service.ts`
- Key định dạng: `scoreup_user_modules_${userId}`.
- `saveLocalUserModules(list: UserStudyModule[], userId?: string)`: Ghi vào `localStorage`.
- `getLocalUserModules(userId?: string): UserStudyModule[]`: Đọc từ `localStorage`.

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/study-module.test.ts`)**
   - Test `fetchUserModules`: GET `/study-modules`, unwrap envelope, ghi cache, fallback cache khi lỗi.
   - Test `createStudyModule`: POST `/study-modules` với cả payload object và tham số vị trí.
   - Test `updateStudyModule`: PUT `/study-modules/:id` với URI encoding.
   - Test `deleteStudyModule`: DELETE `/study-modules/:id`.
   - Test `updateModulePublicStatus`: PATCH `/study-modules/:id/public`.
2. **Task 2: Implement `services/study-module.service.ts` & Cleanup `module.service.ts`**
   - Tạo `services/study-module.service.ts` đầy đủ 5 endpoints và local cache.
   - Cập nhật `services/module.service.ts` ủy quyền 5 hàm này.
   - Xóa bỏ triệt để các truy vấn Firestore `user_modules`.
   - Re-export trong `services/index.ts`.
3. **Task 3: Integrate and Verify with UI Components**
   - Kiểm tra tương thích với `useMySpace`, `useModuleDetail`, `useUnifiedTestDetail`, `app/folder/[id]/page.tsx`.
   - Kiểm tra `npx tsc --noEmit`.
4. **Task 4: Full Verification & PR Creation**
   - Chạy `npm test` và `npx tsc --noEmit`.
   - Kiểm tra `git grep` 0 Firestore calls trong các hàm CRUD học phần.
   - Push branch `feat/FE-35-study-modules-crud` và tạo PR qua `gh pr create`.
