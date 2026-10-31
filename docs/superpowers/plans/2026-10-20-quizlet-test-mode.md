# Chế Độ Bài Kiểm Tra Cuộn Dọc Toàn Diện (Quizlet-Style Test Mode) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng chế độ bài kiểm tra toàn diện kiểu Quizlet (Continuous Test Sheet) với danh sách câu hỏi cuộn dọc, tùy biến kết hợp Trắc nghiệm & Tự luận lên tới $2 \times N$ câu từ $N$ từ vựng, nộp bài một lần, chấm điểm thông minh và xem lại chi tiết kết quả.

**Architecture:** Mở rộng hệ thống phòng thi hiện tại với chế độ `test` chuyên biệt. Modal cấu hình `ExamTestConfigModal` thu thập tùy chọn của người dùng (số câu Trắc nghiệm, Tự luận, ngôn ngữ, xáo trộn) và điều hướng sang `/exam/[id]?mode=test&...`. Session tải đề thi thông qua generator `generateTestQuestions` tạo đề hỗn hợp (lấy distractors từ `hybridDistractorService`), hiển thị qua `ExamTestSheetView` với thanh Sticky Bottom Bar, nộp bài một lần với `smartGrading` và chuyển sang chế độ Graded Review Mode lưu kết quả vào Firebase.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, Firebase Firestore, Node:assert test runner via `npx tsx`.

**Spec:** [`docs/superpowers/specs/2026-10-20-quizlet-test-mode-design.md`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/docs/superpowers/specs/2026-10-20-quizlet-test-mode-design.md)

---

## Global Constraints

- Chế độ `test` là một giá trị hợp lệ trong `StudyMode` union type trong `types/index.ts`.
- Mọi câu hỏi trắc nghiệm phải có đủ 4 phương án A, B, C, D chất lượng cao (kế thừa từ `hybridDistractorService`).
- Số câu Trắc nghiệm $M$ tối đa bằng $N$, số câu Tự luận $E$ tối đa bằng $N$ ($N$ là tổng số từ vựng của học phần). Tổng số câu tối đa là $2 \times N$.
- Chấm điểm tự luận không phân biệt chữ hoa/thường, chuẩn hóa khoảng trắng thừa, chấp nhận các biến thể nghĩa phân tách bởi dấu phẩy, chấm phẩy hoặc gạch chéo.
- Giao diện tuân thủ thiết kế sạch, hiện đại (không AI slop), hỗ trợ Responsive đầy đủ trên cả Desktop và Mobile.

---

## Review Focus

1. **Học phần ít từ vựng ($N < 4$)**: Sinh distractors trắc nghiệm không bị trùng lặp với từ đúng hoặc thiếu lựa chọn.
2. **Học phần lớn ($N \ge 50$) chọn tối đa 100 câu**: Danh sách cuộn dọc cuộn mượt mà, không giật lag.
3. **Chấm tự luận với ký tự đặc biệt / dấu câu**: Nhập thừa dấu cách đầu/cuối, dấu chấm cuối câu, hoặc gõ 1 trong các nghĩa của từ đa nghĩa đều được tính ĐÚNG.
4. **Nộp bài khi còn câu chưa làm**: Cảnh báo xác nhận hiển thị chính xác số câu còn thiếu; khi nộp thì câu chưa làm được tính là sai và điểm số tính trên tổng $(M + E)$ câu.
5. **Hành động sau khi nộp (Retake)**: Bấm "Làm lại đề này" reset toàn bộ đáp án của đề hiện tại; bấm "Luyện câu sai" lọc chính xác danh sách câu sai để làm lại.

---

## Task Decomposition

### Task 1: Type Definitions & Data Models

**Files:**
- Modify: `types/index.ts`
- Modify: `features/exam/types/index.ts`

**Interfaces:**
- Produces:
  - `StudyMode`: thêm `"test"` vào union type
  - `TestConfig`: `{ mcCount: number; essayCount: number; ansLang: "en" | "vi" | "both"; shuffle: boolean; }`
  - `TestSheetQuestion`: mở rộng `TransformedQuestion` với `questionType: "mc" | "essay"`, `itemIndex: number`, `sectionTitle?: string`
  - `TestSheetSubmission`: `{ answers: Record<number, string | number>; timeSpentSeconds: number; }`
  - `TestGradingResult`: `{ totalQuestions: number; correctCount: number; wrongCount: number; unansweredCount: number; scorePercentage: number; gradedQuestions: Array<{ id: number; isCorrect: boolean; status: "correct" | "wrong" | "unanswered"; userAnswer: string | number | undefined; correctAnswer: string | number; explanation: string; }>; }`

