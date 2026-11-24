# Technical Design Spec: FE-33 Chi tiết Thư mục & Danh sách Học phần bên trong

**Ticket:** FE-33: Folders — Chi tiết Thư mục & Danh sách Học phần bên trong  
**Module:** `folders`  
**Branch:** `feat/FE-33-folder-detail-modules`  
**Pull Request:** `[FE] FE-33 - Chi tiết Thư mục & Danh sách Học phần bên trong`  
**Labels:** `module: folders`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `GET /api/v1/folders/:id, GET /api/v1/folders/:id/study-modules`

---

## 1. Intent & The Why

Trang Chi tiết Thư mục [`app/folder/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/folder/[id]/page.tsx) là trung tâm nơi học viên theo dõi thông tin tổng quan của thư mục (tên, mô tả, chủ sở hữu, số lượng câu/từ, trạng thái công khai) và khám phá toàn bộ danh sách các Học phần (từ vựng & đề trắc nghiệm) thuộc thư mục đó để tiến hành ôn luyện hoặc thi thử.

Trước đây:
1. Thao tác lấy chi tiết thư mục đã được bước đầu chuyển đổi sang REST ở FE-32, nhưng danh sách học phần bên trong (`fetchPublicModulesByFolder`) vẫn thực hiện truy vấn trực tiếp Firestore: `collection(db, "user_modules")` kèm điều kiện lọc `where("folderId", "==", folderId)`.
2. Khi học viên mất mạng hoặc API gặp sự cố, danh sách học phần không có cơ chế lưu đệm dẫn đến tình trạng màn hình trống hoặc thông báo lỗi không mong muốn.

Mục tiêu của **FE-33** là:
- Kết nối thông suốt với Backend REST API:
  - Lấy chi tiết thư mục: `GET /api/v1/folders/:id`.
  - Lấy danh sách các học phần trong thư mục: `GET /api/v1/folders/:id/study-modules`.
- Tích hợp bộ nhớ đệm `localStorage` (`scoreup_folder_modules_${folderId}`) và cơ chế nạp học phần mẫu hạt giống cho các thư mục cộng đồng (`community_folder_*`).
- Xóa bỏ 100% các dòng lệnh Firestore `user_modules` liên quan tới `folderId`.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Mở rộng [services/folder.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/folder.service.ts):
  - Bổ sung hàm `fetchFolderModules(folderId: string): Promise<UserStudyModule[]>`.
  - Gửi request REST `GET /api/v1/folders/:id/study-modules` với ID được `encodeURIComponent`.
  - Tự động unwrap envelope `{ data: UserStudyModule[] }` hoặc mảng trực tiếp.
  - Tự động lưu cache kết quả vào `localStorage` khi thành công.
  - Khi API lỗi hoặc ngoại tuyến: đọc từ `localStorage`, nếu không có và là `community_folder_*` thì nạp học phần mẫu từ `getSampleModulesForSeedFolder`.
- Cập nhật [services/module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts):
  - Hàm `fetchPublicModulesByFolder(folderId: string)` ủy quyền trực tiếp sang `fetchFolderModules(folderId)`.
  - Loại bỏ hoàn toàn truy vấn Firestore `collection(db, "user_modules")`.
- Cập nhật [services/index.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/index.ts):
  - Re-export `fetchFolderModules` từ `folder.service`.
- Cập nhật [app/folder/[id]/page.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/folder/[id]/page.tsx):
  - Sử dụng trực tiếp các hàm chuẩn REST từ `@/services/folder.service`.
  - Bảo đảm các tính năng tìm kiếm, lọc theo loại học phần, phân trang, làm bài thi hoạt động ổn định.
- Viết test suite hoàn chỉnh trong [tests/folder-modules.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/folder-modules.test.ts) đạt 100% pass, 0 lỗi TypeScript, 0 Firestore calls.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ thi và luyện từ vựng trong phòng thi `/exam/[testId]`.
- Không thay đổi trang cá nhân `/my-space` (đã hoàn thiện ở FE-32).

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, "user_modules")` đối với thư mục).
- **Không gây ra tình trạng màn hình trắng khi mất kết nối mạng:** Luôn có fallback cache và seed modules.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines (dự kiến ~140 lines), tổng số files ≤ 15.
- **Backend API Endpoints:**
  - `GET /api/v1/folders/:id`
  - `GET /api/v1/folders/:id/study-modules`
