# FE-23 Tools — Dịch thuật Song ngữ Anh - Việt Hai chiều Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi toàn bộ luồng dịch thuật sang Backend API `POST /api/v1/tools/translate`, trang bị bộ nhớ đệm 2 tầng (In-Memory + LocalStorage 24h) phân tách hướng dịch và cung cấp hộp thoại dịch thuật hai chiều độc lập `QuickTranslateModal` với debounce 500ms.

**Architecture:** Tạo tầng dịch vụ độc lập `services/translation.service.ts` gọi Backend qua `lib/api-client.ts`, kết hợp bộ nhớ đệm 2 tầng có cache key gắn cặp ngôn ngữ `${from}_${to}_${cleanText}`. Xây dựng component `components/QuickTranslateModal.tsx` tái sử dụng, bọc debounce 500ms ở tầng nhập liệu và refactor tất cả các điểm gọi cũ (`ContextualLookupPopover`, `useExamSession`, `useUnifiedTestDetail`) sang `translationService`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Axios client (`lib/api-client.ts`), Lucide React, Node.js Test Runner (`tsx --test`).

**Spec:** [`docs/superpowers/specs/2026-11-23-fe-23-tools-bilingual-translation-design.md`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-23-fe-23-tools-bilingual-translation-design.md)

## Global Constraints

- **Backend API**: `POST /api/v1/tools/translate` nhận `{ text: string, from?: string, to?: string }`.
- **Text Length Limit**: Tối đa 2.000 ký tự (cắt an toàn `text.slice(0, 2000)` trước khi gửi lên API).
- **Cache Prefix**: `scoreup_trans_v1_`, TTL 24 giờ (86.400.000 ms).
- **PR Scope Limit**: Tổng số file ≤ 15 files, product code diff ≤ 400 lines (không tính tests & docs).
- **Decoupling**: 0 truy vấn trực tiếp Firebase Client SDK cho luồng dịch thuật.

## Review Focus

1. **Chuỗi chỉ gồm khoảng trắng hoặc rỗng**: Hàm `translateText` phải trả về ngay chuỗi rỗng `""`, không gửi request lên backend.
2. **Văn bản vượt quá 2.000 ký tự**: Phải tự động cắt ngắn đúng 2.000 ký tự (`text.slice(0, 2000)`) mà không gây lỗi HTTP 400 từ `MaxLength(2000)` của backend.
3. **Phân tách cache key theo hướng dịch**: Dịch câu "hello" từ `en->vi` (`"xin chào"`) không được ghi đè hay trả nhầm cho yêu cầu `vi->en`.
4. **Backend gặp sự cố mạng hoặc HTTP 500**: Trả về fallback chuỗi rỗng hoặc văn bản gốc an toàn, không làm ứng dụng bị unhandled crash.
5. **Debounce 500ms trên Textarea**: Người dùng gõ liên tục thì chỉ gọi API một lần duy nhất sau 500ms tính từ lần gõ phím cuối cùng.

---

### Task 1: Core Translation Service with 2-Tier Caching & Client Sanitization

**Files:**
- Create: `services/translation.service.ts`
- Modify: `services/index.ts`
- Test: `tests/translation-service.test.ts`

**Interfaces:**
- Consumes: `api` từ `@/lib/api-client`
- Produces:
  ```ts
  export interface TranslateParams {
    text: string;
    from?: string;
    to?: string;
  }
  export interface TranslateResponse {
    originalText: string;
    translatedText: string;
    from: string;
    to: string;
  }
  export function buildTranslationCacheKey(text: string, from?: string, to?: string): string;
  export async function translateText(text: string, from?: string, to?: string): Promise<string>;
  export function clearTranslationCache(): void;
  export const translationService: { ... };
  ```

- [ ] **Step 1: Write the failing unit tests for `translation.service.ts`**

