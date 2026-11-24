# FE-28: Exam — Tự động Lưu Tiến trình Thi (Auto-Save) & Khôi phục Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi toàn bộ cơ chế lưu và khôi phục tiến trình làm bài thi sang các endpoints Backend REST API `PUT/GET/DELETE /api/v1/exam-progress/:testId`, tích hợp auto-save (debounce 1.5s + interval 30s) và modal xác nhận khôi phục vào `useExamSession.tsx`, loại bỏ hoàn toàn Firebase Client SDK.

**Architecture:** Xây dựng `services/exam-progress.service.ts` kết nối 3 endpoints Backend API (`PUT`, `GET`, `DELETE`) qua `lib/api-client.ts` kèm fallback dự phòng sang `localStorage`. Refactor `services/exam.service.ts` ủy nhiệm hoàn toàn cho service mới. Nâng cấp hook `useExamSession.tsx` tự động kiểm tra tiến trình khi nạp đề thi, hiển thị `ConfirmModal` hỏi học viên, tự động lưu tiến trình dở dang và dọn dẹp khi nộp bài.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Axios API Client (`lib/api-client.ts`), Node.js Test Runner.

**Spec:** [`docs/superpowers/specs/2026-11-24-fe-28-exam-progress-autosave-design.md`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-28-exam-progress-autosave-design.md)

## Global Constraints

