# Danh Mục Ảnh Chụp Giao Diện Dự Án Mẫu (ScoreUp Firebase Edition)

Thư mục này chứa toàn bộ các ảnh chụp thực tế từ hệ thống tự động hóa trình duyệt trên dự án mẫu (`http://localhost:3005`), phục vụ làm chuẩn đối chứng (Single Source of Truth về UI/UX) để đồng bộ giao diện và chức năng cho dự án hiện tại (`score-up-toeic-fe`).

---

## 1. Màn Hình Chính & Luồng Xác Thực (Core Pages & Auth)

| STT | File Ảnh | URL / Route | Mô Tả Chức Năng | Components Liên Quan |
|---|---|---|---|---|
| 01 | `01_home_landing.png` | `/` | Trang chủ Landing Page, banner Hero, số liệu thống kê, giới thiệu lộ trình | `components/Navbar`, `features/home` |
| 02 | `02_community_tests.png` | `/community-tests` | Thư viện đề thi cộng đồng, bộ lọc chuyên đề, tìm kiếm đề thi | `features/community-tests` |
| 03 | `03_login.png` | `/login` | Trang Đăng nhập với Scory mascot và đăng nhập MXH (Google, FB, Apple) | `app/login/page.tsx`, `features/auth` |
| 04 | `04_register.png` | `/register` | Trang Đăng ký tài khoản học viên mới kèm xác thực OTP | `app/register/page.tsx` |
| 05 | `05_forgot_password.png` | `/forgot-password` | Quên mật khẩu & cấp lại mật khẩu qua mã OTP xác minh | `app/forgot-password/page.tsx` |

---

## 2. Quản Lý Cá Nhân & Tương Tác Xã Hội (User Space & Social)

| STT | File Ảnh | URL / Route | Mô Tả Chức Năng | Components Liên Quan |
|---|---|---|---|---|
| 06 | `06_my_space.png` | `/my-space` | Không gian cá nhân: Học phần đã tạo, Đề thi đã lưu, Thư mục phân loại | `app/my-space/page.tsx`, `features/my-space` |
| 07 | `07_community_chat.png` | `/community` | Kênh trò chuyện cộng đồng, danh sách bạn bè, realtime presence & typing | `features/community` |
| 08 | `08_notifications.png` | `/notifications` | Trung tâm thông báo hệ thống, lời mời kết bạn, kết quả học tập | `features/notifications` |
| 09 | `09_profile.png` | `/profile` | Trang hồ sơ người dùng, thống kê điểm số, lịch sử luyện đề | `features/profile` |
| 10 | `10_settings.png` | `/settings` | Cài đặt tài khoản, thông báo, giao diện và bảo mật | `features/settings` |
| 11 | `11_mascot.png` | `/mascot` | Phòng tương tác Linh vật Scory, chuỗi ngày học (Streak), cấp bậc & XP | `features/mascot` |

---

## 3. Học Phần Từ Vựng & Chi Tiết Học Phần (Vocabulary & Module Detail)

| STT | File Ảnh | URL / Route | Mô Tả Chức Năng |
|---|---|---|---|
| 12 | `sample_vocabulary_full.png` | `/vocabulary` | Thư viện từ vựng đầy đủ: Search bar, từ khóa gợi ý, tabs danh mục, thẻ học phần |
| 13 | `sample_detail_hero.png` | `/test/[id]` | Phần đầu trang chi tiết: Breadcrumb, Tiêu đề, Tác giả, nút Lưu, Chia sẻ, Bắt đầu |
| 14 | `sample_flashcard_front.png` | `/test/[id]` | Widget Flashcard Preview mặt trước (từ vựng, phát âm, auto play, chỉ số 1/29) |
| 15 | `sample_flashcard_back.png` | `/test/[id]` | Widget Flashcard Preview mặt sau sau khi lật 3D (loại từ, nghĩa, ví dụ song ngữ) |
| 16 | `sample_detail_cards_view.png` | `/test/[id]` | Danh sách thuật ngữ dạng Lưới thẻ (`cards`) |
| 17 | `sample_detail_table_view.png` | `/test/[id]` | Danh sách thuật ngữ dạng Bảng tra cứu (`table`) |
| 18 | `sample_detail_compact_view.png` | `/test/[id]` | Danh sách thuật ngữ dạng Hàng rút gọn tối giản (`compact`) |
| 19 | `sample_modal_test_config.png` | `/test/[id]` | Modal cấu hình số câu hỏi, thời gian và loại câu trước khi kiểm tra |

---

## 4. Các Chế Độ Luyện Tập & Học Thông Minh (Study & Exam Modes)

| STT | File Ảnh | URL / Route | Mô Tả Chức Năng |
|---|---|---|---|
| 20 | `sample_learn_page.png` | `/test/[id]/learn` | Màn hình thiết lập Onboarding chọn hình thức (Thích ứng / Trắc nghiệm / Tự luận) |
| 21 | `sample_learn_question.png` | `/test/[id]/learn` | Giao diện câu hỏi trắc nghiệm từ vựng, thanh tiến trình, Scory reaction |
| 22 | `sample_learn_feedback.png` | `/test/[id]/learn` | Giao diện giải thích chi tiết đúng/sai, cộng điểm XP và chuỗi hạt lửa streak |
| 23 | `12_reading_mode.png` | `/test/[id]/reading` | Chế độ luyện đọc ngữ cảnh AI song ngữ |
| 24 | `13_exam_flashcard_mode.png` | `/exam/[id]?mode=flashcard` | Chế độ Flashcard toàn màn hình |
| 25 | `14_exam_match_mode.png` | `/exam/[id]?mode=match` | Trò chơi nối thẻ (Match Game) phản xạ tính thời gian |
| 26 | `15_exam_test_mode.png` | `/exam/[id]?mode=test` | Màn hình thi thử kiểm tra kiến thức học phần |
