# Technical Design Spec: FE-34 Khám phá Thư mục Học tập Cộng đồng

**Ticket:** FE-34: Folders — Khám phá Thư mục Học tập Cộng đồng  
**Module:** `folders`  
**Branch:** `feat/FE-34-community-folders-discovery`  
**Pull Request:** `[FE] FE-34 - Khám phá Thư mục Học tập Cộng đồng`  
**Labels:** `module: folders`, `type: feature`, `priority: low`  
**Backend API tương ứng:** `GET /api/v1/community/folders`

---

## 1. Intent & The Why

Tính năng **Khám phá Thư mục Học tập Cộng đồng** cho phép học viên khám phá các bộ tài liệu, thư mục ôn thi do những học viên khác và giảng viên ScoreUp biên soạn và chia sẻ công khai.

Trước đây:
1. Hàm `fetchCommunityFolders()` trong [`services/module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts) thực hiện quét toàn bộ collection Firestore `user_modules`, nạp từng document trong collection `users` để đếm số học phần và tính tên tác giả. Điều này gây tốn kém băng thông, tăng độ trễ và phụ thuộc nặng nề vào Firebase Client SDK.
2. Thiếu cơ chế lưu đệm thông minh cho các thư mục cộng đồng khi học viên ngoại tuyến hoặc kết nối mạng không ổn định.

Mục tiêu của **FE-34** là:
- Kết nối thông suốt với REST API Backend qua endpoint: `GET /api/v1/community/folders`.
- Lưu cache `localStorage` (`scoreup_community_folders`) để tải trang tức thì 0ms.
- Fallback nạp 5 thư mục cộng đồng mẫu hạt giống phong phú khi mất mạng hoặc API gặp sự cố.
- Xóa bỏ 100% các câu lệnh Firestore `user_modules` và `users` bên trong `fetchCommunityFolders()`.
- Hỗ trợ xem chi tiết học phần bên trong và lưu vào dấu trang cá nhân (`bookmark.service`) thông qua trang chi tiết `/folder/:id`.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Mở rộng [services/folder.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/folder.service.ts):
  - Định nghĩa kiểu dữ liệu `CommunityFolderItem = UserFolder & { modulesCount?: number; questionsCount?: number; authorName?: string }`.
  - Bổ sung hàm `fetchCommunityFolders(): Promise<CommunityFolderItem[]>`.
  - Gửi request REST `GET /api/v1/community/folders`.
  - Tự động unwrap envelope `{ data: CommunityFolderItem[] }` hoặc mảng dữ liệu trực tiếp.
  - Tự động lưu cache kết quả vào `localStorage` (`scoreup_community_folders`) khi thành công.
  - Khi API lỗi hoặc offline: đọc từ `localStorage`, nếu không có thì nạp 5 thư mục hạt giống cộng đồng mẫu.
- Cập nhật [services/module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts):
  - Hàm `fetchCommunityFolders()` ủy quyền trực tiếp sang `fetchCommunityFolders()` trong `folder.service.ts`.
  - Xóa bỏ toàn bộ các truy vấn Firestore `collection(db, "user_modules")` và `doc(db, "users", ...)`.
- Cập nhật [services/index.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/index.ts):
  - Re-export `fetchCommunityFolders` và `CommunityFolderItem` từ `folder.service`.
- Viết bộ kiểm thử đơn vị toàn diện trong [tests/community-folders.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/community-folders.test.ts) đạt 100% pass, 0 lỗi TypeScript, 0 Firestore calls.

### 2.2 Non-Goals
- Không thay đổi thiết kế thanh trượt ngang `CommunityFoldersSection` (đã hoạt động ổn định).
- Không thêm nút Bookmark trực tiếp trên thẻ `CommunityFolderCard` (đã thống nhất giữ nút Bookmark trong trang chi tiết `/folder/:id` để tránh quẹt nhầm khi cuộn trên di động).

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, "user_modules")` hay `doc(db, "users")`).
- **Không gây màn hình trắng khi mất kết nối mạng:** Luôn có cache và seed fallback.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines (dự kiến ~120 lines), tổng số files ≤ 15.
- **Backend API Endpoint:** `GET /api/v1/community/folders`.
- **Envelope Handling:** Hỗ trợ cả `{ data: [...] }` và raw array `[...]`.
- **Zero Firebase:** 100% không còn lệnh gọi `collection(db, "user_modules")` hay `users` trong logic lấy thư mục cộng đồng.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Bổ sung `fetchCommunityFolders` vào `services/folder.service.ts` & Chuyển tiếp trong `services/module.service.ts`
- **Mô tả:** 
  - Thêm `fetchCommunityFolders` vào `services/folder.service.ts`.
  - Tích hợp cache `localStorage` và 5 thư mục hạt giống cộng đồng mẫu.
  - `services/module.service.ts` chuyển tiếp để bảo toàn tương thích ngược 100% cho các hook và component hiện tại (`useCommunityTests`).
