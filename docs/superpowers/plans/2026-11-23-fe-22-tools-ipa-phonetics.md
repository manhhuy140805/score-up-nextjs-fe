# FE-22: Tools — Phiên âm IPA Đơn lẻ & Đồng bộ Hàng loạt (Batch) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tích hợp Backend API `GET /api/v1/tools/ipa` và `POST /api/v1/tools/ipa/batch` với bộ đệm client 2 tầng và cơ chế chia chunk 100 từ cho `IpaBadge` và tính năng nạp từ vựng hàng loạt.

**Architecture:** Xây dựng `services/ipa.service.ts` kết nối với API backend qua `lib/api-client.ts`, quản lý cache In-Memory và LocalStorage TTL 7 ngày, lọc cache và chia chunk 100 từ/lần gọi batch. Nối cầu (bridge) `lib/ipa.ts` để `IpaBadge.tsx` tiếp tục hoạt động không đổi, và tích hợp nạp IPA tự động vào `useModuleDetail.tsx`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Axios, Node.js Test Runner (`node:test`).

**Spec:** `docs/superpowers/specs/2026-11-23-fe-22-tools-ipa-phonetics-design.md`

## Global Constraints

- Backend API endpoints: `GET /api/v1/tools/ipa?word=<word>` và `POST /api/v1/tools/ipa/batch`.
- Kích thước batch tối đa: 100 từ/request (`words.length <= 100`).
- Giới hạn kích thước PR: ≤ 15 files và ≤ 400 lines diff.
- Tuyệt đối không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.
- LocalStorage Cache Prefix: `scoreup_ipa_v2_` với TTL 7 ngày (604.800.000 ms).

## Review Focus

1. **Chuẩn hóa từ khóa (`cleanWordForLookup`):** Loại bỏ khoảng trắng thừa, tiền tố trắc nghiệm (A., B.), ghi chú tiếng Việt, ký tự đặc biệt trước khi gọi API hoặc tra cache.
2. **Batch chunking 100 từ:** Danh sách từ đầu vào > 100 từ (ví dụ 150 từ) phải được chia thành các chunk ≤ 100 từ và gộp kết quả trả về đầy đủ, không gây lỗi 400 `ArrayMaxSize(100)` từ backend.
3. **Lọc cache trước khi gọi batch:** Chỉ gửi danh sách những từ thực sự chưa có trong cache lên backend; nếu tất cả từ đã có trong cache thì không phát sinh request mạng nào (0ms).
4. **Xử lý từ không có IPA (null):** Lưu cache âm tính (negative caching hoặc `null`) để không bị lặp lại request đối với các từ hiếm/không tìm thấy, không làm crash UI.
5. **Khả năng tương thích ngược của `IpaBadge`:** Các màn hình hiện tại đang dùng `<IpaBadge word={...} />` tiếp tục hiển thị chính xác phiên âm chuẩn.

---

### Task 1: Xây dựng `services/ipa.service.ts` với 2-Tier Cache, Single Lookup & Batch Chunking

**Files:**
- Create: `services/ipa.service.ts`
- Modify: `services/index.ts`
- Create: `tests/ipa-service.test.ts`

**Interfaces:**
- Consumes: `api` từ `@/lib/api-client`.
- Produces:
  - `IpaLookupResult`: `{ word: string; ipa: string | null }`
  - `IpaBatchResult`: `Record<string, string | null>`
  - `getIpaForWord(word: string): Promise<string | null>`
  - `getIpaBatch(words: string[]): Promise<Record<string, string | null>>`
  - `clearIpaCache(): void`
  - `getIpaMemoryCacheSize(): number`
  - `ipaService`: object tập hợp các phương thức trên.

- [ ] **Step 1: Viết test thất bại trong `tests/ipa-service.test.ts`**

Bao phủ các ca kiểm thử:
- Tra cứu 1 từ (`getIpaForWord`): Miss cache -> gọi `GET /api/v1/tools/ipa?word=...` -> lưu vào cache memory + localStorage.
- Tra cứu lần 2: Trả về từ cache memory (0 network calls).
- Hết hạn TTL (7 ngày): Tự động xóa cache hết hạn và gọi lại API.
- Tra cứu batch (`getIpaBatch`):
  - Lọc bỏ trùng lặp và từ rỗng.
  - Lấy các từ đã có trong cache, chỉ gửi từ còn thiếu.
  - Tự động chia danh sách > 100 từ thành nhiều chunk ≤ 100 từ và gộp kết quả.
  - Lưu kết quả vào cache.
  - Trả về map rỗng hoặc kết quả an toàn khi backend lỗi.

- [ ] **Step 2: Chạy test để xác nhận test thất bại (RED)**

Chạy: `npx tsx --test tests/ipa-service.test.ts`
Kỳ vọng: FAIL vì file service chưa được cài đặt.

- [ ] **Step 3: Cài đặt `services/ipa.service.ts` & export tại `services/index.ts`**

