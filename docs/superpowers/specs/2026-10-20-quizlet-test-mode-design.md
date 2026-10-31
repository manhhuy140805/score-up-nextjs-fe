# Design Spec: Chế Độ Bài Kiểm Tra Cuộn Dọc Toàn Diện (Quizlet-Style Test Mode)

* **Tài liệu**: `docs/superpowers/specs/2026-10-20-quizlet-test-mode-design.md`
* **Trạng thái**: Approved
* **Ngày tạo**: 2026-10-20
* **Tác giả**: Antigravity & User

---

## 1. Bối Cảnh & Mục Tiêu

### 1.1. Bối Cảnh
Hiện tại hệ thống học từ vựng có các chế độ học thẻ ghi nhớ (Flashcard), trắc nghiệm 2 chiều, tự luận và chép chính tả. Tuy nhiên, luồng làm bài hiện tại chủ yếu là chuyển từng câu (one-by-one pagination / carousel) với phản hồi tức thì (Instant Feedback) hoặc thi thử tính giờ cố định.

Người học có nhu cầu làm một **Bài kiểm tra tổng hợp toàn diện** (tương tự chế độ Test của Quizlet):
- Hiển thị danh sách câu hỏi trải dài từ trên xuống dưới dạng cuộn liên tục (Continuous Test Sheet).
- Cho phép người dùng làm bài tập trung từ câu đầu đến câu cuối và bấm **Nộp bài một lần** để chấm điểm và xem toàn bộ đáp án.
- Tự do tùy biến linh hoạt giữa **Trắc nghiệm (Multiple Choice)** và **Tự luận (Written / Essay)**.
- Tùy chỉnh ngôn ngữ trả lời: Tiếng Anh, Tiếng Việt hoặc Song ngữ.
- Số lượng câu hỏi cho mỗi dạng bài có thể chọn tối đa bằng số từ vựng trong học phần ($N$). Với học phần $N$ từ, người dùng có thể tạo bài kiểm tra tối đa lên đến $2 \times N$ câu (ví dụ 20 từ vựng $\rightarrow$ tối đa 20 câu trắc nghiệm + 20 câu tự luận = 40 câu tổng cộng).

### 1.2. Mục Tiêu Thiết Kế
1. **Trải nghiệm làm bài liền mạch (Continuous Test Sheet UX)**:
   - Giao diện dạng trang đề thi cuộn dọc hiện đại, trực quan, không bị phân tâm.
   - Hỗ trợ làm bài cả trên Desktop và Mobile.
2. **Cấu hình đề thi linh hoạt (Custom Test Configuration)**:
   - Modal thiết lập trực quan cho phép người dùng bật/tắt dạng bài, kéo số lượng câu hỏi độc lập (Trắc nghiệm: $0 \dots N$, Tự luận: $0 \dots N$), chọn ngôn ngữ trả lời, và tùy chọn xáo trộn đề thi.
3. **Nộp bài 1 lần & Chấm điểm thông minh (Single Submit & Smart Grading)**:
   - Thanh ghim đáy màn hình (Sticky Bottom Bar) theo dõi tiến độ câu đã làm và nút Nộp bài.
   - Cảnh báo xác nhận nếu còn câu chưa trả lời.
   - Chấm điểm tự luận thông minh: Bỏ qua chữ hoa/thường, chuẩn hóa khoảng trắng thừa, chấp nhận các biến thể nghĩa phân tách bởi dấu phẩy, chấm phẩy hoặc gạch chéo.
4. **Báo cáo kết quả & Xem lại trực quan (Graded Review & Retake)**:
   - Bảng tổng kết điểm số trên đầu trang với tỉ lệ %, số câu đúng/sai/chưa làm và thời gian làm bài.
   - Xem lại trực tiếp trên từng câu hỏi trong danh sách: làm nổi bật đáp án đã chọn/đã gõ và đáp án chính xác, kèm lời giải thích đầy đủ.
   - Tùy chọn làm lại nhanh: *Làm lại đề này*, *Luyện lại câu sai*, hoặc *Tạo bài kiểm tra mới*.
   - Lưu trữ lịch sử điểm thi vào Firebase qua `saveExamResult`.

---

## 2. Kiến Trúc Tổng Thể & Luồng Hoạt Động (Architecture & Data Flow)

