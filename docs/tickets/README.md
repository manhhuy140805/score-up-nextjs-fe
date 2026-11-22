# BỘ TICKETS CHI TIẾT FRONTEND SCORE UP TOEIC (FE-01 ĐẾN FE-50)
## Chuẩn hóa Agile / Sprint-Ready — Bao phủ 100% (110/110) Backend API Endpoints & 19 Trang Frontend

> **Backend Source of Truth:** `https://github.com/Han3107/score-up-toeic-be` (110 Endpoints, 24 Controllers)  
> **Frontend Target:** `https://github.com/manhhuy140805/score-up-nextjs-fe` (19 Pages, Decoupling Firebase)  
> **Quy chuẩn kích thước PR:** Mỗi PR ≤ 15 files hoặc ≤ 400 lines diff (trừ file assets/icons tự sinh).

---

## 1. TỔNG QUAN TÍNH ĐẦY ĐỦ CỦA HỆ THỐNG (AUDIT COVERAGE)

- **Backend:** Đã có đầy đủ **110 API Endpoints** (Auth, Users, Tests, Exam Results, Folders, Modules, Items, Bookmarks, Notifications, Social, Tools, AI, Admin, Files) + **WebSocket Gateway Realtime**.
- **Frontend:** Được chia thành **50 tasks chuẩn kích thước PR** chia đều theo 15 Epics, đảm bảo tiêu thụ triệt để toàn bộ 110 endpoints, không có endpoint nào bị bỏ sót hay task nào bị dồn ứ quá lớn.

---

## 2. BẢNG TIẾN ĐỘ & PHÂN CHIA NHIỆM VỤ

### 2.1. Lập trình viên: HUY (20 Tasks — Domain: Foundation, Auth, Profile/Analytics, Notifications, Chat, Admin)

| Mã Ticket | Tên chức năng | Độ ưu tiên | Backend API tương ứng | Phụ thuộc | Song song |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`FE-01`** | Hạ tầng API Client trung tâm | **P0** | Base Axios/Fetch, Bearer Interceptor | Không | `BE-22` |
| **`FE-02`** | Xử lý Token Lifecycle & Auto-Refresh | **P0** | `POST /auth/refresh-token` | `FE-01` | `FE-21`, `FE-24` |
| **`FE-03`** | Đăng ký tài khoản qua Email OTP | **P0** | `POST /auth/send-register-otp`, `/verify-register-otp`, `/register` | `FE-02` | `FE-21`, `FE-25` |
| **`FE-04`** | Đăng nhập Mật khẩu & Quản lý Phiên | **P0** | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | `FE-03` | `FE-22`, `FE-26` |
| **`FE-05`** | Quên mật khẩu & Đổi mật khẩu | **P1** | `POST /auth/send-reset-otp`, `/verify-reset-otp`, `/reset-password` | `FE-04` | `FE-23`, `FE-27` |
| **`FE-06`** | Đăng nhập Mạng xã hội (Google, FB, Apple) | **P1** | `POST /auth/google/login`, `/facebook/login`, `/apple/login` | `FE-04` | `FE-28`, `FE-32` |
| **`FE-07`** | Quản lý Hồ sơ cá nhân (Profile) | **P1** | `GET /users/profile`, `PUT /users/profile`, `PATCH /users/:id` | `FE-04` | `FE-29`, `FE-33` |
| **`FE-08`** | Dashboard Thống kê Hiệu suất Học tập | **P1** | `GET /users/stats` (BE-21 analytics) | `FE-07` | `FE-30`, `FE-35` |
| **`FE-09`** | Xem Hồ sơ Người dùng khác & Tìm kiếm | **P2** | `GET /users/search`, `GET /users/:id/profile` | `FE-07` | `FE-31`, `FE-36` |
| **`FE-10`** | Hệ thống Thông báo REST API | **P1** | `GET /notifications`, `PATCH /:id/read`, `PATCH /read-all`, `DELETE /:id` | `FE-04` | `FE-32`, `FE-37` |
| **`FE-11`** | Thông báo Đẩy Realtime qua WebSocket | **P1** | Socket.io event `notification`, unread badge Navbar | `FE-10` | `FE-33`, `FE-38` |
| **`FE-12`** | Quản lý Danh sách Bạn bè & Hủy kết bạn | **P1** | `GET /social/friends`, `DELETE /social/friends/:friendId` | `FE-04` | `FE-34`, `FE-39` |
| **`FE-13`** | Gửi, Nhận & Phản hồi Lời mời Kết bạn | **P1** | `GET /social/friend-requests`, `POST /social/friend-requests`, `POST /:id/respond` | `FE-12` | `FE-35`, `FE-40` |
| **`FE-14`** | Cuộc hội thoại & Lịch sử Tin nhắn REST | **P1** | `GET /social/conversations`, `POST /social/conversations`, `GET /:id/messages`, `POST /:id/messages` | `FE-13`, `BE-22` | `FE-41`, `FE-45` |
| **`FE-15`** | Phòng Chat Realtime qua WebSocket | **P0** | Socket.io events `send_message`, `new_message`, `join_conversation` | `FE-14` | `FE-42`, `FE-46` |
| **`FE-16`** | Admin RBAC Guard & Dashboard Thống kê | **P1** | `GET /admin/dashboard` (stats, charts) | `FE-04` | `FE-43`, `FE-47` |
| **`FE-17`** | Admin Quản lý Người dùng & Khóa TK | **P1** | `GET /admin/users`, `PATCH /admin/users/:id/role`, `POST /:id/lock`, `unlock` | `FE-16` | `FE-44`, `FE-48` |
| **`FE-18`** | Admin Giám sát Khảo thí & Học phần | **P1** | `GET /admin/exam-results`, `GET /admin/study-modules` | `FE-16` | `FE-45` |
| **`FE-19`** | Admin Quản lý Danh mục Đề thi | **P1** | `POST /categories`, `PUT /categories/:id`, `DELETE /:id`, `POST /categories/sync-defaults` | `FE-16` | `FE-46` |
| **`FE-20`** | Admin Quản lý Đề thi TOEIC | **P1** | `POST /tests`, `PUT /tests/:id`, `DELETE /:id`, `PUT /:id/questions`, `PUT /:id/reading` | `FE-16` | `FE-47` |

