# Thiết kế Kiến trúc Phân rã Trang Chi tiết Đề thi (Test Detail Refactoring)

## 1. Hiện trạng và Mục tiêu
- **File hiện tại**: `app/test-detail/[id]/page.tsx` gồm **1.213 dòng code**, chứa toàn bộ:
  - Logic nạp chi tiết đề thi theo ID (`loadTest`) từ Firestore.
  - Phân quyền người dùng (`isAdmin`, `canManage`).
  - Quản lý trạng thái chọn hàng loạt câu hỏi (`selectedQIds`, `toggleSelectQ`, `toggleSelectAll`, `handleDeleteSelected`).
  - Xử lý CRUD từng câu hỏi (`handleDeleteQuestion`, `openEditQ`, `openAddQ`, `handleSaveQuestion`).
  - Xử lý Smart Parser cho cả đề thi trắc nghiệm và danh sách từ vựng kèm tra cứu IPA (`handleSmartParse`).
  - Giao diện chi tiết đề thi: Header, Info banner, Admin toolbar, Question/Vocabulary card list.
  - 3 Modals: `EditQuestionModal`, `SmartParserModal`, `QuestionCountModal`, và `ConfirmModal`.

- **Mục tiêu**:
  - Chuyển đổi sang kiến trúc **Feature-based** tại `features/test-detail/`.
  - Gom toàn bộ logic vào custom hook `features/test-detail/hooks/useTestDetail.tsx`.
  - Tách các UI components chuyên biệt vào `features/test-detail/components/`:
    - `TestDetailHeader.tsx`
    - `TestDetailInfoBanner.tsx`
    - `TestDetailAdminToolbar.tsx`
    - `TestDetailQuestionList.tsx`
    - `EditQuestionModal.tsx`
    - `SmartParserModal.tsx`
  - Rút gọn `app/test-detail/[id]/page.tsx` xuống dưới 150 dòng.
  - Bảo toàn 100% chức năng hiện có: xem chi tiết, biên soạn từng câu hỏi, Smart Parser, tra cứu IPA, xóa hàng loạt, và khởi chạy luyện thi.

---

## 2. Cấu trúc Thư mục Mục tiêu

```
features/test-detail/
├── types/
│   └── index.ts                     # QuestionFormData, TestDetailParams
├── hooks/
│   └── useTestDetail.tsx            # Data loader, batch selection, CRUD & Parser handlers
├── components/
│   ├── TestDetailHeader.tsx         # Back button, Title & Launch exam CTA
│   ├── TestDetailInfoBanner.tsx     # Metadata & Role badge banner
│   ├── TestDetailAdminToolbar.tsx   # Admin actions & batch selection bar
│   ├── TestDetailQuestionList.tsx   # List of questions & vocab items
│   ├── EditQuestionModal.tsx        # Modal create / edit question & vocab
│   ├── SmartParserModal.tsx         # Smart Parser modal with AI prompt copy
│   └── index.ts                     # Barrel exports
app/test-detail/[id]/
└── page.tsx                         # Lean orchestrator (< 150 dòng)
```

---

## 3. Kế hoạch Kiểm tra (Verification Plan)
1. **Kiểm tra TypeScript**: `npx tsc --noEmit` hoàn thành không lỗi.
2. **Kiểm tra Next.js Build**: `npm run build` thành công.
3. **Kiểm tra tính năng**:
   - Truy cập `/test-detail/[id]` hiển thị chính xác tên đề, chủ đề, số câu.
   - Thao tác chọn câu hỏi, xóa câu hỏi lẻ và xóa hàng loạt hoạt động đúng.
   - Sửa câu hỏi / thêm câu hỏi lưu lên Firestore chính xác.
   - Smart Parser phân tích đúng cả câu hỏi trắc nghiệm và từ vựng.
