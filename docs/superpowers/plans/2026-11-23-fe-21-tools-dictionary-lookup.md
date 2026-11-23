# FE-21: Tools — Tra cứu Từ điển Thông minh Popup & Âm thanh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tích hợp Backend API `GET /api/v1/tools/dictionary/lookup` với bộ đệm client 2 tầng và phát âm thanh US/UK cho popover tra cứu và card từ vựng.

**Architecture:** Tạo `services/dictionary.service.ts` để gọi API backend thông qua `lib/api-client.ts`, kết hợp bộ đệm In-Memory và LocalStorage TTL 24h, cùng hàm tiện ích `playDictionaryAudio` ưu tiên URL audio US/UK với graceful fallback sang `speechSynthesis`. Cập nhật `ContextualLookupPopover` và `VocabCard` để sử dụng dịch vụ chung này.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Axios, Lucide React, Node.js Test Runner (`node:test`).

**Spec:** `docs/superpowers/specs/2026-11-23-fe-21-tools-dictionary-lookup-design.md`

## Global Constraints

- Backend API endpoint: `GET /api/v1/tools/dictionary/lookup?word=<word>`.
- Giới hạn kích thước PR: ≤ 15 files và ≤ 400 lines diff.
- Tuyệt đối không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.
- TTL bộ đệm LocalStorage: 24 giờ (86.400.000 ms).
- Graceful Audio Fallback: Bắt lỗi phát audio `HTMLAudioElement` và tự động chuyển sang `window.speechSynthesis`.

## Review Focus

1. **Từ có khoảng trắng hoặc ký tự đặc biệt ở đầu/cuối (ví dụ `" negotiate. "`, `"(verb)"`):** Phải được chuẩn hóa (clean, trim, lowercase) trước khi tra cứu hoặc kiểm tra cache.
2. **Audio URL bị 404 hoặc bị trình duyệt chặn autoplay:** Không được throw unhandled rejection hay gây crash UI; phải kích hoạt fallback `speechSynthesis`.
3. **Mục cache trong LocalStorage bị hết hạn (sau 24h) hoặc JSON hỏng:** Tự động loại bỏ cache hết hạn/lỗi và gọi lại API backend.
4. **Backend trả về từ không tìm thấy (404 / `success: false`):** Trả về fallback an toàn hoặc `null` thay vì làm vỡ component.
5. **Đồng bộ ngữ nghĩa giữa `definitionVi`/`definitionEn` và `senses[].meanings`:** `ContextualLookupPopover` vẫn hiển thị trơn tru đầy đủ các nghĩa tiếng Việt mà không gặp lỗi `undefined`.

---

### Task 1: Mở rộng Interfaces Từ điển & Backend DTOs

**Files:**
- Modify: `lib/dictionary/types.ts`

**Interfaces:**
- Consumes: Cấu trúc hiện có `DictionarySense`, `DictionaryEntry`.
- Produces:
  - `BackendDictionarySense`: `{ pos: string; posCode: string; definitionEn: string; definitionVi: string; examples: string[]; synonyms?: string[] }`
  - `BackendDictionaryEntry`: `{ word: string; ipa?: string; audio: { us?: string; uk?: string }; senses: BackendDictionarySense[] }`
  - `DictionaryEntry`: Mở rộng thêm `audio?: { us?: string; uk?: string }` và `synonyms?: string[]` (optional).

- [ ] **Step 1: Cập nhật `lib/dictionary/types.ts` với các interface backend và mở rộng `DictionaryEntry`**

Thêm `BackendDictionarySense`, `BackendDictionaryEntry`, và trường `audio?: { us?: string; uk?: string }` vào `DictionaryEntry`.

- [ ] **Step 2: Typecheck để xác nhận không có lỗi biên dịch**

Chạy: `npx tsc --noEmit`
Kỳ vọng: PASS không có lỗi typecheck.

- [ ] **Step 3: Commit**

```bash
git add lib/dictionary/types.ts
git commit -m "feat(types): add backend dictionary dtos and audio entry interface"
```

---

### Task 2: Xây dựng `dictionary.service.ts` với 2-Tier Cache, Adapter & Audio Utility

**Files:**
- Create: `services/dictionary.service.ts`
- Modify: `services/index.ts`
- Create: `tests/dictionary-service.test.ts`

**Interfaces:**
- Consumes: `api` từ `@/lib/api-client`, `DictionaryEntry`, `BackendDictionaryEntry` từ `@/lib/dictionary/types`.
- Produces:
  - `lookupDictionary(word: string): Promise<DictionaryEntry | null>`
  - `playDictionaryAudio(word: string, audioSources?: { us?: string; uk?: string }): Promise<void>`
  - `clearDictionaryCache(): void`
  - `getDictionaryMemoryCacheSize(): number`
  - `cleanLookupWord(word: string): string`

- [ ] **Step 1: Viết test thất bại trong `tests/dictionary-service.test.ts`**

Bao phủ các ca kiểm thử:
- Chuẩn hóa từ khóa (`cleanLookupWord`).
- Gọi API backend qua `api.get('/tools/dictionary/lookup')` khi cache rỗng và map đúng `definitionVi` sang `senses[].meanings`.
- Lấy kết quả từ Cache Tầng 1 (In-Memory) khi gọi lại cùng từ trong phiên (0ms, không gọi lại `api.get`).
- Lưu và đọc từ Cache Tầng 2 (LocalStorage), xử lý đúng khi cache quá hạn 24h.
- Xử lý `playDictionaryAudio` với URL audio và fallback sang `speechSynthesis` khi không có URL.

- [ ] **Step 2: Chạy test để xác nhận test thất bại**

