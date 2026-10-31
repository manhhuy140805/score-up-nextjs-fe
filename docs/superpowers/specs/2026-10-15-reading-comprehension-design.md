# Tài Liệu Thiết Kế Kỹ Thuật (Design Spec)
## Tính Năng: Đọc Hiểu Ngữ Cảnh & Tra Từ Tương Tác (Contextual Reading & Interactive Lookup)

- **Mã dự án:** ScoreUp TOEIC
- **Nhánh:** `feat/reading-comprehension`
- **Ngày lập:** 15/10/2026
- **Trạng thái:** Chờ phê duyệt (Pending Review)

---

## 1. Tổng Quan & Mục Tiêu

### 1.1. Bối cảnh & Vấn đề
Hiện tại, người học từ vựng trong ScoreUp chỉ luyện từ qua thẻ Flashcard, trắc nghiệm 4 đáp án hoặc nghe chép chính tả (Dictation). Thiếu một phương thức học then chốt giúp học viên củng cố từ vựng trong **ngữ cảnh văn bản thực tế** (Contextual Reading) - yếu tố quyết định để làm tốt phần đọc hiểu TOEIC (Part 6 & Part 7).

### 1.2. Mục tiêu tính năng
1. **Bài đọc ngữ cảnh toàn diện:** Tự động tạo một bài đọc tiếng Anh tự nhiên, học thuật chuẩn phong cách TOEIC, lồng ghép **đầy đủ 100% tất cả từ vựng** đang có trong học phần đó.
2. **Không gian đọc chuyên dụng (`/test/[id]/reading`):** Giao diện đọc tập trung (Distraction-free Canvas), typography chuẩn mực, có checklist theo dõi từ vựng đã bắt gặp trong bài và hỗ trợ phím tắt điều hướng (`J/K`, `↑/↓`).
3. **Bộ công cụ tra từ tương tác trên màn hình (Interactive Lookup Popover - chuẩn theo ảnh thiết kế):**
   * Tự động làm nổi bật (highlight) các từ vựng thuộc học phần.
   * Click vào từ hoặc chọn bôi đen cụm từ để mở Popover tra từ tức thì:
     * Phát âm âm thanh (Audio pronunciation TTS).
     * Nhãn loại từ / Cụm từ liên kết (`Cụm từ liên kết`, `Động từ`, `Danh từ`,...).
     * Nghĩa tiếng Việt theo đúng ngữ cảnh trong câu.
     * Bóc tách từ thành phần trong cụm từ (ví dụ: `generalize (Động từ) across (Giới từ)`).
     * Nút `+ Lưu từ` / `+ Lưu cụm` vào học phần ngay lập tức.
     * Phân tích và dịch câu hoàn chỉnh khi bấm vào câu hoặc điều hướng phím tắt.
4. **Hạ tầng AI tốc độ cao (Groq API):**
   * Sử dụng Groq Cloud API miễn phí với mô hình `llama-3.3-70b-versatile` để sinh bài đọc chỉ trong 1-2 giây.
   * Đồng thời cung cấp đầy đủ chức năng **Biên soạn / Chỉnh sửa thủ công** và **Sao chép Prompt AI** để chạy bên ngoài độc lập.

---

## 2. Mô Hình Dữ Liệu (Data Schema)

### 2.1. Kiểu dữ liệu bài đọc (`types/index.ts`)
```typescript
export interface ReadingArticle {
  id?: string;
  title: string;
  content: string; // Nội dung bài đọc bằng tiếng Anh (hỗ trợ phân đoạn văn)
  targetWords: string[]; // Danh sách các từ khóa mục tiêu được nhúng trong bài (lowercase)
  summary?: string; // Tóm tắt ngắn gọn nội dung bài đọc
  generatedBy?: "groq" | "manual";
  createdAt: string;
  updatedAt: string;
}
```

### 2.2. Mở rộng `UserStudyModule` và `ToeicTest`
* Trong `UserStudyModule`: bổ sung trường tùy chọn `readingArticle?: ReadingArticle;`
* Trong `ToeicTest`: bổ sung trường tùy chọn `readingArticle?: ReadingArticle;`

---

## 3. Kiến Trúc Hệ Thống & Luồng Xử Lý (Architecture & Flow)

