# Technical Design Spec: FE-29 Nộp Bài thi TOEIC & Nhận Điểm Tự động

**Ticket:** FE-29: Exam — Nộp Bài thi TOEIC & Nhận Điểm Tự động  
**Module:** `exam`  
**Branch:** `feat/FE-29-exam-submit-auto-scoring`  
**Pull Request:** `[FE] FE-29 - Nộp Bài thi TOEIC & Nhận Điểm Tự động`  
**Labels:** `module: exam`, `type: feature`, `priority: high`  
**Backend API tương ứng:** `POST /api/v1/exam-results`

---

## 1. Intent & The Why

Trước đây, khi người dùng hoàn thành bài thi TOEIC trên hệ thống, kết quả được tính sơ sài trực tiếp tại client (`solvedQuestionIds.size / total`) rồi ghi thẳng vào Firebase Firestore (`collection(db, "exam_results")`). Cơ chế này tồn tại 3 nhược điểm lớn:
1. **Không phản ánh chuẩn năng lực TOEIC:** TOEIC thực tế không tính điểm theo phần trăm đơn thuần mà quy đổi sang barem điểm chuẩn ETS/IIG (Nghe: 5–495, Đọc: 5–495, Tổng điểm: 10–990).
2. **Lộ đáp án & gian lận:** Chấm điểm hoàn toàn ở client dễ bị can thiệp và không thể đối chiếu chuẩn hóa.
3. **Phụ thuộc Firebase Client SDK:** Gây lỗi phân mảnh dữ liệu, không đồng bộ với Backend REST API tập trung của dự án ScoreUp.

Mục tiêu của **FE-29** là chuyển đổi toàn bộ luồng nộp bài và chấm điểm sang REST API `POST /api/v1/exam-results`, nhận kết quả chi tiết theo barem chuẩn ETS, và hiển thị bảng điểm 3 cột TOEIC (Nghe | Đọc | Tổng) nổi bật tại trung tâm màn hình kết quả.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Xây dựng service chuyên trách `services/exam-result.service.ts` cung cấp hàm `submitExamResult` gọi `POST /api/v1/exam-results` với payload `{ testId, answers, timeSpentSeconds, mode }`.
- Nhận kết quả chấm điểm chuẩn từ Backend bao gồm: `listeningScore` (5–495), `readingScore` (5–495), `totalScore` (10–990), `accuracyPct`, danh sách câu hỏi đã chấm (`gradedQuestions`), và thời gian làm bài.
- Cập nhật [useExamSession.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/hooks/useExamSession.tsx) để khi nộp bài sẽ gửi request lên Backend và lưu kết quả trả về vào state `submittedResult`.
- Cập nhật [ResultSummaryCard.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ResultSummaryCard.tsx) để ưu tiên hiển thị **Bảng điểm TOEIC 3 Cột (Nghe 5–495 | Đọc 5–495 | Tổng 10–990)** ở vị trí trung tâm đối với bài thi TOEIC (`real_exam` / `standard_mc`). Vẫn giữ vòng tròn % đối với các chế độ học từ vựng/flashcard.
- Loại bỏ hoàn toàn các lời gọi Firestore `collection(db, "exam_results")` trong [services/exam.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/exam.service.ts).
- Đảm bảo 100% unit tests pass, zero lỗi TypeScript compilation.

### 2.2 Non-Goals
- Không thay đổi thuật toán xếp loại flashcard hoặc thuật toán text match trong chế độ tự luận (dictation/meaning essay).
- Không can thiệp vào giao diện ngân hàng đề thi hoặc chi tiết bài thi đã hoàn thành ở các ticket khác (FE-25, FE-26).

### 2.3 Anti-Goals
- **Không giữ lại bất kỳ query Firestore nào** liên quan đến `exam_results`.
- **Không chặn người dùng** nếu backend offline hoặc lỗi mạng: Cung cấp thuật toán fallback tính điểm TOEIC cơ bản ở Client và lưu `localStorage` để học viên không bị mất kết quả thi.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size:** Product code diff ≤ 400 lines, tổng số file ≤ 15.
- **No Direct Firebase:** 100% chuyển sang gọi qua `api.post` từ `lib/api-client.ts`.
- **UI Responsiveness:** Bảng điểm 3 cột phải hiển thị hoàn hảo trên cả Mobile (375px) và Desktop (1280px+).

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tách module `services/exam-result.service.ts` + Bảng điểm TOEIC 3 Cột tích hợp trực tiếp vào Thẻ Tổng kết
- **Mô tả:** 
  - Tạo service độc lập `services/exam-result.service.ts` với `submitExamResult` và `fetchUserExamResults`.
  - Re-export các hàm từ `services/exam.service.ts` để giữ tương thích ngược 100%.
  - Bảng điểm TOEIC 3 cột đặt trực tiếp ở vị trí trung tâm của [ResultSummaryCard.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ResultSummaryCard.tsx).
- **Ưu điểm:** Phù hợp nguyên tắc Single Responsibility, tách bạch rõ ràng, diff tinh gọn (~260 dòng), giao diện kết quả chuẩn ETS trực quan.
- **Nhược điểm:** Cần bổ sung interface `ExamResultResponse` và fallback chuẩn trong types.

