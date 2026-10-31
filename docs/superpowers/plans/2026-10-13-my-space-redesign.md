# My Space Redesign & Saved Items Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tái thiết kế toàn diện trang Không Gian Cá Nhân (`/my-space`) theo chuẩn phong cách học thuật hiện đại của trang Cộng đồng (`/community-tests`), tích hợp kiến trúc 2 Tab ("Của tôi" & "Đã lưu") và hệ thống Bookmark lưu/bỏ lưu trực tiếp Thư mục và Học phần.

**Architecture:** Tạo tầng dữ liệu Bookmark (`services/bookmark.service.ts`) lưu trữ và đồng bộ giữa Firestore và localStorage; nâng cấp hook `useMySpace` quản lý tab, tìm kiếm, lọc theo thư mục, phân trang và bookmark; xây dựng hệ thống component chuyên biệt cho My Space kế thừa thiết kế của `CommunityTests` (`MySpaceHeader`, `MySpaceTabNav`, `MySpaceSearchBar`, `MySpaceFoldersSection`, `MySpaceFolderCard`, `MySpaceModulesSection`, `MySpaceModuleCard`).

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Firebase Firestore & Auth, Lucide React icons.

**Spec:** [`docs/superpowers/specs/2026-10-13-my-space-redesign-design.md`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-toeic-fe/docs/superpowers/specs/2026-10-13-my-space-redesign-design.md)

## Global Constraints

