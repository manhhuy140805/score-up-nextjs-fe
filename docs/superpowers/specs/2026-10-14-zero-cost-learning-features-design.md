# Design Specification: Hệ Thống Các Chức Năng Học Tập 0 Đồng (Zero-Cost Smart Learning Features)

- **Ngày tạo**: 2026-10-14
- **Nhánh**: `feat/smart-learning-features`
- **Mục tiêu**: Thiết kế và định hình kiến trúc toàn diện cho bộ 5 chức năng học tập thông minh không tốn phí bản quyền hay chi phí máy chủ AI (Zero-Cost EdTech Features), ưu tiên triển khai phân kỳ Module 1 (**Sổ tay câu sai - Smart Mistake Notebook**) và Module 2 (**Luyện nghe chép chính tả - Dictation Mode**).

---

## 1. Tổng Quan & Triết Lý Thiết Kế 0 Đồng (Zero-Cost Architecture)

### 1.1 Vấn đề & Cơ hội
- **Hạn chế của mô hình AI trả phí**: Các tính năng phụ thuộc API LLM thương mại (OpenAI, Gemini API trả phí) có chi phí tăng theo số lượng người dùng và tiềm ẩn rủi ro nghẽn mạng hoặc hết hạn ngạch (quota limit).
- **Thế mạnh sẵn có của ScoreUp**:
  1. Trình duyệt hiện đại đã hỗ trợ sẵn **Web Speech API** (`SpeechSynthesis`) phát âm giọng tiếng Anh tự nhiên hoàn toàn miễn phí.
  2. Thuật toán phân tích hình thái từ và sinh đáp án gây nhiễu thuần Client-side ([`distractorGenerator.ts`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/exam/utils/distractorGenerator.ts)) đã chứng minh tính hiệu quả và tốc độ phản hồi 0ms.
  3. Cơ sở dữ liệu Firebase Firestore gói Spark (miễn phí 50.000 reads/ngày, 20.000 writes/ngày) kết hợp bộ đệm `localStorage` hai tầng có thể phục vụ hàng nghìn lượt ôn tập mỗi ngày mà không vượt ngưỡng tài nguyên.

---

## 2. Danh Mục 5 Chức Năng Học Tập 0 Đồng

```mermaid
graph TD
    A[Hệ Thống Học Tập 0 Đồng ScoreUp] --> B[1. Sổ Tay Câu Sai - Mistake Notebook]
    A --> C[2. Nghe Chép Chính Tả - Dictation Mode]
    A --> D[3. Lặp Lại Ngắt Quãng - SM-2 Spaced Repetition]
    A --> E[4. Chuỗi Ngày Học - Daily Streak & Heatmap]
    A --> F[5. Ghép Thẻ Tốc Độ - Speed Match Game]

    B --> B1[Tự động thu thập câu sai khi làm đề]
    B --> B2[Chế độ thi ôn tập câu sai cấp tốc]
    B --> B3[Cơ chế tốt nghiệp câu đã thuộc]

    C --> C1[Tận dụng Web Speech API]
    C --> C2[So khớp ký tự Levenshtein Highlight]
    
    D --> D1[Thuật toán SM-2 cổ điển]
    D --> D2[Lọc danh sách từ đến hạn ôn tập]
```

---

## 3. Chi Tiết Kiến Trúc Module 1: Sổ Tay Câu Sai (Smart Mistake Notebook) - Ưu Tiên Số 1

### 3.1 Mô hình dữ liệu (`types/index.ts` & `services/mistake.service.ts`)
```ts
export interface MistakeRecord {
  id: string; // `${userId}_${testId}_${questionId}`
  userId: string;
  testId: string;
  testTitle: string;
  question: Question;
  userWrongAnswers: (number | string)[]; // Lịch sử chọn sai
  wrongCount: number; // Số lần làm sai
  consecutiveCorrectCount: number; // Số lần làm đúng liên tiếp khi ôn lại
  status: 'learning' | 'mastered'; // Đang học hoặc Đã thành thạo
  lastAttemptAt: string;
  createdAt: string;
}

export interface MistakeSummary {
  totalLearning: number;
  totalMastered: number;
  byCategory: Record<string, number>;
}
```