- **Envelope Handling:** Hỗ trợ cả `{ data: ... }` và trực tiếp mảng.
- **Zero Firebase:** 100% không còn lệnh gọi `collection(db, "user_modules")` lọc theo `folderId`.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Bổ sung `fetchFolderModules` vào `services/folder.service.ts` & Chuyển tiếp trong `services/module.service.ts`
- **Mô tả:** 
  - Thêm `fetchFolderModules` vào `services/folder.service.ts`.
  - Lưu cache `localStorage` và nạp học phần mẫu hạt giống khi offline.
  - `services/module.service.ts` ủy quyền để đảm bảo tương thích ngược.
- **Ưu điểm:**
  - Kiến trúc phân lớp chuẩn REST (toàn bộ API `/folders/*` tập trung tại một nơi).
  - Tận dụng triệt để các kiểu dữ liệu và helper có sẵn.
  - Diff cực kỳ tinh gọn (~140 dòng).

### Phương án 2: Viết logic gọi REST API trực tiếp trong `services/module.service.ts`
- **Mô tả:** Viết hàm gọi REST API trực tiếp vào `module.service.ts`.
- **Lý do loại bỏ:** Làm phân tán API của tài nguyên Folder sang nhiều file service, phá vỡ cấu trúc mô-đun hóa đã xây dựng ở FE-32.

---

## 5. Detailed Technical Specifications

### 5.1 Service: `services/folder.service.ts`

```typescript
export async function fetchFolderModules(folderId: string): Promise<UserStudyModule[]> {
  if (!folderId || !folderId.trim()) return [];
  const cleanId = folderId.trim();

  try {
    const res = await api.get<any>(`/folders/${encodeURIComponent(cleanId)}/study-modules`);
    const list: UserStudyModule[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list)) {
      saveLocalFolderModules(cleanId, list);
      return list;
    }
  } catch (err) {
    console.warn(`Backend fetchFolderModules failed for ${cleanId}, checking local cache:`, err);
  }

  // Fallback từ LocalStorage Cache
  const localList = getLocalFolderModules(cleanId);
  if (localList.length > 0) return localList;

  // Fallback từ Community Seed Modules nếu là community_folder_*
  if (cleanId.startsWith("community_folder_")) {
    return getSampleModulesForSeedFolder(cleanId);
  }

  return [];
}
```

### 5.2 Storage Helpers in `services/folder.service.ts`
- Key định dạng: `scoreup_folder_modules_${folderId}`.
- `saveLocalFolderModules(folderId: string, list: UserStudyModule[])`: Ghi vào `localStorage`.
- `getLocalFolderModules(folderId: string): UserStudyModule[]`: Đọc an toàn từ `localStorage`.

### 5.3 Page Updates: `app/folder/[id]/page.tsx`
- Giữ nguyên luồng xử lý dữ liệu và UI state (`setFolder`, `setModules`).
- Gọi `fetchFolderModules` thay vì trực tiếp Firestore.

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/folder-modules.test.ts`)**
   - Test `fetchFolderModules` với endpoint `GET /folders/:id/study-modules`.
   - Test unwrapping envelope `{ data: UserStudyModule[] }`.
   - Test URI encoding cho folderId.
   - Test cache `localStorage` và fallback khi API lỗi.
   - Test fallback nạp seed modules cho `community_folder_*`.
2. **Task 2: Implement `fetchFolderModules` & Cleanup `module.service.ts`**
   - Triển khai `fetchFolderModules` trong `services/folder.service.ts`.
   - Chuyển tiếp `fetchPublicModulesByFolder` trong `services/module.service.ts` sang `fetchFolderModules`.
   - Xóa bỏ triệt để truy vấn Firestore `user_modules`.
3. **Task 3: Integrate and Verify in `app/folder/[id]/page.tsx`**
   - Cập nhật import và kết nối trực tiếp trong `app/folder/[id]/page.tsx`.
   - Kiểm tra tương thích với tìm kiếm, lọc phân loại và làm bài thi.
4. **Task 4: Full Verification & PR Creation**
   - Chạy `npm test` và `npx tsc --noEmit`.
   - Kiểm tra `git grep` 0 Firestore calls và diff size (≤ 15 files, ≤ 400 lines diff).
   - Đẩy branch `feat/FE-33-folder-detail-modules` và mở PR.
