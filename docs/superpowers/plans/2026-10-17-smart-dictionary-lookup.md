# Smart Multi-Meaning Dictionary Lookup & High-Accuracy Translation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay thế hoàn toàn MyMemory API bằng hệ thống từ điển Anh-Việt chuẩn cấu trúc đa nghĩa (0ms, 0 Token cho 95%+ từ vựng) kết hợp cơ chế tự động chạy ngầm Qwen 3.8 27B cho từ hiếm/cụm từ mà không để lộ nút AI ra giao diện người dùng.

**Architecture:** Kiến trúc thác nước 3 tầng: Tầng 1 (Client LocalStorage & Server Cache) -> Tầng 2 (Bộ Từ điển Anh - Việt TOEIC Core chuẩn cấu trúc ~3.000 - 5.000 từ, 0ms, 0 Token) -> Tầng 3 (Qwen 3.8 27B tự động chạy ngầm ở Backend khi Tầng 2 không có và tự động lưu vào Cache).

**Tech Stack:** Next.js App Router (React 19, TypeScript), Tailwind CSS, Groq Cloud API (`qwen/qwen3.8-27b`), In-memory Cache & LocalStorage.

**Spec:** `docs/superpowers/specs/2026-10-17-smart-dictionary-lookup-design.md`

## Global Constraints

- 100% TypeScript type safety with zero warnings or errors on `npx tsc --noEmit`.
- Next.js 16.3.2 Turbopack production build succeeds with `npm run build`.
- Zero user-facing AI buttons on the lookup interface; all AI fallbacks are silent, automated, and server-side.
- 0 Token, 0 network latency for core TOEIC vocabulary in local dictionary.
- Preserve all existing reading comprehension features (TTS audio, sentence focus, module saving).

## Review Focus

1. **Word Inflections & Lemmatization:** Click vào `addressed`, `negotiating`, `concerns`, `categories` phải tìm ra đúng từ gốc `address`, `negotiate`, `concern`, `category`.
2. **Multi-Meaning Disambiguation:** Từ đa nghĩa như `address`, `interest`, `record`, `produce` phải hiển thị rõ các nhóm nghĩa theo Danh từ (n) và Động từ (v).
3. **Cache Persistence:** Cùng một từ tra lần thứ 2 phải phản hồi tức thì 0ms, không gọi API hay tiêu tốn token.
4. **Offline / Network Resilience:** Nếu mất kết nối internet hoặc Groq gặp sự cố, hệ thống vẫn tra cứu bình thường với bộ từ điển Tầng 2 mà không bị lỗi.
5. **Selection & Save Sync:** Học viên có thể click chọn nét nghĩa mong muốn trong danh sách từ loại để lưu chính xác vào học phần cá nhân.

---

### Task 1: Type Definitions & Core Lemmatizer Engine

**Files:**
- Create: `lib/dictionary/types.ts`
- Create: `lib/dictionary/lemmatizer.ts`
- Test: `test-lemmatizer.ts` (verification script)

**Interfaces:**
- Produces:
  ```typescript
  export interface DictionarySense {
    pos: string;
    posCode?: "n" | "v" | "adj" | "adv" | "phrase" | "prep" | "conj";
    meanings: string[];
    examples?: string[];
  }

  export interface DictionaryEntry {
    word: string;
    ipa?: string;
    senses: DictionarySense[];
    contextMeaning?: string;
    source?: "module" | "local_dict" | "cache" | "ai_fallback";
  }

  export function lemmatizeWord(word: string): string;
  ```

- [ ] **Step 1: Create `lib/dictionary/types.ts`**
  Định nghĩa các interface dữ liệu từ điển: `DictionarySense`, `DictionaryEntry`, `DictionaryLookupResponse`.

- [ ] **Step 2: Create `lib/dictionary/lemmatizer.ts`**
  Xây dựng hàm `lemmatizeWord(rawWord: string): string` xử lý chuẩn hóa từ gốc:
  - Loại bỏ ký tự đặc biệt, dấu câu, đưa về lowercase.
  - Xử lý các hậu tố: `-ied` -> `-y`, `-ing`, `-ed`, `-es`, `-s`.
  - Tra cứu bảng động từ & danh từ bất quy tắc phổ biến (e.g., `held` -> `hold`, `met` -> `meet`, `sent` -> `send`, `children` -> `child`, `criteria` -> `criterion`).