- [ ] **Step 1: Cập nhật `StudyMode` và `TestConfig` trong `types/index.ts`**
- [ ] **Step 2: Khai báo `TestSheetQuestion`, `TestGradingResult` trong `features/exam/types/index.ts`**
- [ ] **Step 3: Chạy TypeScript check để đảm bảo không lỗi kiểu**
  Run: `npx tsc --noEmit`
  Expected: PASS (0 errors)
- [ ] **Step 4: Commit**
  ```bash
  git add types/index.ts features/exam/types/index.ts
  git commit -m "feat(exam): add types and models for quizlet test mode"
  ```

---

### Task 2: Smart Grading Engine

**Files:**
- Create: `features/exam/utils/smartGrading.ts`
- Test: `features/exam/utils/__tests__/smartGrading.test.ts`

**Interfaces:**
- Consumes: `TestSheetQuestion`, `TestGradingResult` từ Task 1
- Produces: `gradeTestSubmission(questions: TestSheetQuestion[], userAnswers: Record<number, string | number>, timeSpentSeconds: number): TestGradingResult`
- Produces: `isEssayAnswerCorrect(userTyped: string, expectedAnswer: string): boolean`

- [ ] **Step 1: Viết test cases kiểm thử chấm điểm tự luận và tổng hợp điểm**
  - Test case: Case-insensitive ("Apple" vs "apple").
  - Test case: Trim and collapse whitespace ("  hello   world  " vs "hello world").
  - Test case: Multi-meaning split by comma/semicolon ("đột ngột, bất ngờ" -> gõ "đột ngột" hoặc "bất ngờ" đều đúng).
  - Test case: Multiple choice index matching (selected 2 vs answer 2).
  - Test case: Unanswered questions marked as "unanswered".
- [ ] **Step 2: Chạy test để xác nhận test fails**
  Run: `npx tsx features/exam/utils/__tests__/smartGrading.test.ts`
  Expected: FAIL with "Cannot find module"
- [ ] **Step 3: Triển khai `smartGrading.ts`**
  - Implement `normalizeText(str: string): string`
  - Implement `isEssayAnswerCorrect(userTyped: string, expectedAnswer: string): boolean`
  - Implement `gradeTestSubmission(...)`
- [ ] **Step 4: Chạy lại test để xác nhận passed**
  Run: `npx tsx features/exam/utils/__tests__/smartGrading.test.ts`
  Expected: PASS (tất cả các assertions thành công)
- [ ] **Step 5: Commit**
  ```bash
  git add features/exam/utils/smartGrading.ts features/exam/utils/__tests__/smartGrading.test.ts
  git commit -m "feat(exam): implement smart grading engine for mixed test mode"
  ```

---

### Task 3: Test Question Generator

**Files:**
- Create: `features/exam/utils/testQuestionGenerator.ts`
- Test: `features/exam/utils/__tests__/testQuestionGenerator.test.ts`

**Interfaces:**
- Consumes: `Question`, `TestConfig`, `TestSheetQuestion`
- Produces: `generateTestQuestions(rawQuestions: Question[], config: TestConfig): TestSheetQuestion[]`

- [ ] **Step 1: Viết test cases kiểm thử thuật toán sinh đề thi**
  - Test case: Sinh $M = 20$ MC và $E = 20$ Essay từ 20 từ vựng $\rightarrow$ sinh đủ 40 câu hỏi.
  - Test case: Sinh chỉ MC ($M = 10, E = 0$).
  - Test case: Sinh chỉ Essay ($M = 0, E = 15$).
  - Test case: `shuffle = false` (nhóm theo 2 phần rõ ràng có `sectionTitle`).
  - Test case: `shuffle = true` (xáo trộn đan xen các câu).
  - Test case: Hướng dịch `ansLang`: "en" (hỏi nghĩa Việt, đáp án Anh), "vi" (hỏi từ Anh, đáp án Việt), "both" (xen kẽ).
- [ ] **Step 2: Chạy test để xác nhận test fails**
  Run: `npx tsx features/exam/utils/__tests__/testQuestionGenerator.test.ts`
  Expected: FAIL with "Cannot find module"
- [ ] **Step 3: Triển khai `testQuestionGenerator.ts`**
  - Tích hợp distractor generator từ `distractorGenerator.ts` / `hybridDistractorService.ts` cho các câu trắc nghiệm.
  - Chuẩn hóa options A, B, C, D cho câu trắc nghiệm.
  - Thiết lập `expectedAnswer` cho câu tự luận.
  - Gán `itemIndex` liên tục từ 1 đến tổng số câu.
- [ ] **Step 4: Chạy lại test để xác nhận passed**
  Run: `npx tsx features/exam/utils/__tests__/testQuestionGenerator.test.ts`
  Expected: PASS
