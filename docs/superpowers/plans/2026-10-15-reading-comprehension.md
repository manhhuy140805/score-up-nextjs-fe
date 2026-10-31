# Reading Comprehension & Interactive Lookup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng tính năng "Đọc hiểu ngữ cảnh" (Contextual Reading) cho học phần từ vựng với khả năng tự động sinh bài đọc chứa 100% từ vựng bằng Groq AI (`llama-3.3-70b-versatile`), trang đọc chuyên dụng (`/test/[id]/reading`), và bộ công cụ tra từ tương tác nổi (Interactive Lookup Popover) trên màn hình chuẩn 100% theo giao diện thiết kế.

**Architecture:**
- Bổ sung trường `readingArticle?: ReadingArticle` vào `UserStudyModule` và `ToeicTest`.
- Tạo API Route `POST /api/ai/generate-reading` gọi Groq API sinh bài đọc tiếng Anh tự nhiên chứa đầy đủ từ vựng học phần trong ~1.5 giây.
- Tạo Modal biên soạn bài đọc `ReadingArticleModal` cho phép chủ học phần/Admin sinh tự động, sao chép prompt hoặc tự sửa bài đọc.
- Bổ sung thẻ "Đọc hiểu ngữ cảnh" trong `StudyModesSection` để điều hướng đến `/test/[id]/reading`.
- Xây dựng trang đọc chuyên dụng `app/test/[id]/reading/page.tsx` với bộ bóc tách câu/từ (Tokenizer), phím tắt điều hướng `J/K` / `↑/↓`, sidebar theo dõi tiến độ từ vựng, và Popover tra cứu ngữ cảnh nổi (`ContextualLookupPopover`).

**Tech Stack:** Next.js App Router (React 19, TypeScript), Tailwind CSS, Firebase Firestore, Groq Cloud API (`llama-3.3-70b-versatile`), Web Speech API (TTS), MyMemory Translation API (`/api/translate`).

**Spec:** [docs/superpowers/specs/2026-10-15-reading-comprehension-design.md](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-toeic-fe/docs/superpowers/specs/2026-10-15-reading-comprehension-design.md)

## Global Constraints
- Tuân thủ cấu trúc Next.js App Router, sử dụng `"use client"` đúng chỗ cho các client component.
- Bảo đảm 0 lỗi TypeScript (`npx tsc --noEmit`) và build sạch sẽ (`npm run build`).
- Giữ nguyên thiết kế tối giản, tông màu thương hiệu ScoreUp (`#0B2F64` Deep Navy, `#F4F6F8` background, viền `slate-200`).
- Tuân thủ quy định Git của dự án: KHÔNG tự ý chạy `git commit` hay `git push` nếu người dùng chưa ra lệnh rõ ràng.
- Giao diện Popover tra từ tương tác phải bám sát 100% bố cục từ ảnh người dùng cung cấp (Audio, nhãn loại từ, nghĩa ngữ cảnh VN, tách từ thành phần, nút `+ Lưu cụm`/`+ Lưu từ`, thanh phân tích câu).

## Review Focus
1. **Xử lý từ vựng ghép & cụm từ:** Tokenizer phải nhận diện chính xác cả từ đơn lẫn cụm từ 2-3 từ (ví dụ: `generalize across`, `take advantage of`) không bị chia cắt sai.
2. **Khả năng hoạt động khi chưa có API Key:** Nếu chưa cấu hình `GROQ_API_KEY`, hệ thống phải thông báo thân thiện và cho phép người dùng dùng nút "Sao chép Prompt AI" hoặc tự gõ bài đọc thủ công mà không bị crash.
3. **Độ trễ tra từ:** Các từ có trong học phần phải hiển thị tooltip ngay lập tức (0ms) từ bộ nhớ client, không cần chờ mạng.
4. **Trải nghiệm phím tắt:** Khi nhấn `J`/`K` hoặc `↑`/`↓`, câu đang focus phải cuộn mượt và highlight viền xanh nổi bật mà không gây giật màn hình.
5. **Đồng bộ hóa lưu từ mới:** Khi người dùng bấm `+ Lưu từ` hoặc `+ Lưu cụm` trên Popover, từ đó phải được thêm ngay vào danh sách từ của học phần trên Firestore.

---