Chạy: `node --test tests/dictionary-service.test.ts` hoặc `npx tsx --test tests/dictionary-service.test.ts`
Kỳ vọng: FAIL vì service chưa được cài đặt.

- [ ] **Step 3: Cài đặt `services/dictionary.service.ts` & export tại `services/index.ts`**

Cài đặt đầy đủ:
- `cleanLookupWord(word: string): string`
- In-memory `Map<string, { entry: DictionaryEntry; expiresAt: number }>`
- LocalStorage caching với prefix `scoreup_dict_v1_` và `CACHE_TTL_MS = 24 * 60 * 60 * 1000`
- Hàm `adaptBackendEntry(backendData: BackendDictionaryEntry): DictionaryEntry`
- `lookupDictionary(word: string): Promise<DictionaryEntry | null>`
- `playDictionaryAudio(word: string, audioSources?: { us?: string; uk?: string }): Promise<void>`

- [ ] **Step 4: Chạy lại test để xác nhận tất cả test PASS**

Chạy: `node --test tests/dictionary-service.test.ts` hoặc `npx tsx --test tests/dictionary-service.test.ts`
Kỳ vọng: PASS 100%.

- [ ] **Step 5: Commit**

```bash
git add services/dictionary.service.ts services/index.ts tests/dictionary-service.test.ts
git commit -m "feat(services): implement dictionary service with 2-tier cache and audio utility"
```

---

### Task 3: Tích hợp `dictionary.service.ts` vào `ContextualLookupPopover`

**Files:**
- Modify: `features/reading/components/ContextualLookupPopover.tsx`

**Interfaces:**
- Consumes: `lookupDictionary`, `playDictionaryAudio` từ `@/services/dictionary.service`.
- Replaces: Route nội bộ `fetch("/api/dictionary/lookup")` và `window.speechSynthesis` độc lập.

- [ ] **Step 1: Cập nhật hàm tra cứu trong `ContextualLookupPopover.tsx`**

Thay thế lời gọi fetch nội bộ tại `useEffect` bằng `lookupDictionary(targetWord)`.
Đồng bộ trường `ipa`, `audio`, `senses` từ kết quả tra cứu vào state `dictionaryEntry`.

- [ ] **Step 2: Cập nhật hàm `handleSpeak` trong `ContextualLookupPopover.tsx`**

Sử dụng `playDictionaryAudio(activeTarget.word, dictionaryEntry?.audio)` để ưu tiên phát audio bản xứ từ backend.

- [ ] **Step 3: Kiểm tra biên dịch TypeScript**

Chạy: `npx tsc --noEmit`
Kỳ vọng: PASS không có lỗi typecheck.

- [ ] **Step 4: Commit**

```bash
git add features/reading/components/ContextualLookupPopover.tsx
git commit -m "feat(reading): integrate backend dictionary lookup and audio in ContextualLookupPopover"
```

---

### Task 4: Tích hợp Audio Nhanh & Popover Tra Từ vào `VocabCard`

**Files:**
- Modify: `features/module-detail/components/VocabCard.tsx`

**Interfaces:**
- Consumes: `playDictionaryAudio`, `lookupDictionary` từ `@/services/dictionary.service`, `ContextualLookupPopover` từ `@/features/reading/components/ContextualLookupPopover`.

- [ ] **Step 1: Cập nhật `VocabCard.tsx` cho nút Loa (`handlePlayAudio`)**

Cập nhật `handlePlayAudio`:
- Đặt state `isSpeaking(true)`
- Gọi `playDictionaryAudio(v.word, v.audioSources || cachedAudio)`
- Kết thúc hiệu ứng sau khi phát âm xong

- [ ] **Step 2: Cập nhật `VocabCard.tsx` cho Chữ từ vựng tiếng Anh**

Thêm sự kiện click trên từ tiếng Anh:
- Mở `ContextualLookupPopover` truyền `selectedTarget` với `word`, `meaning`, `pos`, `ipa`, `boundingBox` từ vị trí element được click.
- Thêm style hover: `cursor-pointer hover:underline hover:text-blue-600` để gợi ý học viên có thể click tra cứu sâu.

- [ ] **Step 3: Kiểm tra biên dịch TypeScript**

Chạy: `npx tsc --noEmit`
Kỳ vọng: PASS không có lỗi typecheck.

- [ ] **Step 4: Commit**

```bash
git add features/module-detail/components/VocabCard.tsx
git commit -m "feat(module-detail): enable native audio and popup dictionary lookup on VocabCard"
```

---

### Task 5: Kiểm Tra Toàn Diện & Rà Soát Giới Hạn PR

**Files:**
- Review: Tất cả các file đã chỉnh sửa.

- [ ] **Step 1: Chạy toàn bộ test suite**

Chạy: `npm test` hoặc `node --test tests/**/*.test.ts`
Kỳ vọng: Tất cả các test đều PASS.

- [ ] **Step 2: Chạy kiểm tra Typecheck / Build**

Chạy: `npx tsc --noEmit` (hoặc `npm run build`)
Kỳ vọng: Hoàn thành không có lỗi biên dịch.

- [ ] **Step 3: Kiểm tra số lượng file và lines diff (Giới hạn PR)**

Chạy: `git status -s` và `git diff --stat origin/main`
Kỳ vọng:
- Số files thay đổi ≤ 15 files (thực tế ~5 files: 1 spec, 1 plan, 1 service, 1 type, 2 components, 1 test).
- Diff tổng cộng ≤ 400 lines (trừ thư mục `docs/`).
- 0 import tới `firebase` hoặc Firebase Client SDK trong các file liên quan tới từ điển.

- [ ] **Step 4: Commit tổng kết**

```bash
git add .
git commit -m "chore(tools): complete FE-21 dictionary lookup integration and verification"
```
