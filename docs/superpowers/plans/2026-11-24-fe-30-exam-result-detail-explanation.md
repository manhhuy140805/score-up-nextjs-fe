# FE-30: Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hiển thị trang kết quả thi chi tiết sau khi nộp bài hoặc mở lại từ lịch sử qua endpoint `GET /api/v1/exam-results/:id`, cung cấp audio nghe lại và transcript từng câu hỏi, đồng thời gắn nút xem chi tiết từ Profile.

**Architecture:** Mở rộng `services/exam-result.service.ts` với hàm `fetchExamResultById(id)`. Tạo trang client chuyên biệt `/test-result/[id]/page.tsx` tái sử dụng `ExamResultView`, nâng cấp `ResultQuestionItem.tsx` với audio player & transcript box, và tích hợp liên kết trực tiếp từ `ProfileStatsTab.tsx`.

**Tech Stack:** Next.js 15, TypeScript, React 19, Tailwind CSS, Node.js Test Runner (`node:test`, `tsx --test`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-30-exam-result-detail-explanation-design.md`

## Global Constraints
- Product code diff ≤ 400 lines, tổng số files ≤ 15.
- 100% không còn truy vấn trực tiếp nào tới Firebase Client SDK.
- Resilient Fallback: khi backend offline, tra cứu kết quả từ cache `localStorage` để học viên xem lại bài thi mượt mà.
- Audio & Transcript: Hỗ trợ nghe lại và xem lời thoại cho các câu hỏi phần nghe (Part 1–4).

## Review Focus
- URI Encoding ID: Xử lý an toàn các ký tự đặc biệt hoặc khoảng trắng trong `resultId`.
- Empty / Not found State: Hiển thị giao diện thông báo rõ ràng kèm nút quay lại Profile/Danh sách đề khi `id` không tồn tại.
- Envelope unwrap: Xử lý đồng thời cả 2 dạng phản hồi `{ data: ExamResultResponse }` và `ExamResultResponse`.
- Audio Playback State: Quản lý trạng thái đang phát (Playing/Stopped) tránh phát chồng chéo nhiều âm thanh cùng lúc.
- Responsive Design: Transcript box và Audio button hiển thị cân đối trên cả màn hình di động (375px) và desktop.

---

### Task 1: Unit Tests First (`tests/exam-result-detail.test.ts`)

**Files:**
- Create: `tests/exam-result-detail.test.ts`

**Interfaces:**
- Consumes: `fetchExamResultById`, `examResultService` from `@/services/exam-result.service`.
- Produces: Test suite bao quát toàn bộ logic gọi `GET /api/v1/exam-results/:id`, URI encoding, envelope unwrap, và offline fallback.

- [ ] **Step 1: Write the failing tests in `tests/exam-result-detail.test.ts`**
  - Test 1: `fetchExamResultById` gọi `GET /api/v1/exam-results/:id` với đúng endpoint và unwrap dữ liệu.
  - Test 2: `fetchExamResultById` mã hóa URI an toàn khi ID chứa ký tự đặc biệt.
  - Test 3: `fetchExamResultById` unwrap an toàn khi backend bọc trong envelope `{ data: ExamResultResponse }`.
  - Test 4: `fetchExamResultById` fallback đọc từ `localStorage` khi Backend ném `AppException`.
  - Test 5: `fetchExamResultById` trả về `null` ngay lập tức khi `id` rỗng hoặc toàn khoảng trắng mà không gửi request.
  - Test 6: `examResultService.fetchExamResultById` tồn tại trên namespace export.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx tsx --test tests/exam-result-detail.test.ts`
  Expected: FAIL with "fetchExamResultById is not a function" hoặc "Cannot find module"

- [ ] **Step 3: Commit test file**
  ```bash
  git add tests/exam-result-detail.test.ts
  git commit -m "test(exam-result): add unit tests for fetchExamResultById"
  ```

---

### Task 2: Implement `fetchExamResultById` in `services/exam-result.service.ts`

**Files:**
- Modify: `services/exam-result.service.ts`
- Modify: `services/index.ts`

**Interfaces:**
- Consumes: `api` from `@/lib/api-client`, `ExamResultResponse` from `@/types`.
- Produces:
  - `fetchExamResultById(id: string): Promise<ExamResultResponse | null>`

- [ ] **Step 1: Implement `fetchExamResultById` in `services/exam-result.service.ts`**
  Validate ID, encode URI, call `api.get<ExamResultResponse | { data: ExamResultResponse }>('/exam-results/' + encodedId)`, unwrap data, cache into `localStorage`, và fallback sang `getLocalResults()` nếu API lỗi.
- [ ] **Step 2: Update `services/index.ts`**
  Re-export `fetchExamResultById`.
- [ ] **Step 3: Run unit tests to verify they pass**
  Run: `npx tsx --test tests/exam-result-detail.test.ts`
  Expected: PASS (6/6 tests passing).
- [ ] **Step 4: Commit service implementation**
  ```bash
  git add services/exam-result.service.ts services/index.ts
  git commit -m "feat(exam-result): implement fetchExamResultById with offline fallback"
  ```

---

### Task 3: Build `/test-result/[id]/page.tsx`, Enhance `ResultQuestionItem`, and Link from Profile

**Files:**
- Create: `app/test-result/[id]/page.tsx`
- Modify: `features/exam/components/ResultQuestionItem.tsx`
- Modify: `features/profile/components/ProfileStatsTab.tsx`

**Interfaces:**
- Consumes: `fetchExamResultById` from `@/services/exam-result.service`, `fetchTestById` from `@/services/test.service`, `ExamResultView` from `@/features/exam/components/ExamResultView`.
- Produces:
  - Route `app/test-result/[id]/page.tsx` rendering exam report.
  - Audio play/pause button and Transcript display in `ResultQuestionItem.tsx`.
  - "Xem chi tiết" button in `ProfileStatsTab.tsx`.

- [ ] **Step 1: Enhance `ResultQuestionItem.tsx`**
  - Thêm nút nghe audio từng câu (sử dụng `playSpeechAudio` hoặc audio HTML5 nếu có audio URL).
  - Thêm khối hiển thị `transcript` (lời thoại bài nghe) nếu câu hỏi có dữ liệu transcript.
- [ ] **Step 2: Implement `app/test-result/[id]/page.tsx`**
  - Đọc dynamic `id` từ `useParams()`.
  - Tải `result` qua `fetchExamResultById(id)` và tải `testData` qua `fetchTestById(result.testId)`.
  - Quản lý trạng thái loading, error (không tìm thấy bài thi).
  - Tái sử dụng `ExamResultView` hiển thị toàn diện bảng điểm 3 cột và danh sách câu hỏi.
- [ ] **Step 3: Update `features/profile/components/ProfileStatsTab.tsx`**
  - Thêm nút *"Xem chi tiết"* (icon `FileText`) dẫn đến `/test-result/${result.id || result.testId}` cạnh nút *"Làm lại"*.
- [ ] **Step 4: Run type check and unit tests**
  Run: `npx tsc --noEmit; npm test`
  Expected: 0 errors, 280+ tests pass.
- [ ] **Step 5: Commit UI and Page changes**
  ```bash
  git add app/test-result/[id]/page.tsx features/exam/components/ResultQuestionItem.tsx features/profile/components/ProfileStatsTab.tsx
  git commit -m "feat(exam-report): add test result detail page with audio and transcript support"
  ```

---

### Task 4: Full Verification, Documentation Commit & Pull Request

**Files:**
- Create/Stage: `docs/superpowers/specs/2026-11-24-fe-30-exam-result-detail-explanation-design.md`
- Create/Stage: `docs/superpowers/plans/2026-11-24-fe-30-exam-result-detail-explanation.md`

- [ ] **Step 1: Full verification checks**
  Run: `npm test` (verify all 280+ test cases pass).
  Run: `npx tsc --noEmit` (0 compile errors).
  Run: `git grep "collection(db, \"exam_results\")"` (verify 0 matches).
  Run: `git diff --stat origin/main...HEAD` (verify ≤ 15 files and product diff ≤ 400 lines).
- [ ] **Step 2: Commit design docs and plan**
  ```bash
  git add docs/superpowers/specs/2026-11-24-fe-30-exam-result-detail-explanation-design.md docs/superpowers/plans/2026-11-24-fe-30-exam-result-detail-explanation.md
  git commit -m "docs(exam): add design spec and implementation plan for FE-30"
  ```
- [ ] **Step 3: Push branch and create Pull Request**
  ```bash
  git push -u origin feat/FE-30-exam-result-detail-explanation
  gh pr create --title "[FE] FE-30 - Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án" --body-file pr_body.md --label enhancement
  ```