```
[Trang Chi Tiết Học Phần: /test/[id]]
      │
      ├──> Nút "Đọc hiểu ngữ cảnh" ──> Mở [/test/[id]/reading]
      │
      └──> Nút "Biên soạn bài đọc" (Owner/Admin)
             │
             ├──> Modal Biên Soạn Bài Đọc:
             │      ├── [Sinh bài đọc AI bằng Groq] ──> Gọi POST /api/ai/generate-reading
             │      ├── [Sao chép Prompt AI] ─────────> Copy prompt mẫu
             │      └── [Lưu bài đọc] ────────────────> Lưu vào Firestore (readingArticle)
             │
[Trang Đọc Chuyên Dụng: /test/[id]/reading]
      │
      ├── 1. Text Tokenizer: Quét bài đọc, bọc các từ vựng học phần thành interactive tokens
      ├── 2. Sentence Highlighter: Viền xanh bao quanh câu đang đọc (J/K hoặc click)
      ├── 3. Popover Tra Từ Ngữ Cảnh:
      │      ├── Từ thuộc học phần: Lấy trực tiếp từ database học phần (0ms latency)
      │      ├── Từ ngoài / Cụm từ: Gọi /api/translate hoặc phân tích nhanh
      │      ├── Audio: Web Speech API bản ngữ / Audio TTS
      │      └── Nút "+ Lưu từ/cụm": Gọi addVocabularyToModule cập nhật tức thì
      └── 4. Sidebar Từ Vựng: Checklist các từ đã bắt gặp trong bài, click để cuộn tới vị trí từ
```

---

## 4. Chi Tiết Các Endpoint & Dịch Vụ API

### 4.1. `POST /api/ai/generate-reading`
* **Mục đích:** Nhận danh sách từ vựng của học phần và gọi Groq API để sinh bài đọc mạch lạc.
* **Request Body:**
  ```json
  {
    "topic": "Contracts & Negotiations",
    "vocabs": [
      { "word": "collaborate", "meaning": "hợp tác", "pos": "v" },
      { "word": "access", "meaning": "sự truy cập", "pos": "n" }
    ]
  }
  ```
* **Groq Model:** `llama-3.3-70b-versatile` (endpoint: `https://api.groq.com/openai/v1/chat/completions`).
* **Prompt Rule:**
  * Viết một bài báo/đoạn văn chuyên nghiệp chuẩn văn phong TOEIC độ dài 250 - 400 từ.
  * BẮT BUỘC sử dụng tự nhiên và đầy đủ tất cả các từ trong danh sách `vocabs`.
  * Trả về định dạng JSON gồm `title` (tiêu đề bài đọc) và `content` (nội dung có chia đoạn).
* **Xử lý lỗi / Fallback:**
  * Nếu chưa có `GROQ_API_KEY` trong môi trường: Trả về lỗi hướng dẫn cấu hình key kèm gợi ý dùng nút sao chép prompt ngoài web.

### 4.2. `services/module.service.ts` & `services/exam.service.ts`
* Thêm hàm `saveStudyModuleReadingArticle(moduleId: string, article: ReadingArticle): Promise<boolean>`
* Thêm hàm `saveToeicTestReadingArticle(testId: string, article: ReadingArticle): Promise<boolean>`

---

## 5. Thiết Kế Giao Diện & Trải Nghiệm Người Dùng (UI / UX)

### 5.1. Trang đọc chuyên dụng (`app/test/[id]/reading/page.tsx`)
* **Header tinh giản:**
  * Nút "Quay lại học phần" với icon `ArrowLeft`.
  * Tiêu đề bài học và tiêu đề bài đọc.
  * Badge tiến độ: Đã tìm thấy `X / Y` từ vựng học phần trong bài.
  * Tùy chọn hiển thị: Cỡ chữ (Nhỏ/Vừa/Lớn), Font chữ (Sans-serif / Serif trang nhã).
* **Khung bài đọc (Reading Canvas):**
  * Typography chuẩn mực: nền sáng êm mắt (`bg-slate-50/50` hoặc trắng), lề căn chỉnh tối ưu chống mỏi mắt.
  * Phân đoạn văn bản rõ ràng.
  * Mỗi câu là một khối có thể focus. Khi rê chuột hoặc dùng phím tắt `J/K`, câu được highlight viền xanh mờ (giống hình minh họa).
  * Từ vựng của học phần được gạch chân mềm mại hoặc bôi màu nhận diện để học viên chú ý.
