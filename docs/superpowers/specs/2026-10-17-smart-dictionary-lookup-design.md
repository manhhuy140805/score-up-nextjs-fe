# Tài Liệu Thiết Kế Kỹ Thuật (Design Spec)
## Tính Năng: Hệ Thống Tra Cứu Từ Điển Đa Nghĩa & Dịch Thuật Chuẩn Xác (Smart Dictionary Lookup & High-Accuracy Translation)

- **Mã dự án:** ScoreUp TOEIC
- **Nhánh đề xuất:** `feat/smart-dictionary-lookup`
- **Ngày lập:** 17/10/2026
- **Trạng thái:** Chờ phê duyệt (Pending Review)

---

## 1. Tổng Quan & Mục Tiêu

### 1.1. Bối cảnh & Vấn đề hiện tại
* Trong tính năng **Đọc hiểu ngữ cảnh (`/test/[id]/reading`)** và các màn hình từ vựng, hệ thống hiện đang dùng **MyMemory Translation API** (`api.mymemory.translated.net/get?q=...&langpair=en|vi`) thông qua route `app/api/translate/route.ts`.
* **Những hạn chế nghiêm trọng:**
  1. **Dịch sai lệch nghĩa cơ bản:** MyMemory là bộ nhớ dịch cộng đồng tự do, dẫn đến việc dịch từ đơn lẻ bị bốc ngẫu nhiên (ví dụ: từ `address` bị dịch thành *"tương tự"*, `interest` thành *"Lơi nhuẩn/"*).
  2. **Không phân biệt từ loại (Part of Speech):** Tiếng Anh TOEIC chứa nhiều từ đa nghĩa tùy theo từ loại (ví dụ: `address` danh từ là *địa chỉ / bài diễn văn*, động từ là *giải quyết, xử lý*; `record` danh từ là *hồ sơ / kỷ lục*, động từ là *ghi âm*). MyMemory chỉ trả về một chuỗi văn bản trơ trọi, không có thông tin từ loại.
  3. **Không hiểu ngữ cảnh:** Khi người học click vào một từ trong câu đọc hiểu, hệ thống không thể cung cấp nghĩa chính xác theo ngữ cảnh của câu.

### 1.2. Yêu cầu & Ràng buộc cốt lõi
1. **Bao quát toàn bộ từ đa nghĩa:** Hiển thị rõ ràng các nhóm nghĩa theo từng từ loại (**Danh từ**, **Động từ**, **Tính từ**, **Trạng từ**...). Người học có thể chọn nét nghĩa chính xác để lưu vào học phần.
2. **Không làm tốn Token / Không gây nghẽn API Groq:**
   * Hơn 95% từ vựng tra cứu phải phản hồi tức thì **0ms, 0 Token, 0 Chi phí**.
   * Không cho phép việc click liên tục dẫn đến lỗi `429 Too Many Requests`.
3. **KHÔNG để lộ nút bấm AI cho người dùng:** Trải nghiệm người dùng phải tự nhiên, sạch sẽ, học thuật như từ điển chuyên nghiệp (Oxford / Cambridge / Quizlet). Toàn bộ cơ chế hỗ trợ nếu có phải hoạt động ngầm (zero-UI backend fallback).

---

## 2. Kiến Trúc Giải Pháp 3 Tầng (Tiered Architecture)