```mermaid
flowchart TD
    subgraph Entry ["1. Trang Chi Tiết Học Phần (/test/[id])"]
        A["Click thẻ 'Kiểm tra' trong StudyModesSection"]
        B["ExamTestConfigModal (Cấu hình đề thi)"]
    end

    subgraph Router ["2. Điều Hướng URL"]
        C["/exam/[id]?mode=test&mcCount=20&essayCount=20&ansLang=both&shuffle=false"]
    end

    subgraph ExamSession ["3. Xử Lý Đề Thi (useExamSession.tsx)"]
        D["Question Generator (generateTestQuestions)"]
        E["Sinh M câu Trắc nghiệm + E câu Tự luận (Tối đa 2xN câu)"]
        F["Tạo distractors từ hybridDistractorService"]
    end

    subgraph ExamUI ["4. Giao Diện Làm Bài (/exam/[id])"]
        G["ExamTestSheetView (Danh sách câu hỏi cuộn dọc)"]
        H["Sticky Bottom Bar (Tiến độ: X/Total + Nút 'Nộp bài')"]
        I{"Bấm Nộp bài"}
        J["Confirm Modal (nếu còn câu chưa làm)"]
    end

    subgraph Grading ["5. Chấm Điểm & Xem Lại"]
        K["Smart Grading Engine (MC Index + Multi-meaning Essay Matching)"]
        L["Score Summary Banner (Điểm %, Đúng, Sai, Thời gian)"]
        M["Inline Review Sheet (Tô màu đúng/sai, đáp án chuẩn, giải thích)"]
        N["Lưu kết quả Firebase (saveExamResult)"]
        O["Nút: Làm lại đề này / Luyện câu sai / Tạo đề mới"]
    end

    A --> B
    B -- "Bắt đầu làm bài" --> C
    C --> D
    D --> E --> F --> G
    G --> H
    H --> I
    I --> J
    J -- "Xác nhận nộp" --> K
    K --> L
    K --> M
    K --> N
    L --> O
```

---

## 3. Thiết Kế Chi Tiết Từng Thành Phần

### 3.1. Modal Cấu Hình Đề Thi (`ExamTestConfigModal`)
Modal hiển thị khi người dùng click vào thẻ "Kiểm tra" trên trang chi tiết học phần:
* **Thông tin hiển thị**:
  - Tiêu đề: *Thiết lập bài kiểm tra*.
  - Tên học phần và tổng số từ vựng sẵn có ($N$ từ).
* **Các trường điều khiển**:
  - **Khối 1: Loại câu hỏi & Số lượng**:
    - Checkbox `[✓] Trắc nghiệm` kèm Stepper `[-] [Ô nhập số] [+]` (Giá trị: $1 \dots N$, mặc định = $\min(N, 20)$).
    - Checkbox `[✓] Tự luận (Viết)` kèm Stepper `[-] [Ô nhập số] [+]` (Giá trị: $1 \dots N$, mặc định = $\min(N, 20)$).
    - Ràng buộc: Không được bỏ chọn cả hai loại câu hỏi cùng lúc (bắt buộc tổng số câu $\ge 1$).
    - Badge tổng cộng: `Tổng cộng: M + E câu` (nổi bật, tự động cập nhật khi đổi số lượng).
  - **Khối 2: Trả lời bằng (Ngôn ngữ đáp án)**:
    - 3 lựa chọn (Segmented Control / Radio Buttons):
      - `Tiếng Anh`: Câu hỏi hiển thị nghĩa Tiếng Việt $\rightarrow$ Trả lời bằng từ vựng Tiếng Anh.
      - `Tiếng Việt`: Câu hỏi hiển thị từ Tiếng Anh $\rightarrow$ Trả lời bằng nghĩa Tiếng Việt.
      - `Cả hai (Song ngữ)`: Xáo trộn ngẫu nhiên câu hỏi 2 chiều.
  - **Khối 3: Tùy chọn hiển thị**:
    - Switch Toggle: `Xáo trộn thứ tự câu hỏi`:
      - `Tắt` (Mặc định): Tách biệt thành các phần rõ ràng (*Phần 1: Trắc nghiệm*, *Phần 2: Tự luận*).
      - `Bật`: Trộn ngẫu nhiên câu trắc nghiệm và câu tự luận đan xen nhau.
