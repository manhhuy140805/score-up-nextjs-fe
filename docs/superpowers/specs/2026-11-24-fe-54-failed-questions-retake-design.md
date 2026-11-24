# Technical Design Spec: FE-54 Chức năng Ôn luyện lại các Câu trả lời Sai (Retake Mistakes)

**Ticket:** FE-54: Exam — Chức năng Ôn luyện lại các Câu trả lời Sai (Retake Mistakes)  
**Module:** `exam`  
**Branch:** `feat/FE-54-failed-questions-retake`  
**Pull Request:** `[FE] FE-54 - Chức năng Ôn luyện lại các Câu trả lời Sai (Retake Mistakes)`  
**Labels:** `module: exam`, `type: feature`, `priority: medium`  
**Backend API liên quan:** `GET /api/v1/exam-results/:id/wrong-questions`, `POST /api/v1/exam-results`

---

## 1. Intent & The Why

Sau khi hoàn thành bài thi TOEIC hoặc bài kiểm tra từ vựng, giá trị học tập lớn nhất của học viên nằm ở việc phân tích và khắc phục các câu đã làm sai (Knowledge Gaps).
Ở dự án mẫu, màn hình kết quả thi (`ExamResultView`) có nút chức năng **"Luyện tập lại các câu sai"**. Khi học viên nhấp nút này, hệ thống tự động lọc danh sách các câu đã làm sai và khởi tạo ngay một phiên thi/học mới chỉ chứa tập câu hỏi sai đó.
Trong `score-up-toeic-fe`, nút bấm này đã có trên giao diện nhưng hàm `onRetakeWrongOnly` chưa được kết nối hoàn chỉnh vào luồng khởi tạo phiên thi riêng biệt.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **Kích hoạt luồng Ôn luyện câu sai từ màn hình Kết quả:**
  - Trong `ExamResultView.tsx`, khi `totalNeedingPractice > 0`, hiển thị nổi bật nút `"Luyện tập lại các câu sai ({totalNeedingPractice})"`.
  - Khi người dùng click, kích hoạt callback `onRetakeWrongOnly`.
- **Hỗ trợ chế độ thi phụ `mode=mistakes` trong `useExamSession`:**
  - Nhận tham số URL `filter=wrong` hoặc `mode=mistakes`.
  - Lọc mảng câu hỏi chỉ giữ lại các câu có ID nằm trong `wrongQuestionIds` của phiên trước đó (hoặc tải qua API `GET /api/v1/exam-results/:id/wrong-questions`).
  - Khởi tạo lại bài thi với số lượng câu hỏi bằng đúng số câu sai, reset câu trả lời và đồng hồ bấm giờ.
- **Tùy chọn ôn luyện qua Flashcard:**
  - Cho phép người học chọn ôn tập tập câu sai dưới dạng Flashcard lật thẻ để ghi nhớ trước khi làm lại trắc nghiệm.

### 2.2 Non-Goals
- Không ghi đè hoặc làm biến mất bản ghi kết quả bài thi chính thức ban đầu trong cơ sở dữ liệu.

### 2.3 Anti-Goals
- Không cho phép kích hoạt chế độ ôn câu sai nếu bài thi đạt điểm tuyệt đối 100% (0 câu sai).

---

## 3. Implementation Details

### 3.1 Flow Diagram
```mermaid
sequenceDiagram
    autonumber
    actor Student as Học viên
    participant ResultUI as ExamResultView
    participant SessionHook as useExamSession
    participant ExamRoom as ExamContent (/exam/[id])

    Student->>ResultUI: Bấm "Luyện tập lại các câu sai"
    ResultUI->>SessionHook: Gọi onRetakeWrongOnly()
    SessionHook->>SessionHook: Lọc questions list theo wrongQuestionIds
    SessionHook->>SessionHook: Reset userAnswers, timer, currentQuestionIndex = 0
    SessionHook-->>ExamRoom: Render lại phòng thi với tập câu sai
    ExamRoom-->>Student: Bắt đầu làm bài ôn luyện câu sai
```

---

## 4. Verification & Testing

1. **Test bài thi có câu sai:** Nộp bài thi có 3 câu sai -> Màn hình kết quả hiển thị nút `"Luyện tập lại các câu sai (3)"`.
2. **Test kích hoạt luyện tập:** Nhấp nút -> Phòng thi khởi động lại ngay với đúng 3 câu hỏi sai đó.
3. **Test bài thi đúng 100%:** Nộp bài đúng toàn bộ câu -> Nút luyện tập câu sai ẩn đi hoặc hiển thị trạng thái đã hoàn thành xuất sắc.