### Task 1: Data Model & Service Layer for Reading Article

**Files:**
- Modify: `types/index.ts:70-100` (Thêm `ReadingArticle` interface, mở rộng `UserStudyModule` và `ToeicTest`)
- Modify: `services/module.service.ts:30-40` (Thêm hàm lưu bài đọc cho study module)
- Modify: `services/exam.service.ts:30-40` (Thêm hàm lưu bài đọc cho toeic test)

**Interfaces:**
- Produces:
  ```typescript
  export interface ReadingArticle {
    id?: string;
    title: string;
    content: string;
    targetWords: string[];
    summary?: string;
    generatedBy?: "groq" | "manual";
    createdAt: string;
    updatedAt: string;
  }
  ```
  `saveStudyModuleReadingArticle(moduleId: string, article: ReadingArticle): Promise<boolean>`
  `saveToeicTestReadingArticle(testId: string, article: ReadingArticle): Promise<boolean>`

- [ ] **Step 1: Định nghĩa interface `ReadingArticle` và cập nhật kiểu trong `types/index.ts`**
  Thêm `ReadingArticle` interface và thêm trường `readingArticle?: ReadingArticle;` vào `UserStudyModule` và `ToeicTest`.

- [ ] **Step 2: Thêm hàm cập nhật bài đọc trong `services/module.service.ts`**
  Viết hàm `saveStudyModuleReadingArticle(moduleId: string, article: ReadingArticle)` dùng `updateDoc(doc(db, "study_modules", moduleId), { readingArticle: article, updatedAt: ... })`.

- [ ] **Step 3: Thêm hàm cập nhật bài đọc trong `services/exam.service.ts`**
  Viết hàm `saveToeicTestReadingArticle(testId: string, article: ReadingArticle)` dùng `updateDoc(doc(db, "tests", testId), { readingArticle: article, updatedAt: ... })`.

- [ ] **Step 4: Kiểm tra TypeScript compilation**
  Chạy: `npx tsc --noEmit`
  Kỳ vọng: 0 lỗi.

---

### Task 2: AI Backend API Route for Passage Generation (Groq Integration)

**Files:**
- Create: `app/api/ai/generate-reading/route.ts`

**Interfaces:**
- Consumes: `process.env.GROQ_API_KEY` (hoặc fallback thông báo), danh sách `{ word, meaning, pos }[]`.
- Produces: `POST /api/ai/generate-reading` trả về `{ success: boolean, article?: { title: string, content: string, targetWords: string[] }, error?: string, promptFallback?: string }`.

- [ ] **Step 1: Tạo route handler `app/api/ai/generate-reading/route.ts`**
  Xử lý request POST:
  - Kiểm tra nếu `!process.env.GROQ_API_KEY`: trả về status 400 kèm `promptFallback` được format sẵn đầy đủ danh sách từ để người dùng copy ra ngoài web.
  - Nếu có `GROQ_API_KEY`: Gọi `https://api.groq.com/openai/v1/chat/completions` với model `llama-3.3-70b-versatile`.
  - System prompt: "You are an expert English linguist and TOEIC instructor. Generate an engaging, professional, natural business/academic reading passage of 250-400 words that smoothly incorporates ALL of the provided vocabulary words. Return valid JSON only with keys: title, content, summary, and targetWords."
  - Parse JSON kết quả và trả về cho client.

- [ ] **Step 2: Kiểm tra biên dịch route**
  Chạy: `npx tsc --noEmit`
  Kỳ vọng: 0 lỗi.

---

### Task 3: Reading Article Authoring Modal on Module Detail (`ReadingArticleModal`)

**Files:**
- Create: `features/test-detail/components/ReadingArticleModal.tsx`
- Modify: `components/StudyModesSection.tsx:35-80` (Thêm thẻ "Đọc hiểu ngữ cảnh")
- Modify: `features/test-detail/hooks/useUnifiedTestDetail.ts:80-140` (Thêm state & handler cho reading article)
- Modify: `features/test-detail/components/index.ts` (Export `ReadingArticleModal`)
- Modify: `app/test/[id]/page.tsx:280-335` (Thêm nút "Biên soạn bài đọc" trên toolbar & mount modal)