* **Hành động**:
  - Nút `Hủy`: Đóng modal.
  - Nút `Bắt đầu làm bài (X câu)`: Chuyển hướng tới `/exam/[id]?mode=test&mcCount=...&essayCount=...&ansLang=...&shuffle=...`.

---

### 3.2. Thuật Toán Sinh Câu Hỏi Đề Thi (`generateTestQuestions`)
Nằm trong `features/exam/utils/testQuestionGenerator.ts`:
* **Đầu vào**:
  - Danh sách câu hỏi gốc từ vựng `rawQuestions: Question[]` (gồm $N$ từ vựng).
  - `mcCount: number` ($0 \le mcCount \le N$).
  - `essayCount: number` ($0 \le essayCount \le N$).
  - `ansLang: "en" | "vi" | "both"`.
  - `shuffle: boolean`.
* **Quy trình sinh**:
  1. **Tạo câu Trắc nghiệm ($M$ câu)**:
     - Lấy $M$ từ vựng ngẫu nhiên từ danh sách $N$ từ (sử dụng thuật toán Fisher-Yates xáo trộn).
     - Với mỗi từ vựng: Xác định chiều hỏi (Anh $\rightarrow$ Việt, Việt $\rightarrow$ Anh hoặc xen kẽ nếu là `both`).
     - Sinh 3 đáp án nhiễu bằng `generateEnglishDistractors` hoặc `generateVietnameseDistractors` từ `hybridDistractorService`.
     - Trộn ngẫu nhiên vị trí đáp án đúng vào 4 lựa chọn A, B, C, D.
     - Đặt `questionType: "mc"`.
  2. **Tạo câu Tự luận ($E$ câu)**:
     - Lấy $E$ từ vựng ngẫu nhiên từ danh sách $N$ từ.
     - Xác định chiều hỏi tùy theo `ansLang`.
     - Xác định `expectedAnswer`: nếu trả lời bằng Tiếng Anh thì là `targetWord`, nếu Tiếng Việt thì là `targetMeaning`.
     - Đặt `questionType: "essay"`.
  3. **Tổ chức danh sách & Đánh số**:
     - Nếu `shuffle === true`: Trộn toàn bộ $(M + E)$ câu ngẫu nhiên.
     - Nếu `shuffle === false`: Gom toàn bộ câu Trắc nghiệm lên trước, toàn bộ câu Tự luận về sau; gán `sectionTitle` tương ứng (*Phần 1: Trắc nghiệm*, *Phần 2: Tự luận*).
     - Đánh số thứ tự liên tục `itemIndex: 1 ... (M + E)`.

---

### 3.3. Cơ Chế Chấm Điểm Thông Minh (`gradeTestSubmission`)
1. **Trắc nghiệm (`questionType === "mc"`)**:
   - So khớp chỉ số lựa chọn: `userChoice === question.answer`.
   - Đúng khi người dùng chọn đúng index phương án chuẩn.
2. **Tự luận (`questionType === "essay"`)**:
   - Chuẩn hóa chuỗi người dùng nhập:
     ```ts
     const clean = (str: string) => str.trim().toLowerCase().replace(/\s+/g, " ");
     ```
   - Hỗ trợ đa nghĩa (Multi-meaning Tolerance):
     - Tách `expectedAnswer` theo các ký tự phân tách phổ biến: `[,;/]`.
     - Tạo danh sách các biến thể hợp lệ (ví dụ: `"đột ngột, bất ngờ"` $\rightarrow$ `["đột ngột", "bất ngờ", "đột ngột bất ngờ"]`).
     - Câu trả lời của người dùng được tính là ĐÚNG nếu trùng khớp với bất kỳ biến thể hợp lệ nào (hoặc trùng với toàn bộ chuỗi gốc).
3. **Tổng hợp kết quả**:
   - `totalQuestions = M + E`.
   - `correctCount`, `wrongCount`, `unansweredCount`.
   - `scorePercentage = Math.round((correctCount / totalQuestions) * 100)`.

---