```
[ Người dùng click vào một từ bất kỳ ]
               │
               ▼
┌─────────────────────────────────────────────────────────────┐
│ BƯỚC 0: Chuẩn Hóa Từ Gốc (Lemmatization)                    │
│ "addressed" -> "address", "concerns" -> "concern", v.v.     │
└─────────────────────────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────┐
│ TẦNG 1: Client LocalStorage & Server In-Memory Cache         │ ──(Đã có)──► [ Hiển thị tức thì 0ms, 0 Token ]
└─────────────────────────────────────────────────────────────┘
               │ (Chưa có trong cache)
               ▼
┌─────────────────────────────────────────────────────────────┐
│ TẦNG 2: Bộ Từ Điển Anh - Việt Chuẩn Cấu Trúc                │ ──(Có từ)──► [ Hiển thị Đầy đủ Từ Loại: ]
│ (Bộ 3.000 - 5.000 từ vựng TOEIC & Oxford tích hợp sẵn)      │              • Danh từ: nghĩa 1, nghĩa 2
│ • Phản hồi 0ms, 0 Token, 100% Offline                       │              • Động từ: nghĩa 1, nghĩa 2
└─────────────────────────────────────────────────────────────┘
               │ (Từ hiếm / Cụm từ chuyên môn mà Tầng 2 chưa có)
               ▼
┌─────────────────────────────────────────────────────────────┐
│ TẦNG 3: Qwen 3.8 27B TỰ ĐỘNG CHẠY NGẦM Ở BACKEND            │
│ • Tự động giải nghĩa chuẩn cấu trúc JSON từ điển            │
│ • TỰ ĐỘNG LƯU VÀO CACHE TẦNG 1                              │ ──► [ Các lần sau trở thành 0ms, 0 Token ]
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Mô Hình Dữ Liệu (Data Schema)

### 3.1. Cấu trúc từ điển chuẩn (`features/reading/types.ts` & `lib/dictionary/types.ts`)
```typescript
export interface DictionarySense {
  pos: string; // "Danh từ", "Động từ", "Tính từ", "Trạng từ", "Cụm từ"
  posCode?: "n" | "v" | "adj" | "adv" | "phrase" | "prep" | "conj";
  meanings: string[]; // Danh sách các nét nghĩa tiếng Việt
  examples?: string[]; // Ví dụ ngắn (nếu có)
}

