# Smart Mistake Notebook Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Triển khai Sổ Tay Câu Sai Thông Minh (Smart Mistake Notebook) giúp học viên tự động thu thập các câu hỏi/từ vựng làm sai khi luyện thi hoặc học từ vựng, quản lý danh sách câu sai trong Không Gian Cá Nhân (`/my-space`), và khởi tạo phiên ôn tập riêng các câu sai với cơ chế thành thạo (mastery) 0 đồng chi phí.

**Architecture:**
- **Data Layer (`services/mistake.service.ts`)**: Quản lý các bản ghi câu sai `MistakeRecord` tại Firestore sub-collection `users/{uid}/mistakes` kết hợp cache `localStorage` hai tầng để truy xuất 0ms.
- **Auto-Capture Integration (`useExamSession.tsx`)**: Khi hoàn thành bài thi hoặc nộp bài, tự động ghi nhận các câu làm sai vào Sổ tay mà không làm chậm giao diện của người dùng.
- **My Space Mistake Notebook Tab (`features/my-space`)**: Thêm tab thứ 3 "Sổ tay câu sai" trên thanh điều hướng tab `/my-space` với thống kê tổng số câu cần ôn, bộ lọc theo chủ đề/trạng thái (`learning` vs `mastered`), và danh sách thẻ câu sai hiển thị câu hỏi, đáp án đúng/sai, lời giải.
- **Practice Mistakes Session**: Cung cấp nút "Ôn tập câu sai" để mở modal chọn số câu và bắt đầu phiên làm bài trực tiếp các câu sai; khi trả lời đúng 2 lần liên tiếp, câu hỏi tự động được đánh dấu "Đã thành thạo" (`mastered`).

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Firebase Firestore & Auth, Lucide React icons.

**Spec:** [`docs/superpowers/specs/2026-10-14-zero-cost-learning-features-design.md`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/docs/superpowers/specs/2026-10-14-zero-cost-learning-features-design.md)

## Global Constraints

