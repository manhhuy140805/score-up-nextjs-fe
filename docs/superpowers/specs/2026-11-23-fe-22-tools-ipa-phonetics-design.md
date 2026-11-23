# Thiết Kế Kỹ Thuật (Design Spec) — FE-22: Phiên Âm IPA Đơn Lẻ & Đồng Bộ Hàng Loạt (Batch)

- **Mã Ticket:** `FE-22`
- **Nhánh:** `feat/FE-22-tools-ipa-phonetics`
- **Phụ trách:** Han
- **Pull Request mục tiêu:** `[FE] FE-22 - Phiên âm IPA Đơn lẻ & Đồng bộ Hàng loạt (Batch)`
- **Backend API:** `GET /api/v1/tools/ipa, POST /api/v1/tools/ipa/batch`
- **Ngày lập:** 23/11/2026
- **Trạng thái:** Chờ phê duyệt (Pending Approval)

---

## 1. Mục Đích & Bối Cảnh (Intent & Why)
Phiên âm quốc tế (IPA) là thành phần then chốt giúp học viên TOEIC nắm được cách phát âm chuẩn của từ vựng.
Trước đây:
- Tính năng tra IPA đơn lẻ trên `IpaBadge` gọi route nội bộ Next.js (`GET /api/ipa?word=...`).
- Tính năng nhập từ vựng hàng loạt (`BatchVocabModal`) chỉ dựa vào hàm `getInstantIPA` với một mảng tĩnh hạn chế, khiến phần lớn từ vựng mới nạp bị khuyết trường `ipa`.
Hệ thống backend đã cung cấp hai API chuyên biệt:
- `GET /api/v1/tools/ipa?word=...`: tra cứu IPA cho 1 từ đơn lẻ.
- `POST /api/v1/tools/ipa/batch`: tra cứu IPA đồng thời cho danh sách lên đến 100 từ vựng.
Ticket FE-22 chuyển đổi toàn bộ luồng tra cứu sang Backend API này, kết hợp cơ chế chia nhỏ chunk 100 từ và bộ đệm (cache) client để tối ưu hiệu năng.

---

## 2. Mục Tiêu, Phi Mục Tiêu & Chống Mục Tiêu (Goals, Non-Goals, Anti-Goals)

### 2.1. Mục tiêu (Goals)
1. Xây dựng `services/ipa.service.ts` kết nối thông suốt với:
   - `GET /api/v1/tools/ipa?word=<word>` (trả về `{ word: string, ipa: string | null }`).
   - `POST /api/v1/tools/ipa/batch` (nhận `{ words: string[] }`, trả về `Record<string, string | null>`).
2. Tối ưu batch request:
   - Lọc qua cache client trước; chỉ gửi những từ thực sự chưa có trong cache lên backend.
   - Tự động chia nhỏ thành các chunk tối đa 100 từ/lần gửi để không bao giờ vượt quá ngưỡng `ArrayMaxSize(100)` của backend.
3. Bộ đệm 2 tầng (In-Memory Map + LocalStorage TTL 7 ngày) giúp tra cứu 0ms và giảm thiểu triệt để số lượng request gửi đến server.
4. Bridge nối với `lib/ipa.ts`: chuyển `fetchWordIPA` sang gọi `ipa.service.ts`, đảm bảo `IpaBadge.tsx` và hook `useWordIPA` hoạt động trơn tru 100%.
5. Cập nhật `features/module-detail/hooks/useModuleDetail.tsx`: tự động gọi `getIpaBatch` ngầm khi nhấn nạp danh sách từ vựng, điền đầy đủ `ipa` cho các từ vựng trước khi lưu vào học phần.

### 2.2. Phi mục tiêu (Non-Goals)
- Không thêm bước giao diện xem trước (preview) phiên âm trong `BatchVocabModal` nhằm giữ trọn vẹn luồng trải nghiệm 1-click nhanh gọn và tránh phình to lines diff.
- Không can thiệp vào các API dịch thuật (`/tools/translate`) hay chức năng khác ngoài phạm vi IPA.

### 2.3. Chống mục tiêu (Anti-Goals)
- Không gửi request đơn lẻ theo vòng lặp `for` khi nạp hàng loạt (bắt buộc gom thành batch call).
- Không để xảy ra crash khi backend trả về `null` hoặc từ vựng không có IPA.
- Không sử dụng trực tiếp Firebase Client SDK cho bất kỳ tác vụ nào liên quan đến IPA.

---

## 3. Ràng Buộc Kỹ Thuật (Constraints)
- **Kích thước PR:** Số file thay đổi ≤ 15 files, diff product code ≤ 400 lines (mục tiêu thực tế: ~4 files, diff ~200 lines).
- **Decoupling:** Tuyệt đối không còn truy vấn trực tiếp nào tới Firebase Client SDK.
- **Backend chunk size:** Mỗi request batch không vượt quá 100 từ (`words.length <= 100`).

---

## 4. Các Phương Án Kỹ Thuật Đã Cân Nhắc (Approaches)