- Tuân thủ cấu trúc Next.js App Router và quy tắc Agent trong `AGENTS.md`.
- Sử dụng bảng màu và design tokens chuẩn: `var(--color-primary)` (#0B2F64), `var(--color-bg-white)`, `var(--color-bg-slate)`.
- Không sử dụng inline styles cho layout; dùng Tailwind CSS cho toàn bộ cấu trúc lưới và responsive.
- Đảm bảo tương thích ngược: giữ nguyên các modal cốt lõi (`CreateFolderModal`, `CreateModuleModal`, `QuestionCountModal`, `ConfirmModal`).
- Xác thực compile sạch bằng `npx tsc --noEmit` sau mỗi task.

## Review Focus

1. **Người dùng chưa đăng nhập**: Khi truy cập `/my-space` ở trạng thái chưa xác thực, hiển thị `MySpaceAuthPrompt` sạch sẽ mà không gọi API hay báo lỗi unhandled promise.
2. **Tab "Đã lưu" khi danh sách rỗng**: Hiển thị empty state sinh động kèm nút điều hướng "Khám phá Thư viện Cộng đồng" sang `/community-tests`.
3. **Thao tác Bỏ lưu (Unbookmark)**: Khi bấm bỏ lưu trên Card ở tab "Đã lưu", cập nhật tức thì danh sách hiển thị trên giao diện và ghi nhận trạng thái vào Firestore/localStorage mà không cần F5 trang.
4. **Lọc học phần theo Thư mục**: Khi click vào một Thư mục trên carousel, Grid học phần bên dưới lọc chính xác các học phần thuộc thư mục đó kèm nút "Xóa lọc" để xem lại toàn bộ.
5. **Thanh tìm kiếm phản hồi realtime**: Tìm kiếm lọc đồng thời cả Thư mục (theo tên, mô tả) và Học phần (theo tiêu đề, mô tả, từ vựng) trong tab hiện tại mà không làm vỡ phân trang.

---

### Task 1: Định Nghĩa Kiểu Dữ Liệu & Dịch Vụ Bookmark (`services/bookmark.service.ts`)

**Files:**
- Modify: `types/index.ts`
- Create: `services/bookmark.service.ts`
- Modify: `services/index.ts`
- Modify: `features/my-space/types/index.ts`

**Interfaces:**
- Consumes: `auth`, `db` from `@/lib/firebase`, `UserFolder`, `UserStudyModule` from `@/types`
- Produces:
  - `UserBookmarks`: `{ savedFolderIds: string[]; savedModuleIds: string[]; updatedAt: string }`
  - `getUserBookmarks(): Promise<UserBookmarks>`
  - `toggleSaveFolder(folderId: string): Promise<boolean>`
  - `toggleSaveModule(moduleId: string): Promise<boolean>`
  - `fetchSavedFolders(folderIds: string[]): Promise<Array<UserFolder & { modulesCount: number; questionsCount: number; authorName?: string }>>`
  - `fetchSavedModules(moduleIds: string[]): Promise<UserStudyModule[]>`

- [ ] **Step 1: Bổ sung interface `UserBookmarks` vào `types/index.ts` và types phụ trợ vào `features/my-space/types/index.ts`**

Khai báo:
```ts
export interface UserBookmarks {
  savedFolderIds: string[];
  savedModuleIds: string[];
  updatedAt: string;
}
```
Và trong `features/my-space/types/index.ts`:
```ts
export type MySpaceActiveTab = "my-content" | "saved-content";
export type MySpaceModuleTypeFilter = "all" | "vocabulary" | "real_exam";
```

- [ ] **Step 2: Triển khai `services/bookmark.service.ts` với lưu trữ Firestore & cache localStorage**

Viết các hàm:
- `getUserBookmarks()`: đọc từ `localStorage` trước (instant load), sau đó đọc document `user_bookmarks/${userId}` từ Firestore và đồng bộ lại cache.
- `toggleSaveFolder(folderId)`: cập nhật mảng `savedFolderIds` trên Firestore và local cache, trả về `true` nếu đã lưu, `false` nếu đã bỏ lưu.
- `toggleSaveModule(moduleId)`: cập nhật mảng `savedModuleIds` trên Firestore và local cache.
- `fetchSavedFolders(folderIds)`: nạp chi tiết các folder từ Firestore (dùng `doc(db, "user_folders", id)` hoặc `fetchFolderById`).
- `fetchSavedModules(moduleIds)`: nạp chi tiết các modules từ Firestore (dùng `doc(db, "user_modules", id)` hoặc `fetchStudyModuleById`).

- [ ] **Step 3: Export `bookmark.service.ts` tại `services/index.ts`**

Bổ sung `export * from "./bookmark.service";` vào `services/index.ts`.

- [ ] **Step 4: Kiểm tra tính đúng đắn kiểu dữ liệu**

Chạy lệnh: `npx tsc --noEmit`
Kỳ vọng: Không có lỗi TypeScript liên quan đến bookmark service và types.

---

### Task 2: Nâng Cấp Hook `useMySpace` Quản Lý 2 Tab, Tìm Kiếm & Bookmark

**Files:**
- Modify: `features/my-space/hooks/useMySpace.tsx`

**Interfaces:**
- Consumes: `bookmark.service.ts`, `services/module.service.ts`, `useAuth`
- Produces: Cung cấp đầy đủ state và handler cho UI mới:
  - `activeTab`, `setActiveTab`
  - `searchQuery`, `setSearchQuery`
  - `moduleTypeFilter`, `setModuleTypeFilter`
  - `currentPage`, `setCurrentPage`, `totalPages`, `pageSize`
  - `filteredFolders`, `filteredModules`, `paginatedModules`
  - `savedFolders`, `savedModules`, `loadingSaved`
  - `handleToggleSaveFolder`, `handleToggleSaveModule`
  - `selectedFolder`, `setSelectedFolder`

- [ ] **Step 1: Bổ sung state và effect nạp dữ liệu Bookmark trong `useMySpace.tsx`**

Thêm state `activeTab`, `savedFolders`, `savedModules`, `loadingSaved`, `bookmarksState`.
Nạp danh sách `savedFolders` và `savedModules` khi người dùng chuyển sang tab `saved-content` hoặc khi user đăng nhập.

- [ ] **Step 2: Xử lý bộ lọc tìm kiếm và lọc theo thư mục (Memoized filtering)**

Tạo logic tính toán `filteredFolders` và `filteredModules`:
- Dựa trên `activeTab`: chọn nguồn dữ liệu là của tôi (`folders`, `modules`) hay đã lưu (`savedFolders`, `savedModules`).
- Lọc theo `selectedFolder`: nếu có `selectedFolder`, chỉ lấy các học phần thuộc folder đó.
- Lọc theo `moduleTypeFilter`: `"all"`, `"vocabulary"`, `"real_exam"`.
- Lọc theo `searchQuery`: tìm trong tên, mô tả thư mục; tiêu đề, mô tả, từ vựng học phần.
- Phân trang `paginatedModules` với `pageSize = 9`.

- [ ] **Step 3: Xử lý các action Bỏ lưu (Unbookmark) nhanh**

Cài đặt `handleToggleSaveFolder(folderId)` và `handleToggleSaveModule(moduleId)` để cập nhật trực tiếp danh sách `savedFolders`/`savedModules` trong state mà không cần nạp lại toàn trang.

- [ ] **Step 4: Kiểm tra tính đúng đắn với TypeScript**

Chạy lệnh: `npx tsc --noEmit`
Kỳ vọng: PASS không có lỗi type.

---

### Task 3: Xây Dựng `MySpaceHeader`, `MySpaceTabNav` & `MySpaceSearchBar`

**Files:**
- Create: `features/my-space/components/MySpaceTabNav.tsx`
- Create: `features/my-space/components/MySpaceSearchBar.tsx`
- Modify: `features/my-space/components/MySpaceHeader.tsx`
- Modify: `features/my-space/components/index.ts`

**Interfaces:**
- Consumes: Types từ `features/my-space/types`, icons từ `lucide-react`
- Produces:
  - `<MySpaceHeader onOpenCreateFolder onOpenCreateModule />`
  - `<MySpaceTabNav activeTab onChangeTab myCounts savedCounts />`
  - `<MySpaceSearchBar searchQuery onSearchChange foldersCount modulesCount />`

- [ ] **Step 1: Viết lại `MySpaceHeader.tsx` theo phong cách `CommunityTestsHeader`**

Sử dụng Tailwind CSS hoàn toàn:
- Badge `KHÔNG GIAN CÁ NHÂN` với icon `FolderKanban`, nền xanh nhạt, viền tinh tế.
- Tiêu đề `QUẢN LÝ BÀI HỌC & ĐỀ THI CÁ NHÂN` (`text-2xl sm:text-3xl font-extrabold uppercase text-[var(--color-primary)]`).
- Subtitle mô tả rõ ràng.
- Nút bấm `+ Thư Mục Mới` (button outline thanh lịch) và `+ Học Phần Mới` (button màu nổi bật kèm icon `BookPlus`).

- [ ] **Step 2: Viết `MySpaceTabNav.tsx` với giao diện Pill Tabs hiện đại**

Hai tab có hiển thị số lượng thống kê:
- `Của tôi` (`{myFoldersCount} thư mục • {myModulesCount} học phần`)
- `Đã lưu` (`{savedFoldersCount} thư mục • {savedModulesCount} học phần`)
Active state: Nền xanh navy `bg-[var(--color-primary)]`, chữ trắng, bo tròn `rounded-xl`, shadow nhẹ.

- [ ] **Step 3: Viết `MySpaceSearchBar.tsx` đồng bộ với `CommunitySearchBar`**

Input bo góc `rounded-2xl`, icon tìm kiếm, nút clear từ khóa, đếm số lượng kết quả thư mục và học phần phù hợp bên dưới input.

- [ ] **Step 4: Kiểm tra compile TypeScript**

Chạy lệnh: `npx tsc --noEmit`
Kỳ vọng: PASS không có lỗi.

---

### Task 4: Xây Dựng `MySpaceFoldersSection` & `MySpaceFolderCard`

**Files:**
- Create: `features/my-space/components/MySpaceFolderCard.tsx`
- Create: `features/my-space/components/MySpaceFoldersSection.tsx`
- Modify: `features/my-space/components/index.ts`

**Interfaces:**
- Consumes: `UserFolder`, `CommunityFolderItem`
- Produces:
  - `<MySpaceFolderCard folder isSelected isSaved onDelete onToggleSave onSelect />`
  - `<MySpaceFoldersSection folders selectedFolder onSelectFolder activeTab onOpenCreateFolder ... />`

- [ ] **Step 1: Viết `MySpaceFolderCard.tsx` kế thừa `CommunityFolderCard`**

Tính năng:
- Badge `Thư mục` kèm số học phần.
- Tên thư mục & Mô tả cắt gọn `line-clamp-2`.
- Hiển thị người tạo / số lượng từ hoặc câu.
- Khung viền đổi màu xanh khi `isSelected === true` (đang lọc học phần theo thư mục này).
- Thao tác:
  - Nút Xóa (icon `Trash2`) nếu ở tab "Của tôi".
  - Nút Bỏ lưu (icon `Bookmark` màu xanh) nếu ở tab "Đã lưu".

- [ ] **Step 2: Viết `MySpaceFoldersSection.tsx` dạng Carousel cuộn ngang thông minh**

Kế thừa các kỹ thuật tốt nhất từ `CommunityFoldersSection`:
- Cuộn ngang bằng con lăn chuột (wheel) mà không chặn cuộn dọc trang.
- Hai nút mũi tên trượt trái / trượt phải (`ChevronLeft`, `ChevronRight`).
- Nút `+ Tạo Thư Mục Mới` trực tiếp trong carousel nếu ở tab "Của tôi".
- Empty state khi chưa có thư mục nào.

- [ ] **Step 3: Export components tại `features/my-space/components/index.ts`**

Export `MySpaceFolderCard` và `MySpaceFoldersSection`.

- [ ] **Step 4: Kiểm tra compile TypeScript**

Chạy lệnh: `npx tsc --noEmit`
Kỳ vọng: PASS.

---

### Task 5: Xây Dựng `MySpaceModulesSection` & `MySpaceModuleCard`

**Files:**
- Create: `features/my-space/components/MySpaceModuleCard.tsx`
- Create: `features/my-space/components/MySpaceModulesSection.tsx`
- Modify: `features/my-space/components/index.ts`

**Interfaces:**
- Consumes: `UserStudyModule`, `TestGrid`, `Pagination`
- Produces:
  - `<MySpaceModuleCard module isSaved onOpenStudyModal onDelete onToggleSave />`
  - `<MySpaceModulesSection modules selectedFolder onClearSelectedFolder ... />`

- [ ] **Step 1: Viết `MySpaceModuleCard.tsx` kế thừa phong cách `TestCard`**

Tính năng:
- Badge loại học phần: `Từ vựng` (màu amber) hoặc `Đề thi` (màu blue).
- Đếm số câu / từ (`{count} từ` hoặc `{count} câu`).
- Tiêu đề chữ hoa in đậm màu `var(--color-primary)`.
- Mô tả tóm tắt `line-clamp-2`.
- Footer:
  - Nút `Chi Tiết & Sửa` (`/module/${module.id}`) hoặc `Xem Chi Tiết`.
  - Nút `Vào Học` (mở `QuestionCountModal`).
  - Nút Xóa (tab Của tôi) hoặc Bỏ lưu (tab Đã lưu).

- [ ] **Step 2: Viết `MySpaceModulesSection.tsx` với Filter Chips & Phân Trang**

Tính năng:
- Header section: Icon `FileText`, tiêu đề ("Học Phần & Bộ Đề Cá Nhân" / "Học Phần Đã Lưu"), phụ đề.
- Banner thông báo khi đang lọc theo một thư mục: `Đang lọc theo thư mục: [Tên]` kèm nút `Xem tất cả học phần`.
- Filter chips: `Tất cả`, `Từ vựng & Nghĩa`, `Đề trắc nghiệm Part 5`.
- Grid 3 cột responsive (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`).
- Tích hợp component `Pagination` chuẩn từ `@/components/Pagination`.
- Empty state phù hợp cho cả tab Của tôi và Đã lưu (có nút CTA điều hướng).

- [ ] **Step 3: Cập nhật `features/my-space/components/index.ts`**

Đảm bảo export đầy đủ tất cả components mới.

- [ ] **Step 4: Kiểm tra compile TypeScript**

Chạy lệnh: `npx tsc --noEmit`
Kỳ vọng: PASS.

---

### Task 6: Tích Hợp Toàn Bộ Vào `app/my-space/page.tsx` & Xác Nhận Toàn Diện

**Files:**
- Modify: `app/my-space/page.tsx`

**Interfaces:**
- Consumes: Toàn bộ components và hook từ `features/my-space`
- Produces: Trang `/my-space` hoàn chỉnh, chuẩn Academic Design

- [ ] **Step 1: Tái cấu trúc layout `app/my-space/page.tsx`**

Bố cục chuẩn:
- `<Navbar />`
- `<main className="min-h-[75vh] bg-[var(--color-bg-white)]">`
- `<section className="py-12 sm:py-16 bg-[var(--color-bg-slate)]">`
- Container `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` chứa:
  - `<MySpaceHeader />`
  - `<MySpaceTabNav />`
  - `<MySpaceSearchBar />`
  - `<MySpaceFoldersSection />`
  - `<MySpaceModulesSection />`
- Modals: `CreateFolderModal`, `CreateModuleModal`, `QuestionCountModal`, `ConfirmModal`.
- `<Footer />`
- `<StickyFloatingActionButtons />`

- [ ] **Step 2: Bổ sung nút Bookmark vào trang Chi tiết Thư mục & Đề thi để hỗ trợ flow lưu**

Đảm bảo ở `app/folder/[id]/page.tsx` hoặc thẻ thư mục cộng đồng có thể bấm Bookmark thư mục vào danh sách đã lưu.

- [ ] **Step 3: Chạy TypeScript compile check toàn dự án**

Chạy lệnh: `npx tsc --noEmit`
Kỳ vọng: Exit code 0, không có bất kỳ lỗi TypeScript nào.

- [ ] **Step 4: Chạy kiểm tra Next.js Build**

Chạy lệnh: `npm run build`
Kỳ vọng: Build thành công trang `/my-space` cùng tất cả các route tĩnh và động.

---

## Plan Self-Review Checklist

- [x] **Spec coverage**: Mọi yêu cầu trong Spec (phong cách Academic, 2 Tab, bookmark service, carousel thư mục, grid học phần, phân trang, lọc thư mục) đều có task tương ứng.
- [x] **Step scan**: Mỗi step đều định rõ file, interface, cách làm và lệnh kiểm tra cụ thể.
- [x] **Type consistency**: Các interface (`UserBookmarks`, `MySpaceActiveTab`, `MySpaceModuleTypeFilter`) đồng nhất giữa Task 1, 2, 3, 4, 5, 6.
- [x] **Review Focus**: Cả 5 trường hợp góc (chưa login, tab rỗng, unbookmark, lọc theo folder, search realtime) đều được bao phủ.
- [x] **Proportion**: Kế hoạch tập trung đúng trọng tâm, phân rã theo trách nhiệm rõ ràng.