* **Drawer / Sidebar danh sách từ:**
  * Nằm bên phải (Desktop) hoặc mở bằng nút trượt (Mobile).
  * Liệt kê tất cả từ vựng trong học phần kèm nghĩa tiếng Việt.
  * Badge đánh dấu: Tích xanh nếu từ đã được học viên bấm xem hoặc phát hiện trong bài.
  * Click vào từ trong sidebar: Tự động cuộn trang (smooth scroll) đến đúng vị trí câu chứa từ đó trong bài đọc.

### 5.2. Popover tra từ ngữ cảnh (`ContextualLookupPopover.tsx`)
* Neo trực tiếp (floating anchor) bên trên hoặc bên dưới từ được click:
  1. **Header Popover:**
     * Icon loa phát âm 🔊 (bấm để nghe đọc tiếng Anh bản ngữ).
     * Tên từ hoặc cụm từ (`word` / `phrase`).
     * Badge phân loại: `Cụm từ liên kết`, `Động từ`, `Danh từ`, `Tính từ`...
     * Nút bấm màu xanh lá nổi bật: **`+ Lưu cụm`** hoặc **`+ Lưu từ`**.
  2. **Card "VN NGHĨA NGỮ CẢNH":**
     * Nền xanh lục nhạt / viền mềm.
     * Hiển thị nghĩa tiếng Việt chuẩn xác trong ngữ cảnh câu đang đọc.
  3. **Card "Từ thành phần trong cụm" (khi là cụm 2 từ trở lên):**
     * Hiển thị từng từ nhỏ kèm từ loại, ví dụ: `generalize (Động từ)` | `across (Giới từ)`.
  4. **Thanh phân tích câu (Sentence Bar):**
     * Tooltip: *"Click để phân tích câu này (hoặc bấm ↑/↓, J/K)"*.
     * Khi click: Dịch nghĩa trọn vẹn cả câu sang tiếng Việt để người học hiểu sâu toàn bộ cấu trúc.

### 5.3. Nút truy cập & Modal biên soạn trên `/test/[id]`
* Thêm thẻ **"Đọc hiểu ngữ cảnh"** vào `StudyModesSection.tsx` bên cạnh các chế độ Flashcard, Trắc nghiệm, Chính tả.
* Nếu là chủ sở hữu (Owner) hoặc Admin: Có nút **"Biên soạn bài đọc"** trên toolbar quản lý:
  * Mở Modal `ReadingArticleModal.tsx`:
    * Ô xem & sửa Tiêu đề bài đọc.
    * Ô xem & sửa Nội dung bài đọc tiếng Anh.
    * Nút bấm **"Tạo bài đọc tự động bằng Groq AI"** (kèm hiệu ứng loading ~1.5s).
    * Nút bấm **"Sao chép Prompt AI"** (sao chép nội dung prompt chứa sẵn toàn bộ danh sách từ vựng).
    * Nút **"Lưu bài đọc"** để lưu vào cơ sở dữ liệu.

---

## 6. Xử Lý Phím Tắt & Thao Tác Nhanh (Keyboard Shortcuts)
* `J` hoặc `↓`: Chuyển sang câu tiếp theo và highlight viền câu.
* `K` hoặc `↑`: Quay lại câu trước đó.
* `Space` hoặc `Enter`: Đọc phát âm câu / từ đang chọn.
* `Esc`: Đóng Popover tra từ.

---

## 7. Kế Hoạch Kiểm Thử & Tiêu Chí Nghiệm Thu (Verification & Criteria)

1. **Kiểm tra biên dịch & kiểu dữ liệu:**
   * `npx tsc --noEmit` đạt 0 lỗi TypeScript.
   * `npm run build` build production thành công sạch sẽ.
2. **Kiểm tra luồng tạo bài đọc:**
   * Vào 1 học phần từ vựng có sẵn -> Mở modal biên soạn -> Bấm sinh bằng AI (hoặc dán bài đọc) -> Bài đọc được lưu vào Firestore thành công.
3. **Kiểm tra trải nghiệm đọc tại `/test/[id]/reading`:**
   * Bài đọc hiển thị đầy đủ, các từ vựng học phần được highlight nhận diện chính xác.
   * Click vào từ trong học phần -> Mở popover tra từ ngay tức thì (0ms) với đúng nghĩa, từ loại, phát âm.
   * Click vào cụm từ hoặc bôi đen từ lạ -> Popover hiển thị nghĩa ngữ cảnh và nút `+ Lưu cụm`.
   * Bấm `J/K` di chuyển viền highlight giữa các câu mượt mà.
   * Bấm nút loa phát âm âm thanh rõ ràng.
