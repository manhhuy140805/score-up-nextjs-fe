# Kế hoạch Thực thi Phân rã Test Detail (Test Detail Refactor Plan)

> **Mục tiêu**: Phân rã file nguyên khối `app/test-detail/[id]/page.tsx` (1.213 dòng) thành kiến trúc module `features/test-detail/`, rút gọn `app/test-detail/[id]/page.tsx` xuống dưới 150 dòng.

---

## Danh sách Task Thực thi

### Task 1: Khởi tạo Types
- [ ] Tạo `features/test-detail/types/index.ts`
- **Verification**: `npx tsc --noEmit`

### Task 2: Xây dựng Custom Hook `useTestDetail.tsx`
- [ ] Tạo `features/test-detail/hooks/useTestDetail.tsx`:
  - Fetch test data by ID
  - CRUD operations (`handleDeleteQuestion`, `handleDeleteSelected`, `handleSaveQuestion`, `openEditQ`, `openAddQ`)
  - Batch selection (`selectedQIds`, `toggleSelectQ`, `toggleSelectAll`)
  - Smart parser logic (`handleSmartParse`, `copiedPrompt`, `parserError`)
  - Study mode launcher (`handleConfirmStudy`)
- **Verification**: `npx tsc --noEmit`

### Task 3: Tách các UI Components
- [ ] Tạo `features/test-detail/components/TestDetailHeader.tsx`
- [ ] Tạo `features/test-detail/components/TestDetailInfoBanner.tsx`
- [ ] Tạo `features/test-detail/components/TestDetailAdminToolbar.tsx`
- [ ] Tạo `features/test-detail/components/TestDetailQuestionList.tsx`
- [ ] Tạo `features/test-detail/components/EditQuestionModal.tsx`
- [ ] Tạo `features/test-detail/components/SmartParserModal.tsx`
- [ ] Tạo `features/test-detail/components/index.ts` barrel exports
- **Verification**: `npx tsc --noEmit`

### Task 4: Cập nhật `app/test-detail/[id]/page.tsx`
- [ ] Tích hợp `useTestDetail` và các component con vào `LibraryDetailContent`.
- [ ] Rút gọn `app/test-detail/[id]/page.tsx` xuống dưới 150 dòng.
- **Verification**: `npx tsc --noEmit` & `npm run build`

### Task 5: Commit và Báo cáo Hoàn thành
- [ ] Git commit với Conventional Commit: `refactor(test-detail): modularize test detail editor into feature-based architecture`
- [ ] Lập báo cáo 4 phần chuẩn theo `project-task-rules`.
