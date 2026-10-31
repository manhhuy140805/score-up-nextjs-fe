# Hybrid Distractor Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hệ thống sinh đáp án nhiễu (distractors) hybrid kết hợp giữa thuật toán local (0 token) và Groq AI fallback để tự động điền các từ bẫy chất lượng cao cho thẻ từ vựng với chi phí token tối thiểu.

**Architecture:**
- **Tầng 1 (Local Engine)**: Mở rộng `features/exam/utils/distractorGenerator.ts` qua service `features/exam/services/hybridDistractorService.ts` để quét ngân hàng confusable words TOEIC, pool từ vựng cùng học phần (khớp loại từ POS, lọc họ từ bằng lemmatizer, tính khoảng cách Levenshtein).
- **Tầng 2 (AI Fallback API)**: Endpoint `app/api/ai/generate-distractors/route.ts` sử dụng Groq SDK (`qwen/qwen3.8-27b`) chỉ gọi khi Tầng 1 thiếu từ, sinh phần còn thiếu bằng micro-prompt.
- **Tầng 3 (UI Thẻ Từ Vựng)**: Mở rộng Hàng 3 có thể thu gọn/mở rộng trên từng thẻ từ vựng trong [`features/my-space/components/CreateModuleModal.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/my-space/components/CreateModuleModal.tsx) gồm 3 ô input và nút `[⚡ Tự động điền]`.

**Tech Stack:** Next.js 16 (App Router), TypeScript, React 19, Groq SDK (`qwen/qwen3.8-27b`), Tailwind CSS v4, Lucide React.

**Spec:** [`docs/superpowers/specs/2026-10-19-hybrid-distractor-generation-design.md`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/docs/superpowers/specs/2026-10-19-hybrid-distractor-generation-design.md)

---

## Global Constraints

- Không làm ảnh hưởng hoặc phá vỡ cấu trúc hiển thị 2 hàng mặc định của thẻ từ vựng (hàng đáp án nhiễu mặc định thu gọn).
- Giữ nguyên cơ chế tương thích ngược: nếu từ không có đáp án nhiễu khi lưu, `modeTransform.ts` vẫn tự động sinh on-the-fly lúc thi như hiện tại.
- Tuân thủ quy tắc `git-convention`: Không tự ý commit hoặc push khi chưa có yêu cầu rõ ràng từ người dùng.
- Tuân thủ Rules of Hooks của React: Toàn bộ hooks phải khai báo ở top-level, không đặt sau early return.

## Review Focus

1. **Từ có trong từ điển Look-alike TOEIC (như `access`, `adapt`, `expand`)**: Phải sinh ngay lập tức 3 từ bẫy từ local engine mà không gọi bất kỳ request API nào (0 Token, 0ms).
2. **Từ hiếm hoặc học phần chỉ có 1 từ**: Local engine chỉ tìm được 0-1 từ, hệ thống phải tự động gọi Tier 2 API sinh đúng số lượng từ còn thiếu và ghép lại đủ 3 từ.
3. **Lọc họ từ (`isSameWordFamily`)**: Đáp án nhiễu tuyệt đối không được chứa biến thể hình thái của từ chính (ví dụ: `collaborate` không được dùng `collaboration` hay `collaborative`).
4. **Mất mạng / Lỗi API AI**: Nếu API AI gặp lỗi (mất mạng, rate limit 429), hệ thống phải bắt lỗi nhẹ nhàng (graceful degrade), giữ lại các từ đã tìm được từ local mà không làm crash modal.
5. **Đồng bộ hóa dữ liệu khi submit**: Cả chế độ Thủ công và chế độ Import Excel đều phải lưu đúng mảng `distractors: [d1, d2, d3]` vào dữ liệu học phần khi bấm "Tạo học phần".

---

### Task 1: Xây Dựng Service Hybrid Distractor (Client/Server Engine)

**Files:**
- Create: `features/exam/services/hybridDistractorService.ts`
- Test: `features/exam/services/__tests__/hybridDistractorService.test.ts`
- Modify: `features/exam/utils/distractorGenerator.ts`

**Interfaces:**
- Consumes:
  - `generateEnglishDistractors(correctWord: string, posHint?: string, allPoolOrWords?: any[])` từ `distractorGenerator.ts`
  - `TOEIC_LOOKALIKE_WORDS` từ `distractorGenerator.ts`
- Produces:
  - `generateHybridDistractors(params: { word: string; pos?: string; meaning?: string; siblingWords?: string[]; allowAiFallback?: boolean }): Promise<{ distractors: string[]; tier: "local" | "ai" | "hybrid" }>`

- [ ] **Step 1: Viết test cho `hybridDistractorService`**

Tạo file `features/exam/services/__tests__/hybridDistractorService.test.ts` kiểm tra:
1. Trường hợp từ bẫy có sẵn trong look-alike dictionary (ví dụ: `access` trả về `assess`, `excess`) với `tier: "local"`.
2. Trường hợp lấy từ sibling pool cùng loại từ (POS).
3. Loại bỏ từ cùng họ từ (`isSameWordFamily`).

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx tsx features/exam/services/__tests__/hybridDistractorService.test.ts`
Expected: FAIL do chưa tạo file `features/exam/services/hybridDistractorService.ts`.

- [ ] **Step 3: Triển khai `hybridDistractorService.ts`**

Xây dựng hàm `generateHybridDistractors`:
- Chạy Tầng 1: Lấy các từ bẫy từ `generateEnglishDistractors(word, pos, siblingWords)`.
- Nếu tìm đủ 3 từ: trả về ngay `{ distractors, tier: "local" }`.
- Nếu `< 3` từ và `allowAiFallback !== false`:
  - Gọi `fetch('/api/ai/generate-distractors', { method: 'POST', body: JSON.stringify({ word, pos, meaning, count: 3 - distractors.length, existingDistractors: distractors }) })`.
  - Hợp nhất kết quả local + AI, trả về `{ distractors: merged, tier: distractors.length > 0 ? "hybrid" : "ai" }`.
  - Nếu gọi API thất bại (offline/error), fallback trả về danh sách local hiện có mà không ném lỗi unhandled.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx tsx features/exam/services/__tests__/hybridDistractorService.test.ts`
Expected: PASS (tất cả các trường hợp local và mock AI đều hợp lệ).

---

### Task 2: Xây Dựng API Route Fallback `/api/ai/generate-distractors`

**Files:**
- Create: `app/api/ai/generate-distractors/route.ts`

**Interfaces:**
- Consumes:
  - `GROQ_AI_MODELS.TEXT_REASONING` từ `lib/aiModels.ts`
  - `checkAiRateLimit`, `rollbackAiRateLimit` từ `lib/rateLimit.ts`
  - `checkPromptSafety` từ `lib/promptGuard.ts`
- Produces:
  - HTTP `POST /api/ai/generate-distractors` trả về JSON `{ success: boolean, distractors: string[], tier: 'ai' }`

- [ ] **Step 1: Viết route handler trong `app/api/ai/generate-distractors/route.ts`**

Xử lý:
- Nhận request body: `{ word: string, pos?: string, meaning?: string, count?: number, existingDistractors?: string[] }`.
- Validate đầu vào: `word` bắt buộc, `count` mặc định là `3` (giới hạn từ 1 đến 3).
- Rate limit kiểm tra qua `checkAiRateLimit`.
- Prompt Guard kiểm tra qua `checkPromptSafety`.
- Gọi Groq SDK với prompt cô đọng:
  ```text
  You are an expert TOEIC test creator.
  Generate exactly {count} tricky English distractor words for the target word "{word}" (Part of speech: {pos}, Meaning: {meaning}).
  RULES: Same part of speech, different word family, plausible spelling/meaning traps in TOEIC.
  Do not include words in: [{existingDistractors}].
  Output ONLY a JSON array of strings: ["word1", "word2"]
  ```
- Parse JSON an toàn và trả về `{ success: true, distractors: string[] }`.
- Error handling: Nếu không có API key hoặc lỗi mạng, trả về `{ success: false, distractors: [] }` để client tự xử lý nhẹ nhàng.

- [ ] **Step 2: Kiểm tra cú pháp và build route bằng TypeScript**

Run: `npx tsc --noEmit`
Expected: PASS (0 errors).

---

### Task 3: Tích Hợp UI Mở Rộng Hàng 3 Trên Thẻ Từ Vựng (`CreateModuleModal.tsx`)

**Files:**
- Modify: `features/my-space/components/CreateModuleModal.tsx`

**Interfaces:**
- Consumes:
  - `generateHybridDistractors` từ `features/exam/services/hybridDistractorService.ts`
  - `EditableVocabItem.distractors?: string[]`
- Produces:
  - Giao diện Hàng 3 có thể đóng mở: 3 ô input `distractor1`, `distractor2`, `distractor3` kèm nút `[⚡ Tự động điền]`.

- [ ] **Step 1: Bổ sung state quản lý mở rộng hàng và loading trên từng thẻ**

Trong `CreateModuleModal.tsx`:
- Thêm state `expandedDistractorRowIds: Set<string>` để kiểm soát thẻ nào đang mở rộng hàng đáp án nhiễu.
- Thêm state `generatingDistractorRowIds: Set<string>` để hiển thị loading spinner trên nút của thẻ đang được sinh từ nhiễu.
- Thêm hàm `handleUpdateManualDistractor(id: string, index: number, value: string)`.
- Thêm hàm `handleGenerateDistractorsForCard(id: string)`.

- [ ] **Step 2: Render hàng mở rộng (Row 3) trên từng Thẻ Thủ Công**

- Dưới ô ví dụ, thêm trigger button:
  - Nếu thẻ đã có từ nhiễu: hiện nhãn `Đáp án nhiễu: w1, w2, w3` kèm nút bấm mở để sửa.
  - Nếu thẻ chưa có: hiện `+ Thêm đáp án nhiễu (tùy chọn)`.
- Khi thẻ được mở (`expandedDistractorRowIds.has(row.id)`):
  - Hiển thị dải nền phụ xám nhẹ bo tròn (`bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/80 mt-2`):
    - 3 ô Input ngang hàng: `Nhiễu 1`, `Nhiễu 2`, `Nhiễu 3` (`px-2.5 py-1.5 text-xs sm:text-sm`).
    - Nút `[⚡ Tự động điền]` gọi `handleGenerateDistractorsForCard(row.id)`.
    - Nút `[Thu gọn]` đóng hàng lại.

- [ ] **Step 3: Render tương tự cho danh sách Thẻ Import Excel**

- Thêm các hàm update distractor cho Excel: `handleUpdateExcelDistractor` và `handleGenerateDistractorsForExcelCard`.
- Render dải Hàng 3 tương tự cho danh sách `filteredExcelList`.

- [ ] **Step 4: Đảm bảo dữ liệu `distractors` được truyền vào `onSubmit`**

- Kiểm tra hàm `handleSubmit`: Đảm bảo `parsedVocabList` lấy đúng mảng `r.distractors` đã lọc chuỗi rỗng.

- [ ] **Step 5: Kiểm tra TypeScript & ESLint**

Run: `npx tsc --noEmit && npx eslint features/my-space/components/CreateModuleModal.tsx`
Expected: PASS (0 errors, 0 warnings).

---

### Task 4: Kiểm Thử Toàn Diện & Tối Ưu Hóa Trải Nghiệm (End-to-End Verification)

- [ ] **Step 1: Kiểm thử từ vựng có sẵn trong TOEIC Look-alikes (0 Token test)**
  - Nhập từ `access` (n) -> Bấm `⚡ Tự động điền` -> Điền ngay lập tức `assess`, `excess` (tier: local).
  - Xác nhận không có request nào gửi ra ngoài nếu đã đủ 3 từ.

- [ ] **Step 2: Kiểm thử tính năng sửa tay và xóa từ nhiễu**
  - Chỉnh sửa thủ công trực tiếp trên các ô `Nhiễu 1`, `Nhiễu 2`, `Nhiễu 3`.
  - Thu gọn và mở lại, kiểm tra dữ liệu được bảo toàn.

- [ ] **Step 3: Chạy toàn bộ kiểm tra code chuẩn dự án**
  - Run: `npx tsc --noEmit`
  - Run: `npx eslint features/my-space/components/CreateModuleModal.tsx features/exam/services/hybridDistractorService.ts app/api/ai/generate-distractors/route.ts`
  - Expected: Toàn bộ pass không có warning/error.