---

### 2.2. Lập trình viên: HAN (28 Tasks — Domain: Tools, Tests, Exams, Folders, Modules, Items, Bookmarks, AI)

| Mã Ticket | Tên chức năng | Độ ưu tiên | Backend API tương ứng | Phụ thuộc | Song song |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`FE-21`** | Tra cứu Từ điển Thông minh Popup | **P1** | `GET /tools/dictionary/lookup` | `FE-01` | `FE-02`, `FE-03` |
| **`FE-22`** | Phiên âm IPA & Đồng bộ Batch IPA | **P1** | `GET /tools/ipa`, `POST /tools/ipa/batch` | `FE-01` | `FE-04` |
| **`FE-23`** | Dịch thuật Song ngữ Anh - Việt | **P1** | `POST /tools/translate` | `FE-01` | `FE-05` |
| **`FE-24`** | Điều hướng & Lọc Danh mục Đề thi | **P1** | `GET /categories`, `GET /categories/:id` | `FE-01` | `FE-02` |
| **`FE-25`** | Thư viện Đề thi TOEIC & Tìm kiếm | **P1** | `GET /tests` (phân trang, lọc độ khó, category) | `FE-24` | `FE-03` |
| **`FE-26`** | Chi tiết Đề thi & Khảo sát Cấu trúc | **P1** | `GET /tests/:id` (danh sách câu hỏi part 1-7) | `FE-25` | `FE-04` |
| **`FE-27`** | Giao diện Phòng thi & Bảng câu hỏi | **P0** | Giao diện `app/test/[id]`, timer, tabs Part 1-7 | `FE-26` | `FE-05` |
| **`FE-28`** | Tự động Lưu Tiến trình Thi (Auto-Save) | **P0** | `PUT /exam-progress/:testId`, `GET /:testId`, `DELETE /:testId` | `FE-27`, `FE-04` | `FE-06` |
| **`FE-29`** | Nộp bài thi & Chấm điểm Tự động | **P0** | `POST /exam-results` | `FE-28` | `FE-07` |
| **`FE-30`** | Chi tiết Kết quả Bài thi & Giải thích | **P1** | `GET /exam-results/:id` | `FE-29` | `FE-08` |
| **`FE-31`** | Lịch sử Khảo thí Cá nhân (Exam Archive)| **P1** | `GET /exam-results/my` | `FE-29` | `FE-09` |
| **`FE-32`** | CRUD Thư mục Học tập Cá nhân | **P1** | `GET /folders`, `POST /folders`, `PUT /folders/:id`, `DELETE /:id`, `PATCH /:id/public` | `FE-04` | `FE-06`, `FE-10` |
| **`FE-33`** | Chi tiết Thư mục & Học phần bên trong | **P1** | `GET /folders/:id`, `GET /folders/:id/study-modules` | `FE-32` | `FE-07`, `FE-11` |
| **`FE-34`** | Khám phá Thư mục Học tập Cộng đồng | **P2** | `GET /community/folders` | `FE-32` | `FE-12` |
| **`FE-35`** | CRUD Học phần Flashcard Cá nhân | **P0** | `GET /study-modules`, `POST /study-modules`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/public` | `FE-04` | `FE-08`, `FE-13` |
| **`FE-36`** | Sao chép Đề thi thành Học phần Flashcard | **P1** | `POST /study-modules/clone-from-test` | `FE-35`, `FE-26` | `FE-09` |
| **`FE-37`** | Khám phá Học phần Flashcard Cộng đồng | **P2** | `GET /community/study-modules` | `FE-35` | `FE-10` |
| **`FE-38`** | Chế độ Học Flashcard Lật Thẻ & Phát âm | **P0** | Lật thẻ flashcard 3D, audio phát âm, đánh dấu nhớ/chưa | `FE-35` | `FE-11` |
| **`FE-39`** | Chế độ Học Trắc nghiệm (Quiz) & Ghép thẻ | **P1** | Game ghép từ - nghĩa, Quiz trắc nghiệm tính giờ | `FE-35` | `FE-12` |
| **`FE-40`** | Chế độ Học Bài đọc Hiểu (Reading Mode) | **P1** | `PUT /study-modules/:id/reading-articles`, passage view | `FE-35` | `FE-13` |
| **`FE-41`** | Quản lý Thẻ Từ vựng trong Học phần | **P0** | `POST /study-modules/:id/vocabularies`, `PUT /:id/vocabularies/:vocabId`, `DELETE /:vocabId` | `FE-35` | `FE-14` |
| **`FE-42`** | Import Hàng loạt Từ vựng (Excel/CSV) | **P1** | `POST /study-modules/:id/vocabularies/batch` | `FE-41` | `FE-15` |
| **`FE-43`** | Quản lý Câu hỏi Trắc nghiệm Học phần | **P1** | `POST /study-modules/:id/questions`, `PUT /:id/questions/:mcId`, `DELETE /:mcId` | `FE-35` | `FE-16` |
| **`FE-44`** | Import Hàng loạt Câu hỏi Trắc nghiệm | **P2** | `POST /study-modules/:id/questions/batch` | `FE-43` | `FE-17` |
| **`FE-45`** | Đánh dấu Lưu/Bỏ lưu (Bookmarks Toggle) | **P1** | `GET /bookmarks`, `POST /bookmarks/folders/:folderId/toggle`, `POST /study-modules/:id/toggle` | `FE-04` | `FE-14`, `FE-18` |
| **`FE-46`** | Danh sách Thư mục & Học phần Đã lưu | **P1** | `GET /bookmarks/folders`, `GET /bookmarks/study-modules` (My-Space) | `FE-45` | `FE-15`, `FE-19` |
| **`FE-47`** | AI Generator — Sinh Đáp án Gây nhiễu | **P1** | `POST /ai/generate-distractors` | `FE-41` | `FE-16`, `FE-20` |
| **`FE-48`** | AI Generator — Sinh Bài đọc Hiểu TOEIC | **P1** | `POST /ai/generate-reading`, `POST /study-modules/:id/reading-articles/auto-generate` | `FE-40` | `FE-17`, `FE-20` |

---

### 2.3. Tasks Phối hợp Chung (Huy & Han)

| Mã Ticket | Tên chức năng | Độ ưu tiên | Backend API tương ứng | Phụ thuộc | Song song |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`FE-49`** | Tích hợp Tải tệp lên (Upload Media/Avatar) | **P1** | `POST /files/upload`, `GET /files/:path` | `FE-04` | Huy & Han cùng dùng |
| **`FE-50`** | Gỡ bỏ Firebase Client SDK & Nghiệm thu E2E | **P0** | Toàn bộ 110 endpoints | Hoàn tất `FE-01` -> `FE-49` | Phase cuối cùng |

---

## 3. LỘ TRÌNH THỰC THI THEO 4 SPRINT SONG SONG

```text
SPRINT 1 (Nền tảng, Auth & Khám phá Đề thi):
  • HUY: FE-01 -> FE-02 -> FE-03 -> FE-04 (Hạ tầng, Refresh Token, Đăng ký OTP, Đăng nhập)
  • HAN: FE-21 -> FE-22 -> FE-23 -> FE-24 -> FE-25 -> FE-26 (Tools từ điển, IPA, Dịch & Thư viện đề thi)

