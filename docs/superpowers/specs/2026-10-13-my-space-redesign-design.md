# Design Specification: Tái Thiết Kế Giao Diện Không Gian Cá Nhân (My Space) & Quản Lý Mục Đã Lưu

- **Ngày tạo**: 2026-10-13
- **Nhánh**: `feat/my-space`
- **Mục tiêu**: Thiết kế lại toàn bộ giao diện trang Không gian cá nhân (`/my-space`) đồng bộ 100% với phong cách học thuật hiện đại của trang Cộng đồng (`/community-tests`), tích hợp kiến trúc 2 Tab ("Của tôi" và "Đã lưu") cho phép người dùng quản lý thư mục/học phần tự tạo cũng như các thư mục/học phần đã bookmark từ cộng đồng.

---

## 1. Tổng Quan & Mục Tiêu Thiết Kế

### 1.1 Vấn đề hiện tại
- Trang `/my-space` hiện dùng bố cục cũ 2 cột (Sidebar bên trái, Grid bên phải) với nhiều inline style hardcoded (`style={{ background: "#FBFBFD", border: "1.5px solid var(--color-dark)"... }}`), không đồng bộ với phong cách EdTech Academic Design hiện đại của trang Cộng đồng (`/community-tests`) và Chi tiết đề thi (`/test-detail`).
- Chưa có khu vực dành riêng cho các Thư mục và Học phần mà người dùng đã lưu/bookmark từ cộng đồng để ôn tập thuận tiện.

### 1.2 Mục tiêu đạt được
1. **Giao diện đồng nhất chuẩn Academic**:
   - Kế thừa hệ thống token, màu sắc (`bg-[var(--color-bg-white)]`, `bg-[var(--color-bg-slate)]`, `text-[var(--color-primary)]`), shadow, card bo góc `rounded-2xl`, viền tinh tế `border-slate-200/90`.
   - Layout trang thoáng đãng với Hero Header, thanh tìm kiếm đa năng, thanh trượt thư mục cuộn ngang mượt mà, và Grid học phần phân trang.
2. **Kiến trúc 2 Tab chuyển đổi**:
   - **Tab "Của tôi"**: Quản lý thư mục và học phần do người dùng tự tạo.
   - **Tab "Đã lưu"**: Quản lý thư mục và học phần người dùng đã bookmark từ cộng đồng hoặc lưu qua modal `SaveModuleModal`.
3. **Cơ chế Bookmark & Quản lý dữ liệu lưu**:
   - Cho phép người dùng bookmark Thư mục và Học phần, lưu ID vào Firestore kèm cache `localStorage` để tải nhanh và ổn định.
   - Hỗ trợ thao tác Bỏ lưu (Unbookmark) nhanh ngay trên Card trong tab "Đã lưu".
   - Giữ nguyên các tính năng cốt lõi: Tạo thư mục, Tạo học phần (Import câu hỏi/từ vựng), Vào học qua `QuestionCountModal`, Xem chi tiết & sửa (`/module/[id]`), Xóa thư mục/học phần.

---

## 2. Kiến Trúc Dữ Liệu & Service Layer

### 2.1 Quản lý Bookmark (`services/bookmark.service.ts`)
- **Mô hình dữ liệu**:
  ```ts
  export interface UserBookmarks {
    savedFolderIds: string[];
    savedModuleIds: string[];
    updatedAt: string;
  }
  ```
- **Phương thức lưu trữ**:
  - Lưu tại Firestore document: `user_bookmarks/${userId}`.
  - Đồng bộ `localStorage` key: `scoreup_bookmarks_${userId}` để đảm bảo tốc độ phản hồi tức thì và hoạt động mượt mà khi kết nối mạng chậm.
- **Hàm chức năng**:
  - `getUserBookmarks(): Promise<UserBookmarks>`: Lấy danh sách ID đã bookmark của user hiện tại.
  - `toggleSaveFolder(folderId: string): Promise<boolean>`: Lưu hoặc bỏ lưu một thư mục.
  - `toggleSaveModule(moduleId: string): Promise<boolean>`: Lưu hoặc bỏ lưu một học phần.
  - `isFolderSaved(folderId: string, bookmarks: UserBookmarks): boolean`
  - `isModuleSaved(moduleId: string, bookmarks: UserBookmarks): boolean`
  - `fetchSavedFolders(folderIds: string[]): Promise<CommunityFolderItem[]>`: Lấy chi tiết các thư mục đã lưu từ Firestore.
  - `fetchSavedModules(moduleIds: string[]): Promise<UserStudyModule[]>`: Lấy chi tiết các học phần đã lưu từ Firestore.

