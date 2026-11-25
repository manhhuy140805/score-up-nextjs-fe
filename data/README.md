# ScoreUp TOEIC - Frontend Seed Data Architecture & Guide

Thư mục `data/` chứa toàn bộ dữ liệu mẫu chuẩn hóa (Seed Data / Fallback Datasets) được đóng gói sẵn trong Frontend. Bộ dữ liệu này đóng vai trò quan trọng trong việc đảm bảo ứng dụng luôn hiển thị phong phú, hoạt động mượt mà kể cả khi máy chủ Backend REST API đang khởi động, bảo trì hoặc người dùng bị mất kết nối mạng.

---

## 1. Cấu Trúc Các Bộ Dữ Liệu Mẫu

### 1.1. Học phần Từ vựng (`data/vocabulary-sets.ts`)
Bao gồm **10 học phần từ vựng** đa dạng chủ điểm thực tế và TOEIC. Mỗi học phần chứa từ 12 đến 25 từ vựng chất lượng cao:

1. **Giao tiếp đời sống** (`vocab-daily-conversation`): 50 cụm từ & từ vựng hội thoại thường nhật, chào hỏi, biểu đạt cảm xúc.
2. **Small Talk & Kết bạn** (`vocab-social-smalltalk`): Kỹ năng bắt chuyện tự nhiên, phá băng (break the ice), tạo thiện cảm xã hội.
3. **Công sở & Hội họp** (`vocab-workplace-meetings`): Thuật ngữ điều phối cuộc họp, biểu quyết, thảo luận tiến độ và giao việc.
4. **Viết Email chuẩn quốc tế** (`vocab-workplace-email-writing`): Đính kèm tài liệu, thư phúc đáp, thông báo khẩn, xử lý sai lệch số liệu.
5. **Đàm phán hợp đồng** (`vocab-toeic-contracts-negotiations`): Điều khoản pháp lý, nghĩa vụ cam kết, vi phạm hợp đồng và hòa giải.
6. **Du lịch & Khách sạn** (`vocab-travel-hospitality`): Đặt phòng, thủ tục bay, kiểm tra hải quan, tiện nghi khu nghỉ dưỡng.
7. **Tuyển dụng & Phỏng vấn** (`vocab-job-recruitment-interview`): Sơ yếu lý lịch (CV), bằng cấp chuyên môn, thử việc, phúc lợi.
8. **Tài chính & Ngân hàng** (`vocab-finance-banking`): Giao dịch, lãi suất, tài sản, nghĩa vụ nợ, kiểm toán, cổ tức.
9. **Tiếp thị & Bán hàng** (`vocab-marketing-sales`): Chiến dịch quảng bá, nghiên cứu người tiêu dùng, thị phần, khách hàng thân thiết.
10. **Công nghệ thông tin văn phòng** (`vocab-office-it-tech`): Khắc phục sự cố, bảo mật đám mây, an ninh mạng, quyền truy cập máy chủ.

#### Cấu trúc mỗi câu hỏi từ vựng (Schema):
```typescript
{
  id: 1,
  part: 5,
  partName: "Vocabulary",
  word: "candidate",                     // Thuật ngữ tiếng Anh
  pos: "n",                              // Từ loại: n, v, adj, adv, prep, phrase
  ipa: "/ˈkæn.dɪ.dət/",                  // Phiên âm quốc tế chuẩn IPA
  meaning: "ứng viên xin việc",           // Nghĩa tiếng Việt
  question: "candidate",                 // Từ hiển thị cho câu hỏi
  options: [                             // 4 lựa chọn (1 đúng + 3 nhiễu)
    "ứng viên xin việc",
    "nhà tuyển dụng",
    "khách hàng tiềm năng",
    "người hướng dẫn"
  ],
  answer: 0,                             // Index đáp án đúng (0..3)
  distractors: [                         // 3 đáp án gây nhiễu
    "nhà tuyển dụng",
    "khách hàng tiềm năng",
    "người hướng dẫn"
  ],
  example: "The hiring manager was impressed with the candidate.",
  exampleVi: "Trưởng phòng tuyển dụng rất ấn tượng với ứng viên.",
  explanation: "candidate (danh từ): người nộp đơn ứng tuyển cho một vị trí."
}
```

---

### 1.2. Học phần Đề thi Chuyên đề Part 5 (`data/toeic-tests.ts`, `data/suffix-rules.ts`, ...)
Bao gồm **10 bộ đề thi ngữ pháp chuyên đề** bám sát ma trận đề thi TOEIC:

1. **Chuyên đề 01: Word Form cơ bản** (`toeic-grammar-wordform-basic`): Nhận biết vị trí Danh từ, Động từ, Tính từ, Trạng từ trong câu.
2. **Chuyên đề 02: Đuôi danh từ/tính từ** (`toeic-grammar-suffix-rules`): 29 hậu tố nhận diện từ loại (trong `suffix-rules.ts`).
3. **Chuyên đề 03: Câu bị động - Passive Voice** (`toeic-grammar-passive-voice`): 30 câu bị động các thì và modal verbs (trong `passive-voice.ts`).
4. **Chuyên đề 04: Thì của động từ - Verb Tenses** (`toeic-grammar-verb-tenses`): Phối hợp thì quá khứ, hiện tại hoàn thành, tương lai, tiếp diễn.
5. **Chuyên đề 05: Giới từ trọng tâm** (`toeic-grammar-prepositions`): Giới từ thời gian, nơi chốn, cụm giới từ cố định (prior to, throughout, within, despite...).
6. **Chuyên đề 06: Liên từ & Từ nối** (`toeic-grammar-conjunctions`): Liên từ phụ thuộc, liên từ tương quan, trạng từ liên kết (however, provided that, unless...).
7. **Chuyên đề 07: Mệnh đề quan hệ** (`toeic-grammar-relative-clauses`): Who, whom, whose, which, that, where, when, why và bẫy giới từ.
8. **Chuyên đề 08: Câu điều kiện & Đảo ngữ** (`toeic-grammar-conditionals`): Điều kiện loại 1, 2, 3 và đảo ngữ nâng cao (Should, Were, Had).
9. **Chuyên đề 09: Rút gọn mệnh đề & Phân từ** (`toeic-grammar-reduced-clauses`): V-ing chủ động, V-ed/V3 bị động, Perfect Participle (Having + V3).
10. **Chuyên đề 10: Bẫy Part 5 thường gặp** (`toeic-grammar-part5-traps`): Danh từ không đếm được, đại từ phản thân, giả định thức, bẫy số ít - số nhiều.

Bên cạnh đó, các file hỗ trợ ngữ pháp mở rộng:
- `data/wordform-full.ts`: 128 từ vựng phân loại N, V, Adj, Adv toàn diện.
- `data/special-pos.ts`: 35 từ loại đặc biệt dễ nhầm lẫn (-al/-ive làm Noun, -ly làm Adjective).

---

### 1.3. Đề thi mô phỏng chuẩn ETS (`data/toeic-tests.ts`)
- **Mã đề**: `toeic-ets-actual-test-01`
- **Tên đề**: *ETS TOEIC 2024 Actual Practice Test 01 (Chuẩn Định Dạng ETS)*
- **Cấu trúc**: Mô phỏng trọn vẹn cả 7 phần thi TOEIC theo format ETS:
  - **Part 1 (Photographs)**: Đi kèm `imageUrl`, `audioText`, `transcript`, 4 phương án miêu tả ảnh trực quan.
  - **Part 2 (Question-Response)**: Câu hỏi hỏi-đáp với `audioText`, `transcript` và 3 lựa chọn A, B, C.
  - **Part 3 (Short Conversations)**: Đoạn hội thoại 2 nhân vật kèm audio script, ngữ cảnh công sở thực tế.
  - **Part 4 (Short Talks)**: Bài phát thanh thông báo (sân bay, công ty) kèm câu hỏi chi tiết.
  - **Part 5 (Incomplete Sentences)**: Điền từ vào chỗ trống chuẩn ETS.
  - **Part 6 (Text Completion)**: Đoạn văn memorandum nội bộ đi kèm chỗ trống.
  - **Part 7 (Reading Comprehension)**: Bài đọc đơn (single passage) về thông cáo báo chí doanh nghiệp, đi kèm `passageTitle`, `passage`, câu hỏi chi tiết và suy luận.

---

## 2. Hướng Dẫn Thêm Hoặc Mở Rộng Dữ Liệu Mẫu

