# Design Spec: FE-27 Exam — Giao diện Phòng thi TOEIC & Điều khiển Bài thi

**Date**: 2026-11-24  
**Status**: DRAFT FOR APPROVAL  
**Branch**: `feat/FE-27-exam-room-ui-controller`  
**PR**: `[FE] FE-27 - Giao diện Phòng thi TOEIC & Điều khiển Bài thi`  
**Assignee**: Han  
**Backend API**: Giao diện `app/test/[id]` (kết nối ngầm qua `GET /api/v1/tests/:id`)  

---

## 1. Intent & The Why

Sau khi học viên bấm nút "Bắt đầu làm bài" từ trang khảo sát cấu trúc (`/test-detail/[id]`), ứng dụng điều hướng học viên vào phòng thi thực tế tại `/test/[id]`.
Trang này phải mô phỏng chính xác kỳ thi TOEIC trên máy tính (Computer-Based Testing theo chuẩn IIG/ETS):
- Hiển thị đồng hồ đếm ngược thời gian thực (`120:00`).
- Bảng điều hướng 200 câu hỏi chia thành 7 Part rõ ràng (Part 1–7) giúp học viên chuyển đổi câu hỏi tức thì.
- Chọn đáp án A, B, C, D phản hồi 0ms không độ trễ, không lag giật giao diện.
- Trải nghiệm tập trung cao độ dạng từng câu (Single-Question Focus View).

Hiện trạng:
- Trang `app/test/[id]/page.tsx` hiện vẫn là file legacy 758 dòng phục vụ học từ vựng cũ (`UnifiedTestDetailContent`), gây xung đột chức năng sau khi đã tách trang chi tiết đề sang `app/test-detail/[id]`.
- Hệ thống `features/exam/` đã có sẵn các component phòng thi chất lượng cao (`ExamHeader`, `ExamQuestionCard`, `ExamChoices`, `ExamFooter`) và hook `useExamSession` đã liên thông với `services/test.service.ts` (REST API Backend, 0 Firestore).
- Cần tái cấu trúc `app/test/[id]/page.tsx` thành phòng thi thực thụ và nâng cấp `ExamQuestionPalette.tsx` hỗ trợ 7 Tabs Part.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **G-1**: Tái cấu trúc trang `app/test/[id]/page.tsx` thành phòng thi TOEIC Single-Question Focus hoàn chỉnh, tích hợp `useExamSession(testId)`.
- **G-2**: Nâng cấp `ExamQuestionPalette.tsx` bổ sung thanh 7 Tabs Part (Part 1 -> Part 7 + Tất cả) hiển thị số câu đã làm trên tổng số câu từng Part.
- **G-3**: Đảm bảo tương tác chọn đáp án A, B, C, D mượt mà 0ms qua local state trong `useExamSession`.
- **G-4**: Hiển thị đồng hồ đếm ngược chính xác, cảnh báo thời gian khi sắp hết giờ.
- **G-5**: Loại bỏ 100% truy vấn trực tiếp Firebase Client SDK trong luồng phòng thi.
- **G-6**: Tuân thủ giới hạn kích thước PR: ≤ 15 files, diff sản phẩm ≤ 400 lines (nhờ thay thế file 758 dòng bằng file ~160 dòng, net lines diff sẽ âm hoặc rất nhỏ).
- **G-7**: Viết unit test tự động cho logic phân nhóm câu hỏi theo Part trong Palette.

### Non-Goals
- Không can thiệp vào tính năng Auto-Save tiến trình thi lên API Backend (`PUT /api/v1/exam-progress/:testId` thuộc ticket tiếp theo `FE-28`).
- Không can thiệp vào logic chấm điểm và nộp bài tự động trên server (`POST /api/v1/exam-results` thuộc ticket `FE-29`).

### Anti-Goals
- Không render toàn bộ 200 câu hỏi cùng lúc dưới dạng cuộn dọc DOM dài dặc vì dễ gây drop FPS trên mobile và lag khi gõ/tick đáp án.
- Không re-render toàn bộ layout khi chỉ chọn 1 đáp án của câu hỏi hiện tại.

---

## 3. Constraints & PR Sizing