- **File Count Limit:** ≤ 15 files.
- **Product Code Diff Limit:** ≤ 400 lines diff (ước tính ~180–220 lines).
- **Backend API:** Kết nối `PUT /api/v1/exam-progress/:testId`, `GET /api/v1/exam-progress/:testId`, `DELETE /api/v1/exam-progress/:testId` qua `lib/api-client.ts`.
- **Decoupling:** 0 truy vấn trực tiếp Firestore tới collection `exam_progress`.
- **Type Safety:** `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage:** Toàn bộ test suite chạy đạt 100% pass với `npm test`.

## Review Focus

1. **Debounce chống spam API:** Đảm bảo khi người dùng tick đáp án liên tục, request PUT chỉ được gửi sau khi dừng tương tác 1.5s.
2. **Offline Fallback:** Khi mất kết nối hoặc API trả lỗi 500, tiến trình vẫn được lưu an toàn vào `localStorage` và nạp lại thành công.
3. **Lựa chọn của học viên:** Khi có bài thi dở dang, chỉ khôi phục khi học viên xác nhận "Tiếp tục làm bài"; nếu chọn "Làm lại từ đầu", tiến trình phải được xóa sạch trên cả server và client.
4. **Dọn dẹp tiến trình khi nộp bài:** Khi hoàn thành bài thi (`handleSubmitSimulation` / `handleSubmitTestSheet`), gọi `clearExamProgress` để không còn rác tiến trình cho lần thi sau.
5. **ID chứa ký tự đặc biệt:** Xử lý `encodeURIComponent` an toàn trên `testId` cho cả 3 endpoints `PUT`, `GET`, `DELETE`.

---

### Task 1: Chuẩn bị Git Branch & Viết Unit Test cho Service `exam-progress.service`

**Files:**
- Create: `tests/exam-progress.test.ts`
- Modify: `services/exam-progress.service.ts` (stub)

**Interfaces:**
- Consumes:
  - `api` từ `@/lib/api-client`
  - `ExamProgress`, `UserAnswers`, `FlaggedQuestions` từ `@/types`
- Produces:
  - `saveExamProgress(testId: string, progress: SaveProgressPayload): Promise<boolean>`
  - `getExamProgress(testId: string): Promise<ExamProgress | null>`
  - `clearExamProgress(testId: string): Promise<boolean>`

- [ ] **Step 1: Tạo Git branch `feat/FE-28-exam-progress-autosave` từ `origin/main`**

```bash
git checkout -B feat/FE-28-exam-progress-autosave origin/main
```

- [ ] **Step 2: Viết Unit Test cho `exam-progress.service.ts` trong `tests/exam-progress.test.ts`**

Kiểm thử:
- `saveExamProgress`:
  - Gọi `PUT /exam-progress/:testId` với payload chính xác.
  - Xử lý URI encode cho `testId`.
  - Fallback lưu `localStorage` khi backend API ném lỗi.
  - Trả về `false` khi `testId` rỗng.
- `getExamProgress`:
  - Gọi `GET /exam-progress/:testId` và trả về đối tượng tiến trình.
  - Fallback nạp từ `localStorage` khi API offline.
  - Trả về `null` khi không có tiến trình nào.
- `clearExamProgress`:
  - Gọi `DELETE /exam-progress/:testId` và xóa key trong `localStorage`.
  - Trả về `true` khi xóa thành công.

- [ ] **Step 3: Chạy test để xác nhận test thất bại (Red)**

```bash
npx tsx --test tests/exam-progress.test.ts
```
Expected: FAIL do chưa có file `exam-progress.service.ts`.

- [ ] **Step 4: Commit Task 1 test stub**

```bash
git add tests/exam-progress.test.ts
git commit -m "test(exam-progress): add unit test suite for exam progress service"
```

---

### Task 2: Cài đặt `services/exam-progress.service.ts` & Refactor `services/exam.service.ts`

**Files:**
- Create: `services/exam-progress.service.ts`
- Modify: `services/exam.service.ts:140-190`
- Modify: `services/index.ts`

**Interfaces:**
- Consumes:
  - `api` từ `@/lib/api-client`
  - `ExamProgress`, `UserAnswers`, `FlaggedQuestions` từ `@/types`
- Produces:
  - `examProgressService`: Service object xuất đầy đủ `saveExamProgress`, `getExamProgress`, `clearExamProgress`.
  - Re-export qua `services/index.ts`.

- [ ] **Step 1: Cài đặt `services/exam-progress.service.ts`**

Thực hiện:
- `saveProgressToLocal`, `getProgressFromLocal`, `clearProgressFromLocal`: Helper thao tác an toàn với `window.localStorage`.
- `saveExamProgress(testId, progress)`: Lưu local trước, sau đó gửi `api.put(/exam-progress/${encodeURIComponent(testId)})`.
- `getExamProgress(testId)`: Thử `api.get`, nếu có dữ liệu trả về kết quả; nếu lỗi mạng fallback sang local cache.
- `clearExamProgress(testId)`: Xóa local cache, sau đó gửi `api.delete(/exam-progress/${encodeURIComponent(testId)})`.

- [ ] **Step 2: Chạy test xác nhận chuyển sang Green**

```bash
npx tsx --test tests/exam-progress.test.ts
```
Expected: PASS toàn bộ các test case.

- [ ] **Step 3: Refactor `services/exam.service.ts` và export `services/index.ts`**

Xóa bỏ 100% các dòng code truy vấn Firestore (`collection(db, "exam_progress")`, `setDoc`, `getDoc`, `deleteDoc`).
Ủy nhiệm 3 hàm `saveExamProgress`, `getExamProgress`, `clearExamProgress` sang `exam-progress.service.ts`.
Export qua `services/index.ts`.

- [ ] **Step 4: Kiểm tra Typecheck**

```bash
npx tsc --noEmit
```
Expected: PASS (0 errors).

- [ ] **Step 5: Commit Task 2**

```bash
git add services/exam-progress.service.ts services/exam.service.ts services/index.ts
git commit -m "feat(exam-progress): implement REST API exam progress service and remove Firestore queries"
```

---

### Task 3: Tích hợp Auto-Save & ConfirmModal Khôi phục vào `useExamSession.tsx`

**Files:**
- Modify: `features/exam/hooks/useExamSession.tsx`

**Interfaces:**
- Consumes:
  - `saveExamProgress`, `getExamProgress`, `clearExamProgress` từ `@/services/exam-progress.service`
  - `ConfirmModalProps` từ `@/components/ConfirmModal`
- Produces:
  - Tự động nạp tiến trình dở dang khi vào phòng thi.
  - Tự động lưu ngầm định kỳ mỗi 30s và debounce 1.5s khi thao tác.
  - Tự động xóa tiến trình khi nộp bài hoặc chọn reset.

- [ ] **Step 1: Tích hợp khôi phục tiến trình khi mount**

Thực hiện trong `useExamSession.tsx`:
- Sau khi `testData` đã tải xong (`!loading && testData`):
- Gọi `getExamProgress(testId)`.
- Nếu tìm thấy tiến trình có câu trả lời hoặc thời gian khác ban đầu:
  - Gọi `setConfirmModalConfig` hiển thị modal xác nhận:
    - Tiêu đề: "Khôi phục bài thi dở dang"
    - Thông điệp: Cho biết số câu đã làm và thời gian còn lại.
    - Nút "Tiếp tục làm bài": Cập nhật state `userAnswers`, `flaggedQuestions`, `currentQuestionIndex`, `timeLeft`.
    - Nút "Làm lại từ đầu": Gọi `clearExamProgress(testId)` và đóng modal.

- [ ] **Step 2: Tích hợp Auto-Save debounce 1.5s và interval 30s**

Thực hiện:
- Dùng `useRef` lưu timer debounce. Mỗi khi `userAnswers` hoặc `flaggedQuestions` thay đổi và bài thi đang chạy (`isExamActive && !isFinished`):
  - Kích hoạt debounce 1.5s gọi `saveExamProgress(testId, { userAnswers, flaggedQuestions, currentIndex, timeLeft, timeSpentSeconds })`.
- Dùng `useEffect` chạy timer định kỳ 30s lưu `timeLeft` và `timeSpentSeconds` lên server.

- [ ] **Step 3: Dọn dẹp tiến trình khi nộp bài**

Trong `handleSubmitSimulation` và `handleSubmitTestSheet`:
- Gọi `clearExamProgress(testId)` để xóa tiến trình đã nộp.

- [ ] **Step 4: Kiểm tra Typecheck**

```bash
npx tsc --noEmit
```
Expected: PASS (0 errors).

- [ ] **Step 5: Commit Task 3**

```bash
git add features/exam/hooks/useExamSession.tsx
git commit -m "feat(exam): integrate debounced autosave and resume confirmation into useExamSession"
```

---

### Task 4: Kiểm thử Tích Hợp Toàn Diện, Rà Soát Firebase SDK & Đo Lường Kích Thước PR

**Files:**
- Test check: Toàn bộ project

- [ ] **Step 1: Chạy toàn bộ bộ test suite**

```bash
npm test
```
Expected: 100% pass (265+ tests), không có hồi quy.

- [ ] **Step 2: Kiểm tra loại bỏ triệt để Firebase Client SDK trong luồng tiến trình thi**

```bash
git grep "exam_progress" services/
```
Expected: Không còn bất kỳ tham chiếu nào tới Firestore `db` hay `collection(db, "exam_progress")`.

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
- Tổng lines diff: ≤ 250 lines (rất an toàn so với trần ≤ 400 lines).

- [ ] **Step 5: Ghi nhận và sẵn sàng tạo PR**

```bash
git status
```
Expected: Working tree clean, sẵn sàng push branch `feat/FE-28-exam-progress-autosave`.