- **Ưu điểm:**
  - Tập trung mọi logic liên quan tới tài nguyên `Folder` về đúng một module `folder.service.ts`.
  - Diff cực kỳ gọn gàng (~120 dòng).
  - Loại bỏ hoàn toàn khối mã nguồn Firestore cồng kềnh trong `module.service.ts`.

### Phương án 2: Tách sang `services/community.service.ts`
- **Mô tả:** Tạo file service mới riêng biệt cho các API có prefix `/community`.
- **Lý do loại bỏ:** Phân mảnh tài nguyên `Folder` ra nhiều file, làm tăng số lượng file và độ phức tạp import không cần thiết.

---

## 5. Detailed Technical Specifications

### 5.1 Kiểu dữ liệu & Service: `services/folder.service.ts`

```typescript
export interface CommunityFolderItem extends UserFolder {
  modulesCount?: number;
  questionsCount?: number;
  authorName?: string;
}

const LOCAL_COMMUNITY_FOLDERS_KEY = "scoreup_community_folders";

function saveLocalCommunityFolders(list: CommunityFolderItem[]): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_COMMUNITY_FOLDERS_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache community folders in localStorage:", err);
  }
}

function getLocalCommunityFolders(): CommunityFolderItem[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_COMMUNITY_FOLDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read community folders from localStorage:", err);
  }
  return [];
}

/**
 * 8. LẤY DANH SÁCH THƯ MỤC HỌC TẬP CỘNG ĐỒNG (FE-34)
 * Endpoint: GET /api/v1/community/folders
 */
export async function fetchCommunityFolders(): Promise<CommunityFolderItem[]> {
  try {
    const res = await api.get<any>("/community/folders");
    const list: CommunityFolderItem[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list) && list.length > 0) {
      saveLocalCommunityFolders(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchCommunityFolders failed, checking local cache:", err);
  }

  // Fallback từ LocalStorage Cache
  const localList = getLocalCommunityFolders();
  if (localList.length > 0) return localList;

  // Fallback từ Danh sách Thư mục Mẫu Hạt giống
  return getDefaultCommunitySeedFolders();
}
```

### 5.2 Danh sách Thư mục Hạt giống Mẫu `getDefaultCommunitySeedFolders()`
Bao gồm 5 thư mục chất lượng cao:
1. `community_folder_part5`: "Chuyên Đề Part 5 Cấp Tốc 2026" (ScoreUp Teacher)
2. `community_folder_vocab600`: "Bộ 600 Từ Vựng TOEIC Căn Bản" (Alex Nguyễn)
3. `community_folder_collocations`: "Cụm Từ Cố Định & Collocations Hay Gặp" (Mai Phương)
4. `community_folder_office_biz`: "Giao Tiếp & Tiếng Anh Công Sở" (Hoàng Nam)
5. `community_folder_advanced_grammar`: "Ngữ Pháp Nâng Cao 800+ TOEIC" (Minh Huy)

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/community-folders.test.ts`)**
   - Test `fetchCommunityFolders` gọi endpoint `GET /community/folders`.
   - Test unwrap response envelope `{ data: CommunityFolderItem[] }`.
   - Test unwrap direct array response.
   - Test lưu cache `localStorage` khi API thành công.
   - Test fallback đọc từ `localStorage` khi API lỗi.
   - Test fallback nạp 5 thư mục hạt giống mẫu khi cache rỗng và API lỗi.
2. **Task 2: Implement `fetchCommunityFolders` & Cleanup `module.service.ts`**
   - Thêm `CommunityFolderItem`, storage helpers, `getDefaultCommunitySeedFolders` và `fetchCommunityFolders` trong `services/folder.service.ts`.
   - Chuyển tiếp `fetchCommunityFolders` trong `services/module.service.ts` sang `folder.service.ts`.
   - Xóa bỏ triệt để ~140 dòng Firestore quét `user_modules` và `users`.
   - Re-export trong `services/index.ts`.
3. **Task 3: Integrate and Verify with UI Components**
   - Kiểm tra hook `useCommunityTests` và component `CommunityFoldersSection`.
   - Kiểm tra điều hướng `/folder/:id` và lưu Bookmark.
4. **Task 4: Full Verification & PR Creation**
   - Chạy `npm test` và `npx tsc --noEmit`.
   - Kiểm tra `git grep` 0 Firestore calls và diff size (≤ 15 files, ≤ 400 lines diff).
   - Push branch `feat/FE-34-community-folders-discovery` và tạo PR qua `gh pr create`.