### 2.1. Thêm một học phần Từ vựng mới
1. Mở file `data/vocabulary-sets.ts`.
2. Tạo một đối tượng `ToeicTest` mới và bổ sung vào mảng `DEFAULT_VOCABULARY_TESTS`:
   ```typescript
   {
     id: "vocab-my-new-topic",
     title: "Tên học phần từ vựng",
     description: "Mô tả chi tiết nội dung học phần",
     category: "Tên danh mục",
     categoryType: "slug-danh-muc",
     lesson: "Tên bài học",
     subtopic: "Chủ đề con",
     moduleType: "vocabulary",
     testType: "multiple_choice",
     difficulty: "Cơ bản - Trung cấp",
     timeLimit: 25,
     isPublic: true,
     questions: [
       // Tối thiểu 10 từ vựng với đầy đủ:
       // id, part: 5, partName: "Vocabulary", word, pos, ipa, meaning,
       // question, options (4 lựa chọn), answer (index 0..3),
       // distractors (3 lựa chọn sai), example, exampleVi, explanation.
     ]
   }
   ```
3. Sau khi thêm, học phần sẽ tự động xuất hiện tại trang `/vocabulary` và thư viện đề thi thông qua export `DEFAULT_VOCABULARY_TESTS` trong `data/index.ts`.

### 2.2. Thêm một đề thi chuyên đề hoặc đề thi ETS mới
1. Mở file `data/toeic-tests.ts`.
2. Định nghĩa hằng số đề thi mới với kiểu `ToeicTest`.
3. Bổ sung vào mảng `THEMATIC_PART5_TESTS` hoặc `ALL_THEMATIC_AND_ETS_TESTS`.
4. Export đề thi đó trong `data/index.ts` và thêm vào mảng `DEFAULT_TOEIC_TESTS`.

---

## 3. Cơ Chế Đồng Bộ Dữ Liệu: Frontend Local Fallback & Backend REST API

Hệ thống được thiết kế theo mô hình **Offline-First & Graceful Degradation** 3 tầng đảm bảo hiệu năng 0ms và độ tin cậy tuyệt đối:

```
[UI Component / Page]
        │
        ▼
[test.service.ts / exam.service.ts]
        │
  ┌─────┴─────────────────────────┐
  │ TẦNG 1: In-Memory RAM Cache   │ ──(Hit)──> Trả về kết quả 0ms
  └─────┬─────────────────────────┘
        │ (Miss hoặc forceRefresh)
  ┌─────┴─────────────────────────┐
  │ TẦNG 2: Backend REST API      │ ──(200 OK)──> Cập nhật RAM + LocalStorage
  └─────┬─────────────────────────┘
        │ (Lỗi mạng / 5xx / Offline)
  ┌─────┴─────────────────────────┐
  │ TẦNG 3: LocalStorage &        │ ──(Fallback)──> Trả về DEFAULT_TOEIC_TESTS
  │ DEFAULT_TOEIC_TESTS           │                 (Không crash giao diện)
  └───────────────────────────────┘
```

### 3.1. Trình tự ưu tiên nạp dữ liệu
1. **Tầng 1 - In-Memory RAM Cache**: Lưu trữ nhanh trên biến `testsCache` trong phiên làm việc. Nếu dữ liệu đã nạp và không có cờ `forceRefresh`, hàm `fetchAllTestsMetadata()` trả về tức thì (0ms latency).
2. **Tầng 2 - Backend REST API**: Gửi yêu cầu qua `lib/api-client.ts` (`GET /api/v1/tests`, `GET /api/v1/tests/:id`). Dữ liệu trả về từ máy chủ sẽ được chuẩn hóa, trộn (merge) với `DEFAULT_TOEIC_TESTS` (nếu cần bảo toàn bộ đề mẫu) và ghi vào LocalStorage.
3. **Tầng 3 - Graceful Local Fallback**: Nếu API trả về lỗi (mã 4xx/5xx, lỗi CORS, hoặc người dùng mất kết nối Internet):
   - Service bắt lỗi an toàn (try/catch), không ném ngoại lệ làm sập React Component.
   - Nạp dữ liệu đã lưu trong LocalStorage (`cached_tests_meta`).
   - Nếu LocalStorage trống, tự động nạp từ `DEFAULT_TOEIC_TESTS` (từ `data/index.ts`).

### 3.2. Tính nhất quán định danh (ID Consistency)
- Các đề mẫu có ID cố định (ví dụ: `toeic-grammar-suffix-rules`, `vocab-daily-conversation`, `toeic-ets-actual-test-01`).
- Khi Backend REST API đồng bộ danh mục hoặc đề thi, các ID này được map 1:1, ngăn ngừa việc nhân bản trùng lặp bản ghi trên giao diện.
- `DEFAULT_TOEIC_TESTS[0]` luôn được bảo lưu là `suffixRulesTest` (`toeic-grammar-suffix-rules`) để đảm bảo tính tương thích ngược tuyệt đối với các unit tests tự động của hệ thống.
