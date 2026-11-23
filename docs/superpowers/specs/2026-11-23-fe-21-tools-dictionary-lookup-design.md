# Thiết Kế Kỹ Thuật (Design Spec) — FE-21: Tra Cứu Từ Điển Thông Minh Popup & Âm Thanh

- **Mã Ticket:** `FE-21`
- **Nhánh:** `feat/FE-21-tools-dictionary-lookup`
- **Phụ trách:** Han
- **Pull Request mục tiêu:** `[FE] FE-21 - Tra cứu Từ điển Thông minh Popup & Âm thanh`
- **Backend API:** `GET /api/v1/tools/dictionary/lookup`
- **Ngày lập:** 23/11/2026
- **Trạng thái:** Chờ phê duyệt (Pending Approval)

---

## 1. Mục Đích & Bối Cảnh (Intent & Why)
Trong quá trình học từ vựng và luyện tập đọc hiểu, học viên cần tra cứu định nghĩa, từ loại, ví dụ và phát âm chuẩn bản xứ một cách nhanh chóng, tức thì.
Trước đây, hệ thống tra từ điển chạy qua route nội bộ Next.js (`POST /api/dictionary/lookup`) với Web SpeechSynthesis và chưa tích hợp phát âm chuẩn từ backend cho các thẻ từ vựng (`VocabCard`).
Tính năng này chuyển toàn bộ luồng tra cứu sang Backend API chuyên dụng (`GET /api/v1/tools/dictionary/lookup`), hỗ trợ phát âm audio US/UK chất lượng cao và bộ đệm (cache) client 2 tầng giúp phản hồi tức thì (0ms).

---

## 2. Mục Tiêu, Phi Mục Tiêu & Chống Mục Tiêu (Goals, Non-Goals, Anti-Goals)

### 2.1. Mục tiêu (Goals)
1. Kết nối thông suốt Backend API `GET /api/v1/tools/dictionary/lookup?word=<word>` qua `lib/api-client.ts`.
2. Hỗ trợ đầy đủ dữ liệu từ điển: phiên âm IPA, từ loại, định nghĩa Anh/Việt, câu ví dụ và audio phát âm US/UK.
3. Cơ chế âm thanh phát âm thông minh: ưu tiên file audio gốc từ backend; tự động fallback êm dịu sang `window.speechSynthesis` nếu file lỗi hoặc không khả dụng.
4. Triển khai bộ đệm 2 tầng (In-memory Map + LocalStorage TTL 24h) để phản hồi 0ms và hạn chế tối đa số request gửi tới backend.
5. Cập nhật trải nghiệm người dùng trên `VocabCard`: nút loa phát ngay audio US; click vào từ vựng sẽ mở `ContextualLookupPopover` để xem chi tiết.
6. Cập nhật `ContextualLookupPopover`: sử dụng API mới qua `dictionary.service.ts` với adapter tương thích 100%, không làm gãy UI hiện có.

### 2.2. Phi mục tiêu (Non-Goals)
- Không can thiệp hoặc thay đổi các API khác như dịch nguyên câu (`/api/v1/tools/translate`) hay batch IPA (`/api/v1/tools/ipa/batch`) trong ticket này (thuộc phạm vi FE-22, FE-23).
- Không sửa đổi database backend hay route Next.js khác không liên quan.

### 2.3. Chống mục tiêu (Anti-Goals)
- Không mở popover khi bấm vào nút loa trên `VocabCard` (tránh che khuất màn hình và gián đoạn nhịp luyện nghe/nhại giọng shadowing của học viên).
- Không để xảy ra crash do audio autoplay policy hoặc URL 404 (phải bọc `try/catch` và `promise.catch` cẩn thận).
- Không gọi trực tiếp Firebase Client SDK cho luồng tra từ điển.

---

## 3. Ràng Buộc Kỹ Thuật (Constraints)
- **Giới hạn PR:** Số file thay đổi ≤ 15 files, tổng diff ≤ 400 lines (mục tiêu thực tế: ~4 files, diff ~200 lines).
- **Decoupling:** Không sử dụng Firebase Client SDK cho bất kỳ thao tác tra từ điển nào.
- **Tương thích ngược:** Giữ nguyên các prop và interface của `ContextualLookupPopover` để các màn hình đọc hiểu (`/reading`) không bị ảnh hưởng.

---

## 4. Các Phương Án Kỹ Thuật Đã Cân Nhắc (Approaches)

### Phương án 1: Dedicated Service + 2-Tier Cache & Audio Utility (ĐÃ CHỌN)
- **Mô tả:** 
  - Tạo `services/dictionary.service.ts` bao bọc `api.get('/tools/dictionary/lookup', { params: { word } })`.
  - Quản lý bộ đệm 2 tầng (In-memory Map + LocalStorage TTL 24h).
  - Tích hợp sẵn Adapter mapper và hàm phát âm `playDictionaryAudio(word, audio)`.
  - `VocabCard` và `ContextualLookupPopover` dùng chung service này.