### 2.2 Nâng cấp Hook `useMySpace` (`features/my-space/hooks/useMySpace.tsx`)
- **State mở rộng**:
  - `activeTab`: `"my-content"` | `"saved-content"`
  - `searchQuery`: Chuỗi tìm kiếm phục vụ lọc realtime cả thư mục và học phần trong tab hiện tại.
  - `moduleTypeFilter`: `"all"` | `"vocabulary"` | `"real_exam"`
  - `savedFolders`: Danh sách thư mục đã bookmark.
  - `savedModules`: Danh sách học phần đã bookmark.
  - `loadingSaved`: Trạng thái nạp dữ liệu tab Đã lưu.
  - `currentPage`: Trang hiện tại cho Grid học phần (hỗ trợ phân trang `pageSize = 9` hoặc `12`).
- **Thao tác bổ sung**:
  - `handleToggleSaveModule(moduleId: string)`: Bỏ lưu học phần trong tab Đã lưu.
  - `handleToggleSaveFolder(folderId: string)`: Bỏ lưu thư mục trong tab Đã lưu.
  - `handleFilterByFolder(folderId: string | null)`: Lọc học phần theo thư mục được click trên thanh trượt.

---

## 3. Cấu Trúc Thành Phần Giao Diện (UI Component Hierarchy)

```
app/my-space/page.tsx
└── <Navbar />
└── <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
    └── <section className="py-12 sm:py-16 bg-[var(--color-bg-slate)]">
        └── <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            ├── <MySpaceHeader />
            │     ├── Badge: "KHÔNG GIAN CÁ NHÂN"
            │     ├── H1 Title: "QUẢN LÝ BÀI HỌC & ĐỀ THI CÁ NHÂN"
            │     ├── Subtitle mô tả
            │     └── Action Buttons: "Thư mục mới", "Học phần mới"
            │
            ├── <MySpaceTabNav />
            │     ├── Tab Button: "Của tôi" (Hiển thị số lượng Folder & Module)
            │     └── Tab Button: "Đã lưu" (Hiển thị số lượng Folder & Module đã lưu)
            │
            ├── <MySpaceSearchBar />
            │     └── Search input, icon kính lúp, nút Clear, đếm số Folder & Module tìm thấy
            │
            ├── <MySpaceFoldersSection />
            │     ├── Tiêu đề section: Icon Folder + Tên ("Thư mục của tôi" / "Thư mục đã lưu")
            │     ├── Nút trượt trái/phải (ChevronLeft, ChevronRight)
            │     ├── Carousel cuộn ngang hỗ trợ chuột/trackpad
            │     └── <MySpaceFolderCard />
            │           ├── Tag "Thư mục" + số lượng học phần
            │           ├── Tên thư mục & Mô tả
            │           ├── Tác giả & Số câu hỏi/từ vựng
            │           └── Actions: Chọn lọc, Menu Sửa/Xóa (Của tôi) hoặc Bỏ lưu (Đã lưu)
            │
            └── <MySpaceModulesSection />
                  ├── Tiêu đề section: Icon FileText + Tên ("Học phần & Đề thi cá nhân" / "Học phần đã lưu")
                  ├── Filter Chips: "Tất cả", "Từ vựng", "Đề trắc nghiệm Part 5"
                  ├── Grid thẻ học phần
                  │     └── <MySpaceModuleCard />
                  │           ├── Tag loại: "Từ vựng & Nghĩa" / "Đề thi Part 5" + số câu/từ
                  │           ├── Tiêu đề học phần & Mô tả
                  │           ├── Tác giả (nếu là học phần cộng đồng)
                  │           └── Footer buttons:
                  │                 ├── "Chi Tiết & Sửa" (hoặc "Xem chi tiết")
                  │                 ├── "Vào Học" (nút xanh nổi bật -> mở QuestionCountModal)
                  │                 └── Nút Xóa (Của tôi) / Bỏ lưu (Đã lưu)
                  │
                  └── <Pagination />
```

---

## 4. Đặc Tả Chi Tiết Từng Component

### 4.1 `MySpaceHeader`
- Thiết kế tương tự `CommunityTestsHeader`:
  - Badge trên cùng: `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold uppercase tracking-wider mb-3`
  - Tiêu đề: `text-2xl sm:text-3xl font-extrabold uppercase text-[var(--color-primary)] tracking-tight`
  - Nút bấm action:
    - Nút `+ Thư Mục Mới`: Button outline hiện đại, icon `FolderPlus`.
    - Nút `+ Học Phần Mới`: Button filled navy/lime, icon `BookPlus`.

