# FE-39: Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng chế độ học Trắc nghiệm phản xạ 12s/câu (Timed Quiz) và Trò chơi Ghép thẻ từ vựng - định nghĩa (Match Game) trên toàn màn hình tại `/exam/[id]`, kèm đồng bộ tiến trình REST API và bổ sung entry points tại `/module/[id]`.

**Architecture:** Tích hợp tập trung vào hạ tầng `/exam/[id]` với component chuyên biệt `ExamMatchGame.tsx` cho bảng ghép thẻ và mở rộng `useExamSession.tsx` với bộ đếm per-question 12s cho Quiz. Điều hướng thông minh tại `app/module/[id]/page.tsx` và bổ sung thẻ học trong `StudyModesSection.tsx`.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, Node.js Test Runner (`tsx --test`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-39-quiz-matching-game-mode-design.md`

## Global Constraints

- **PR Diff Size:** Mã nguồn sản phẩm thay đổi ≤ 400 lines diff, số file thay đổi ≤ 15 files.
- **Backend API:** Đồng bộ qua `POST /api/v1/exam-progress` (`saveExamProgress()`), không gọi Firestore Client SDK.
- **Zero Firebase:** 100% không còn bất kỳ import hoặc câu lệnh truy vấn trực tiếp Firestore SDK.
- **Performance:** Bộ đếm thời gian mượt mà, giải phóng triệt để interval khi component unmount.

## Review Focus

1. **Học phần có ít hơn 6 từ vựng (< 6 từ):** `generateMatchCards` phải tự động lấy toàn bộ số từ hiện có (ví dụ 2–5 từ) mà không lỗi, layout lưới co giãn phù hợp.
2. **Click thẻ đã match hoặc click lại thẻ đang chọn:** Match Game phải bỏ qua sự kiện, không tính thành ghép sai hay reset trạng thái.
3. **Bấm nhanh liên tục khi thẻ đang rung đỏ báo sai (500ms lock):** Game phải khóa click tạm thời (`isLocked = true`) để không nhận thêm thẻ thứ 3 trong lúc đang xử lý cặp sai.
4. **Hết giờ (Timeout) ở câu hỏi cuối cùng của bài Quiz:** Timer phải kích hoạt hoàn thành bài thi (`isFinished = true`) và hiển thị kết quả thay vì tăng index vượt quá độ dài mảng.
5. **Dọn dẹp timer khi thoát trang (Cleanup):** Mọi timer (`setInterval` / `requestAnimationFrame`) của Match Game và Quiz per-question timer phải được clear trong `useEffect` cleanup để tránh memory leak.

---

### Task 1: Unit Tests First (`tests/quiz-match-mode.test.ts`)

**Files:**
- Create: `tests/quiz-match-mode.test.ts`
- Modify: (None)
- Test: `tests/quiz-match-mode.test.ts`

**Interfaces:**
- Consumes: `generateMatchCards`, `MatchCard`, `resolveModuleRedirectUrl`
- Produces: Test suite kiểm thử toàn bộ logic deck generator, matching game rules, per-question timer và router redirect.

- [ ] **Step 1: Write the unit test file `tests/quiz-match-mode.test.ts`**

Viết test suite bao gồm:
1. `generateMatchCards`: Tạo đủ $N \times 2$ thẻ với các thuộc tính `id`, `questionId`, `type`, `text`, `isMatched: false` và xáo trộn ngẫu nhiên. Xử lý an toàn khi $N < 6$.
2. Logic kiểm tra cặp thẻ trùng: Cùng `questionId` nhưng khác `type` là match; khác `questionId` hoặc cùng `type` là mismatch.
3. Payload `saveExamProgress` khi hoàn thành Match Game: `studyMode: 'match'`, toàn bộ `userAnswers[qId] = 1`, `timeSpentSeconds` được làm tròn từ mili-giây.
4. Quiz per-question timer logic: Xử lý timeout 12s ghi nhận sai (`-1`), chuyển câu kế tiếp, và câu cuối cùng chuyển sang `isFinished`.
5. Điều hướng thông minh `resolveModuleRedirectUrl`: `mode=quiz` và `mode=match` đều redirect sang `/exam/[id]?mode=...`.

- [ ] **Step 2: Run test to verify it fails (Red stage)**

Run: `npx tsx --test tests/quiz-match-mode.test.ts`  
Expected: FAIL vì các module hoặc hàm `generateMatchCards` chưa được export/cài đặt.

- [ ] **Step 3: Commit initial test suite**

```bash
git add tests/quiz-match-mode.test.ts
git commit -m "test: add comprehensive unit test suite for quiz and match mode"
```

---

### Task 2: Type System, Routing & Entry Points Integration

**Files:**
- Modify: `types/index.ts:31-65`
- Modify: `app/module/[id]/page.tsx:1-25`
- Modify: `components/StudyModesSection.tsx:51-137`
- Modify: `features/exam/hooks/useExamSession.tsx:32-65`
- Test: `tests/quiz-match-mode.test.ts`

**Interfaces:**
- Consumes: `StudyMode` type
- Produces: `quiz` and `match` mode recognized across routing, hook validation and UI entry cards.

- [ ] **Step 1: Add `'quiz' | 'match'` to `StudyMode` in `types/index.ts`**

Thêm `'quiz' | 'match'` vào `StudyMode` và mảng `ALL_VOCAB_STUDY_MODES`.

- [ ] **Step 2: Update `VALID_MODES` & `MODE_LABELS` in `features/exam/hooks/useExamSession.tsx`**

Bổ sung:
- `quiz: "Trắc nghiệm phản xạ (Quiz)"`
- `match: "Trò chơi ghép thẻ (Match Game)"`

- [ ] **Step 3: Update `app/module/[id]/page.tsx` redirect**

Cho phép `resolvedQuery.mode === "flashcard" || resolvedQuery.mode === "match" || resolvedQuery.mode === "quiz"` chuyển tiếp sang `/exam/${encodeURIComponent(resolved.id)}${suffix}`.

- [ ] **Step 4: Update `components/StudyModesSection.tsx`**

Thêm 2 thẻ mới vào `modes`:
- `quiz`: Trắc nghiệm phản xạ, subtitle "12s/câu ép phản xạ", badge "Tính giờ", icon `Zap`.
- `match`: Ghép thẻ, subtitle "Nối từ với nghĩa", badge "Trò chơi", icon `Gamepad2`.

- [ ] **Step 5: Run tests and verify**

Run: `npx tsx --test tests/quiz-match-mode.test.ts`  
Expected: Các test về redirect pass.

- [ ] **Step 6: Commit**

```bash
git add types/index.ts app/module/[id]/page.tsx components/StudyModesSection.tsx features/exam/hooks/useExamSession.tsx
git commit -m "feat(studymodes): register quiz and match modes in types, routing and UI entry cards"
```

---

### Task 3: Implement Match Game Component (`ExamMatchGame.tsx`) & Board Screen

**Files:**
- Create: `features/exam/components/ExamMatchGame.tsx`
- Modify: `features/exam/components/index.ts`
- Modify: `features/exam/types/index.ts`
- Modify: `app/exam/[id]/page.tsx:30-40, 115-135`
- Test: `tests/quiz-match-mode.test.ts`

**Interfaces:**
- Consumes: `TransformedQuestion`, `saveExamProgress`, `MatchCard`, `generateMatchCards`
- Produces: `ExamMatchGame` interactive board component with millisecond stopwatch, match effects, and victory screen.

- [ ] **Step 1: Define `MatchCard` and `generateMatchCards` in `features/exam/types/index.ts` (or `ExamMatchGame.tsx`)**

Định nghĩa interface và hàm sinh thẻ Fisher-Yates shuffle đảm bảo $N \le 6$ cặp (12 thẻ), gán nhãn `term` và `def`.

- [ ] **Step 2: Build `ExamMatchGame.tsx` UI & State Machine**

Xây dựng:
- Bảng lưới thẻ responsive: 3x4 (desktop) hoặc 2x6 (mobile), tự co giãn khi số lượng thẻ ít hơn 12.
- State: `selectedCard`, `wrongPair`, `matchedCardIds`, `elapsedMs`, `mistakesCount`, `isVictory`, `isLocked`.
- Đồng hồ bấm giờ: Sử dụng `requestAnimationFrame` hoặc `setInterval` (50ms) hiển thị định dạng `00:00.0` (giây.mili-giây).
- Âm thanh: Phát âm thanh khi ghép đúng.
- Victory Overlay: Hiển thị thời gian hoàn thành (ví dụ `14.8s`), số lỗi, nút "Chơi lại" (chọn bộ 6 từ tiếp theo) và nút "Quay lại học phần". Tự động gọi `saveExamProgress(testId, ...)`.

- [ ] **Step 3: Export from `features/exam/components/index.ts` and integrate into `app/exam/[id]/page.tsx`**

Trong `app/exam/[id]/page.tsx`:
Khi `activeMode === "match"`, render `<ExamMatchGame questions={originalQuestionsList} testId={testId} testData={testData} onBack={() => router.back()} />`.

- [ ] **Step 4: Run tests and verify**

Run: `npx tsx --test tests/quiz-match-mode.test.ts`  
Expected: PASS các test về deck generation và matching rules.

- [ ] **Step 5: Commit**

```bash
git add features/exam/components/ExamMatchGame.tsx features/exam/components/index.ts features/exam/types/index.ts app/exam/[id]/page.tsx
git commit -m "feat(studymodes): implement ExamMatchGame interactive board with timer and victory screen"
```

---

### Task 4: Implement Timed Quiz Flow in `useExamSession.tsx` & `ExamQuestionCard.tsx`

**Files:**
- Modify: `features/exam/hooks/useExamSession.tsx`
- Modify: `features/exam/components/ExamQuestionCard.tsx`
- Test: `tests/quiz-match-mode.test.ts`

**Interfaces:**
- Consumes: `activeMode === 'quiz'`, `currentQuestionIndex`, `handleSelectChoice`
- Produces: 12-second per-question countdown bar, auto-fail on timeout with 1s correct answer flash, and auto-advance.

- [ ] **Step 1: Add per-question countdown timer in `useExamSession.tsx` for `activeMode === 'quiz'`**

Cài đặt:
- State `questionTimeLeft` (khởi tạo 12s khi chuyển sang mỗi câu hỏi mới).
- Bộ đếm `setInterval` 1s (hoặc 100ms cho mượt):
  - Giảm dần thời gian.
  - Khi `questionTimeLeft <= 0`: Đánh dấu câu hỏi sai (`userAnswers[currentQ.id] = -1`), kích hoạt hiển thị đáp án đúng 1 giây, sau đó tự động gọi `handleNextQuestion()`.
  - Dọn dẹp interval khi chuyển câu hoặc component unmount.
- Xuất `questionTimeLeft` và `quizQuestionDuration = 12` từ hook.

- [ ] **Step 2: Render animated timer bar in `ExamQuestionCard.tsx`**

Thêm thanh đếm ngược trên đầu câu hỏi khi `activeMode === 'quiz'`:
- Chiều rộng `(questionTimeLeft / 12) * 100%`.
- Đổi màu động: Xanh lá (`> 5s`), Vàng (`3–5s`), Đỏ nhấp nháy (`< 3s`).
- Hiển thị badge số giây đếm ngược to rõ (ví dụ: `⏱ 8s`).

- [ ] **Step 3: Run tests and verify**

Run: `npx tsx --test tests/quiz-match-mode.test.ts`  
Expected: 100% tests PASS.

- [ ] **Step 4: Commit**

```bash
git add features/exam/hooks/useExamSession.tsx features/exam/components/ExamQuestionCard.tsx
git commit -m "feat(studymodes): implement per-question 12s timer and timeout auto-advance for quiz mode"
```

---

### Task 5: Full Verification, Zero-Firebase Audit & Pull Request

**Files:**
- All touched files
- Test: All suites

**Interfaces:**
- Consumes: npm test, tsc, git diff
- Produces: Verified branch ready for merge & created Pull Request.

- [ ] **Step 1: Run full test suite and TypeScript check**

Run:
```bash
npm test
npx tsc --noEmit
```
Expected: 0 errors, 100% tests pass.

- [ ] **Step 2: Audit Zero Firebase and PR limits**

Run:
```bash
git grep -i "firebase" app/module/[id] features/exam/components/ExamMatchGame.tsx
git diff --stat origin/feat/FE-38-flashcard-flip-mode
```
Expected:
- 0 references to Firebase client SDK in touched files.
- Diff ≤ 15 files and ≤ 400 lines diff.

- [ ] **Step 3: Push branch and create Pull Request**

```bash
git push -u origin feat/FE-39-quiz-matching-game-mode
gh pr create --title "[FE] FE-39 - Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ" --body "..."
```

- [ ] **Step 4: Commit and finalize**
