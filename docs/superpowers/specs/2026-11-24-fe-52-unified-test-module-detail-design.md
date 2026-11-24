# Technical Design Spec: FE-52 Khôi phục Kiến trúc Điều hướng & Trang Chi tiết Bài thi / Học phần Hợp nhất (/test/[id])

**Ticket:** FE-52: Navigation — Khôi phục Trang Chi tiết Bài thi / Học phần Hợp nhất (/test/[id])  
**Module:** `test-detail` / `studymodes`  
**Branch:** `feat/FE-52-unified-test-module-detail`  
**Pull Request:** `[FE] FE-52 - Khôi phục Trang Chi tiết Bài thi / Học phần Hợp nhất (/test/[id])`  
**Labels:** `module: test-detail`, `type: architecture`, `priority: critical`  
**Backend API liên quan:** `GET /api/v1/tests/:id`, `GET /api/v1/study-modules/:id`, `POST /api/v1/bookmarks/toggle`

---

## 1. Intent & The Why

Trong dự án mẫu (`score-up-nextjs-firebase`), trang `/test/[id]` là **Unified Test / Module Detail** hợp nhất:
1. Đóng vai trò làm trang chi tiết trung tâm cho cả đề thi TOEIC và học phần từ vựng cá nhân/cộng đồng thông qua hook `useUnifiedTestDetail`.
2. Có khung xem trước thẻ lật 3D tương tác (`FlashcardPreview`), lưới khởi động 6 chế độ học (`StudyModesSection`), và danh sách từ vựng/câu hỏi hiển thị linh hoạt dưới 3 chế độ xem (`Cards`, `Table`, `Compact`) kèm thanh tìm kiếm tức thời và phát âm audio.
3. Khi người dùng bấm "Làm bài kiểm tra", hệ thống điều hướng vào phòng thi chuẩn tại `/exam/[id]`.

Tuy nhiên, trong `score-up-toeic-fe`, tuyến đường `/test/[id]` đã bị ghi đè thành phòng làm bài thi (`ToeicTestRoomContent`), còn trang chi tiết bị đẩy sang `/test-detail/[id]`. Điều này dẫn đến sự cố lệch luồng:
- Khi người dùng bấm vào học phần `/module/[id]`, hệ thống redirect về `/test/[id]` và ném thẳng học viên vào phòng thi thay vì mở trang chi tiết học phần.
- Trang `/test-detail/[id]` hiện chỉ hiển thị ma trận Part 1-7 của đề thi TOEIC mà không có thẻ Flashcard tương tác, không có danh sách từ vựng đa chế độ xem và không hỗ trợ các học phần của người dùng.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **Di chuyển phòng thi về đúng vị trí `/exam/[id]`:**
  - Đảm bảo toàn bộ logic làm bài thi (TOEIC real exam, Quizlet Test Sheet cuộn dọc, Trắc nghiệm tính giờ, Match Game) tập trung tại `app/exam/[id]/page.tsx`.
- **Khôi phục trang `/test/[id]` thành Unified Test Detail:**
  - Khôi phục `app/test/[id]/page.tsx` sử dụng `UnifiedTestDetailContent` và hook `useUnifiedTestDetail(detailId)`.
  - Hiển thị đầy đủ: Header bài thi/học phần, `FlashcardPreview`, `StudyModesSection`, bộ điều khiển chế độ xem (Thẻ, Bảng, Thu gọn), thanh tìm kiếm từ vựng và các modal thao tác (Thêm từ vựng, Import Excel, AI Smart Parser, Bài đọc hiểu).
- **Cấu hình chuyển hướng (Redirects) chuẩn mực:**
  - `app/test-detail/[id]/page.tsx`: Redirect trực tiếp về `/test/${id}`.
  - `app/module/[id]/page.tsx`: Redirect về `/test/${id}` (kèm query parameters như `mode` nếu có).

### 2.2 Non-Goals
- Không thay đổi cấu trúc dữ liệu của các schema MongoDB `ToeicTest` và `StudyModule`.

### 2.3 Anti-Goals
- Tuyệt đối không để xảy ra vòng lặp redirect (redirect loop) giữa `/test`, `/exam`, và `/test-detail`.

---

## 3. Detailed Component Architecture

### 3.1 Routing Flow
```mermaid
flowchart TD
    UserReq([Yêu cầu từ người dùng]) --> RouteCheck{Tuyến đường URL}
    RouteCheck -->|/module/:id| RedirMod["Chuyển hướng về /test/:id"]
    RouteCheck -->|/test-detail/:id| RedirDet["Chuyển hướng về /test/:id"]
    RouteCheck -->|/test/:id| UnifiedPage["Trang Chi tiết Hợp nhất (/test/[id])"]
    
    UnifiedPage --> ModeChoice{Chọn chế độ học}
    ModeChoice -->|Thẻ ghi nhớ| FlashExam["/exam/:id?mode=flashcard"]
    ModeChoice -->|Học thích ứng| LearnPage["/test/:id/learn"]
    ModeChoice -->|Kiểm tra Quizlet| TestExam["/exam/:id?mode=test"]
    ModeChoice -->|Ghép thẻ| MatchExam["/exam/:id?mode=match"]
    ModeChoice -->|Luyện đọc| ReadPage["/test/:id/reading"]
```

### 3.2 File Changes
1. `app/test/[id]/page.tsx`: Khôi phục `UnifiedTestDetailContent` kết hợp dữ liệu từ Backend (`useUnifiedTestDetail`).
2. `app/test-detail/[id]/page.tsx`: Cập nhật thành server redirect component về `/test/${id}`.
3. `app/module/[id]/page.tsx`: Tối ưu logic redirect về `/test/${id}` và `/exam/${id}`.
4. `app/exam/[id]/page.tsx`: Đảm bảo tiếp nhận các chế độ `test`, `flashcard`, `match`, `quiz`, `mistakes`.

---

## 4. Verification & Testing

1. **Kiểm tra truy cập `/test/:id`**: Đề thi TOEIC hoặc Học phần mở ra trang chi tiết có Flashcard Preview lật được 3D, danh sách từ vựng chuyển đổi mượt giữa 3 dạng view (Cards / Table / Compact).
2. **Kiểm tra redirect `/module/:id`**: Nhấp vào học phần từ "My Space" -> Tự động chuyển về `/test/:id` và hiển thị đầy đủ thông tin học phần.
3. **Kiểm tra redirect `/test-detail/:id`**: Nhấp vào đề thi từ thư viện đề -> Tự động chuyển về `/test/:id`.
4. **Kiểm tra chuyển sang phòng thi**: Bấm nút "Làm bài kiểm tra" -> Điều hướng vào `/exam/:id` và làm bài bình thường.