**Interfaces:**
- Consumes: `useUnifiedTestDetail`, `ReadingArticle`, `saveStudyModuleReadingArticle`.
- Produces:
  `<ReadingArticleModal isOpen={boolean} onClose={fn} onSave={fn} initialArticle={ReadingArticle} vocabs={VocabularyItem[]} topicTitle={string} />`
  Thẻ "Đọc hiểu ngữ cảnh" trong `StudyModesSection` điều hướng tới `/test/[id]/reading`.

- [ ] **Step 1: Tạo component `ReadingArticleModal.tsx`**
  - Giao diện modal hiện đại, tiêu đề "Biên Soạn Bài Đọc Ngữ Cảnh".
  - Ô nhập "Tiêu đề bài đọc" và Textarea "Nội dung bài đọc tiếng Anh".
  - Nút "Tạo bài đọc tự động bằng Groq AI" (gọi `/api/ai/generate-reading`, hiển thị icon loading xoay và trạng thái đang viết bài).
  - Nút "Sao chép Prompt AI" (sao chép prompt mẫu kèm từ vựng vào clipboard, hiển thị thông báo đã sao chép).
  - Nút "Lưu bài đọc" (gọi callback `onSave`).

- [ ] **Step 2: Thêm thẻ "Đọc hiểu ngữ cảnh" vào `components/StudyModesSection.tsx`**
  Thêm card mode `reading` với icon `BookOpen` hoặc `Newspaper`, tiêu đề "Đọc hiểu ngữ cảnh", mô tả: "Đọc bài viết chứa toàn bộ từ vựng học phần, tra từ và phân tích câu tức thì."

- [ ] **Step 3: Cập nhật `useUnifiedTestDetail.ts` và `app/test/[id]/page.tsx`**
  - Thêm state `isReadingModalOpen`, `handleSaveReadingArticle`.
  - Trên toolbar của Owner/Admin, thêm nút "Biên soạn bài đọc" (icon `FileText` hoặc `BookOpen`).
  - Khi người dùng click vào thẻ "Đọc hiểu ngữ cảnh": nếu bài đọc đã có, chuyển hướng sang `/test/[id]/reading`; nếu chưa có và là Owner/Admin, tự động mở `ReadingArticleModal` gợi ý tạo bài đọc.

- [ ] **Step 4: Kiểm tra TypeScript compilation**
  Chạy: `npx tsc --noEmit`
  Kỳ vọng: 0 lỗi.

---

### Task 4: Interactive Text Tokenizer & Contextual Lookup Popover

**Files:**
- Create: `features/reading/types.ts`
- Create: `features/reading/utils/textTokenizer.ts`
- Create: `features/reading/components/ContextualLookupPopover.tsx`
- Create: `features/reading/components/index.ts`

**Interfaces:**
- Produces:
  `tokenizeReadingPassage(content: string, targetVocabs: VocabularyItem[]): ParsedParagraph[]`
  `<ContextualLookupPopover selectedTarget={LookupTarget} currentSentence={string} onClose={fn} onSaveWord={fn} />`

- [ ] **Step 1: Tạo các kiểu dữ liệu bóc tách trong `features/reading/types.ts`**
  Định nghĩa `ParsedToken`, `ParsedSentence`, `ParsedParagraph`, `LookupTarget`.

- [ ] **Step 2: Xây dựng hàm `tokenizeReadingPassage` trong `features/reading/utils/textTokenizer.ts`**
  - Tách nội dung thành các đoạn văn (paragraphs) bằng ký tự xuống dòng `\n\n`.
  - Tách mỗi đoạn văn thành các câu (sentences) dựa trên dấu kết thúc câu (`.`, `!`, `?`).
  - Quét tìm các từ/cụm từ trong học phần: ưu tiên so khớp các cụm từ dài trước (greedy match), đánh dấu `isTargetVocab: true` và gắn `vocabData`.

- [ ] **Step 3: Xây dựng component `ContextualLookupPopover.tsx`**
  Tái hiện 100% giao diện từ ảnh người dùng:
  - Header: Nút loa phát âm 🔊 (gọi Web Speech API `speechSynthesis`), tên từ/cụm từ, badge loại từ (`Cụm từ liên kết`, `Động từ`,...).
  - Nút `+ Lưu cụm` / `+ Lưu từ` màu xanh lá nổi bật: bấm để lưu vào học phần.
  - Khung `VN NGHĨA NGỮ CẢNH`: Hiển thị nghĩa tiếng Việt chuẩn trong ngữ cảnh.
  - Khung `Từ thành phần trong cụm`: Tách nhỏ các từ thành phần kèm loại từ (ví dụ: `generalize (Động từ) across (Giới từ)`).
  - Khung phân tích câu: "Click để phân tích câu này (hoặc bấm ↑/↓, J/K)" - khi click gọi `/api/translate` dịch toàn bộ câu hiện tại sang tiếng Việt.

