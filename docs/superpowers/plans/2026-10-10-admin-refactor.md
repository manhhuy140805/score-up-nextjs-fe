# Kế hoạch Thực thi Phân rã Quản trị Admin (Admin Refactor Implementation Plan)

> **Mục tiêu**: Phân rã file nguyên khối `app/admin/page.tsx` (4.728 dòng) thành kiến trúc module `features/admin/`, rút gọn `app/admin/page.tsx` xuống dưới 200 dòng, đảm bảo 100% type-safe và giữ nguyên toàn bộ chức năng.

---

## Danh sách Task Thực thi

### Task 1: Khởi tạo Types và Utility Parser
- [ ] Tạo `features/admin/types/index.ts` chứa các kiểu dữ liệu:
  - `AdminTab`, `AdminStats`, `DeleteModalData`, `ActionMessage`, `ParseExamResult`
- [ ] Tạo `features/admin/utils/examParser.ts`:
  - Di chuyển `parseRawExamText`, `parseRawVocabText`, `parseCurrentRawText` tách biệt khỏi component lifecycle.
- **Verification**: `npx tsc --noEmit`

### Task 2: Xây dựng Custom Hook `useAdminDashboard.tsx`
- [ ] Tạo `features/admin/hooks/useAdminDashboard.tsx`:
  - Quản lý tab state, data loading, notification messages
  - Quản lý search query & filters (category, test, module, user, result)
  - Quản lý modal states & handlers cho CRUD:
    - `handleSaveCategorySubmit`, `openCreateCategoryModal`, `openEditCategoryModal`, `handleSyncDefaultCategories`
    - `handleCreateTestSubmit`, `openEditTestModal`, `handleSaveEditTest`, `handleSyncDefaultTests`, `handleSyncAllIpa`
    - `executeDelete`, `handleToggleUserRole`
  - Tính toán `stats` và các danh sách đã lọc `filteredCategories`, `filteredTests`, `filteredModules`, `filteredUsers`, `filteredResults`
- **Verification**: `npx tsc --noEmit`

### Task 3: Tách các Modals của Admin
- [ ] Tạo `features/admin/components/modals/CategoryModal.tsx`
- [ ] Tạo `features/admin/components/modals/CreateTestModal.tsx` (gồm form nhập, AI prompt copy helper, smart parser input & preview list)
- [ ] Tạo `features/admin/components/modals/EditTestModal.tsx`
- [ ] Tạo `features/admin/components/modals/DeleteConfirmModal.tsx`
- **Verification**: `npx tsc --noEmit`

### Task 4: Tách các Tabs của Admin Dashboard
- [ ] Tạo `features/admin/components/tabs/OverviewTab.tsx`
- [ ] Tạo `features/admin/components/tabs/CategoriesTab.tsx`
- [ ] Tạo `features/admin/components/tabs/TestsTab.tsx`
- [ ] Tạo `features/admin/components/tabs/ModulesTab.tsx`
- [ ] Tạo `features/admin/components/tabs/UsersTab.tsx`
- [ ] Tạo `features/admin/components/tabs/ResultsTab.tsx`
- [ ] Tạo `features/admin/components/index.ts` barrel exports
- **Verification**: `npx tsc --noEmit`

### Task 5: Cập nhật `app/admin/page.tsx`
- [ ] Thay thế implementation 4.728 dòng bằng orchestrator component ngắn gọn (< 200 dòng).
- [ ] Render `AdminSidebar`, `AdminHeader`, notification toast, layout tabs và các modals.
- **Verification**: `npx tsc --noEmit` & `npm run build`

### Task 6: Commit và Báo cáo Hoàn thành
- [ ] Git commit với Conventional Commit: `refactor(admin): modularize admin dashboard into feature-based architecture`
- [ ] Báo cáo chi tiết theo quy định `project-task-rules`.