### 3.2 Luồng hoạt động (User Flow)
1. **Thu thập tự động (Auto Capture)**:
   - Khi kết thúc phiên thi hoặc nộp bài trong `useExamSession`, hệ thống quét danh sách `wrongQuestionIds`.
   - Với mỗi câu sai, gọi hàm `recordMistakes(testId, testTitle, wrongQuestions, userAnswers)` để thêm hoặc cập nhật `wrongCount += 1`, đặt `status = 'learning'`, reset `consecutiveCorrectCount = 0`.
2. **Khu vực Sổ tay câu sai trong `/my-space`**:
   - Thêm tab hoặc Card chuyên biệt: **"Sổ tay câu sai"** với huy hiệu đếm số lượng câu đang cần khắc phục.
   - Bảng danh sách câu sai hiển thị: Nội dung câu, lựa chọn người dùng đã chọn sai, đáp án đúng, giải thích ngữ pháp/từ vựng, số lần làm sai.
   - Thao tác nhanh:
     - Nút **"Ôn tập ngay"**: Mở modal chọn số lượng câu muốn ôn và bắt đầu bài làm trực tiếp.
     - Nút **"Đánh dấu đã hiểu"**: Chuyển trạng thái sang `mastered` thủ công nếu học viên đã hiểu bài mà không cần làm lại.
     - Nút **"Xóa khỏi sổ"**: Bỏ theo dõi câu hỏi này.
3. **Chế độ Ôn tập câu sai (Practice Mistake Mode)**:
   - Hệ thống tạo một bài thi ảo chứa các câu hỏi lấy từ danh sách `status === 'learning'`.
   - Khi học viên trả lời đúng câu hỏi đó trong phiên ôn: `consecutiveCorrectCount += 1`. Nếu đạt 2 lần đúng liên tiếp, hệ thống tự động thăng hạng câu hỏi lên `mastered`.

---

## 4. Chi Tiết Kiến Trúc Module 2: Luyện Nghe Chép Chính Tả (Dictation Mode) - Ưu Tiên Số 2

### 4.1 Bổ sung vào `StudyMode`
- Mở rộng `StudyMode`: `'dictation'` trong `types/index.ts`.
- Áp dụng cho: Cả học phần Từ vựng (`vocabulary`) và Đề thi thực tế (`real_exam`) có câu ví dụ tiếng Anh hoặc đoạn văn ngắn.

### 4.2 Giao diện & Trải nghiệm tương tác (`ExamDictationCard.tsx`)
1. **Ẩn nội dung văn bản**: Màn hình chỉ hiển thị nút phát âm lớn, thanh tốc độ đọc (`0.75x`, `1.0x`, `1.25x`), và số lượng ký tự/từ cần điền.
2. **Phím tắt tiện lợi**:
   - Phím `Space` hoặc `Ctrl + Space`: Nghe lại âm thanh.
   - Phím `Enter`: Kiểm tra đáp án.
3. **Thuật toán so khớp ký tự trực quan (Visual Character Diff)**:
   - So khớp chuỗi học viên gõ với chuỗi chuẩn:
     - Ký tự gõ đúng: Tô màu xanh lá đậm (`text-emerald-600 bg-emerald-50`).
     - Ký tự gõ sai hoặc thiếu: Tô màu đỏ gạch chân (`text-rose-600 bg-rose-50 underline`).
     - Gợi ý chữ cái đầu nếu học viên bấm "Gợi ý" (Hint).

---

## 5. Chi Tiết Module 3: Lặp Lại Ngắt Quãng (SM-2 Spaced Repetition)

### 5.1 Thuật toán SuperMemo-2 (SM-2)
- Khi học viên lật thẻ từ vựng và chấm điểm độ nhớ từ 1 đến 4:
  - **1 - Quên hoàn toàn (Again)**: `repetition = 0, interval = 1 ngày, easeFactor = max(1.3, easeFactor - 0.2)`
  - **2 - Khá chật vật (Hard)**: `interval = interval * 1.2, easeFactor = max(1.3, easeFactor - 0.15)`
  - **3 - Nhớ tốt (Good)**: `interval = repetition === 1 ? 6 : Math.round(interval * easeFactor)`
  - **4 - Rất dễ (Easy)**: `interval = Math.round(interval * easeFactor * 1.3), easeFactor += 0.15`