- [ ] **Step 4: Kiểm tra TypeScript compilation**
  Chạy: `npx tsc --noEmit`
  Kỳ vọng: 0 lỗi.

---

### Task 5: Dedicated Reading Page (`app/test/[id]/reading/page.tsx`)

**Files:**
- Create: `app/test/[id]/reading/page.tsx`
- Create: `features/reading/components/ReadingHeader.tsx`
- Create: `features/reading/components/ReadingSidebar.tsx`
- Create: `features/reading/hooks/useReadingSession.ts`

**Interfaces:**
- Consumes: `fetchStudyModuleById`, `fetchTestById`, `tokenizeReadingPassage`, `ContextualLookupPopover`.
- Produces: Route `/test/[id]/reading` hoạt động độc lập, mượt mà.

- [ ] **Step 1: Tạo hook `useReadingSession.ts`**
  - Quản lý dữ liệu học phần, bài đọc, danh sách từ vựng.
  - Quản lý câu đang focus (`activeSentenceIndex`), từ đang tra cứu (`activeLookupTarget`), vị trí popover (`popoverPosition`).
  - Quản lý danh sách từ đã bắt gặp / đã tra cứu (`encounteredWordIds: Set<string>`).
  - Quản lý phím tắt: Lắng nghe phím `J`/`↓` (câu kế tiếp), `K`/`↑` (câu trước), `Space` (nghe đọc câu), `Esc` (đóng popover).
  - Tích hợp thêm từ mới vào học phần khi bấm `+ Lưu từ`/`+ Lưu cụm`.

- [ ] **Step 2: Tạo `ReadingHeader.tsx`**
  - Nút quay lại học phần (`ArrowLeft`).
  - Tiêu đề bài học và bài đọc.
  - Thanh tiến độ từ vựng: `X / Y từ đã bắt gặp`.
  - Điều chỉnh font chữ (Sans-serif / Serif) và cỡ chữ (A- / A+).

- [ ] **Step 3: Tạo `ReadingSidebar.tsx`**
  - Danh sách toàn bộ từ vựng của học phần kèm loại từ và nghĩa tiếng Việt.
  - Tích xanh đánh dấu các từ đã xuất hiện hoặc học viên đã click.
  - Click vào từ: Tự động cuộn trang (smooth scroll) đến vị trí xuất hiện của từ trong bài đọc.

- [ ] **Step 4: Hoàn thiện trang `app/test/[id]/reading/page.tsx`**
  - Ghép `ReadingHeader`, khung đọc chính (Reading Canvas), `ReadingSidebar`, và `ContextualLookupPopover`.
  - Hiển thị viền highlight bao quanh câu đang focus (giống hình minh họa của người dùng).
  - Hỗ trợ cả Desktop (2 cột: bài đọc + sidebar) và Mobile (collapsible drawer).

- [ ] **Step 5: Kiểm tra TypeScript compilation**
  Chạy: `npx tsc --noEmit`
  Kỳ vọng: 0 lỗi.

---

### Task 6: Full System Build & Route Verification

**Files:**
- Verification only (toàn bộ các route và component mới).

- [ ] **Step 1: Chạy kiểm tra TypeScript**
  Chạy: `npx tsc --noEmit`
  Kỳ vọng: 0 lỗi type.

- [ ] **Step 2: Chạy kiểm tra build Next.js**
  Chạy: `npm run build`
  Kỳ vọng: Build thành công, route `/test/[id]/reading` và API `/api/ai/generate-reading` được khởi tạo chuẩn xác.

- [ ] **Step 3: Kiểm tra trạng thái Git**
  Chạy: `git status`
  Kỳ vọng: Chỉ chứa các file thuộc phạm vi tính năng đọc hiểu, không có thay đổi ngoài ý muốn.