### 4.2 `MySpaceTabNav`
- Hai tab điều hướng pill mượt mà:
  - Tab đang active: `bg-[var(--color-primary)] text-white shadow-sm font-bold`.
  - Tab inactive: `bg-white text-slate-600 hover:text-slate-900 border border-slate-200 font-semibold`.
  - Có badge hiển thị số đếm tinh tế bên cạnh mỗi tab.

### 4.3 `MySpaceSearchBar`
- Tái sử dụng phong cách của `CommunitySearchBar`:
  - Input bo góc `rounded-2xl` với border và shadow nhẹ, icon Search bên trái, nút Clear `X` bên phải.
  - Phía dưới hiển thị thống kê kết quả: `Tìm thấy X thư mục và Y học phần phù hợp`.

### 4.4 `MySpaceFoldersSection` & `MySpaceFolderCard`
- **FoldersSection**:
  - Hỗ trợ cuộn ngang vô tận với batching (tương tự `CommunityFoldersSection`), xử lý wheel event thông minh không chặn cuộn dọc trang.
  - Nút bấm thêm thư mục nhanh trực tiếp nếu ở tab "Của tôi".
- **FolderCard**:
  - Trạng thái Active: Viền xanh đậm `border-blue-500 ring-2 ring-blue-500/20` khi thư mục đang được chọn để lọc danh sách học phần bên dưới.
  - Menu thao tác:
    - Nếu là thư mục của tôi: nút Xóa (mở `ConfirmModal`).
    - Nếu là thư mục đã lưu: nút Bookmark active (click để hủy lưu).

### 4.5 `MySpaceModulesSection` & `MySpaceModuleCard`
- **ModulesSection**:
  - Thanh header gồm icon `FileText`, tiêu đề section, phụ đề giải thích, và dãy Filter Chips ("Tất cả", "Từ vựng", "Đề trắc nghiệm").
  - Nếu đang có thư mục được chọn: hiển thị badge "Đang lọc theo: [Tên thư mục]" kèm nút "Xóa lọc (Xem tất cả)".
- **ModuleCard**:
  - Kế thừa thiết kế của `TestCard`:
    - Tag loại: `Từ vựng` (màu amber) hoặc `Đề thi Part 5` (màu blue).
    - Thống kê: số lượng từ / câu hỏi.
    - Tiêu đề: chữ hoa đậm màu `var(--color-primary)`.
    - Footer: Nút `Chi Tiết & Sửa` (`/module/[id]`), Nút `Vào Học` (mở modal cấu hình số câu và mode học), Nút Xóa/Bỏ lưu.

### 4.6 Empty States
- Tab "Của tôi" khi chưa có thư mục/học phần: Icon minh họa thân thiện, thông điệp hướng dẫn rõ ràng, nút CTA tạo thư mục/học phần đầu tiên.
- Tab "Đã lưu" khi chưa lưu gì: Icon Bookmark, hướng dẫn "Bạn chưa lưu thư mục hoặc học phần nào", nút CTA "Khám phá Thư viện Cộng đồng" dẫn sang `/community-tests`.

---

## 5. Quy Trình Kiểm Thử & Xác Nhận (Verification Plan)

1. **Static Analysis & Build Verification**:
   - Chạy lệnh kiểm tra TypeScript: `npx tsc --noEmit` đảm bảo không có lỗi type.
   - Chạy `npm run build` hoặc lint để đảm bảo compile thành công 100%.
2. **Kiểm thử Luồng Người Dùng (Functional Testing)**:
   - **Tab Của tôi**:
     - Tạo mới thư mục $\rightarrow$ hiển thị trên carousel $\rightarrow$ xóa thư mục.
     - Tạo mới học phần $\rightarrow$ hiển thị trong grid $\rightarrow$ mở modal Vào Học $\rightarrow$ mở trang Chi tiết & Sửa.
     - Click chọn 1 thư mục $\rightarrow$ Grid chỉ lọc học phần thuộc thư mục đó $\rightarrow$ Click bỏ chọn xem tất cả.
     - Tìm kiếm từ khóa $\rightarrow$ lọc chính xác thư mục và học phần.
   - **Tab Đã lưu**:
     - Bookmark thư mục và học phần từ cộng đồng $\rightarrow$ kiểm tra xuất hiện trong tab Đã lưu.
     - Bấm bỏ lưu $\rightarrow$ cập nhật danh sách ngay lập tức.
     - Tìm kiếm và phân trang trong tab Đã lưu hoạt động trơn tru.
3. **Kiểm thử Responsive & Trải Nghiệm**:
   - Kiểm tra hiển thị hoàn hảo trên Mobile, Tablet và Desktop.
   - Kiểm tra thao tác cuộn ngang thư mục trên touch/mouse wheel.
