# FE-27: Exam — Giao diện Phòng thi TOEIC & Điều khiển Bài thi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tái cấu trúc phòng thi `app/test/[id]/page.tsx` thành phòng thi TOEIC thực tế Single-Question Focus hoàn chỉnh, có đồng hồ đếm ngược, thanh điều hướng 200 câu hỏi chia theo Part 1–7, tương tác chọn đáp án A, B, C, D mượt mà 0ms và loại bỏ hoàn toàn Firebase Client SDK.

**Architecture:** Nâng cấp `ExamQuestionPalette` với 7 Tabs Part điều hướng trực quan. Tái cấu trúc `app/test/[id]/page.tsx` tích hợp trực tiếp `useExamSession(testId)` (đã liên thông với `services/test.service.ts` REST API Backend) kết nối đồng bộ `ExamHeader`, `ExamQuestionCard`, `ExamChoices`, `ExamQuestionPalette` và `ExamFooter`.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide React, Node.js Test Runner.

**Spec:** [`docs/superpowers/specs/2026-11-24-fe-27-exam-room-ui-controller-design.md`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-27-exam-room-ui-controller-design.md)

## Global Constraints

- **File Count Limit:** ≤ 15 files.
- **Product Code Diff Limit:** ≤ 400 lines diff (nhờ thay thế file 758 dòng cũ bằng ~160 dòng, net diff sẽ âm hoặc rất nhỏ).
- **Decoupling:** 0 truy vấn trực tiếp Firebase Client SDK trong luồng phòng thi.
- **Type Safety:** `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage:** Toàn bộ test suite chạy đạt 100% pass với `npm test`.

## Review Focus

1. **Hiệu năng chọn đáp án 0ms:** Callback `handleSelectChoice` cập nhật tức thì local state `userAnswers` mà không gây giật lag hay re-render không cần thiết.
2. **Đồng hồ đếm ngược:** Đảm bảo `formattedTime` đếm ngược chính xác từ `timeLimit` phút (mặc định 120 phút) và hiển thị cảnh báo khi còn dưới 5 phút.
3. **Phân nhóm 200 câu theo 7 Part:** `ExamQuestionPalette` lọc chính xác câu hỏi theo `q.part === activePartTab` và giữ đúng số thứ tự tuyệt đối của câu hỏi trong đề (ví dụ: Part 5 từ câu 101).
4. **Nhảy câu hỏi (Jump to Question):** Click vào câu bất kỳ trong Palette điều hướng ngay lập tức câu hỏi đang hiển thị trên `ExamQuestionCard`.
5. **Responsive Mobile vs Desktop:** Desktop hiển thị 2 cột (Main Card + Sticky Palette); Mobile hỗ trợ Drawer / Bottom Sheet bật mở Palette mượt mà.

---

### Task 1: Chuẩn bị Git Branch & Helper Phân Nhóm Part Palette (`examPaletteHelpers`)

**Files:**
- Create: `features/exam/utils/examPaletteHelpers.ts`
- Test: `tests/exam-palette.test.ts`

**Interfaces:**
- Consumes:
  - `Question`, `UserAnswers`, `FlaggedQuestions` từ `@/types`
- Produces:
  - `groupQuestionsByPart(questions: Question[]): Record<number, Question[]>`
  - `getPartStats(questions: Question[], userAnswers: UserAnswers): Record<number, { total: number; answered: number }>`
  - `filterPaletteQuestions(questions: Question[], activePartTab: number): { question: Question; originalIndex: number }[]`

- [ ] **Step 1: Tạo Git branch `feat/FE-27-exam-room-ui-controller` từ `origin/main`**

```bash
git checkout -B feat/FE-27-exam-room-ui-controller origin/main
```

- [ ] **Step 2: Viết Unit Test cho helper trong `tests/exam-palette.test.ts`**

Kiểm thử:
- `groupQuestionsByPart`: Phân nhóm chính xác 7 Part TOEIC từ danh sách câu hỏi.
- `getPartStats`: Đếm chính xác số câu đã làm và tổng số câu theo từng Part dựa trên `userAnswers`.
- `filterPaletteQuestions`: Trả về toàn bộ câu khi `activePartTab = 0`, hoặc chỉ trả về câu của Part đã chọn kèm `originalIndex` chính xác để nhảy câu.

- [ ] **Step 3: Chạy test để xác nhận test thất bại (Red)**

```bash
npx tsx --test tests/exam-palette.test.ts
```
Expected: FAIL do chưa có file `examPaletteHelpers.ts`.

- [ ] **Step 4: Cài đặt `features/exam/utils/examPaletteHelpers.ts`**

Triển khai 3 helper functions thuần túy (pure functions) không phụ thuộc external libraries.

- [ ] **Step 5: Chạy lại test xác nhận test chuyển sang màu xanh (Green)**

```bash
npx tsx --test tests/exam-palette.test.ts
```
Expected: PASS toàn bộ các test case.

- [ ] **Step 6: Commit Task 1**

```bash
git add features/exam/utils/examPaletteHelpers.ts tests/exam-palette.test.ts
git commit -m "feat(exam): add examPaletteHelpers with TDD test suite"
```

---

### Task 2: Nâng cấp `ExamQuestionPalette.tsx` Bổ sung 7 Tabs Part

**Files:**
- Modify: `features/exam/components/ExamQuestionPalette.tsx`

**Interfaces:**
- Consumes:
  - `filterPaletteQuestions`, `getPartStats` từ `../utils/examPaletteHelpers`
  - `Question`, `UserAnswers`, `FlaggedQuestions` từ `@/types`
- Produces:
  - `ExamQuestionPalette`: Hỗ trợ props mới `questions?: Question[]` và thanh 7 Tabs Part (Part 1 -> Part 7 + Tất cả).

- [ ] **Step 1: Cập nhật component `features/exam/components/ExamQuestionPalette.tsx`**

Thực hiện:
- Bổ sung prop tùy chọn `questions?: Question[]`.
- Khởi tạo local state `activePartTab` (mặc định là `0` - Tất cả, hoặc `1`).
- Bổ sung thanh 8 nút tab (Tất cả, Part 1, Part 2, Part 3, Part 4, Part 5, Part 6, Part 7) với badge tỉ lệ `answered / total`.
- Lọc grid câu hỏi hiển thị theo `activePartTab` thông qua `filterPaletteQuestions`.
- Giữ nguyên trạng thái màu sắc: Đang làm (vàng/primary ring), Đã làm (xanh đậm/navy), Cắm cờ (viền vàng + cờ), Chưa làm (trắng/xám).
- Khi click vào câu hỏi: gọi `onJumpToQuestion(originalIndex)`.

- [ ] **Step 2: Kiểm tra biên dịch TypeScript**

```bash
npx tsc --noEmit
```
Expected: PASS (0 errors).

- [ ] **Step 3: Commit Task 2**

```bash
git add features/exam/components/ExamQuestionPalette.tsx
git commit -m "feat(exam): upgrade ExamQuestionPalette with 7-part tabs navigation"
```

---

### Task 3: Tái cấu trúc Trang Phòng thi `app/test/[id]/page.tsx`

**Files:**
- Modify: `app/test/[id]/page.tsx`

**Interfaces:**
- Consumes:
  - `useExamSession` từ `@/features/exam/hooks/useExamSession`
  - `ExamHeader`, `ExamQuestionCard`, `ExamChoices`, `ExamQuestionPalette`, `ExamFooter`, `ExamLoading`, `ExamResultView` từ `@/features/exam/components`
  - `ConfirmModal` từ `@/components/ConfirmModal`
- Produces:
  - Next.js Client Page `TestRoomPage` tại `app/test/[id]/page.tsx`

- [ ] **Step 1: Tái cấu trúc toàn bộ `app/test/[id]/page.tsx`**

Thực hiện:
- Thay thế 758 dòng cũ bằng phòng thi tập trung (Single-Question Focus):
  - Lấy `testId = decodeURIComponent(resolvedParams.id)`.
  - Khởi tạo hook `const exam = useExamSession(testId)`.
  - Xử lý Loading State (`<ExamLoading />`) khi đang nạp đề.
  - Xử lý Result State (`<ExamResultView />`) khi bài thi đã hoàn thành (`exam.isFinished`).
  - Render **ExamHeader**:
    - Tiêu đề đề thi.
    - Đồng hồ đếm ngược `exam.formattedTime`.
    - Tiến độ làm bài và nút Nộp bài (`exam.handleSubmitSimulation`).
  - Render **Main Layout 2 cột**:
    - Cột chính (trái): `ExamQuestionCard` (hiển thị câu hiện tại, passage, audio/hình ảnh) và `ExamChoices` (chọn đáp án A, B, C, D mượt mà 0ms qua `exam.handleSelectChoice`).
    - Cột phụ (phải): `ExamQuestionPalette` (bảng 200 câu chia 7 Part cố định sticky).
  - Render **ExamFooter**:
    - Nút "Câu trước" (`exam.handlePrevQuestion`).
    - Nút "Cắm cờ" (`exam.toggleFlag`).
    - Nút "Câu tiếp theo" (`exam.handleNextDirectQuestion`).
    - Nút bật mở Palette trên thiết bị di động.
  - Render `ConfirmModal` khi người dùng bấm nộp bài hoặc thoát thi.

- [ ] **Step 2: Kiểm tra biên dịch TypeScript**

```bash
npx tsc --noEmit
```
Expected: PASS (0 errors).

- [ ] **Step 3: Commit Task 3**

```bash
git add app/test/[id]/page.tsx
git commit -m "feat(exam): transform test room page into focused TOEIC exam experience"
```

---

### Task 4: Kiểm thử Tích Hợp Toàn Diện, Rà Soát Firebase SDK & Đo Lường Kích Thước PR

**Files:**
- Test check: Toàn bộ project

- [ ] **Step 1: Chạy toàn bộ bộ test suite**

```bash
npm test
```
Expected: 100% pass, không có test nào bị hồi quy.

- [ ] **Step 2: Kiểm tra loại bỏ triệt để Firebase Client SDK trong luồng phòng thi**

```bash
git grep "firebase" app/test/
```
Expected: Không tìm thấy bất kỳ import hay tham chiếu nào tới Firebase trong `app/test/`.

- [ ] **Step 3: Kiểm tra Typecheck toàn dự án**

```bash
npx tsc --noEmit
```
Expected: Exit code 0.

- [ ] **Step 4: Kiểm tra kích thước PR (Files & Lines diff)**

```bash
git diff --stat origin/main...HEAD
```
Expected:
- Số file thay đổi: ≤ 5 files (rất an toàn so với trần ≤ 15 files).
- Tổng lines diff: Net âm hoặc ≤ 200 lines (do xóa ~758 dòng cũ và thêm ~160 dòng).

- [ ] **Step 5: Ghi nhận và sẵn sàng tạo PR**

```bash
git status
```
Expected: Working tree clean, sẵn sàng push branch `feat/FE-27-exam-room-ui-controller`.