### 3.4. Giao Diện Danh Sách Cuộn Dọc (`ExamTestSheetView`)
Được nhúng vào `/exam/[id]/page.tsx` khi `activeMode === "test"`:
* **Header bài thi**:
  - Tên học phần, huy hiệu `Bài kiểm tra`.
  - Bộ đếm thời gian trôi qua (`00:00`).
  - Nút điều chỉnh cỡ chữ (`sm` | `md` | `lg`).
  - Nút Thoát bài thi (có modal cảnh báo).
* **Nội dung câu hỏi (Vertical Question List)**:
  - Nếu `!shuffle`: Có dải phân cách tiêu đề phần (*Phần 1: Trắc nghiệm - M câu*, *Phần 2: Tự luận - E câu*).
  - Mỗi thẻ câu hỏi (`ExamTestSheetCard`):
    - Dải đầu thẻ: Số thứ tự `Câu 1`, Badge dạng bài (`Trắc nghiệm` / `Tự luận`), Badge chiều (`Anh - Việt` / `Việt - Anh`), nút Loa phát âm (nếu câu hỏi là từ Tiếng Anh).
    - Văn bản câu hỏi: To rõ, dễ đọc.
    - Khu vực trả lời:
      - *Trắc nghiệm*: 4 nút bấm phương án (A, B, C, D). Khi chọn: Viền xanh đậm `border-[var(--color-primary)]`, nền xanh nhạt, icon radio checked.
      - *Tự luận*: Ô `input` viền sạch, placeholder *"Nhập câu trả lời của bạn..."*. Tự động lưu giá trị vào state câu trả lời.
* **Thanh ghim đáy màn hình (Sticky Bottom Bar)**:
  - Ghim cố định ở đáy, nền mờ `backdrop-blur-md` viền trên xám nhạt:
    - Trái: Huy hiệu `Đã trả lời: X / Total câu` kèm thanh tiến độ mỏng.
    - Phải: Nút chính **"Nộp bài"** (Primary CTA, màu xanh chủ đạo `var(--color-primary)`).
* **Hộp thoại xác nhận nộp bài**:
  - Nếu còn câu chưa trả lời: *"Bạn còn Y câu hỏi chưa hoàn thành. Bạn có chắc chắn muốn nộp bài không?"* $\rightarrow$ Nút: `Tiếp tục làm` / `Nộp luôn`.
  - Nếu đã hoàn thành 100%: Xác nhận nhanh nộp bài.

---

### 3.5. Trạng Thái Chấm Điểm & Xem Lại Kết Quả (Graded Review State)
Sau khi nộp bài thành công:
1. Hệ thống cuộn mượt về đầu trang.
2. Ẩn Sticky Bottom Bar làm bài, chuyển sang chế độ Xem lại (Review Mode).
3. **Bảng tổng kết điểm (Score Summary Banner)** ở đầu trang:
   - Điểm số % lớn, số câu đúng `X/Total`, thời gian hoàn thành.
   - 3 khối chỉ số: `X Đúng` (xanh lá), `Y Sai` (đỏ), `Z Chưa làm` (xám nhạt).
   - 3 nút hành động tiện lợi:
     - 🔁 **Làm lại đề này**: Reset đáp án, giữ nguyên các câu hỏi, cuộn lên đầu để làm lại.
     - 🎯 **Luyện câu sai**: Lọc các câu làm sai để tạo bài kiểm tra nhanh.
     - ⚙️ **Tạo bài kiểm tra mới**: Mở lại `ExamTestConfigModal` để đổi cấu hình.
4. **Hiển thị trực quan trên từng câu hỏi**:
   - Thẻ câu hỏi hiển thị dải màu trạng thái: Xanh lá (Đúng), Đỏ (Sai / Chưa làm).
   - Với Trắc nghiệm:
     - Phương án người dùng chọn: Nếu đúng hiện nền xanh lá, nếu sai hiện nền đỏ.
     - Phương án đúng: Luôn được tô sáng màu xanh lá kèm dấu check `✓`.
   - Với Tự luận:
     - Hiển thị nội dung người dùng đã gõ: `Bạn đã nhập: "..."`.
     - Hiển thị đáp án chuẩn xác bên dưới: `Đáp án chính xác: "..."`.
   - Hộp giải thích (Explanation Box): Luôn hiển thị đầy đủ ngữ nghĩa, từ loại, phiên âm và nút nghe phát âm.