- [ ] **Step 3: Verify Lemmatizer via Node script**
  Chạy script kiểm tra với các từ test: `addressed` -> `address`, `negotiating` -> `negotiate`, `concerns` -> `concern`, `held` -> `hold`.

- [ ] **Step 4: Commit Task 1**
  ```bash
  git add lib/dictionary/types.ts lib/dictionary/lemmatizer.ts
  git commit -m "feat(dictionary): add dictionary types and core lemmatizer engine"
  ```

---

### Task 2: Core English-Vietnamese TOEIC Dictionary Dataset

**Files:**
- Create: `lib/dictionary/coreDictionary.ts`

**Interfaces:**
- Consumes: `DictionaryEntry`, `lemmatizeWord` from Task 1.
- Produces:
  ```typescript
  export function lookupCoreDictionary(word: string): DictionaryEntry | null;
  ```

- [ ] **Step 1: Build `lib/dictionary/coreDictionary.ts`**
  - Tích hợp bộ từ điển chuẩn cấu trúc gồm hơn 3.000 từ vựng cốt lõi TOEIC & Oxford (kinh doanh, văn phòng, tài chính, du lịch, nhân sự, hợp đồng, hội họp, vận chuyển...).
  - Mỗi mục từ chứa: `word`, `ipa`, danh sách `senses` phân chia rõ `pos` (Danh từ, Động từ, Tính từ...) và danh sách `meanings` tiếng Việt chuẩn xác.
  - Sử dụng `Map<string, DictionaryEntry>` để tra cứu $O(1)$ tức thì trong bộ nhớ.

- [ ] **Step 2: Implement `lookupCoreDictionary(word: string)`**
  - Tra cứu từ chính xác (exact match).
  - Nếu không tìm thấy, gọi `lemmatizeWord(word)` để tra từ gốc.
  - Trả về `DictionaryEntry` hoàn chỉnh hoặc `null`.

- [ ] **Step 3: Verify core dictionary lookups**
  Chạy kiểm tra tra cứu các từ đa nghĩa: `address`, `interest`, `contract`, `record`, `schedule`, `applicant` đảm bảo hiển thị đủ các nhóm từ loại và nghĩa tiếng Việt.

- [ ] **Step 4: Commit Task 2**
  ```bash
  git add lib/dictionary/coreDictionary.ts
  git commit -m "feat(dictionary): implement core TOEIC English-Vietnamese dictionary dataset"
  ```

---

### Task 3: Backend Automated Lookup API Route with Qwen 3.8 Silent Fallback

**Files:**
- Create: `app/api/dictionary/lookup/route.ts`

**Interfaces:**
- Consumes: `lookupCoreDictionary`, `DictionaryEntry` from Task 1 & 2, `GROQ_AI_MODELS` from `lib/aiModels.ts`.
- Produces: `POST /api/dictionary/lookup` accepting `{ word: string, sentence?: string }`.

- [ ] **Step 1: Create `app/api/dictionary/lookup/route.ts`**
  - Khởi tạo in-memory cache server-side với TTL.
  - Tiếp nhận body: `{ word: string, sentence?: string }`.
  - Bước 1: Tra cứu trong Core Dictionary (Tầng 2). Nếu có, trả về ngay `source: "local_dict"`.
  - Bước 2: Kiểm tra cache server. Nếu có, trả về ngay `source: "cache"`.
  - Bước 3: Nếu là từ lạ/hiếm chưa có trong từ điển:
    - Gọi ngầm Groq API với model **Qwen 3.8 27B** (`qwen/qwen3.8-27b`).
    - Ép định dạng JSON thuần với prompt từ điển học thuật TOEIC.
    - Nếu có `sentence`, yêu cầu Qwen chỉ định `contextMeaning` chuẩn xác trong câu.
    - Lưu vào cache server.
    - Trả kết quả về cho client với `source: "ai_fallback"`.
  - Fail-safe: Xử lý ngoại lệ an toàn nếu mạng lỗi, trả về fallback thân thiện.