Cài đặt đầy đủ:
- Bộ đệm In-Memory Map và LocalStorage (`scoreup_ipa_v2_`) kèm TTL 7 ngày.
- `getIpaForWord(word: string): Promise<string | null>`
- `getIpaBatch(words: string[]): Promise<Record<string, string | null>>` với `CHUNK_SIZE = 100`.
- `clearIpaCache()` và `getIpaMemoryCacheSize()`.
- Export trong `services/index.ts`.

- [ ] **Step 4: Chạy lại test để xác nhận test PASS (GREEN)**

Chạy: `npx tsx --test tests/ipa-service.test.ts`
Kỳ vọng: PASS 100%.

- [ ] **Step 5: Commit**

```bash
git add services/ipa.service.ts services/index.ts tests/ipa-service.test.ts
git commit -m "feat(services): implement ipa service with 2-tier cache and batch chunking"
```

---

### Task 2: Nối Cầu (Bridge) `lib/ipa.ts` Sang `services/ipa.service.ts`

**Files:**
- Modify: `lib/ipa.ts`

**Interfaces:**
- Consumes: `getIpaForWord` từ `@/services/ipa.service`.
- Replaces: Route nội bộ `fetch('/api/ipa?word=...')`.
- Preserves: `useWordIPA`, `getInstantIPA`, `normalizeIpaSymbols`, `cleanWordForLookup`.

- [ ] **Step 1: Cập nhật hàm `fetchWordIPA` trong `lib/ipa.ts`**

Thay thế lời gọi `fetch('/api/ipa?word=...')` bằng `getIpaForWord(clean)`.

- [ ] **Step 2: Kiểm tra biên dịch TypeScript & toàn bộ test suite**

Chạy: `npx tsc --noEmit && npm test`
Kỳ vọng: PASS không có lỗi typecheck và toàn bộ unit test thành công.

- [ ] **Step 3: Commit**

```bash
git add lib/ipa.ts
git commit -m "feat(lib): bridge fetchWordIPA to backend ipa service"
```

---

### Task 3: Tích Hợp Nạp IPA Tự Động Vào `useModuleDetail.tsx`

**Files:**
- Modify: `features/module-detail/hooks/useModuleDetail.tsx`
- Modify: `features/module-detail/components/BatchVocabModal.tsx` (nếu cần prop hiển thị trạng thái loading)

**Interfaces:**
- Consumes: `getIpaBatch` từ `@/services/ipa.service`, `cleanWordForLookup` từ `@/lib/ipa`.

- [ ] **Step 1: Cập nhật `handleBatchVocabSubmit` trong `useModuleDetail.tsx`**

- Trích xuất danh sách các từ vựng cần nạp chưa có `ipa` (`items.filter(it => !it.ipa).map(it => it.word)`).
- Gọi `getIpaBatch(wordsToFetch)`.
- Ánh xạ gán `it.ipa = ipaMap[cleanWord] || undefined` vào từng item trước khi gọi `addMultipleVocabulariesToModule`.
- Thêm state `isBatchSubmitting: boolean` để phản hồi trực quan trên modal khi đang nạp từ và lấy IPA.

- [ ] **Step 2: Cập nhật nút Submit trong `BatchVocabModal.tsx` để hiển thị trạng thái loading**

Hiển thị text "Đang nạp từ & lấy IPA..." kèm vô hiệu hóa nút bấm (disabled) khi đang submit.

- [ ] **Step 3: Kiểm tra biên dịch TypeScript**

Chạy: `npx tsc --noEmit`
Kỳ vọng: PASS không có lỗi typecheck.

- [ ] **Step 4: Commit**

```bash
git add features/module-detail/hooks/useModuleDetail.tsx features/module-detail/components/BatchVocabModal.tsx
git commit -m "feat(module-detail): auto-fetch batch ipa on vocabulary import"
```

---

### Task 4: Kiểm Tra Toàn Diện & Rà Soát Giới Hạn PR

**Files:**
- Review: Tất cả các file đã chỉnh sửa.

- [ ] **Step 1: Chạy toàn bộ test suite**

Chạy: `npm test`
Kỳ vọng: Tất cả các test đều PASS.

- [ ] **Step 2: Chạy kiểm tra Typecheck & Build**

Chạy: `npx tsc --noEmit && npm run build`
Kỳ vọng: Hoàn thành không có lỗi biên dịch.

- [ ] **Step 3: Kiểm tra số lượng file và lines diff (Giới hạn PR)**

Chạy: `git status -s` và `git diff --stat origin/main`
Kỳ vọng:
- Số files thay đổi ≤ 15 files (thực tế ~5-6 files).
- Diff tổng cộng ≤ 400 lines (trừ thư mục `docs/`).
- 0 import tới `firebase` hoặc Firebase Client SDK trong các file liên quan tới IPA.

- [ ] **Step 4: Commit tổng kết**

```bash
git add .
git commit -m "chore(tools): complete FE-22 ipa lookup and batch integration"
```
