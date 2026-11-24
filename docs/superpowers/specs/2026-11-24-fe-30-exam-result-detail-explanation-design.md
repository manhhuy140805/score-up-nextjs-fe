# Technical Design Spec: FE-30 Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án

**Ticket:** FE-30: Exam — Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án  
**Module:** `exam`  
**Branch:** `feat/FE-30-exam-result-detail-explanation`  
**Pull Request:** `[FE] FE-30 - Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án`  
**Labels:** `module: exam`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `GET /api/v1/exam-results/:id`

---

## 1. Intent & The Why

Sau khi học viên hoàn thành một bài thi TOEIC hoặc khi vào trang Profile xem lại lịch sử các bài thi đã làm, họ cần xem báo cáo chi tiết:
1. **Tra cứu lại bảng điểm ETS:** Nghe (5–495), Đọc (5–495), Tổng điểm (10–990) và tỉ lệ làm đúng.
2. **Đối chiếu từng câu hỏi:** Xem lại câu nào làm đúng, câu nào làm sai, đáp án mình đã chọn là gì, và đáp án chuẩn là gì.
3. **Giải thích chi tiết & Audio nghe lại:** Với các câu hỏi phần Nghe (Part 1–4), học viên cần nút phát âm thanh để nghe lại đoạn audio kèm hộp hiển thị Transcript (lời thoại) và lời giải thích chi tiết để rút kinh nghiệm.

Mục tiêu của **FE-30** là bổ sung endpoint `GET /api/v1/exam-results/:id`, tạo trang xem kết quả độc lập tại `/test-result/[id]/page.tsx`, nâng cấp component [ResultQuestionItem.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ResultQuestionItem.tsx) hỗ trợ audio & transcript, đồng thời gắn nút *"Xem chi tiết"* trong lịch sử Profile ([ProfileStatsTab.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/profile/components/ProfileStatsTab.tsx)).

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Bổ sung hàm `fetchExamResultById(id: string)` trong [services/exam-result.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/exam-result.service.ts) gọi `GET /api/v1/exam-results/:id` (URI-encoded), unwrap envelope response, và fallback sang `localStorage` nếu offline.
- Tạo trang Client Component chuyên trách tại `app/test-result/[id]/page.tsx`:
  - Lấy `resultId` từ URL params.
  - Tải chi tiết kết quả qua `fetchExamResultById(id)`.
  - Tải đề thi tương ứng qua `fetchTestById(testId)`.
  - Tái sử dụng `ExamResultView` để hiển thị đồng bộ Bảng điểm TOEIC 3 Cột và bộ lọc câu hỏi (Tất cả / Đúng / Sai / Chưa làm).
- Nâng cấp [ResultQuestionItem.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ResultQuestionItem.tsx):
  - Thêm nút Audio Play/Pause nghe lại từng câu (Part 1–4) sử dụng audio player hoặc TTS speech fallback.
  - Thêm hộp Transcript (lời thoại bài nghe) có thể đóng/mở hoặc hiển thị rõ ràng bên cạnh lời giải thích.
- Cập nhật [ProfileStatsTab.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/profile/components/ProfileStatsTab.tsx):
  - Thêm nút *"Xem chi tiết"* dẫn đến `/test-result/${result.id || result.testId}`.
- 100% unit tests pass, zero lỗi TypeScript compilation, không phụ thuộc Firebase Client SDK.