- **File Count Limit**: ≤ 15 files (dự kiến ~3-4 files: `app/test/[id]/page.tsx`, `features/exam/components/ExamQuestionPalette.tsx`, `features/exam/utils/examPaletteHelpers.ts`, test file).
- **Product Code Diff Limit**: ≤ 400 lines diff.
- **Decoupling**: 0 direct queries to Firebase Client SDK.
- **Type Safety**: `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage**: 100% pass với unit tests cho logic lọc Part Palette.

---

## 4. Approaches & Selected Direction

1. **Phương án 1 (ĐƯỢC CHỌN) — Tái cấu trúc `app/test/[id]/page.tsx` qua `useExamSession` + Nâng cấp `ExamQuestionPalette` chia 7 Tabs Part:**
   - Cập nhật `ExamQuestionPalette.tsx` có tab filter Part 1–7.
   - Thay thế toàn bộ 758 dòng cũ trong `app/test/[id]/page.tsx` bằng phòng thi TOEIC tiêu chuẩn.
   - *Lý do chọn:* Đáp ứng 100% yêu cầu ticket, tái sử dụng các components tối ưu của `features/exam/`, diff PR cực kỳ gọn gàng.

2. **Phương án 2 — Tạo component bọc `ToeicExamRoom.tsx` trong `features/exam/components/`:**
   - *Hạn chế:* Thêm file trung gian không cần thiết, tăng số file diff.

3. **Phương án 3 — Giữ nguyên `ExamQuestionPalette` dạng phẳng 200 câu:**
   - *Hạn chế:* Không đáp ứng đúng yêu cầu ticket ("chia theo Part 1-7"), học viên khó tra cứu câu hỏi ở các Part sau.

---

## 5. Technical Architecture & UI Components

### 5.1. Component `ExamQuestionPalette.tsx`
- Bổ sung Props & State:
  - `questions?: Question[]` (mảng câu hỏi đầy đủ chứa thông tin `part`).
  - `activePartTab`: `0 | 1 | 2 | 3 | 4 | 5 | 6 | 7` (0 = Tất cả câu, 1..7 = Lọc theo Part tương ứng).
- Thanh Tab ở đầu Palette:
  - Tab "Tất cả" (hiển thị toàn bộ).
  - 7 Tab "Part 1" -> "Part 7": Kèm số lượng câu đã làm / tổng câu của Part đó.
- Grid câu hỏi:
  - Lọc danh sách câu hiển thị theo `activePartTab`.
  - Hiển thị số thứ tự câu hỏi trong đề (ví dụ: Câu 101 thuộc Part 5 sẽ hiển thị nhãn "101").
  - Trạng thái màu sắc: Đã chọn (Xanh lam/Navy), Cắm cờ (Viền vàng + Icon cờ), Đang làm (Active ring), Chưa làm (Xám trắng).

### 5.2. Trang Phòng thi `app/test/[id]/page.tsx`
- **Khởi tạo session**:
  ```tsx
  const resolvedParams = use(params);
  const testId = decodeURIComponent(resolvedParams.id);
  const exam = useExamSession(testId);
  ```
- **Bố cục giao diện (Exam Room Layout)**:
  1. **ExamHeader**:
     - Hiển thị tiêu đề đề thi.
     - Đồng hồ đếm ngược `exam.formattedTime` (mặc định 120 phút).
     - Thanh tiến độ hoàn thành (% câu đã làm).
     - Nút "Nộp bài" và nút "Tạm dừng/Thoát".
  2. **Main Exam Workspace (2 cột Desktop)**:
     - **Cột trái (Lớn)**:
       - `ExamQuestionCard`: Số câu hiện tại, hình ảnh mô tả (Part 1), file audio / transcript (Part 1–4), bài đọc hiểu passage (Part 6–7), nội dung câu hỏi.
       - `ExamChoices`: 4 lựa chọn A, B, C, D dạng Button lớn, hiển thị trạng thái đã chọn ngay lập tức (0ms delay) qua callback `exam.handleSelectChoice`.
     - **Cột phải (Sidebar)**:
       - `ExamQuestionPalette`: Sticky palette chia 7 Tabs Part, hỗ trợ click nhảy trực tiếp đến câu bất kỳ (`exam.handleJumpToQuestion`).
  3. **ExamFooter**:
     - Nút "Câu trước" (`exam.handlePrevQuestion`).
     - Nút "Cắm cờ câu hỏi" (`exam.toggleFlag`).
     - Nút "Câu tiếp theo" (`exam.handleNextDirectQuestion`).
  4. **Modals**:
     - `ConfirmModal`: Xác nhận nộp bài sớm hoặc thoát phòng thi.

---

## 6. Implementation Steps

1. **Step 1**: Tạo nhánh `feat/FE-27-exam-room-ui-controller` từ `origin/main`.
2. **Step 2**: Viết helper & unit test cho logic phân nhóm Part Palette (`features/exam/utils/examPaletteHelpers.ts` & `tests/exam-palette.test.ts`).
3. **Step 3**: Nâng cấp `features/exam/components/ExamQuestionPalette.tsx` hỗ trợ 7 Tabs Part.
4. **Step 4**: Tái cấu trúc `app/test/[id]/page.tsx` thành phòng thi thực tế với `useExamSession`.
5. **Step 5**: Kiểm thử Typecheck (`npx tsc --noEmit`), chạy toàn bộ test suite (`npm test`), và kiểm tra diff git (≤ 15 files, ≤ 400 lines diff).
