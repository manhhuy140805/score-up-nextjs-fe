# FE-29: Nộp Bài thi TOEIC & Nhận Điểm Tự động Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi toàn bộ luồng nộp bài và chấm điểm thi TOEIC sang REST API `POST /api/v1/exam-results`, loại bỏ hoàn toàn Firestore calls, và hiển thị Bảng điểm TOEIC 3 cột chuẩn ETS (Nghe | Đọc | Tổng 10–990) ở trung tâm trang kết quả.

**Architecture:** Tạo service độc lập `services/exam-result.service.ts` tương tác với Backend REST API thông qua `lib/api-client.ts`, kèm bộ ước lượng điểm fallback chuẩn ETS lưu `localStorage`. Tái cấu trúc `services/exam.service.ts` để xóa sạch Firestore queries, kết nối kết quả vào `useExamSession.tsx` và hiển thị trực quan trên `ResultSummaryCard.tsx`.

**Tech Stack:** Next.js 15, TypeScript, React 19, Tailwind CSS, Node.js Test Runner (`node:test`, `tsx --test`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-29-exam-submission-scoring-design.md`

## Global Constraints
- Product code diff ≤ 400 lines, tổng số files ≤ 15.
- 100% không còn truy vấn trực tiếp nào tới Firebase Client SDK trong quản lý kết quả thi (`collection(db, "exam_results")`).
- Tương thích ngược: re-export `saveExamResult` từ `exam-result.service.ts` để các module khác không bị gãy.
- Resilient Fallback: khi backend offline, tính điểm dự phòng theo thang TOEIC 10–990 và lưu `localStorage`.

## Review Focus
- Barem điểm ranh giới TOEIC: Số câu đúng 0 -> điểm tối thiểu 10 (Nghe 5, Đọc 5); số câu đúng 200/200 -> điểm tối đa 990 (Nghe 495, Đọc 495).
- Envelope format: Backend có thể trả về trực tiếp `{ data: ExamResultResponse }` hoặc `ExamResultResponse`. Service phải unwrap an toàn.
- Payload thiếu câu trả lời: Xử lý an toàn khi học viên nộp bài trắng (`answers: {}`) mà không văng exception unhandled.
- LocalStorage quota error: Bọc `try/catch` bảo vệ khi lưu cache lịch sử kết quả thi.
- Responsive Scoreboard: Bảng điểm 3 cột hiển thị mượt mà trên mobile (grid 1 cột hoặc 3 cột nhỏ gọn không bị tràn viewport).

---

### Task 1: Unit Tests First (`tests/exam-result.test.ts`)

**Files:**
- Create: `tests/exam-result.test.ts`

**Interfaces:**
- Consumes: `submitExamResult`, `fetchUserExamResults`, `calculateToeicScoreFallback` from `@/services/exam-result.service`.
- Produces: Test suite bao quát toàn bộ logic gọi API, unwrap envelope, offline fallback và format điểm.

- [ ] **Step 1: Write the failing tests in `tests/exam-result.test.ts`**
  - Test 1: `submitExamResult` gọi `POST /api/v1/exam-results` với đúng payload `{ testId, answers, timeSpentSeconds, mode }` và trả về kết quả chuẩn ETS.
  - Test 2: `submitExamResult` unwrap an toàn khi backend bọc trong envelope `{ data: ExamResultResponse }`.
  - Test 3: `submitExamResult` fallback tính điểm TOEIC ở Client và lưu `localStorage` khi Backend ném `AppException` (offline).
  - Test 4: `calculateToeicScoreFallback` tính điểm đúng biên (0 câu -> 10 điểm, 200 câu -> 990 điểm).
  - Test 5: `fetchUserExamResults` gọi `GET /api/v1/exam-results/my` và fallback sang `localStorage`.
  - Test 6: Namespace export `examResultService` đầy đủ các hàm.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx tsx --test tests/exam-result.test.ts`
  Expected: FAIL with "Cannot find module '@/services/exam-result.service'"

- [ ] **Step 3: Commit test file**
  ```bash
  git add tests/exam-result.test.ts
  git commit -m "test(exam-result): add unit tests for submitExamResult and TOEIC scoring"
  ```

---

### Task 2: Implement `exam-result.service.ts` & Decouple Firestore from `exam.service.ts`

**Files:**
- Create: `services/exam-result.service.ts`
- Modify: `types/index.ts`
- Modify: `services/exam.service.ts`
- Modify: `services/index.ts`

**Interfaces:**
- Consumes: `api` from `@/lib/api-client`, `auth` from `@/lib/local-db`.
- Produces: 
  - `submitExamResult(payload: SubmitExamPayload): Promise<ExamResultResponse>`
  - `fetchUserExamResults(userId?: string): Promise<ExamResultHistory[]>`
  - `calculateToeicScoreFallback(listeningCorrect: number, readingCorrect: number, totalQuestions?: number): { listeningScore: number; readingScore: number; totalScore: number }`
  - Types: `SubmitExamPayload`, `ExamResultResponse` in `types/index.ts`.

- [ ] **Step 1: Define TypeScript interfaces in `types/index.ts`**
  Add `SubmitExamPayload` and `ExamResultResponse` types.
- [ ] **Step 2: Implement `services/exam-result.service.ts`**
  Implement `submitExamResult`, `fetchUserExamResults`, and `calculateToeicScoreFallback`.
- [ ] **Step 3: Refactor `services/exam.service.ts`**
  Remove Firestore queries (`collection(db, "exam_results")`, `addDoc`, `getDocs`) and replace with calls/re-exports from `exam-result.service.ts`.
- [ ] **Step 4: Update `services/index.ts`**
  Export `examResultService` and `submitExamResult`.
- [ ] **Step 5: Run tests to verify they pass**
  Run: `npx tsx --test tests/exam-result.test.ts`
  Expected: PASS (6/6 tests passing).
- [ ] **Step 6: Commit service implementation**
  ```bash
  git add types/index.ts services/exam-result.service.ts services/exam.service.ts services/index.ts
  git commit -m "feat(exam-result): implement REST API exam result service and remove Firestore queries"
  ```

---

### Task 3: Connect to `useExamSession.tsx` & Build TOEIC 3-Column Scoreboard in `ResultSummaryCard.tsx`

**Files:**
- Modify: `features/exam/hooks/useExamSession.tsx`
- Modify: `features/exam/components/ExamResultView.tsx`
- Modify: `features/exam/components/ResultSummaryCard.tsx`

**Interfaces:**
- Consumes: `submitExamResult` from `@/services/exam-result.service`, `ExamResultResponse` from `@/types`.
- Produces:
  - `useExamSession` manages `submittedResult: ExamResultResponse | null` returned from backend submission.
  - `ResultSummaryCard` renders 3-column TOEIC Scoreboard (Listening, Reading, Total Score) for TOEIC exam mode.

- [ ] **Step 1: Update `useExamSession.tsx`**
  - In `handleFinishExam`: gọi `submitExamResult` với answers và timeSpent. Lưu kết quả trả về vào state `submittedResult`.
  - Expose `submittedResult` trong giá trị trả về của hook `useExamSession`.
- [ ] **Step 2: Update `ExamResultView.tsx`**
  - Nhận prop `submittedResult?: ExamResultResponse | null` và chuyển tiếp sang `ResultSummaryCard`.
- [ ] **Step 3: Update `ResultSummaryCard.tsx`**
  - Khi làm bài thi TOEIC (`activeMode === "standard_mc"` hoặc `testData.moduleType === "real_exam"` hoặc có `submittedResult?.totalScore`):
    - Render layout Bảng điểm 3 cột chuẩn ETS:
      1. Listening (5–495, icon `Headphones`, số câu đúng).
      2. Reading (5–495, icon `BookOpen`, số câu đúng).
      3. Total Score (10–990, icon `Award`, màu amber nổi bật, kèm Badge phân cấp năng lực).
    - Giữ vòng tròn % cho các chế độ Flashcard / Từ vựng.
- [ ] **Step 4: Run type check and unit tests**
  Run: `npx tsc --noEmit; npm test`
  Expected: 0 errors, 270+ tests pass.
- [ ] **Step 5: Commit UI integration**
  ```bash
  git add features/exam/hooks/useExamSession.tsx features/exam/components/ExamResultView.tsx features/exam/components/ResultSummaryCard.tsx
  git commit -m "feat(exam-ui): display ETS 3-column TOEIC scoreboard on exam completion"
  ```

---

### Task 4: Full Verification, Spec Commit & Pull Request

**Files:**
- Create/Stage: `docs/superpowers/specs/2026-11-24-fe-29-exam-submission-scoring-design.md`
- Create/Stage: `docs/superpowers/plans/2026-11-24-fe-29-exam-submission-scoring.md`

- [ ] **Step 1: Full verification checks**
  Run: `npm test` (verify all 270+ test cases pass).
  Run: `npx tsc --noEmit` (0 compile errors).
  Run: `git grep "collection(db, \"exam_results\")"` (verify 0 matches in services/).
  Run: `git diff --stat origin/main...HEAD` (verify ≤ 15 files and product diff ≤ 400 lines).
- [ ] **Step 2: Commit design docs and plan**
  ```bash
  git add docs/superpowers/specs/2026-11-24-fe-29-exam-submission-scoring-design.md docs/superpowers/plans/2026-11-24-fe-29-exam-submission-scoring.md
  git commit -m "docs(exam): add design spec and implementation plan for FE-29"
  ```
- [ ] **Step 3: Push branch and create Pull Request**
  ```bash
  git push -u origin feat/FE-29-exam-submit-auto-scoring
  gh pr create --title "[FE] FE-29 - Nộp Bài thi TOEIC & Nhận Điểm Tự động" --body-file pr_body.md --label enhancement
  ```