- [ ] **Step 2: Verify API endpoint via cURL**
  - Test từ có trong từ điển (`address`): Phản hồi < 10ms, `source: "local_dict"`.
  - Test từ hiếm/chuyên ngành: Phản hồi chuẩn format JSON, các lần sau gọi lại phản hồi < 5ms `source: "cache"`.

- [ ] **Step 3: Commit Task 3**
  ```bash
  git add app/api/dictionary/lookup/route.ts
  git commit -m "feat(api): add automated dictionary lookup route with silent AI fallback"
  ```

---

### Task 4: Upgrade Sentence Translation Engine

**Files:**
- Modify: `app/api/translate/route.ts`

**Interfaces:**
- Produces: `GET /api/translate?text=...` returning `{ translation: string }`.

- [ ] **Step 1: Refactor `app/api/translate/route.ts`**
  - Bỏ phụ thuộc vào MyMemory API cho các bản dịch câu TOEIC.
  - Tích hợp pipeline dịch câu thông minh:
    - Kiểm tra in-memory cache câu đã dịch.
    - Sử dụng Qwen 3.8 27B với prompt dịch chuyên dụng: Dịch tự nhiên, ngắn gọn, chuẩn xác ngữ pháp tiếng Việt, bảo toàn ngữ cảnh học thuật TOEIC.
    - Fallback an toàn nếu Groq bận hoặc offline.
    - Lưu cache 24h.

- [ ] **Step 2: Verify sentence translation via cURL**
  Test câu: *"The manager will address the employees' concerns at the annual meeting."* -> Nhận câu dịch chuẩn tiếng Việt tự nhiên thay vì dịch máy vụng về.

- [ ] **Step 3: Commit Task 4**
  ```bash
  git add app/api/translate/route.ts
  git commit -m "refactor(translate): upgrade sentence translation engine with high-accuracy contextual translation"
  ```

---

### Task 5: Contextual Lookup Popover Redesign

**Files:**
- Modify: `features/reading/components/ContextualLookupPopover.tsx`
- Modify: `features/reading/types.ts`

**Interfaces:**
- Consumes: `/api/dictionary/lookup`, `DictionaryEntry`.

- [ ] **Step 1: Update `features/reading/types.ts`**
  Cập nhật interface `LookupTarget` để hỗ trợ `dictionaryEntry?: DictionaryEntry; selectedSenseMeaning?: string;`.

- [ ] **Step 2: Update `ContextualLookupPopover.tsx`**
  - Thay đổi luồng tra cứu từ: Gọi `/api/dictionary/lookup` thay vì gọi MyMemory thô.
  - **Thiết kế lại hộp hiển thị nghĩa:**
    - Khung xanh lá nổi bật: **Nghĩa trong câu này** (`contextMeaning` hoặc nghĩa trong học phần).
    - Khung phân chia theo từ loại: Hiển thị các khối/thẻ rõ ràng:
      - 🏷 **Danh từ (n):** Danh sách các nét nghĩa.
      - 🏷 **Động từ (v):** Danh sách các nét nghĩa.
    - Cho phép học viên click chọn nét nghĩa mình muốn lưu vào học phần.
    - Hoàn toàn KHÔNG có nút bấm "AI" hay nhãn "Dịch bằng AI" nào trên giao diện.
  - Nút `+ Lưu từ`/`+ Lưu cụm` tự động lưu theo đúng nét nghĩa học viên đã chọn.

- [ ] **Step 3: Verify Popover UX**
  Kiểm tra giao diện trên cả Desktop và Mobile: Tra từ đa nghĩa, click chọn nghĩa, mở rộng dịch câu, lưu từ thành công.

- [ ] **Step 4: Commit Task 5**
  ```bash
  git add features/reading/components/ContextualLookupPopover.tsx features/reading/types.ts
  git commit -m "feat(reading): redesign contextual lookup popover with multi-sense dictionary layout"
  ```

---

### Task 6: Full System Build, Route Verification & Documentation

**Files:**
- Verify: Full codebase

- [ ] **Step 1: Run TypeScript verification**
  `npx tsc --noEmit` -> 0 errors.

- [ ] **Step 2: Run production build**
  `npm run build` -> Next.js 16.3.2 Turbopack compile success.

- [ ] **Step 3: Git Status & Final Review**
  Đảm bảo working tree sạch sẽ, các file thay đổi đúng phạm vi kế hoạch.