### Phương án 1: Dedicated `services/ipa.service.ts` + Bridge `lib/ipa.ts` (ĐÃ CHỌN)
- **Mô tả:** 
  - Tạo `services/ipa.service.ts` quản lý API call, cache 2 tầng và logic chunking 100 từ.
  - Cập nhật `lib/ipa.ts` để gọi qua service này.
  - Tích hợp batch IPA vào `useModuleDetail.tsx` khi nạp từ vựng.
- **Lý do chọn:** Thống nhất kiến trúc với toàn bộ dự án (`services/*.service.ts`), giữ `IpaBadge` ổn định tuyệt đối, diff nhỏ gọn (~200 lines), dễ viết kiểm thử đơn vị độc lập.

### Phương án 2: Tích hợp trực tiếp vào `lib/ipa.ts`
- **Mô tả:** Đặt trực tiếp các hàm `api.get` và `api.post` vào file `lib/ipa.ts`.
- **Lý do từ chối:** Không đồng nhất với cấu trúc thư mục của dự án (các module khác sẽ phải import API từ `lib/` thay vì `services/`).

---

## 5. Thiết Kế Chi Tiết Triển Khai (Detailed Design)

### 5.1. DTO & Interfaces (`services/ipa.service.ts`)
```typescript
export interface IpaLookupResult {
  word: string;
  ipa: string | null;
}

export type IpaBatchResult = Record<string, string | null>;
```

### 5.2. `services/ipa.service.ts`
- **Bộ đệm 2 tầng:**
  - In-Memory: `inMemoryIpaCache: Map<string, { ipa: string | null; expiresAt: number }>`
  - LocalStorage: Prefix `scoreup_ipa_v2_`, TTL 7 ngày (604.800.000 ms).
- **Hàm `getIpaForWord(word: string): Promise<string | null>`:**
  - Chuẩn hóa từ (`cleanWordForLookup`).
  - Kiểm tra Cache Tầng 1 -> Cache Tầng 2.
  - Nếu miss: gọi `api.get<IpaLookupResult>('/tools/ipa', { params: { word } })`.
  - Chuẩn hóa ký tự IPA (`normalizeIpaSymbols`), lưu vào 2 tầng cache và trả về.
- **Hàm `getIpaBatch(words: string[]): Promise<Record<string, string | null>>`:**
  - Lọc và chuẩn hóa danh sách từ (loại bỏ trùng lặp và từ rỗng).
  - Tra cứu cache cho từng từ. Nhặt ra danh sách các từ chưa có trong cache (`missingWords`).
  - Nếu `missingWords.length === 0`: trả về kết quả từ cache ngay lập tức (0ms).
  - Chia `missingWords` thành các chunk tối đa 100 từ:
    ```typescript
    const CHUNK_SIZE = 100;
    for (let i = 0; i < missingWords.length; i += CHUNK_SIZE) {
      const chunk = missingWords.slice(i, i + CHUNK_SIZE);
      const res = await api.post<IpaBatchResult>('/tools/ipa/batch', { words: chunk });
      // Lưu kết quả từng từ vào cache
    }
    ```
  - Trả về bản đồ kết quả hợp nhất cho toàn bộ danh sách từ đầu vào.

### 5.3. Bridge `lib/ipa.ts`
- Cập nhật hàm `fetchWordIPA(word: string): Promise<string | null>`:
  - Thay thế lời gọi `fetch('/api/ipa?word=...')` bằng `getIpaForWord(word)` từ `services/ipa.service.ts`.
  - Giữ nguyên `useWordIPA`, `getInstantIPA`, `normalizeIpaSymbols` để các component hiện tại (`IpaBadge.tsx`) không bị thay đổi giao diện.

### 5.4. Tích hợp `features/module-detail/hooks/useModuleDetail.tsx`
- Trong hàm `handleBatchVocabSubmit`:
  - Trước khi gọi `addMultipleVocabulariesToModule`, trích xuất các từ chưa có phiên âm:
    ```typescript
    const wordsToFetch = items.filter(it => !it.ipa).map(it => it.word);
    if (wordsToFetch.length > 0) {
      const ipaMap = await getIpaBatch(wordsToFetch);
      items.forEach(it => {
        if (!it.ipa && ipaMap[cleanWordForLookup(it.word)]) {
          it.ipa = ipaMap[cleanWordForLookup(it.word)] || undefined;
        }
      });
    }
    ```
  - Cập nhật trạng thái loading / text hiển thị trên nút nạp từ: "Đang nạp từ & lấy IPA...".

---

## 6. Kế Hoạch Xác Minh (Verification Plan)
1. **Unit Tests:** Viết `tests/ipa-service.test.ts` kiểm thử:
   - Tra cứu IPA đơn lẻ: Cache hit / miss / 404 fallback.
   - Tra cứu IPA batch: Lọc từ cache, chunking đúng 100 từ/lần, gộp kết quả chuẩn xác.
2. **Typecheck & Build:** Chạy `npm test`, `npx tsc --noEmit` và `npm run build` không có lỗi.
3. **PR Audit:** Đảm bảo ≤ 15 files, diff ≤ 400 lines và 0 import từ `firebase`.