Tạo `tests/translation-service.test.ts` kiểm thử các hành vi:
1. Trả về `""` ngay lập tức khi chuỗi rỗng hoặc chỉ có khoảng trắng.
2. Cắt ngắn chuỗi 2.500 ký tự xuống tối đa 2.000 ký tự.
3. Gọi `POST /tools/translate` khi cache miss và trả về `translatedText`.
4. Trả về kết quả từ Memory Cache (Tier 1) ở lần gọi thứ 2 (0 network call).
5. Phân tách cache theo cặp ngôn ngữ (`en->vi` khác với `vi->en`).
6. Trả về từ LocalStorage (Tier 2) khi Memory Cache bị xóa.
7. Bỏ qua bản ghi LocalStorage nếu đã hết hạn TTL 24 giờ.
8. Graceful fallback trả về `""` hoặc văn bản gốc khi API ném lỗi.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/translation-service.test.ts`  
Expected: FAIL với lỗi "Cannot find module '@/services/translation.service'".

- [ ] **Step 3: Implement `services/translation.service.ts` and export from `services/index.ts`**

Xây dựng:
- `buildTranslationCacheKey(text, from = 'auto', to = 'vi')`: chuẩn hóa `${from.toLowerCase()}_${to.toLowerCase()}_${text.trim().toLowerCase()}`.
- Tier 1: In-Memory `Map<string, { translatedText: string; expiresAt: number }>`.
- Tier 2: `localStorage` với tiền tố `scoreup_trans_v1_`.
- `translateText(text, from = 'auto', to = 'vi')`: tiền kiểm rỗng, cắt slice 2000, kiểm tra cache 2 tầng, gọi `api.post<TranslateResponse>('/tools/translate', { text: cleanText, from, to })`, ghi cache và trả về `translatedText`. Bọc `try ... catch` an toàn.
- Export trong `services/index.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/translation-service.test.ts`  
Expected: PASS toàn bộ 8+ tests.

- [ ] **Step 5: Commit Task 1**

```bash
git add services/translation.service.ts services/index.ts tests/translation-service.test.ts
git commit -m "feat(services): implement translation service with 2-tier cache and directional keys"
```

---

### Task 2: QuickTranslateModal Component with 500ms Debounce & Language Swap

**Files:**
- Create: `components/QuickTranslateModal.tsx`

**Interfaces:**
- Consumes: `translateText` từ `@/services/translation.service`, `playAudio` hoặc `window.speechSynthesis`
- Produces:
  ```ts
  export interface QuickTranslateModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialText?: string;
    initialFrom?: "en" | "vi" | "auto";
    initialTo?: "vi" | "en";
  }
  export function QuickTranslateModal(props: QuickTranslateModalProps): React.JSX.Element | null;
  ```

- [ ] **Step 1: Implement `components/QuickTranslateModal.tsx`**

Tính năng:
- Header: Hiển thị cặp ngôn ngữ dịch (ví dụ: `[Tiếng Anh] ⇄ [Tiếng Việt]`) kèm nút Swap đảo chiều nhanh `from` và `to`.
- Body trên: Textarea nhập văn bản nguồn (tối đa 2.000 ký tự) kèm bộ đếm `length / 2000`, nút xóa nhanh (Clear).
- Debounce 500ms: Sử dụng `useEffect` có timer 500ms theo dõi giá trị input, tự động gọi `translateText` khi người dùng dừng gõ.
- Body dưới: Khung hiển thị kết quả dịch với trạng thái Loading spinner (`Loader2`), nút **Sao chép** (Copy to clipboard với thông báo copy thành công), nút **Phát âm** (Speak câu dịch).
- Footer / Actions: Đóng modal khi nhấn Escape, click backdrop hoặc nút Đóng.

- [ ] **Step 2: Verify typecheck & bundle build**

Run: `npx tsc --noEmit`  
Expected: 0 type errors.

- [ ] **Step 3: Commit Task 2**

```bash
git add components/QuickTranslateModal.tsx
git commit -m "feat(components): add QuickTranslateModal with 500ms debounce and language swap"
```

---

### Task 3: Migrate Translation Call Sites to `translationService`

**Files:**
- Modify: `features/reading/components/ContextualLookupPopover.tsx`
- Modify: `features/exam/hooks/useExamSession.tsx`
- Modify: `features/test-detail/hooks/useUnifiedTestDetail.ts`

**Interfaces:**
- Consumes: `translateText` từ `@/services/translation.service`
- Replaces: Các câu lệnh `fetch('/api/translate?text=...')` nội bộ.

- [ ] **Step 1: Update `features/reading/components/ContextualLookupPopover.tsx`**
  - Import `translateText` từ `@/services/translation.service`.
  - Thay thế khối dịch cụm từ (dòng ~232) bằng `translateText(targetWord, 'en', 'vi')`.
  - Thay thế khối dịch toàn câu (dòng ~320) bằng `translateText(rawSentence, 'en', 'vi')`.

- [ ] **Step 2: Update `features/exam/hooks/useExamSession.tsx`**
  - Import `translateText` từ `@/services/translation.service`.
  - Trong `handleSubmitAnswer` (dòng ~794), thay thế `fetch('/api/translate?text=...')` bằng `translateText(completedQuestion, 'en', 'vi')`.

- [ ] **Step 3: Update `features/test-detail/hooks/useUnifiedTestDetail.ts`**
  - Import `translateText` từ `@/services/translation.service`.
  - Trong `handleSaveVocab` (dòng ~522), thay thế `fetch('/api/translate?text=...')` bằng `translateText(formData.example.trim(), 'en', 'vi')`.

- [ ] **Step 4: Run unit tests & type check**

Run: `npm test && npx tsc --noEmit`  
Expected: PASS tất cả unit tests (85+ tests), không có lỗi typecheck.

- [ ] **Step 5: Commit Task 3**

```bash
git add features/reading/components/ContextualLookupPopover.tsx features/exam/hooks/useExamSession.tsx features/test-detail/hooks/useUnifiedTestDetail.ts
git commit -m "refactor(tools): migrate all translation call sites to translationService"
```

---

### Task 4: Full Verification, Clean Build, PR Audit & Final Review

**Files:**
- Test: All tests in `tests/**/*.test.ts`
- Documentation / Specs: verify git status and clean branch

- [ ] **Step 1: Run comprehensive tests and check Next.js build**
  - Run: `npm test`
  - Run: `npm run build`
  - Verify: Toàn bộ route tĩnh và động biên dịch thành công.

- [ ] **Step 2: Audit PR limits & zero Firebase queries**
  - Run: `git diff --stat main..HEAD`
  - Check: Số file ≤ 15 files, product code diff ≤ 400 dòng.
  - Check: Không có import Firestore/Firebase nào trong `services/translation.service.ts` hay `components/QuickTranslateModal.tsx`.

- [ ] **Step 3: Whole-branch code review via subagent**
  - Invoke `research` subagent to review the entire branch `feat/FE-23-tools-bilingual-translation` against `main`.
  - Ensure all acceptance criteria are met and verify code quality.

- [ ] **Step 4: Push branch and create Pull Request**
  - Run: `git push -u origin feat/FE-23-tools-bilingual-translation`
  - Create PR with title: `[FE] FE-23 - Dịch thuật Song ngữ Anh - Việt Hai chiều` và gán label `enhancement`.