### Phương án 2: Ghép trực tiếp vào `exam.service.ts` + Modal Popup kết quả
- **Mô tả:** Viết nối trực tiếp vào `exam.service.ts`, giữ nguyên vòng tròn % và mở thêm Modal chúc mừng khi nộp bài.
- **Lý do loại bỏ:** `exam.service.ts` sẽ bị phình to (>450 dòng); hiển thị modal che mất danh sách câu hỏi làm ngắt quãng trải nghiệm xem lại bài thi của học viên.

---

## 5. Detailed Technical Specifications

### 5.1 REST API & Payload Structure
- **Endpoint:** `POST /api/v1/exam-results`
- **Request Payload (`SubmitExamPayload`):**
  ```typescript
  export interface SubmitExamPayload {
    testId: string;
    answers: Record<number, number | string>;
    timeSpentSeconds: number;
    mode: string;
    testTitle?: string;
    totalQuestions?: number;
  }
  ```
- **Response Structure (`ExamResultResponse`):**
  ```typescript
  export interface ExamResultResponse {
    id: string;
    testId: string;
    testTitle?: string;
    listeningScore: number; // 5 - 495
    readingScore: number;   // 5 - 495
    totalScore: number;     // 10 - 990
    score: number;          // Tổng số câu đúng
    totalQuestions: number; // Tổng số câu hỏi
    accuracyPct: number;    // Tỉ lệ % chính xác
    timeSpentSeconds: number;
    completedAt: string;
    gradedQuestions?: Array<{
      id: number;
      isCorrect: boolean;
      userAnswer: number | string;
      correctAnswer: number | string;
      explanation?: string;
    }>;
  }
  ```

### 5.2 Local Storage Fallback & Client TOEIC Estimator
Khi backend tạm thời không phản hồi hoặc offline, hàm `calculateToeicScoreFallback(listeningCorrect, readingCorrect)` sẽ ước lượng điểm chuẩn ETS:
- Điểm nghe: $\approx \min(495, \max(5, \text{round}(\frac{\text{correctL}}{100} \times 490 + 5)))$
- Điểm đọc: $\approx \min(495, \max(5, \text{round}(\frac{\text{correctR}}{100} \times 490 + 5)))$
- Tổng điểm: $\text{listeningScore} + \text{readingScore}$ (10–990).
Sau đó lưu vào `localStorage.setItem('scoreup_user_results_${userId}', ...)` để bảo vệ dữ liệu học viên.

### 5.3 UI Design: Bảng điểm TOEIC 3 Cột ([ResultSummaryCard.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ResultSummaryCard.tsx))
Dành riêng cho bài thi TOEIC (`activeMode === "standard_mc"` hoặc `testData.moduleType === "real_exam"`):
- **Cột 1 (Listening):**
  - Icon: Tai nghe `Headphones` màu xanh dương (`#2563EB`).
  - Điểm số: 5 – 495 lớn bản, font số numeric đậm nét.
  - Phụ đề: Số câu đúng / 100 câu.
- **Cột 2 (Reading):**
  - Icon: Cuốn sách `BookOpen` màu tím (`#7C3AED`).
  - Điểm số: 5 – 495 lớn bản.
  - Phụ đề: Số câu đúng / 100 câu.
- **Cột 3 (Total Score - Nổi bật nhất):**
  - Background nhẹ nhàng nổi bật (`bg-amber-50 border-amber-200`).
  - Icon: Cúp vô địch / Huy hiệu `Award` màu vàng gold (`#D97706`).
  - Điểm số: 10 – 990 to nổi bật (`text-[#0B2F64]`).
  - Badge trình độ: e.g. "Mục tiêu 650+", "Mục tiêu 800+".

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/exam-result.test.ts`)**
   - Mock `api.post` và `api.get`.
   - Kiểm thử `submitExamResult` thành công, unwrap envelope `{ data }`, xử lý lỗi và fallback offline.
   - Kiểm thử `fetchUserExamResults`.
2. **Task 2: Triển khai Service & Loại bỏ Firestore**
   - Viết [services/exam-result.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/exam-result.service.ts).
   - Xóa bỏ toàn bộ Firestore calls trong [services/exam.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/exam.service.ts).
   - Cập nhật [services/index.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/index.ts).
3. **Task 3: Tích hợp vào `useExamSession.tsx` & `ResultSummaryCard.tsx`**
   - Gọi `submitExamResult` trong `handleFinishExam` và `handleSubmitTestSheet`.
   - Truyền `examResultData` xuống [ExamResultView.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ExamResultView.tsx) và [ResultSummaryCard.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ResultSummaryCard.tsx).
   - Render bảng điểm TOEIC 3 cột chuẩn ETS.
4. **Task 4: Kiểm thử toàn diện & Tạo PR**
   - `npx tsc --noEmit` & `npm test` (toàn bộ 270+ tests pass).
   - Kiểm tra `git diff --stat origin/main...HEAD`.
   - Đẩy branch và tạo PR `[FE] FE-29 - Nộp Bài thi TOEIC & Nhận Điểm Tự động`.