- Lưu trữ: `user_vocab_srs/${userId}` với trường `dueDate`.
- Giao diện: Bộ lọc học phần thông minh "Từ vựng cần ôn hôm nay (Due for Review)".

---

## 6. Chi Tiết Module 4: Chuỗi Ngày Học (Daily Streak & Heatmap)

### 6.1 Mô hình
```ts
export interface UserStreak {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  activityMap: Record<string, number>; // YYYY-MM-DD: số câu đã làm
}
```
- Khi hoàn thành bài làm bất kỳ (tối thiểu 5 câu): Kiểm tra ngày hôm nay và ngày học gần nhất để tăng `currentStreak`.
- Hiển thị widget ngọn lửa Streak 🔥 ở thanh Header / Navbar và lưới ô vuông hoạt động (Contribution Heatmap) tại `/profile`.

---

## 7. Chi Tiết Module 5: Mini Game Ghép Thẻ Tốc Độ (Speed Match)

### 7.1 Cơ chế hoạt động
- Lấy 6 từ vựng ngẫu nhiên từ học phần -> 12 thẻ (6 thẻ từ tiếng Anh, 6 thẻ nghĩa tiếng Việt).
- Người chơi click chọn 2 thẻ:
  - Nếu khớp: Cả hai thẻ đổi màu xanh, hiệu ứng fade-out và biến mất.
  - Nếu sai: Thẻ rung lắc nhẹ (CSS Shake Animation) và tự bỏ chọn sau 500ms.
- Bộ đếm thời gian tính bằng 1/10 giây, lưu kỷ lục nhanh nhất của người chơi vào LocalStorage/Firestore.

---

## 8. Kế Hoạch Triển Khai Phân Kỳ (Phased Roadmap)

| GIAI ĐOẠN | NỘI DUNG THỰC HIỆN | KẾT QUẢ ĐẦU RA |
| :--- | :--- | :---: |
| **Giai đoạn 1 (Hiện tại)** | **Xây dựng Sổ Tay Câu Sai (Smart Mistake Notebook)**: Service, Hooks thu thập câu sai tự động khi làm bài thi, Giao diện quản lý trong My Space, Chế độ ôn tập riêng câu sai. | Đầy đủ tính năng ghi nhận và luyện câu sai |
| &nbsp; | | |
| **Giai đoạn 2** | **Xây dựng Chế Độ Luyện Nghe Chép Chính Tả (Dictation)**: Mở rộng `StudyMode`, Component Dictation gõ chữ nghe Web Speech, thuật toán so khớp diff chữ. | Học viên luyện nghe chép câu TOEIC 0đ |
| &nbsp; | | |
| **Giai đoạn 3** | **Tích hợp Chuỗi Ngày Học (Daily Streak)** và **Lặp lại ngắt quãng (SM-2 SRS)** cho Flashcard. | Tăng retention rate và khả năng nhớ dài hạn |

---

## 9. Kịch Bản Kiểm Thử & Tiêu Chí Thành Công (Acceptance Criteria)

1. **Thu thập câu sai chính xác**:
   - Làm một đề thi, trả lời sai 3 câu -> Kết thúc bài thi, cả 3 câu được ghi nhận vào `services/mistake.service.ts` với đầy đủ đề bài, đáp án và lời giải.
2. **Không tạo bản ghi trùng lặp**:
   - Nếu làm sai lại câu hỏi đã có trong sổ tay, số lần sai `wrongCount` tăng lên 1 thay vì tạo bản ghi mới.
3. **Ôn tập độc lập**:
   - Bấm "Ôn tập câu sai" sẽ mở đúng giao diện làm bài chỉ chứa danh sách các câu hỏi chưa thành thạo.
4. **Không phát sinh chi phí**:
   - Không có bất kỳ lệnh gọi API bên ngoài nào tốn phí; dữ liệu lưu trữ gọn nhẹ và có cache cục bộ.
