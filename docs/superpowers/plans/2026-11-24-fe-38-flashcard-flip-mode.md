# FE-38: Chế độ Học Flashcard Lật Thẻ 3D & Phát âm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp chế độ học flashcard lật thẻ 3D mượt mà, tự động phát âm khi lật mặt sau trong `ExamFlashcard.tsx`, lưu ngay tiến trình học lên Backend API (`POST /api/v1/exam-progress`) khi đánh dấu Đã nhớ/Chưa nhớ trong `useExamSession.tsx`, và hỗ trợ chuyển hướng thông minh từ `app/module/[id]/page.tsx`.

**Architecture:** Tối ưu hiệu ứng lật thẻ 3D và tự động phát âm khi `isCardFlipped: false -> true` trong `features/exam/components/ExamFlashcard.tsx`. Tích hợp gọi `saveExamProgress` ngay khi bấm Đã nhớ/Chưa nhớ trong `features/exam/hooks/useExamSession.tsx`. Cập nhật `app/module/[id]/page.tsx` để chuyển tiếp `/module/[id]?mode=flashcard` trực tiếp vào phòng học `/exam/[id]?mode=flashcard`.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Lucide React, Node.js Native Test Runner (`node:test`, `node:assert/strict`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-38-flashcard-flip-mode-design.md`

## Global Constraints

- Backend API endpoint: `POST /api/v1/exam-progress` qua hàm `saveExamProgress(testId, progress)`.
- Audio on flip: Tự động phát âm từ vựng khi thẻ lật sang mặt sau.
- Immediate Progress Sync: Lưu tiến trình ngay khi học viên chọn Đã nhớ / Chưa nhớ thay vì chỉ chờ 30s.
- Zero Firebase: 100% không còn lệnh gọi Firestore trong toàn bộ luồng lưu tiến trình flashcard.
- Smart Redirect: `/module/[id]?mode=flashcard` $\rightarrow$ `/exam/[id]?mode=flashcard`.
- PR limit: $\le 15$ files, product code diff $\le 400$ lines.

## Review Focus

- Lật mặt trước sang mặt sau: Kích hoạt `onPlayAudio()` chính xác 1 lần, không kích hoạt lặp lại khi thẻ đang ở mặt sau.
- Lật mặt sau về mặt trước: Không phát âm lại khi quay về mặt trước.
- Đánh dấu "Đã nhớ": `userAnswers[currentQ.id]` ghi nhận giá trị `1`, cập nhật `solvedQuestionIds`, và gọi `saveExamProgress`.
- Đánh dấu "Chưa nhớ": `userAnswers[currentQ.id]` ghi nhận giá trị `0`, cập nhật `wrongQuestionIds`, và gọi `saveExamProgress`.
- `ModuleRedirect` với query parameters: Chuyển tiếp chính xác sang `/exam/[id]?mode=flashcard` khi có `?mode=flashcard`.

---

### Task 1: Unit Tests First (`tests/flashcard-mode.test.ts`)

**Files:**
- Create: `tests/flashcard-mode.test.ts`

**Interfaces:**
- Consumes:
  - `saveExamProgress` from `services/exam-progress.service`
  - `ExamProgress` from `types`
- Produces:
  - Unit tests validating flashcard grading logic, immediate persistence call, and redirect route formatting

- [x] **Step 1: Write failing unit tests for flashcard grading and progress saving**

Tạo file `tests/flashcard-mode.test.ts` kiểm thử các trường hợp:
1. `saveExamProgress` gửi payload `{ userAnswers, flaggedQuestions, currentQuestionIndex, timeLeft, timeSpentSeconds, studyMode: "flashcard" }` lên API backend.
2. Đánh dấu Đã nhớ (memorized: true) cập nhật `userAnswers[qId] = 1`, đưa vào `solvedQuestionIds`.
3. Đánh dấu Chưa nhớ (memorized: false) cập nhật `userAnswers[qId] = 0`, đưa vào `wrongQuestionIds`.
4. Logic chuyển tiếp thông minh của `ModuleRedirect`: nhận diện query `mode=flashcard` để tạo URL đích `/exam/:id?mode=flashcard`.

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/flashcard-mode.test.ts`
Expected: FAIL trước khi hoàn thiện logic tích hợp.

---

### Task 2: Implement 3D Flip Audio, Immediate Progress Sync & Smart Redirect

**Files:**
- Modify: `features/exam/components/ExamFlashcard.tsx`
- Modify: `features/exam/hooks/useExamSession.tsx`
- Modify: `app/module/[id]/page.tsx`
- Test: `tests/flashcard-mode.test.ts`

**Interfaces:**
- Consumes:
  - `onPlayAudio` in `ExamFlashcard.tsx`
  - `saveExamProgress` in `useExamSession.tsx`
- Produces:
  - Audio pronunciation when flipping card to back
  - Immediate progress persistence on card grade
  - Smart redirect for `/module/[id]?mode=flashcard`

- [x] **Step 1: Update `ExamFlashcard.tsx` to play audio on flip to back**

1. Khai báo `prevFlippedRef = useRef(isCardFlipped)`.
2. Bổ sung `useEffect`:
   ```typescript
   useEffect(() => {
     if (!prevFlippedRef.current && isCardFlipped) {
       onPlayAudio();
     }
     prevFlippedRef.current = isCardFlipped;
   }, [isCardFlipped, onPlayAudio]);
   ```
3. Đảm bảo cấu trúc CSS 3D: `perspective: 1200px`, `transform-style: preserve-3d`, và class `is-flipped`.

- [x] **Step 2: Update `useExamSession.tsx` to persist progress immediately on grade**

Trong hàm `handleFlashcardGrade(memorized: boolean)`:
1. Tính `nextUserAnswers = { ...userAnswers, [currentQ.id]: memorized ? 1 : 0 }`.
2. Tính `timeSpent = Math.max(1, Math.round((Date.now() - (sessionStartTimeRef.current || Date.now())) / 1000))`.
3. Gọi lưu ngay lập tức:
   ```typescript
   void saveExamProgress(testId, {
     userAnswers: nextUserAnswers,
     flaggedQuestions,
     currentQuestionIndex: nextIdx < originalTotalQuestions ? nextIdx : currentQuestionIndex,
     timeLeft,
     timeSpentSeconds: timeSpent,
     studyMode: activeMode,
   });
   ```

- [x] **Step 3: Update `app/module/[id]/page.tsx` with smart query redirect**

1. Nhận `searchParams?: Promise<{ mode?: string; [key: string]: string | undefined }>`.
2. Kiểm tra nếu `resolvedQuery.mode === "flashcard"`, redirect đến `/exam/${encodeURIComponent(resolved.id)}${suffix}`.
3. Nếu không, redirect đến `/test/${encodeURIComponent(resolved.id)}${suffix}`.

- [x] **Step 4: Run unit tests to verify they pass**

Run: `npx tsx --test tests/flashcard-mode.test.ts`
Expected: PASS toàn bộ các test cases.

- [x] **Step 5: Commit Task 2 changes**

```bash
git add features/exam/components/ExamFlashcard.tsx features/exam/hooks/useExamSession.tsx app/module/[id]/page.tsx tests/flashcard-mode.test.ts
git commit -m "feat(studymodes): implement 3D flashcard flip audio, immediate progress saving and smart redirect"
```

---

### Task 3: Full Verification, Documentation & Pull Request Creation

**Files:**
- Modify: `docs/superpowers/plans/2026-11-24-fe-38-flashcard-flip-mode.md`

- [x] **Step 1: Run complete test suite and TypeScript check**

Run: `npm test ; npx tsc --noEmit`
Expected: 100% tests pass, 0 type errors.

- [x] **Step 2: Verify zero Firestore queries in flashcard progress flow**

Run: `git grep -n "saveExamProgress"`
Expected: Sử dụng API REST Backend `POST /api/v1/exam-progress`.

- [x] **Step 3: Verify PR size limits**

Run: `git diff --stat origin/main...HEAD`
Expected: $\le 15$ files, product code diff $\le 400$ lines.

- [x] **Step 4: Push branch and create Pull Request**

1. Đẩy branch lên GitHub: `git push -u origin feat/FE-38-flashcard-flip-mode`.
2. Tạo file nội dung PR `temp_pr_body.md` và chạy `gh pr create --title "[FE] FE-38 - Chế độ Học Flashcard Lật Thẻ 3D & Phát âm" --body-file temp_pr_body.md`.
3. Xóa file tạm `temp_pr_body.md`.