- **Lý do chọn:** Tối ưu hiệu năng cho danh sách dài (tránh khởi tạo hàng chục hook instance), diff nhỏ gọn (~200 lines), logic tập trung, dễ kiểm thử.

### Phương án 2: Custom React Hook (`useDictionaryLookup`)
- **Mô tả:** Đóng gói state `loading`, `data`, `error` và audio vào một hook tái sử dụng.
- **Lý do từ chối:** Tạo chi phí re-render và tiêu tốn bộ nhớ không cần thiết trên danh sách dài 50–100 `VocabCard`, tăng diff lên ~350 lines.

---

## 5. Thiết Kế Chi Tiết Triển Khai (Detailed Design)

### 5.1. Dữ liệu & Adapter Interface (`lib/dictionary/types.ts`)
Bổ sung các trường từ backend API vào interface hiện có:
```typescript
export interface BackendDictionarySense {
  pos: string;
  posCode: string;
  definitionEn: string;
  definitionVi: string;
  examples: string[];
  synonyms?: string[];
}

export interface BackendDictionaryEntry {
  word: string;
  ipa?: string;
  audio: {
    us?: string;
    uk?: string;
  };
  senses: BackendDictionarySense[];
}
```
Adapter sẽ ánh xạ `definitionVi` (hoặc `definitionEn` làm fallback) vào mảng `senses[].meanings` của `DictionaryEntry` hiện có, đồng thời giữ lại `audio: { us?, uk? }`.

### 5.2. `services/dictionary.service.ts`
- **Hàm tra cứu:** `lookupDictionary(word: string): Promise<DictionaryEntry | null>`
  - Chuẩn hóa từ khóa (`cleanLookupWord`).
  - Kiểm tra Cache Tầng 1: In-memory `Map<string, { entry: DictionaryEntry; expiresAt: number }>`.
  - Kiểm tra Cache Tầng 2: `localStorage.getItem("scoreup_dict_" + cleanWord)`, kiểm tra TTL 24h.
  - Gọi Backend: `api.get<ApiResponseEnvelope<BackendDictionaryEntry>>('/tools/dictionary/lookup', { params: { word: cleanWord } })` (tự động unwrap qua `api-client`).
  - Chuyển đổi qua Adapter, lưu vào cả 2 tầng cache, trả về kết quả.
- **Hàm phát âm:** `playDictionaryAudio(word: string, audioSources?: { us?: string; uk?: string }): Promise<void>`
  - Ưu tiên URL `audioSources?.us` hoặc `audioSources?.uk`.
  - Tạo `new Audio(url).play()` bọc `.catch()` bắt lỗi chặn autoplay hoặc lỗi mạng.
  - Fallback sang `window.speechSynthesis` nếu không có URL hoặc audio load thất bại.

### 5.3. `features/module-detail/components/VocabCard.tsx`
- **Nút loa (`Volume2`):** Gọi `playDictionaryAudio(v.word, v.audioSources || cachedAudio)` với fallback êm dịu, không mở popover.
- **Chữ từ vựng (`v.word`):** Bổ sung tương tác click để mở `ContextualLookupPopover` gắn với vị trí click (hoặc inline popover), hiển thị hiệu ứng hover underline tinh tế.

### 5.4. `features/reading/components/ContextualLookupPopover.tsx`
- Thay thế lời gọi `fetch('/api/dictionary/lookup')` bằng `lookupDictionary(targetWord)` từ `dictionary.service.ts`.
- Trong hàm `handleSpeak`, ưu tiên phát file audio US/UK từ `dictionaryEntry.audio` trước khi dùng `speechSynthesis`.

---

## 6. Những Điểm Còn Lại Dành Cho Builder (What's Left to Builder)
- Tinh chỉnh style CSS (Tailwind classes) cho con trỏ chuột và gạch chân khi hover trên từ tiếng Anh của `VocabCard`.
- Tổ chức các hàm phụ trợ cache/storage sạch sẽ trong `services/dictionary.service.ts`.
- Đảm bảo export đầy đủ qua `services/index.ts`.
- Viết unit tests kiểm tra `dictionary.service.ts` (cache hit, cache expired, fallback audio).

---

## 7. Kế Hoạch Xác Minh (Verification Plan)
1. **Typecheck & Build:** Chạy `npm run build` hoặc `npx tsc --noEmit` không có lỗi.
2. **Unit Test:** Chạy bộ test cho service dictionary (`services/__tests__/dictionary.service.test.ts`).
3. **Manual / Integration Check:**
   - Kiểm tra tra từ thành công qua API `GET /api/v1/tools/dictionary/lookup`.
   - Kiểm tra lần tra thứ 2 lấy từ In-Memory/LocalStorage (0ms).
   - Kiểm tra nút loa phát audio mượt mà và click từ vựng mở popover hiển thị đúng nghĩa.
4. **Git Diff Audit:** Đảm bảo ≤ 15 files và ≤ 400 lines diff.
