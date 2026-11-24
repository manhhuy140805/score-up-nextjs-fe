# FE-40: Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng chế độ học Bài đọc Hiểu TOEIC với layout Split-Screen 2 cột (bài đọc in đậm từ vựng bên trái, câu hỏi đọc hiểu Part 7 & từ vựng dạng tab bên phải), tích hợp REST API `PUT /api/v1/study-modules/:id/reading-articles` và loại bỏ 100% Firestore Client SDK trong luồng lưu bài đọc.

**Architecture:** Bổ sung hàm API REST `saveStudyModuleReadingArticleApi` vào `services/study-module.service.ts` và re-export tại `services/module.service.ts` (thay thế Firestore `setDoc`/`getDoc`). Xây dựng component `ReadingComprehensionQuestions.tsx` và tích hợp layout 2 cột tại `app/test/[id]/reading/page.tsx`, kèm điều hướng thông minh tại `app/module/[id]/page.tsx`.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, Node.js Test Runner (`tsx --test`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-40-reading-comprehension-mode-design.md`

## Global Constraints

- **PR Diff Size:** Mã nguồn sản phẩm thay đổi ≤ 400 lines diff, số file thay đổi ≤ 15 files.
- **Backend API:** Lưu bài đọc qua `PUT /api/v1/study-modules/:id/reading-articles`, không gọi Firestore Client SDK.
- **Zero Firebase:** 100% không còn bất kỳ import hoặc câu lệnh truy vấn trực tiếp Firestore SDK trong luồng lưu bài đọc học phần.
- **Responsiveness:** Tối ưu hóa layout split 2 cột trên Desktop (`lg:col-span-7` và `lg:col-span-5`), tự động xếp chồng trên Mobile.

## Review Focus

1. **Học phần chưa có câu hỏi trắc nghiệm (`mcQuestions` rỗng):** Component `ReadingComprehensionQuestions` phải hiển thị Empty State lịch sự ("Bài đọc này chưa có câu hỏi đọc hiểu đi kèm"), mặc định mở tab từ vựng bài đọc mà không vỡ giao diện.
2. **Chấm điểm và giải thích câu hỏi đọc hiểu:** Sau khi bấm "Kiểm tra đáp án", các phương án đúng được viền xanh lá, phương án chọn sai được viền đỏ, và khối giải thích (`explanation`) hiển thị trực quan.
3. **Xử lý lỗi mạng khi gọi API:** `saveStudyModuleReadingArticleApi` phải bắt lỗi nhẹ nhàng và trả về `false` khi Backend phản hồi 400/500 thay vì để sập trang.
4. **Bảo toàn query parameters khi điều hướng:** `app/module/[id]/page.tsx` khi gặp `mode=reading` phải chuyển tiếp chính xác đến `/test/[id]/reading` kèm giữ nguyên các query string khác (như `folderId`).
5. **Đồng bộ hóa cấp độ bài đọc (ReadingLevel):** Khi lưu bài đọc, thông tin cấp độ (`A1-A2`, `A1-B2`, `B2-C1`) và thời gian `updatedAt` phải được gửi chuẩn xác trong payload.

---

### Task 1: Unit Tests First (`tests/reading-mode.test.ts`)

**Files:**
- Create: `tests/reading-mode.test.ts`
- Modify: (None)
- Test: `tests/reading-mode.test.ts`

**Interfaces:**
- Consumes: `saveStudyModuleReadingArticleApi`, `resolveReadingRedirectUrl`
- Produces: Test suite kiểm thử toàn bộ API client, chấm điểm câu hỏi đọc hiểu và logic redirect routing.

- [ ] **Step 1: Write the unit test file `tests/reading-mode.test.ts`**

Viết test suite bao gồm:
1. `saveStudyModuleReadingArticleApi`: Gửi request `PUT /api/v1/study-modules/:id/reading-articles` với payload `{ readingArticle, level }` chuẩn.
2. Xử lý validation: Trả về `false` ngay khi `moduleId` rỗng hoặc backend trả về lỗi `AppException`.
3. Kiểm thử logic chấm điểm câu hỏi đọc hiểu: Chọn đúng tăng điểm, chọn sai đánh dấu sai, hỗ trợ reset lại đáp án.
4. Kiểm thử router redirect: `mode=reading` chuyển hướng sang `/test/:id/reading?mode=reading` kèm giữ nguyên query params khác.

- [ ] **Step 2: Run test to verify it fails (Red stage)**

Run: `npx tsx --test tests/reading-mode.test.ts`  
Expected: FAIL vì `saveStudyModuleReadingArticleApi` chưa được cài đặt.

- [ ] **Step 3: Commit initial test suite**

```bash
git add tests/reading-mode.test.ts
git commit -m "test: add comprehensive unit test suite for reading comprehension mode"
```

---

### Task 2: Backend REST API Integration for Reading Articles

**Files:**
- Modify: `services/study-module.service.ts`
- Modify: `services/module.service.ts:160-230`
- Test: `tests/reading-mode.test.ts`

**Interfaces:**
- Consumes: `api.put`, `ReadingArticle`, `ReadingLevel`
- Produces: `saveStudyModuleReadingArticleApi` and replacement of Firestore in `saveStudyModuleReadingArticle`.

- [ ] **Step 1: Implement `saveStudyModuleReadingArticleApi` in `services/study-module.service.ts`**

Tạo hàm gọi `api.put(/study-modules/${encodeURIComponent(cleanId)}/reading-articles, payload)` với payload `{ readingArticle: articleWithLevel, level }`.

- [ ] **Step 2: Update `services/module.service.ts`**

Thay thế thân hàm `saveStudyModuleReadingArticle` cũ (đang gọi `doc`, `getDoc`, `setDoc` của Firestore) bằng việc ủy quyền trực tiếp sang `saveStudyModuleReadingArticleApi`. Xóa bỏ các import Firestore không còn sử dụng.

- [ ] **Step 3: Run test to verify it passes (Green stage)**

Run: `npx tsx --test tests/reading-mode.test.ts`  
Expected: PASS các test liên quan đến API `saveStudyModuleReadingArticleApi`.

- [ ] **Step 4: Commit**

```bash
git add services/study-module.service.ts services/module.service.ts
git commit -m "feat(studymodes): implement REST API client for saving reading articles and eliminate Firestore"
```

---

### Task 3: Comprehension Questions Component (`ReadingComprehensionQuestions.tsx`)

**Files:**
- Create: `features/reading/components/ReadingComprehensionQuestions.tsx`
- Modify: `features/reading/components/index.ts`
- Test: `tests/reading-mode.test.ts`

**Interfaces:**
- Consumes: `Question[]` (or `McQuestionItem[]`), `passageTitle`
- Produces: `ReadingComprehensionQuestions` component with selection, grading feedback and explanation.

- [ ] **Step 1: Create `features/reading/components/ReadingComprehensionQuestions.tsx`**

Xây dựng:
- Quản lý state `userAnswers` (bản đồ `questionId -> optionIndex`) và `isSubmitted: boolean`.
- Giao diện danh sách câu hỏi: Thẻ câu hỏi với 4 đáp án A, B, C, D có hiệu ứng hover/active.
- Khi nộp bài: Tô màu viền xanh lá cho đáp án đúng, viền đỏ cho đáp án sai đã chọn; hiển thị điểm số tổng kết và giải thích chi tiết (`explanation`).
- Empty State: Khi mảng câu hỏi rỗng, hiển thị thông báo thân thiện.

- [ ] **Step 2: Export from `features/reading/components/index.ts`**

Export `ReadingComprehensionQuestions` từ `features/reading/components/index.ts`.

- [ ] **Step 3: Run tests and verify**

Run: `npx tsx --test tests/reading-mode.test.ts`  
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add features/reading/components/ReadingComprehensionQuestions.tsx features/reading/components/index.ts
git commit -m "feat(studymodes): implement ReadingComprehensionQuestions component"
```

---

### Task 4: Split-Screen Layout Integration & Module Redirect

**Files:**
- Modify: `features/reading/hooks/useReadingSession.ts`
- Modify: `app/test/[id]/reading/page.tsx`
- Modify: `app/module/[id]/page.tsx`
- Test: `tests/reading-mode.test.ts`

**Interfaces:**
- Consumes: `session.questions`, `ReadingComprehensionQuestions`, `ReadingSidebar`
- Produces: Split-screen two-column layout on Desktop and smart redirect in `app/module/[id]/page.tsx`.

- [ ] **Step 1: Expose `questions` in `features/reading/hooks/useReadingSession.ts`**

Trong `useReadingSession.ts`, trích xuất câu hỏi từ `moduleDoc.mcQuestions` (hoặc `rawTestData.questions`) và trả về `questions: Question[]` từ hook.

- [ ] **Step 2: Update `app/test/[id]/reading/page.tsx` to 2-column layout with tab switcher**

Cấu trúc:
- Cột trái (`lg:col-span-7`): Đoạn văn bài đọc với từ vựng in đậm nổi bật (`font-bold bg-amber-100/90 text-amber-950 px-1 py-0.5 rounded-md border-b-2 border-amber-400/90`), cuộn độc lập, giữ nguyên popup tra từ tức thì và phát âm câu.
- Cột phải (`lg:col-span-5`): Thanh chuyển đổi Tab:
  - Tab 1: **Câu hỏi đọc hiểu** (render `<ReadingComprehensionQuestions />`)
  - Tab 2: **Từ vựng bài đọc** (render `<ReadingSidebar />`)
- Mobile: Xếp chồng bài đọc ở trên, tab câu hỏi/từ vựng ở dưới.

- [ ] **Step 3: Update `app/module/[id]/page.tsx` redirect**

Thêm điều kiện:
```typescript
if (resolvedQuery.mode === "reading") {
  redirect(`/test/${encodeURIComponent(resolved.id)}/reading${suffix}`);
}
```

- [ ] **Step 4: Run tests and verify**

Run: `npx tsx --test tests/reading-mode.test.ts`  
Expected: 100% tests PASS.

- [ ] **Step 5: Commit**

```bash
git add features/reading/hooks/useReadingSession.ts app/test/[id]/reading/page.tsx app/module/[id]/page.tsx
git commit -m "feat(studymodes): implement split-screen reading layout and module redirect for reading mode"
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
git grep -i "firebase" services/study-module.service.ts features/reading/components/ReadingComprehensionQuestions.tsx
git diff --stat origin/main
```
Expected:
- 0 references to Firebase client SDK in touched reading save flow.
- Diff ≤ 15 files và ≤ 400 lines diff.

- [ ] **Step 3: Push branch and create Pull Request**

```bash
git push -u origin feat/FE-40-reading-comprehension-mode
gh pr create --title "[FE] FE-40 - Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode)" --body "..."
```

- [ ] **Step 4: Commit and finalize**