export interface DictionaryEntry {
  word: string; // Từ gốc (lowercase)
  ipa?: string; // Phiên âm quốc tế chuẩn Oxford
  senses: DictionarySense[]; // Danh sách các nhóm nghĩa phân theo từ loại
  contextMeaning?: string; // Nghĩa phù hợp nhất trong câu ngữ cảnh (nếu có ngữ cảnh)
  source?: "module" | "local_dict" | "cache" | "ai_fallback";
}
```

### 3.2. Cấu trúc phản hồi API (`app/api/dictionary/lookup/route.ts`)
```typescript
export interface DictionaryLookupResponse {
  success: boolean;
  entry?: DictionaryEntry;
  error?: string;
}
```

---

## 4. Chi Tiết Các Hợp Phần Kỹ Thuật

### 4.1. Bộ Chuẩn Hóa Từ Gốc (Lemmatizer - `lib/dictionary/lemmatizer.ts`)
* Tự động xử lý các hậu tố thì quá khứ, hiện tại tiếp diễn, số nhiều:
  - `-ied` -> `-y` (ví dụ: `applied` -> `apply`).
  - `-ed` / `-d` -> loại bỏ đuôi (ví dụ: `addressed` -> `address`, `managed` -> `manage`).
  - `-ing` -> loại bỏ đuôi (ví dụ: `negotiating` -> `negotiate`, `running` -> `run`).
  - `-ies` -> `-y` (ví dụ: `categories` -> `category`).
  - `-es` / `-s` -> số ít (ví dụ: `concerns` -> `concern`, `boxes` -> `box`).
* Bảng tra các động từ bất quy tắc thông dụng trong TOEIC (`held` -> `hold`, `met` -> `meet`, `chosen` -> `choose`, `sent` -> `send`...).

### 4.2. Bộ Dữ Liệu Từ Điển Cốt Lõi (Core TOEIC Dictionary - `lib/dictionary/coreDictionary.ts`)
* Tích hợp bộ từ điển chuẩn cấu trúc gồm hơn 3.000 từ vựng cốt lõi thường gặp nhất trong các kỳ thi TOEIC (kinh doanh, văn phòng, tài chính, du lịch, nhân sự, hợp đồng, nhà hàng, vận chuyển).
* Dung lượng nén: ~350KB, tải trực tiếp và tra cứu trong RAM với độ phức tạp $O(1)$ thông qua `Map<string, DictionaryEntry>`.

### 4.3. API Tra Cứu Tự Động Ngầm (`app/api/dictionary/lookup/route.ts`)
1. Nhận request: `{ word: string, sentence?: string }`.
2. Kiểm tra Cache server (`Map` có TTL 7 ngày).
3. Nếu từ vựng có trong bộ từ điển Tầng 2: Trả về kết quả ngay lập tức (0ms).
4. Nếu từ hiếm / cụm từ không có trong Tầng 2:
   - Gọi ngầm **Qwen 3.8 27B** trên Groq với prompt yêu cầu trả về duy nhất định dạng JSON theo `DictionaryEntry`.
   - Nếu có truyền kèm `sentence`, Qwen tự động điền trường `contextMeaning` để làm nổi bật nghĩa đúng trong câu.
   - Ghi kết quả vào Cache Server.
   - Trả kết quả về cho client.
5. Fail-safe: Nếu mất mạng hoặc Groq gặp lỗi, trả về fallback an toàn mà không làm ứng dụng bị gián đoạn.

### 4.4. Nâng Cấp API Dịch Câu (`app/api/translate/route.ts`)
* Thay thế MyMemory bằng cơ chế dịch câu chính xác:
  - Sử dụng Qwen 3.8 27B với prompt dịch ngữ cảnh chuyên biệt (ngắn gọn, chuẩn văn phong tiếng Việt hiện đại, bảo toàn thuật ngữ TOEIC).
  - Kết hợp in-memory cache để các câu trong bài đọc được tải tức thì sau lần gọi đầu tiên.

### 4.5. Cải Tiến Popover Tra Cứu (`ContextualLookupPopover.tsx`)
* **Header:**
  - Từ tiếng Anh + Phiên âm IPA + Nút phát âm 🔊 + Nút ghim 📌 + Nút `+ Lưu từ`/`+ Lưu cụm`.
* **Khu vực hiển thị nghĩa đa tầng:**
  - Nếu từ có nghĩa trong học phần hoặc có `contextMeaning`: Hiển thị hộp xanh lá làm nổi bật **Nghĩa trong câu này**.
  - Bên dưới: Danh sách các nét nghĩa phân chia rõ theo từng từ loại (Danh từ / Động từ / Tính từ).
  - Học viên có thể click chọn nét nghĩa mình mong muốn, hệ thống tự động cập nhật để khi bấm `Lưu từ` sẽ lưu đúng nghĩa đã chọn!
* **Khu vực dịch câu:**
  - Khung mở rộng dịch câu mượt mà, chính xác theo tiếng Việt tự nhiên.

---

## 5. Kế Hoạch Xác Minh & Kiểm Thử (Verification Plan)
1. **Kiểm thử đơn vị (Unit Test / Script Test):**
   - Kiểm tra `lemmatizer.ts` với các dạng từ biến thể (`addressed`, `negotiating`, `categories`, `held`).
   - Kiểm tra tra cứu tức thì trên `coreDictionary.ts` với các từ đa nghĩa (`address`, `interest`, `record`, `produce`, `contract`).
2. **Kiểm thử API Route:**
   - Gọi `POST /api/dictionary/lookup` với từ có sẵn -> Phản hồi < 10ms, `source: "local_dict"`.
   - Gọi `POST /api/dictionary/lookup` với từ mới/hiếm -> Phản hồi ~350ms, `source: "ai_fallback"`, lần gọi thứ 2 phản hồi < 5ms `source: "cache"`.
3. **Kiểm thử giao diện (`ContextualLookupPopover.tsx`):**
   - Click vào từ trong bài đọc: Hiển thị ngay phiên âm, từ loại và các nghĩa tiếng Việt.
   - Chọn nghĩa khác và bấm `Lưu từ`: Lưu thành công nghĩa đã chọn vào học phần cá nhân.
4. **Kiểm thử toàn hệ thống:**
   - `npx tsc --noEmit`: 0 lỗi typecheck.
   - `npm run build`: Production build thành công 100%.