SPRINT 2 (Phòng thi, Profile & Quản lý Học tập cá nhân):
  • HUY: FE-05 -> FE-06 -> FE-07 -> FE-08 -> FE-09 (Quên MK, Social Login, Profile & Stats Dashboard)
  • HAN: FE-27 -> FE-28 -> FE-29 -> FE-30 -> FE-31 -> FE-32 -> FE-33 -> FE-34 (Phòng thi TOEIC, Auto-save, Chấm điểm, Quản lý Thư mục)

SPRINT 3 (Realtime Chat, Thông báo, Flashcards & Items Management):
  • HUY: FE-10 -> FE-11 -> FE-12 -> FE-13 -> FE-14 -> FE-15 (Thông báo REST + WS, Bạn bè, Chat Socket + Firebase)
  • HAN: FE-35 -> FE-36 -> FE-37 -> FE-38 -> FE-39 -> FE-40 -> FE-41 -> FE-42 -> FE-43 -> FE-44 (Học phần, Flashcards, Quiz, Items, Batch Excel)

SPRINT 4 (Bookmarks, AI, Admin Portal & Hoàn tất Decoupling):
  • HUY: FE-16 -> FE-17 -> FE-18 -> FE-19 -> FE-20 (Admin RBAC, Users lock, Giám sát kết quả, Quản lý categories & tests)
  • HAN: FE-45 -> FE-46 -> FE-47 -> FE-48 (Bookmarks system, AI Distractors, AI Reading Generator)
  • HUY & HAN: FE-49 (Media Upload) & FE-50 (Gỡ bỏ Firebase SDK, Xóa API cũ & E2E Smoke Test)
```