- Tuân thủ cấu trúc Next.js App Router và quy tắc Agent trong `AGENTS.md`.
- Sử dụng token màu sắc chuẩn của ScoreUp: `var(--color-primary)` (#0B2F64), `var(--color-accent)` (#F37021), `var(--color-bg-white)`, `var(--color-bg-slate)`.
- Không sử dụng inline style cho layout, tuân thủ responsive mobile/desktop qua Tailwind CSS.
- Chạy 100% không tốn phí: không gọi API tính phí, bảo toàn hạn ngạch đọc/ghi của Firebase Spark Plan nhờ cache LocalStorage.
- Sau mỗi task, xác minh typecheck sạch bằng `npx tsc --noEmit`.

## Review Focus

1. **Người dùng chưa đăng nhập**: Nếu chưa đăng nhập, lưu tạm các câu sai vào `localStorage` ẩn danh và không ném lỗi Firestore.
2. **Không ghi trùng lặp (Upsert)**: Khi làm sai lại một câu hỏi đã tồn tại trong sổ tay, chỉ tăng `wrongCount += 1`, cập nhật lại `userWrongAnswers` và `lastAttemptAt` thay vì tạo tài liệu mới.
3. **Hiển thị đầy đủ ngữ cảnh**: Thẻ câu sai phải hiển thị rõ: tên bài thi gốc, nội dung câu hỏi/từ vựng, đáp án người học đã chọn sai (màu đỏ), đáp án đúng (màu xanh), và phần giải thích chi tiết.
4. **Cơ chế Thành thạo (Mastery)**: Khi người học click "Đã hiểu" hoặc ôn đúng 2 lần liên tiếp, trạng thái chuyển sang `mastered` và cập nhật tức thì trên UI mà không cần F5.
5. **Khởi tạo đề thi ôn câu sai**: Khi bấm "Ôn tập câu sai", hệ thống tạo được `ToeicTest` ảo từ danh sách `Question[]` của các câu sai và chuyển hướng tới `/exam/...` bình thường.

---

### Task 1: Mở Rộng Kiểu Dữ Liệu & Xây Dựng `services/mistake.service.ts`

**Files:**
- Modify: `types/index.ts`
- Create: `services/mistake.service.ts`
- Modify: `services/index.ts`

**Interfaces:**
- Consumes: `Question`, `ToeicTest`, `auth`, `db`
- Produces:
  - `MistakeRecord`:
    ```ts
    export interface MistakeRecord {
      id: string; // `${userId}_${testId}_${questionId}`
      userId: string;
      testId: string;
      testTitle: string;
      question: Question;
      userWrongAnswers: (number | string)[];
      wrongCount: number;
      consecutiveCorrectCount: number;
      status: 'learning' | 'mastered';
      lastAttemptAt: string;
      createdAt: string;
    }
    ```
  - `recordMistakes(testId: string, testTitle: string, wrongQuestions: Question[], userAnswers: Record<number, number | string>): Promise<void>`
  - `fetchUserMistakes(status?: 'learning' | 'mastered' | 'all'): Promise<MistakeRecord[]>`
  - `updateMistakeStatus(mistakeId: string, status: 'learning' | 'mastered'): Promise<boolean>`
  - `removeMistake(mistakeId: string): Promise<boolean>`
  - `recordMistakePracticeResult(questionId: number, isCorrect: boolean): Promise<void>`

- [ ] **Step 1: Khai báo interface `MistakeRecord` và `MistakeFilterType` trong `types/index.ts`**
- [ ] **Step 2: Triển khai `services/mistake.service.ts` với đầy đủ các hàm CRUD và LocalStorage fallback**
- [ ] **Step 3: Export `services/mistake.service.ts` trong `services/index.ts`**
- [ ] **Step 4: Chạy `npx tsc --noEmit` để xác minh không có lỗi type**

---

### Task 2: Tích Hợp Thu Thập Câu Sai Tự Động Trong `useExamSession.tsx`

**Files:**
- Modify: `features/exam/hooks/useExamSession.tsx`

**Interfaces:**
- Consumes: `recordMistakes`, `recordMistakePracticeResult` từ `@/services`
- Produces: Tự động ghi nhận câu sai khi người dùng hoàn thành bài thi (`handleFinishExam`) hoặc nộp bài (`handleSubmitSimulation`).

- [ ] **Step 1: Import `recordMistakes` và `recordMistakePracticeResult` vào `useExamSession.tsx`**
- [ ] **Step 2: Tại `handleFinishExam`, lấy danh sách các câu hỏi trong `wrongQuestionIds` kèm `userAnswers` và gọi `recordMistakes(testData.id, testData.title, wrongList, userAnswers)`**
- [ ] **Step 3: Nếu đang trong chế độ ôn câu sai (`testData.id.startsWith('mistakes_')`), gọi `recordMistakePracticeResult` khi kiểm tra đáp án**
- [ ] **Step 4: Chạy `npx tsc --noEmit` xác minh compile sạch**

---

### Task 3: Xây Dựng Hook & Components Cho Sổ Tay Câu Sai Trong My Space

**Files:**
- Create: `features/my-space/hooks/useMistakeNotebook.tsx`
- Create: `features/my-space/components/MistakeCard.tsx`
- Create: `features/my-space/components/MistakeNotebookSection.tsx`
- Modify: `features/my-space/components/index.ts`

**Interfaces:**
- Consumes: `fetchUserMistakes`, `updateMistakeStatus`, `removeMistake` từ `@/services`
- Produces:
  - `useMistakeNotebook()`: `{ mistakes, loading, filterStatus, setFilterStatus, searchQuery, setSearchQuery, handleToggleMastered, handleDeleteMistake, handleStartPractice }`
  - `MistakeCard`: Component hiển thị câu hỏi sai, nút nghe phát âm, đáp án đã chọn (đỏ), đáp án đúng (xanh), lời giải, nút đánh dấu đã thuộc / bỏ theo dõi.
  - `MistakeNotebookSection`: Header tổng số câu cần ôn, thanh lọc theo trạng thái (`Tất cả`, `Cần ôn luyện`, `Đã thành thạo`), thanh tìm kiếm, và nút CTA "Ôn tập ngay (Quick Practice)".

- [ ] **Step 1: Xây dựng custom hook `useMistakeNotebook.tsx` quản lý state, search, filter và tương tác**
- [ ] **Step 2: Tạo component `MistakeCard.tsx` chuẩn phong cách Academic Design**
- [ ] **Step 3: Tạo component `MistakeNotebookSection.tsx` hiển thị lưới các câu sai kèm thanh công cụ**
- [ ] **Step 4: Export các components trong `features/my-space/components/index.ts`**
- [ ] **Step 5: Chạy `npx tsc --noEmit` xác minh**

---

### Task 4: Tích Hợp Tab Sổ Tay Câu Sai Vào Trang `/my-space` & Modal Ôn Tập

**Files:**
- Modify: `features/my-space/components/MySpaceTabNav.tsx`
- Modify: `features/my-space/hooks/useMySpace.tsx`
- Modify: `app/my-space/page.tsx`

**Interfaces:**
- Consumes: `MistakeNotebookSection`, mở rộng `activeTab` để hỗ trợ `'mistakes'`
- Produces: Tab chuyển đổi 3 trạng thái: "Của tôi" (my-content) | "Đã lưu" (saved-content) | "Sổ tay câu sai" (mistakes).

- [ ] **Step 1: Cập nhật `MySpaceTabNav.tsx` thêm tab "Sổ tay câu sai" kèm icon bookmark/notebook và badge đếm số câu**
- [ ] **Step 2: Cập nhật `useMySpace.tsx` hỗ trợ tab `'mistakes'`**
- [ ] **Step 3: Cập nhật `app/my-space/page.tsx` render `MistakeNotebookSection` khi `activeTab === 'mistakes'`**
- [ ] **Step 4: Tích hợp logic tạo bài thi ảo ôn câu sai khi click "Ôn tập câu sai"**
- [ ] **Step 5: Chạy `npx tsc --noEmit` và kiểm tra toàn bộ luồng**