- [ ] **Step 5: Commit**
  ```bash
  git add features/exam/utils/testQuestionGenerator.ts features/exam/utils/__tests__/testQuestionGenerator.test.ts
  git commit -m "feat(exam): implement mixed test question generator"
  ```

---

### Task 4: Test Configuration Modal (`ExamTestConfigModal`)

**Files:**
- Create: `features/exam/components/ExamTestConfigModal.tsx`
- Modify: `features/exam/components/index.ts`

**Interfaces:**
- Consumes: `ToeicTest`, `TestConfig`
- Produces: `ExamTestConfigModal: React.FC<{ test: ToeicTest; isOpen: boolean; onClose: () => void; onStartTest: (config: TestConfig) => void; }>`

- [ ] **Step 1: Xây dựng component `ExamTestConfigModal`**
  - Header với icon và số từ vựng $N$.
  - Khối Trắc nghiệm: Checkbox bật/tắt + Stepper `[-] [input] [+]` (min 1, max $N$).
  - Khối Tự luận: Checkbox bật/tắt + Stepper `[-] [input] [+]` (min 1, max $N$).
  - Ràng buộc: Ngăn bỏ chọn cả hai loại câu; tự động điều chỉnh tổng số câu $M + E$.
  - Khối Ngôn ngữ: Segmented control 3 nút `Tiếng Anh`, `Tiếng Việt`, `Cả hai`.
  - Khối Tùy chọn: Toggle switch `Xáo trộn thứ tự câu hỏi`.
  - Nút Primary CTA: `Bắt đầu làm bài (X câu)`.
- [ ] **Step 2: Export `ExamTestConfigModal` từ `features/exam/components/index.ts`**
- [ ] **Step 3: Kiểm tra biên dịch TypeScript**
  Run: `npx tsc --noEmit`
  Expected: PASS
- [ ] **Step 4: Commit**
  ```bash
  git add features/exam/components/ExamTestConfigModal.tsx features/exam/components/index.ts
  git commit -m "feat(exam): create exam test config modal"
  ```

---

### Task 5: Tích Hợp Entry Point Vào Trang Học Phần (`StudyModesSection` & `/test/[id]`)

**Files:**
- Modify: `components/StudyModesSection.tsx`
- Modify: `app/test/[id]/page.tsx`
- Modify: `features/test-detail/hooks/useUnifiedTestDetail.ts`

**Interfaces:**
- Consumes: `ExamTestConfigModal`
- Produces: Click thẻ "Kiểm tra" $\rightarrow$ mở `ExamTestConfigModal`, xác nhận $\rightarrow$ push route `/exam/[id]?mode=test&mcCount=...&essayCount=...&ansLang=...&shuffle=...`.

- [ ] **Step 1: Cập nhật `StudyModesSection.tsx`**
  - Chỉnh thẻ "Kiểm tra" gọi callback mở `ExamTestConfigModal`.
- [ ] **Step 2: Cập nhật `app/test/[id]/page.tsx`**
  - Quản lý state mở/đóng `isTestConfigModalOpen`.
  - Khi người dùng xác nhận cấu hình: chuyển hướng sang `/exam/[id]?mode=test&...`.
- [ ] **Step 3: Cập nhật hook `useUnifiedTestDetail.ts` để hỗ trợ điều hướng với tham số bài test**
- [ ] **Step 4: Kiểm tra biên dịch TypeScript**
  Run: `npx tsc --noEmit`
  Expected: PASS
- [ ] **Step 5: Commit**
  ```bash
  git add components/StudyModesSection.tsx app/test/[id]/page.tsx features/test-detail/hooks/useUnifiedTestDetail.ts
  git commit -m "feat(module): wire test mode card to exam config modal"
  ```

---

### Task 6: Giao Diện Làm Bài Cuộn Dọc (`ExamTestSheetView`) & Thẻ Câu Hỏi (`ExamTestSheetCard`)

**Files:**
- Create: `features/exam/components/ExamTestSheetCard.tsx`
- Create: `features/exam/components/ExamTestSheetView.tsx`
- Modify: `features/exam/components/index.ts`

**Interfaces:**
- Consumes: `TestSheetQuestion`, `TestGradingResult`, `gradeTestSubmission`
- Produces: `ExamTestSheetView: React.FC<{ questions: TestSheetQuestion[]; testTitle: string; onExit: () => void; onSubmit: (answers: Record<number, string | number>, timeSpent: number) => Promise<void>; gradingResult: TestGradingResult | null; onRetakeAll: () => void; onRetakeWrong: () => void; onNewTest: () => void; }>`