5. **Lưu lịch sử bài thi**:
   - Gọi `saveExamResult` với `score`, `totalQuestions`, `answers`, `timeSpent` để lưu vào Firebase.

---

## 4. Danh Sách Tệp Cần Tạo Mới & Chỉnh Sửa

| Tệp tin | Trạng thái | Nhiệm vụ |
|---------|------------|----------|
| `types/index.ts` | Sửa | Bổ sung `"test"` vào `StudyMode`; khai báo interface `TestConfig` |
| `features/exam/types/index.ts` | Sửa | Khai báo các kiểu dữ liệu cho câu hỏi bài test tổng hợp |
| `features/exam/utils/testQuestionGenerator.ts` | Tạo mới | Thuật toán sinh câu hỏi kết hợp Trắc nghiệm + Tự luận (tối đa $2 \times N$ câu) |
| `features/exam/utils/smartGrading.ts` | Tạo mới | Cơ chế chấm điểm linh hoạt cho trắc nghiệm & tự luận đa nghĩa |
| `features/exam/components/ExamTestConfigModal.tsx` | Tạo mới | Modal giao diện thiết lập bài kiểm tra |
| `features/exam/components/ExamTestSheetView.tsx` | Tạo mới | Giao diện danh sách câu hỏi cuộn dọc + Sticky Bar + Graded Review |
| `features/exam/components/index.ts` | Sửa | Export các component mới |
| `features/exam/hooks/useExamSession.tsx` | Sửa | Xử lý tham số URL `mode=test`, tích hợp generator và submit một lần |
| `app/exam/[id]/page.tsx` | Sửa | Render `ExamTestSheetView` khi `activeMode === "test"` |
| `components/StudyModesSection.tsx` | Sửa | Gắn sự kiện mở `ExamTestConfigModal` khi click thẻ "Kiểm tra" |
| `app/test/[id]/page.tsx` | Sửa | Mở `ExamTestConfigModal` cho học phần từ vựng |

---

## 5. Kế Hoạch Kiểm Thử & Xác Minh (Testing & Verification)

1. **Kiểm thử logic sinh đề (`testQuestionGenerator.test.ts`)**:
   - Kiểm tra sinh $M$ câu trắc nghiệm + $E$ câu tự luận từ bộ từ vựng $N$ từ.
   - Kiểm thử giới hạn tối đa: $N = 20 \rightarrow$ Sinh đủ 40 câu ($20 \text{ MC} + 20 \text{ Essay}$).
   - Kiểm thử các chiều ngôn ngữ: `en`, `vi`, `both`.
   - Kiểm thử xáo trộn (`shuffle = true` vs `shuffle = false`).
2. **Kiểm thử logic chấm điểm (`smartGrading.test.ts`)**:
   - Trắc nghiệm: đúng index = đúng, sai index = sai.
   - Tự luận: Không phân biệt hoa/thường (`Apple` = `apple`).
   - Tự luận: Bỏ qua khoảng trắng thừa (`  hello   ` = `hello`).
   - Tự luận: Đa nghĩa phân tách bởi dấu phẩy (`đột ngột, bất ngờ` $\rightarrow$ gõ `đột ngột` hoặc `bất ngờ` đều đúng).
3. **Kiểm thử trải nghiệm người dùng (E2E / Flow Verification)**:
   - Mở modal cấu hình từ trang chi tiết học phần.
   - Thay đổi thanh trượt / stepper số lượng câu hỏi và ngôn ngữ.
   - Bắt đầu bài thi $\rightarrow$ kiểm tra giao diện cuộn dọc, làm bài trắc nghiệm và gõ bài tự luận.
   - Kiểm tra Sticky Bottom Bar cập nhật tiến độ câu đã làm.
   - Bấm nộp bài khi chưa làm hết $\rightarrow$ hiện modal xác nhận.
   - Xác nhận nộp bài $\rightarrow$ chấm điểm chuẩn xác, hiển thị Score Summary Banner và các thẻ câu hỏi được tô màu đúng/sai rõ ràng.
   - Bấm *Làm lại đề này* và *Luyện câu sai*.
4. **Kiểm tra biên dịch & mã nguồn**:
   - `npx tsc --noEmit` đạt 0 lỗi TypeScript.
   - `npm run build` thành công hoàn toàn.
