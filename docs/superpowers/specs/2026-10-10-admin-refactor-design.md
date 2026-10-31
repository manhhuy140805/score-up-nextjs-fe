# Thiết kế Kiến trúc Phân rã Quản trị Admin (Admin Refactoring)

## 1. Hiện trạng và Mục tiêu
- **File hiện tại**: `app/admin/page.tsx` gồm **4.728 dòng code**, chứa toàn bộ:
  - Logic xác thực Admin và loading screen.
  - State quản trị: categories, tests, modules, users, results, search/filter cho từng tab.
  - Xử lý Smart Parser cho cả đề thi trắc nghiệm (Part 5) và danh sách từ vựng.
  - Handlers cho toàn bộ CRUD (Categories, Tests, Modules, Users, Results) & các tác vụ sync dữ liệu (default categories, default tests, vocabulary IPA sync).
  - 6 màn hình Tab quản trị:
    1. `OverviewTab` (KPI cards, bảng phân bổ, top kết quả làm bài gần đây).
    2. `CategoriesTab` (danh mục bài học, nạp danh mục chuẩn, sửa/xóa).
    3. `TestsTab` (quản lý đề thi, lọc theo danh mục, sửa metadata, xóa, thi thử).
    4. `ModulesTab` (danh sách học phần của người dùng toàn hệ thống, xóa vi phạm).
    5. `UsersTab` (danh sách user, phân quyền Admin/User).
    6. `ResultsTab` (lịch sử làm bài toàn hệ thống).
  - 4 Modal: `CategoryModal`, `CreateTestModal` (kèm Smart Parser preview), `EditTestModal`, `DeleteConfirmModal`.
  - Hộp thoại `ConfirmModal` dùng chung.

- **Mục tiêu**:
  - Chuyển đổi sang kiến trúc **Feature-based** tại `features/admin/`.
  - Tách pure parsing logic sang `features/admin/utils/examParser.ts`.
  - Gom toàn bộ state, loaders, sync & CRUD handlers vào `useAdminDashboard.tsx`.
  - Tách 6 component Tab riêng biệt vào `features/admin/components/tabs/`.
  - Tách 4 modal quản trị vào `features/admin/components/modals/`.
  - Rút gọn `app/admin/page.tsx` xuống dưới 200 dòng, chỉ giữ vai trò route orchestrator.
  - Bảo toàn 100% chức năng, giao diện neobrutalism, bảo mật quyền Admin và tính tương thích Firestore.

---

## 2. Cấu trúc Thư mục Mục tiêu

```
features/admin/
├── types/
│   └── index.ts                 # AdminTab, AdminStats, Filter types, Modal payload types
├── utils/
│   └── examParser.ts            # parseRawExamText, parseRawVocabText, parseCurrentRawText
├── hooks/
│   └── useAdminDashboard.tsx    # State machine, Firestore listeners/loaders, CRUD & Sync actions
├── components/
│   ├── tabs/
│   │   ├── OverviewTab.tsx      # Tab 1: Chỉ số KPI, thống kê danh mục, kết quả gần đây
│   │   ├── CategoriesTab.tsx    # Tab 2: Danh sách và thao tác danh mục bài học
│   │   ├── TestsTab.tsx         # Tab 3: Kho đề thi thư viện, lọc danh mục, sync tools
│   │   ├── ModulesTab.tsx       # Tab 4: Học phần người dùng toàn hệ thống
│   │   ├── UsersTab.tsx         # Tab 5: Danh sách người dùng và phân quyền admin/user
│   │   └── ResultsTab.tsx       # Tab 6: Lịch sử nộp bài toàn hệ thống
│   ├── modals/
│   │   ├── CategoryModal.tsx    # Modal tạo/sửa danh mục bài học
│   │   ├── CreateTestModal.tsx  # Modal tạo đề thi (kèm Smart Parser & AI prompt copy)
│   │   ├── EditTestModal.tsx    # Modal sửa metadata đề thi
│   │   └── DeleteConfirmModal.tsx # Modal xác nhận xóa danh mục / đề thi / học phần
│   └── index.ts                 # Barrel exports
app/admin/
└── page.tsx                     # Route shell (< 200 dòng)
```

---

## 3. Chi tiết Phân rã

### 3.1 `features/admin/types/index.ts`
- `AdminTab`: `"overview" | "categories" | "tests" | "modules" | "users" | "results"`
- `AdminStats`: `{ totalCategoriesCount, totalTestsCount, totalQuestionsCount, totalUsersCount, totalModulesCount, totalSubmissions, avgAccuracy }`
- `DeleteModalData`: `{ type: "test" | "module" | "category"; id: string; title: string }`
- `ActionMessage`: `{ type: "success" | "error" | "info"; text: string }`

### 3.2 `features/admin/utils/examParser.ts`
- Hàm `parseRawExamText(raw: string, currentTitle?: string, currentDesc?: string)`
- Hàm `parseRawVocabText(raw: string, currentTitle?: string, currentDesc?: string)`
- Hàm `parseCurrentRawText(raw: string, type: "real_exam" | "vocabulary", currentTitle?: string, currentDesc?: string)`

### 3.3 `features/admin/hooks/useAdminDashboard.tsx`
- Quản lý lifecycle:
  - Auth gating: `useAuth()`, kiểm tra `user` và `isAdmin`.
  - Fetching dữ liệu: `loadAdminData()`.
  - Tất cả các search query và filters.
  - Memoized filtered lists (`filteredCategories`, `filteredTests`, `filteredModules`, `filteredUsers`, `filteredResults`).
  - Memoized `stats`.
  - Modal states & handlers (Category, Create Test, Edit Test, Delete, ConfirmModal).
  - Toasts / Notifications.

### 3.4 Các Components Tabs & Modals
- Nhận props trực tiếp hoặc qua hook return values để render sạch, không phụ thuộc state ngầm.
- Giữ nguyên 100% inline CSS styling chuẩn neobrutalism hiện có của dự án.

---

## 4. Kế hoạch Kiểm tra (Verification Plan)
1. **Kiểm tra TypeScript**: `npx tsc --noEmit` không có bất kỳ lỗi nào.
2. **Kiểm tra Next.js Build**: `npm run build` thành công.
3. **Kiểm tra chức năng**:
   - Truy cập `/admin` khi chưa đăng nhập hoặc không phải admin: hiển thị thông báo truy cập bị giới hạn.
   - Khi có quyền Admin: hiển thị đầy đủ 6 tabs với số lượng thống kê chính xác.
   - Thao tác chuyển tab, tìm kiếm, lọc danh mục hoạt động mượt mà.
   - Các modal mở/đóng, phân tích đề thi Smart Parser và copy AI prompt hoạt động chính xác.