- [ ] **Step 1: Xây dựng `ExamTestSheetCard.tsx`**
  - Hiển thị số thứ tự câu, huy hiệu dạng bài (Trắc nghiệm / Tự luận), huy hiệu chiều ngôn ngữ.
  - Nút loa phát âm từ vựng.
  - Vùng trả lời: 4 nút trắc nghiệm hoặc ô nhập tự luận.
  - Trạng thái Review: Đánh dấu viền xanh/đỏ, hiển thị câu trả lời của người dùng vs đáp án đúng, hộp giải thích chi tiết.
- [ ] **Step 2: Xây dựng `ExamTestSheetView.tsx`**
  - Header với tên học phần, đồng hồ đếm thời gian trôi qua, bộ chỉnh cỡ chữ (`sm` | `md` | `lg`), nút thoát.
  - Hiển thị danh sách câu hỏi theo thứ tự (hoặc theo nhóm Phần 1, Phần 2 nếu không xáo trộn).
  - Sticky Bottom Bar: Huy hiệu `Đã trả lời: X / Total`, nút `Nộp bài`.
  - Modal cảnh báo xác nhận khi nộp bài (nếu còn câu chưa làm).
  - Score Summary Banner trên cùng khi đã nộp bài (tỉ lệ %, Đúng/Sai/Chưa làm, thời gian, 3 nút hành động Làm lại đề / Luyện câu sai / Tạo đề mới).
- [ ] **Step 3: Export components trong `features/exam/components/index.ts`**
- [ ] **Step 4: Kiểm tra TypeScript**
  Run: `npx tsc --noEmit`
  Expected: PASS
- [ ] **Step 5: Commit**
  ```bash
  git add features/exam/components/ExamTestSheetCard.tsx features/exam/components/ExamTestSheetView.tsx features/exam/components/index.ts
  git commit -m "feat(exam): create continuous test sheet view and card components"
  ```

---

### Task 7: Tích Hợp Session & Giao Diện Phòng Thi (`useExamSession` & `/exam/[id]`)

**Files:**
- Modify: `features/exam/hooks/useExamSession.tsx`
- Modify: `app/exam/[id]/page.tsx`

**Interfaces:**
- Consumes: `generateTestQuestions`, `gradeTestSubmission`, `ExamTestSheetView`, `saveExamResult`
- Produces: Hỗ trợ đầy đủ luồng `mode === "test"` trong session và trang làm bài.

- [ ] **Step 1: Cập nhật `useExamSession.tsx`**
  - Đọc các tham số URL: `mode`, `mcCount`, `essayCount`, `ansLang`, `shuffle`.
  - Nhận diện `isTestSheetMode = activeMode === "test"`.
  - Sinh danh sách câu hỏi bài test bằng `generateTestQuestions`.
  - Thêm state lưu `testSheetGradingResult: TestGradingResult | null`.
  - Xử lý submit bài thi: Gọi `gradeTestSubmission`, lưu kết quả vào Firebase bằng `saveExamResult`, cập nhật state grading.
  - Hỗ trợ các hành động `handleRetakeTestSheet` và `handleRetakeWrongTestSheet`.
- [ ] **Step 2: Cập nhật `app/exam/[id]/page.tsx`**
  - Khi `activeMode === "test"`, render trực tiếp `ExamTestSheetView` thay vì giao diện thẻ câu hỏi đơn lẻ.
- [ ] **Step 3: Kiểm tra TypeScript**
  Run: `npx tsc --noEmit`
  Expected: PASS
- [ ] **Step 4: Commit**
  ```bash
  git add features/exam/hooks/useExamSession.tsx app/exam/[id]/page.tsx
  git commit -m "feat(exam): integrate test sheet mode into exam session and page"
  ```

---

### Task 8: Kiểm Thử Toàn Diện & Tối Ưu Hóa (End-to-End Verification)

**Files:**
- Test files & Verification script

- [ ] **Step 1: Chạy toàn bộ các bài unit test tự động**
  Run: `npx tsx features/exam/utils/__tests__/smartGrading.test.ts`
  Run: `npx tsx features/exam/utils/__tests__/testQuestionGenerator.test.ts`
  Run: `npx tsx features/exam/services/__tests__/hybridDistractorService.test.ts`
  Expected: ALL PASS
- [ ] **Step 2: Kiểm tra toàn bộ mã nguồn không còn lỗi TypeScript**
  Run: `npx tsc --noEmit`
  Expected: 0 errors
- [ ] **Step 3: Chạy build Next.js kiểm tra tương thích production**
  Run: `npm run build`
  Expected: Compiled successfully
- [ ] **Step 4: Báo cáo kết quả kiểm thử hoàn tất**
- [ ] **Step 5: Commit hoàn thiện**
  ```bash
  git add .
  git commit -m "test(exam): verify all test cases and production build for quizlet test mode"
  ```
