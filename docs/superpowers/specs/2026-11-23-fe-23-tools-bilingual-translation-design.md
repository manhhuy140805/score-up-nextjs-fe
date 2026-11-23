# Design Spec: FE-23 Tools — Dịch thuật Song ngữ Anh - Việt Hai chiều

**Date**: 2026-11-23  
**Status**: DRAFT FOR APPROVAL  
**Branch**: `feat/FE-23-tools-bilingual-translation`  
**PR**: `[FE] FE-23 - Dịch thuật Song ngữ Anh - Việt Hai chiều`  
**Assignee**: Han  
**Backend API**: `POST /api/v1/tools/translate`  

---

## 1. Intent & The Why

Trong quá trình học và luyện thi TOEIC (luyện đọc hiểu, giải đề thi, học từ vựng), học viên thường xuyên có nhu cầu dịch nghĩa ngữ cảnh câu văn hoặc dịch nhanh đoạn văn bản hai chiều Anh ⇄ Việt. 

Hiện tại:
- Các thành phần trên client (`ContextualLookupPopover`, `useExamSession`, `useUnifiedTestDetail`) đang gọi rải rác endpoint nội bộ Next.js (`/api/translate`).
- Ứng dụng chưa có hộp thoại dịch văn bản tự do hai chiều hỗ trợ nhập văn bản với độ trễ tối ưu (debounce 500ms) và đảo chiều Anh ⇄ Việt linh hoạt.
- Cần chuẩn hóa toàn bộ luồng dịch thuật về một service chuyên dụng kết nối với Backend API `POST /api/v1/tools/translate`, trang bị cơ chế cache 2 tầng giúp phản hồi tức thì 0ms và giảm tải tối đa cho hạ tầng máy chủ.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **G-1**: Xây dựng `services/translation.service.ts` gọi Backend `POST /api/v1/tools/translate`, hỗ trợ đầy đủ `from` và `to` (`"en"`, `"vi"`, `"auto"`).
- **G-2**: Trang bị bộ nhớ đệm 2 tầng (Tier 1: In-Memory Map; Tier 2: LocalStorage prefix `scoreup_trans_v1_` với TTL 24 giờ) có gắn cặp ngôn ngữ `${from}_${to}_` vào cache key.
- **G-3**: Xử lý tiền kiểm chuẩn hóa: trim khoảng trắng, chặn chuỗi rỗng và cắt tối đa 2.000 ký tự (khớp ràng buộc `MaxLength(2000)` của backend).
- **G-4**: Tạo hộp thoại dịch độc lập `components/QuickTranslateModal.tsx` hỗ trợ nhập liệu tự do, debounce 500ms, đảo chiều dịch, sao chép kết quả và phát âm.
- **G-5**: Thay thế toàn bộ các lời gọi `/api/translate` cũ tại `ContextualLookupPopover`, `useExamSession` và `useUnifiedTestDetail` sang dùng `translationService`.
- **G-6**: Đảm bảo 100% không còn sử dụng Firebase Client SDK cho luồng dịch thuật.
- **G-7**: Tuân thủ kích thước PR: ≤ 15 files, diff sản phẩm ≤ 400 dòng.

### Non-Goals
- Không thay đổi hoặc can thiệp vào mã nguồn Backend NestJS (`score-up-toeic-be`).
- Không hỗ trợ các ngôn ngữ ngoài cặp tiếng Anh và tiếng Việt trong phạm vi ticket này.

### Anti-Goals
- Không nhồi nhét textarea dịch 2.000 ký tự vào `ContextualLookupPopover` để tránh làm vỡ giao diện trên thiết bị di động.
- Không đặt debounce 500ms bên trong service thuần túy; debounce phải nằm ở tầng giao diện nhập liệu để không làm chậm trễ các luồng dịch tức thời khác.

---

## 3. Constraints & PR Sizing

- **File Count Limit**: ≤ 15 files.
- **Product Code Diff Limit**: ≤ 400 lines (không tính tests & docs).
- **Decoupling**: 0 direct queries to Firebase Client SDK.
- **Type Safety**: `npx tsc --noEmit` pass không có lỗi type.
- **Test Coverage**: 100% pass với unit tests cho `translationService`.

---

## 4. Approaches & Selected Direction

Ba phương án kỹ thuật đã được cân nhắc:

1. **Phương án 1 (ĐƯỢC CHỌN) - Dedicated Service + Global Quick Translate Modal:**
   - Xây dựng `services/translation.service.ts` với cache 2 tầng và client validation.
   - Xây dựng component `components/QuickTranslateModal.tsx` độc lập, gọn gàng, hỗ trợ debounce 500ms và đảo chiều ngôn ngữ.
   - Refactor các component đang gọi `/api/translate` sang dùng `translationService`.
   - *Lý do chọn:* Đáp ứng trọn vẹn yêu cầu ticket, tính tái sử dụng cao, giữ màn hình đọc hiểu tinh gọn và diff an toàn trong khoảng ~220–260 lines.