### 2.2 Non-Goals
- Không thay đổi logic nộp bài ở FE-29 (`submitExamResult`).
- Không chỉnh sửa bảng phân tích tổng hợp Admin results (thuộc module Admin).

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, ...)`).
- **Không duplicate UI:** Tận dụng tối đa `ExamResultView` và `ResultSummaryCard` đã hoàn thiện ở FE-29, tránh viết thêm 300+ dòng code giao diện trùng lặp.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size:** Product code diff ≤ 400 lines, tổng số files ≤ 15.
- **Backend API:** `GET /api/v1/exam-results/:id`.
- **URL Routing:** `/test-result/[id]`.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tạo trang `/test-result/[id]/page.tsx` tái sử dụng `ExamResultView` + Nâng cấp Audio Player & Transcript trong `ResultQuestionItem`
- **Mô tả:** 
  - Tạo route mới `app/test-result/[id]/page.tsx`.
  - Tải kết quả bài thi qua `fetchExamResultById(id)`.
  - Nâng cấp `ResultQuestionItem.tsx` với audio player & transcript.
  - Gắn liên kết trong `ProfileStatsTab.tsx`.
- **Ưu điểm:** Tách bạch sạch sẽ giữa màn hình thi và màn hình xem báo cáo; URL dễ share; tái sử dụng toàn bộ logic lọc và bảng điểm TOEIC 3 cột đã được kiểm chứng; diff tinh gọn (~220 lines).

### Phương án 2: Tái sử dụng URL phòng thi `/test/[id]?resultId=...`
- **Mô tả:** Không tạo route mới, mở kết quả bằng query param trong `app/test/[id]/page.tsx`.
- **Lý do loại bỏ:** Gộp lẫn logic làm bài tính giờ và xem lại lịch sử vào cùng một route; URL cồng kềnh khó chia sẻ; code trong `app/test/[id]/page.tsx` sẽ phức tạp thêm nhiều điều kiện rẽ nhánh.

---

## 5. Detailed Technical Specifications

### 5.1 Service Implementation: `fetchExamResultById`
- **Signature:** `fetchExamResultById(id: string): Promise<ExamResultResponse | null>`
- **Endpoint:** `GET /api/v1/exam-results/:id`
- **Logic:**
  1. Kiểm tra `id.trim()`, mã hóa URI `encodeURIComponent(cleanId)`.
  2. Gửi request `api.get<ExamResultResponse | { data: ExamResultResponse }>('/exam-results/' + encodedId)`.
  3. Unwrap envelope `{ data }` nếu có.
  4. Nếu Backend lỗi hoặc offline, fallback tìm kiếm trong `localStorage` (`scoreup_user_results_*`).

### 5.2 Page Component: `app/test-result/[id]/page.tsx`
- Nhận dynamic param `id` qua `useParams()`.
- State: `result: ExamResultResponse | null`, `testData: ToeicTest | null`, `loading: boolean`, `error: string | null`.
- Effect:
  1. Gọi `fetchExamResultById(id)`.
  2. Dùng `result.testId` gọi `fetchTestById(result.testId)` để lấy danh sách câu hỏi gốc và audio/transcript.
  3. Xây dựng `originalQuestionsList` và mapping `userAnswers`.
  4. Render `ExamResultView` kèm nút quay lại Profile hoặc thi lại đề thi.

### 5.3 Component Enhancement: `ResultQuestionItem.tsx`
- Nhận diện câu hỏi có audio (`q.audioUrl` hoặc `q.audioText` hoặc Part 1–4):
  - Hiển thị nút bấm phát âm thanh với icon `Volume2` / `Play` / `Pause`.
- Nhận diện câu hỏi có transcript / lời thoại (`q.transcript` hoặc `q.dialogue`):
  - Hiển thị khối Transcript đóng khung tinh tế màu xanh/xám, có nhãn rõ ràng để học viên đọc lại ngữ cảnh đối thoại.

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/exam-result-detail.test.ts`)**
   - Test `fetchExamResultById` với API success, envelope unwrap, URI encoding, và offline localStorage fallback.
2. **Task 2: Service Implementation (`services/exam-result.service.ts`)**
   - Thêm `fetchExamResultById` vào `exam-result.service.ts` và re-export tại `services/index.ts`.
3. **Task 3: Page & UI Components (`app/test-result/[id]/page.tsx`, `ResultQuestionItem.tsx`, `ProfileStatsTab.tsx`)**
   - Tạo trang `app/test-result/[id]/page.tsx`.
   - Nâng cấp audio & transcript trong `ResultQuestionItem.tsx`.
   - Gắn nút *"Xem chi tiết"* tại `ProfileStatsTab.tsx`.
4. **Task 4: Full Verification & PR Creation**
   - Run `npm test`, `npx tsc --noEmit`.
   - Check diff limit (≤ 15 files, ≤ 400 lines diff) và tạo PR.