2. **Phương án 2 - Minimal Service + Tab Dịch nhúng trong Popover Đọc hiểu:**
   - *Hạn chế:* Gò bó người dùng chỉ dịch được trong bài đọc hiểu; gây quá tải thị giác cho `ContextualLookupPopover`.

3. **Phương án 3 - Sidebar Slide-over / Drawer Translation Panel:**
   - *Hạn chế:* Tốn nhiều CSS animation và xử lý responsive, dễ làm phình to diff vượt trần 400 lines của PR.

---

## 5. Technical Architecture & Data Contract

### 5.1. Backend Contract
- **Endpoint**: `POST /api/v1/tools/translate`
- **Request Body**:
  ```json
  {
    "text": "This agreement shall be governed by the laws.",
    "from": "en",
    "to": "vi"
  }
  ```
- **Response Structure (unwrapped by `api-client`)**:
  ```json
  {
    "originalText": "This agreement shall be governed by the laws.",
    "translatedText": "Thỏa thuận này sẽ được điều chỉnh bởi luật pháp.",
    "from": "en",
    "to": "vi"
  }
  ```

### 5.2. Service Architecture (`services/translation.service.ts`)
```ts
export interface TranslateParams {
  text: string;
  from?: string; // 'en' | 'vi' | 'auto', default 'auto'
  to?: string;   // 'vi' | 'en', default 'vi'
}

export interface TranslateResponse {
  originalText: string;
  translatedText: string;
  from: string;
  to: string;
}

// Function signature
export async function translateText(
  text: string,
  from: string = "auto",
  to: string = "vi"
): Promise<string>
```

- **Cache Key Format**: `${from.toLowerCase()}_${to.toLowerCase()}_${cleanText.toLowerCase()}`
- **Cache TTL**: 24 giờ (86.400.000 ms).
- **Client Sanitization**:
  + `text.trim()`
  + Nếu rỗng ➔ trả về `""` ngay lập tức mà không gọi API.
  + Cắt chuỗi tối đa `2000` ký tự (`text.slice(0, 2000)`).

### 5.3. UI Component (`components/QuickTranslateModal.tsx`)
- Props:
  ```ts
  export interface QuickTranslateModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialText?: string;
    initialFrom?: "en" | "vi" | "auto";
    initialTo?: "vi" | "en";
  }
  ```
- Tính năng giao diện:
  + Thanh header với nút chuyển đổi hướng dịch: `[Tiếng Anh] ⇄ [Tiếng Việt]`.
  + Ô nhập văn bản nguồn (Textarea) kèm bộ đếm ký tự (`0/2000`).
  + Hook xử lý debounce: delay 500ms sau khi người dùng ngừng gõ mới kích hoạt `translateText`.
  + Khung kết quả hiển thị bản dịch với trạng thái Loading spinner khi đang dịch.
  + Nút chức năng: Sao chép bản dịch vào clipboard, nút đọc phát âm (Audio/TTS), nút xóa trắng ô nhập liệu.

### 5.4. Integration Points
1. `features/reading/components/ContextualLookupPopover.tsx`:
   - Thay thế `fetch('/api/translate?text=' + encodeURIComponent(...))` bằng `translateText(sentence, 'en', 'vi')`.
2. `features/exam/hooks/useExamSession.tsx`:
   - Thay thế fetch `/api/translate` bằng `translateText(completedQuestion, 'en', 'vi')`.
3. `features/test-detail/hooks/useUnifiedTestDetail.ts`:
   - Thay thế fetch `/api/translate` bằng `translateText(example, 'en', 'vi')`.

---

## 6. Verification & Test Plan

- **Unit Tests (`tests/translation-service.test.ts`)**:
  - Test 1: Trả về chuỗi rỗng khi text rỗng/khoảng trắng (không gọi API).
  - Test 2: Cắt chuỗi 2000 ký tự khi vượt quá độ dài.
  - Test 3: Gọi `POST /tools/translate` khi cache miss và trả về bản dịch.
  - Test 4: Hit cache Tier 1 (In-Memory) khi gọi lại cùng text và cặp ngôn ngữ (0 network call).
  - Test 5: Phân biệt chính xác giữa các hướng dịch khác nhau (ví dụ: `en->vi` khác với `vi->en`).
  - Test 6: Hit cache Tier 2 (LocalStorage) khi memory cache bị giải phóng.
  - Test 7: Thu hồi bản ghi hết hạn khi TTL 24h trôi qua.
  - Test 8: Graceful fallback khi backend gặp lỗi mạng (trả về empty string hoặc fallback an toàn).
- **TypeScript Typecheck**: `npx tsc --noEmit` đạt 0 lỗi.
- **Suite Test Runner**: `npm test` vượt qua toàn bộ 77+ tests.
- **Production Build**: `npm run build` hoàn thành không lỗi.
