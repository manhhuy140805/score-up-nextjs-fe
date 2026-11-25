# ĐẶC TẢ CHI TIẾT 60 TICKETS FRONTEND SCORE UP TOEIC (FE-01 ĐẾN FE-60)
## Bao phủ 100% (110/110) Backend API Endpoints & Chuyển đổi Kiến trúc Decoupling

---

# [FE-01: Foundation] — Hạ tầng API Client Trung tâm & Axios Instance

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-01-api-client-foundation`
- **Pull Request:** `[FE] FE-01 - Hạ tầng API Client Trung tâm & Axios Instance`
- **Labels:** `module: foundation`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `Base Axios/Fetch Client`

## Description
Xây dựng instance Axios/Fetch tập trung tại `lib/api-client.ts`, cấu hình baseURL từ `NEXT_PUBLIC_API_URL`, timeout, default headers và Response Envelope unwrap.

## Requirements
- Mọi request qua `apiClient` tự động cấu hình baseURL `http://localhost:3000/api/v1`.
- Tự động trích xuất payload `data` từ Envelope `{ success: true, data: T }`.
- Ném AppException khi `success === false`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Base Axios/Fetch Client`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-02: Foundation] — Quản lý Token Lifecycle & Auto-Refresh khi 401

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-02-token-refresh-lifecycle`
- **Pull Request:** `[FE] FE-02 - Quản lý Token Lifecycle & Auto-Refresh khi 401`
- **Labels:** `module: foundation`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `POST /api/v1/auth/refresh-token`

## Description
Tích hợp Request Interceptor tự động gắn Bearer Token và Response Interceptor tự động bắt mã 401, gọi `POST /api/v1/auth/refresh-token` để lấy token mới và retry request ban đầu.

## Requirements
- Tự động gắn Header `Authorization: Bearer <token>` nếu user đã đăng nhập.
- Khi gặp 401, gọi refresh token ngầm và thực thi lại request cũ.
- Nếu refresh thất bại, xóa session và chuyển hướng về `/login`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/auth/refresh-token`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-03: Auth] — Đăng ký Tài khoản Người dùng qua Email OTP

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-03-auth-register-email-otp`
- **Pull Request:** `[FE] FE-03 - Đăng ký Tài khoản Người dùng qua Email OTP`
- **Labels:** `module: auth`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `POST /api/v1/auth/send-register-otp, /verify-register-otp, /register`

## Description
Chuyển đổi form đăng ký tài khoản mới trong `AuthModal.tsx` và `app/login/page.tsx` sang gọi API OTP và đăng ký của Backend.

## Requirements
- Gửi mã OTP qua email: `POST /api/v1/auth/send-register-otp`.
- Xác thực OTP: `POST /api/v1/auth/verify-register-otp`.
- Hoàn tất đăng ký tài khoản: `POST /api/v1/auth/register`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/auth/send-register-otp, /verify-register-otp, /register`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-04: Auth] — Đăng nhập Mật khẩu & Quản lý Phiên Làm việc

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-04-auth-login-session`
- **Pull Request:** `[FE] FE-04 - Đăng nhập Mật khẩu & Quản lý Phiên Làm việc`
- **Labels:** `module: auth`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `POST /api/v1/auth/login, GET /auth/me, POST /auth/logout`

## Description
Chuyển đổi đăng nhập mật khẩu trong `AuthContext.tsx` sang gọi `POST /api/v1/auth/login`, lưu Access/Refresh Token và khôi phục phiên qua `GET /api/v1/auth/me`.

## Requirements
- Đăng nhập email/password nhận `{ token, refreshToken, user }`.
- Khởi động ứng dụng kiểm tra phiên qua `GET /api/v1/auth/me`.
- Đăng xuất hủy phiên: `POST /api/v1/auth/logout`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/auth/login, GET /auth/me, POST /auth/logout`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-05: Auth] — Quên Mật khẩu & Đặt lại Mật khẩu qua OTP

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-05-auth-forgot-reset-password`
- **Pull Request:** `[FE] FE-05 - Quên Mật khẩu & Đặt lại Mật khẩu qua OTP`
- **Labels:** `module: auth`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/auth/send-reset-otp, /verify-reset-otp, /reset-password`

## Description
Chuyển đổi luồng quên mật khẩu và đặt lại mật khẩu mới sang gọi backend API thay vì Firebase Auth sendPasswordResetEmail.

## Requirements
- Gửi OTP quên mật khẩu: `POST /api/v1/auth/send-reset-otp`.
- Xác thực OTP reset: `POST /api/v1/auth/verify-reset-otp`.
- Thiết lập mật khẩu mới: `POST /api/v1/auth/reset-password`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/auth/send-reset-otp, /verify-reset-otp, /reset-password`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-06: Auth] — Đăng nhập Mạng xã hội (Google, Facebook, Apple)

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-06-auth-social-providers`
- **Pull Request:** `[FE] FE-06 - Đăng nhập Mạng xã hội (Google, Facebook, Apple)`
- **Labels:** `module: auth`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/auth/google/login, /facebook/login, /apple/login`

## Description
Tích hợp luồng xác thực bên thứ 3 (OAuth2) gửi ID Token về Backend kiểm tra và cấp JWT phiên làm việc.

## Requirements
- Google Login: `POST /api/v1/auth/google/login`.
- Facebook Login: `POST /api/v1/auth/facebook/login`.
- Apple Login: `POST /api/v1/auth/apple/login`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/auth/google/login, /facebook/login, /apple/login`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-07: Profile] — Xem & Cập nhật Hồ sơ Cá nhân (Profile)

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-07-users-profile-management`
- **Pull Request:** `[FE] FE-07 - Xem & Cập nhật Hồ sơ Cá nhân (Profile)`
- **Labels:** `module: profile`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/users/profile, PUT /api/v1/users/profile, PATCH /api/v1/users/:id`

## Description
Chuyển đổi trang `app/profile/page.tsx` và `services/user.service.ts` sang API hồ sơ người dùng của Backend.

## Requirements
- Xem hồ sơ chi tiết cá nhân: `GET /api/v1/users/profile` (hoặc `GET /api/v1/users/:id`).
- Cập nhật họ tên, bio, avatar: `PUT /api/v1/users/profile` và `PATCH /api/v1/users/:id`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/users/profile, PUT /api/v1/users/profile, PATCH /api/v1/users/:id`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-08: Profile] — Dashboard Thống kê Hiệu suất Học tập Cá nhân

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-08-users-learning-stats`
- **Pull Request:** `[FE] FE-08 - Dashboard Thống kê Hiệu suất Học tập Cá nhân`
- **Labels:** `module: profile`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/users/stats`

## Description
Tích hợp số liệu phân tích học tập từ endpoint `BE-21` vào trang profile và my-space.

## Requirements
- Gọi `GET /api/v1/users/stats` lấy tổng bài thi, số câu làm, độ chính xác trung bình, từ vựng.
- Hiển thị biểu đồ và danh sách 5 bài thi gần nhất.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/users/stats`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-09: Profile] — Xem Hồ sơ Người dùng Khác & Tìm kiếm Bạn bè

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-09-users-search-public-profile`
- **Pull Request:** `[FE] FE-09 - Xem Hồ sơ Người dùng Khác & Tìm kiếm Bạn bè`
- **Labels:** `module: profile`, `type: feature`, `priority: low`
- **Backend API tương ứng:** `GET /api/v1/users/search, GET /api/v1/users/:id/profile`

## Description
Cho phép tìm kiếm người dùng trong hệ thống theo username/họ tên và xem trang hồ sơ công khai.

## Requirements
- Tìm kiếm người dùng: `GET /api/v1/users/search?q=...`.
- Xem hồ sơ công khai của người khác: `GET /api/v1/users/:id/profile`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/users/search, GET /api/v1/users/:id/profile`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-10: Notifications] — Hệ thống Thông báo REST API & Quản lý Đã đọc

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-10-notifications-rest-api`
- **Pull Request:** `[FE] FE-10 - Hệ thống Thông báo REST API & Quản lý Đã đọc`
- **Labels:** `module: notifications`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /notifications, PATCH /:id/read, PATCH /read-all, DELETE /:id`

## Description
Viết lại `services/notification.service.ts` và `app/notifications/page.tsx` gọi REST API thông báo.

## Requirements
- Lấy danh sách thông báo: `GET /api/v1/notifications`.
- Đánh dấu đã đọc: `PATCH /api/v1/notifications/:id/read` và `PATCH /api/v1/notifications/read-all`.
- Xóa thông báo: `DELETE /api/v1/notifications/:id`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /notifications, PATCH /:id/read, PATCH /read-all, DELETE /:id`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-11: Notifications] — Thông báo Đẩy Realtime qua WebSocket Gateway

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-11-notifications-realtime-socket`
- **Pull Request:** `[FE] FE-11 - Thông báo Đẩy Realtime qua WebSocket Gateway`
- **Labels:** `module: notifications`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `Socket.io event notification, unread count`

## Description
Kết nối Socket.io client lắng nghe sự kiện thông báo đẩy khi người dùng đang online.

## Requirements
- Kết nối socket với JWT auth handshake.
- Lắng nghe sự kiện `notification`, cập nhật unread badge trên Navbar và popup toast.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Socket.io event notification, unread count`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-12: Social] — Quản lý Danh sách Bạn bè & Hủy Kết bạn

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-12-social-friends-management`
- **Pull Request:** `[FE] FE-12 - Quản lý Danh sách Bạn bè & Hủy Kết bạn`
- **Labels:** `module: social`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/social/friends, DELETE /api/v1/social/friends/:friendId`

## Description
Hiển thị danh sách bạn bè học tập trong `app/community/page.tsx` và hỗ trợ hủy kết bạn.

## Requirements
- Lấy danh sách bạn bè: `GET /api/v1/social/friends`.
- Hủy kết bạn: `DELETE /api/v1/social/friends/:friendId`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/social/friends, DELETE /api/v1/social/friends/:friendId`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-13: Social] — Gửi, Nhận & Phản hồi Lời mời Kết bạn

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-13-social-friend-requests`
- **Pull Request:** `[FE] FE-13 - Gửi, Nhận & Phản hồi Lời mời Kết bạn`
- **Labels:** `module: social`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /social/friend-requests, POST /social/friend-requests, POST /:id/respond`

## Description
Tích hợp các thao tác gửi lời mời kết bạn, danh sách lời mời đang chờ và chấp nhận/từ chối.

## Requirements
- Gửi lời mời: `POST /api/v1/social/friend-requests` (`{ targetUserId }`).
- Danh sách lời mời đến: `GET /api/v1/social/friend-requests`.
- Phản hồi kết bạn: `POST /api/v1/social/friend-requests/:id/respond` (`{ accept }`).

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /social/friend-requests, POST /social/friend-requests, POST /:id/respond`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-14: Social] — Cuộc Hội thoại & Lịch sử Tin nhắn REST Fallback

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-14-social-conversations-messages`
- **Pull Request:** `[FE] FE-14 - Cuộc Hội thoại & Lịch sử Tin nhắn REST Fallback`
- **Labels:** `module: social`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /social/conversations, POST /social/conversations, GET /:id/messages, POST /:id/messages`

## Description
Quản lý danh sách các cuộc trò chuyện 1-1 và tải lịch sử tin nhắn kèm phân trang con trỏ `before`.

## Requirements
- Danh sách hội thoại: `GET /api/v1/social/conversations`.
- Mở hội thoại mới: `POST /api/v1/social/conversations`.
- Lịch sử tin nhắn: `GET /api/v1/social/conversations/:id/messages`.
- Gửi tin nhắn REST: `POST /api/v1/social/conversations/:id/messages`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /social/conversations, POST /social/conversations, GET /:id/messages, POST /:id/messages`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-15: Social] — Phòng Chat Thời gian Thực qua WebSocket & Firebase BE

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-15-social-realtime-chat-socket`
- **Pull Request:** `[FE] FE-15 - Phòng Chat Thời gian Thực qua WebSocket & Firebase BE`
- **Labels:** `module: social`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `Socket.io events join_conversation, send_message, new_message`

## Description
Tích hợp gửi/nhận tin nhắn realtime tức thời trong `app/community/page.tsx` qua Socket.io Gateway kết nối Firebase Backend (`BE-22`).

## Requirements
- Join room: emit `join_conversation`.
- Gửi tin nhắn: emit `send_message`.
- Nhận tin nhắn mới: listen `new_message` và render vào khung chat.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Socket.io events join_conversation, send_message, new_message`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-16: Admin] — Admin Route Guard & Dashboard Thống kê Hệ thống

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-16-admin-guard-dashboard-stats`
- **Pull Request:** `[FE] FE-16 - Admin Route Guard & Dashboard Thống kê Hệ thống`
- **Labels:** `module: admin`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/admin/dashboard`

## Description
Bảo vệ phân quyền `app/admin/` chỉ cho role admin và hiển thị tổng quan số liệu tăng trưởng hệ thống.

## Requirements
- Chặn truy cập nếu không phải role admin.
- Thống kê tổng quan: `GET /api/v1/admin/dashboard` (users, tests, results, charts).

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/admin/dashboard`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-17: Admin] — Admin Quản lý Người dùng, Phân quyền RBAC & Khóa TK

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-17-admin-users-rbac-lock`
- **Pull Request:** `[FE] FE-17 - Admin Quản lý Người dùng, Phân quyền RBAC & Khóa TK`
- **Labels:** `module: admin`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /admin/users, PATCH /:id/role, POST /:id/lock, POST /:id/unlock`

## Description
Giao diện quản lý toàn bộ thành viên trong `app/admin/users/page.tsx`.

## Requirements
- Danh sách người dùng: `GET /api/v1/admin/users`.
- Phân quyền: `PATCH /api/v1/admin/users/:id/role`.
- Khóa/Mở khóa tài khoản: `POST /api/v1/admin/users/:id/lock` và `POST /:id/unlock`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /admin/users, PATCH /:id/role, POST /:id/lock, POST /:id/unlock`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-18: Admin] — Admin Giám sát Khảo thí & Kiểm duyệt Học phần

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-18-admin-exam-results-moderation`
- **Pull Request:** `[FE] FE-18 - Admin Giám sát Khảo thí & Kiểm duyệt Học phần`
- **Labels:** `module: admin`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/admin/exam-results, GET /api/v1/admin/study-modules`

## Description
Giao diện giám sát tất cả lượt làm bài thi của thí sinh và kiểm duyệt học phần công khai trong `app/admin/results/` và `app/admin/modules/`.

## Requirements
- Giám sát toàn bộ lượt làm bài thi: `GET /api/v1/admin/exam-results`.
- Kiểm duyệt danh sách học phần công khai: `GET /api/v1/admin/study-modules`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/admin/exam-results, GET /api/v1/admin/study-modules`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-19: Admin] — Admin Quản lý & Đồng bộ Danh mục Đề thi TOEIC

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-19-admin-categories-crud`
- **Pull Request:** `[FE] FE-19 - Admin Quản lý & Đồng bộ Danh mục Đề thi TOEIC`
- **Labels:** `module: admin`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /categories, PUT /categories/:id, DELETE /categories/:id, POST /categories/sync-defaults`

## Description
Giao diện CRUD danh mục đề thi TOEIC và đồng bộ 6 danh mục chuẩn trong `app/admin/categories/`.

## Requirements
- Tạo mới danh mục: `POST /api/v1/categories`.
- Cập nhật danh mục: `PUT /api/v1/categories/:id`.
- Xóa danh mục: `DELETE /api/v1/categories/:id`.
- Đồng bộ mặc định: `POST /api/v1/categories/sync-defaults`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /categories, PUT /categories/:id, DELETE /categories/:id, POST /categories/sync-defaults`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-20: Admin] — Admin Quản lý Thư viện Đề thi, Câu hỏi & Bài đọc

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-20-admin-tests-management`
- **Pull Request:** `[FE] FE-20 - Admin Quản lý Thư viện Đề thi, Câu hỏi & Bài đọc`
- **Labels:** `module: admin`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /tests, PUT /tests/:id, DELETE /tests/:id, PUT /:id/questions, PUT /:id/reading`

## Description
Giao diện CRUD đề thi, quản lý ngân hàng câu hỏi Part 1-7 và nội dung bài đọc trong `app/admin/tests/`.

## Requirements
- Tạo/Sửa/Xóa đề thi: `POST /api/v1/tests`, `PUT /tests/:id`, `DELETE /tests/:id`.
- Cập nhật danh sách câu hỏi: `PUT /api/v1/tests/:id/questions`.
- Cập nhật bài đọc: `PUT /api/v1/tests/:id/reading`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /tests, PUT /tests/:id, DELETE /tests/:id, PUT /:id/questions, PUT /:id/reading`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-21: Tools] — Tra cứu Từ điển Thông minh Popup & Âm thanh

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-21-tools-dictionary-lookup`
- **Pull Request:** `[FE] FE-21 - Tra cứu Từ điển Thông minh Popup & Âm thanh`
- **Labels:** `module: tools`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/tools/dictionary/lookup`

## Description
Tích hợp tra từ điển trong popup học tập và card từ vựng từ `GET /api/v1/tools/dictionary/lookup`.

## Requirements
- Tra từ nhận định nghĩa, từ loại, ví dụ và audio phát âm.
- Tự động cache kết quả tra cứu tại client để phản hồi tức thì.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/tools/dictionary/lookup`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-22: Tools] — Phiên âm IPA Đơn lẻ & Đồng bộ Hàng loạt (Batch)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-22-tools-ipa-phonetics`
- **Pull Request:** `[FE] FE-22 - Phiên âm IPA Đơn lẻ & Đồng bộ Hàng loạt (Batch)`
- **Labels:** `module: tools`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/tools/ipa, POST /api/v1/tools/ipa/batch`

## Description
Chuyển đổi `components/IpaBadge.tsx` và màn hình tạo từ vựng sang API phiên âm IPA của Backend.

## Requirements
- Tra cứu IPA 1 từ: `GET /api/v1/tools/ipa?word=...`.
- Đồng bộ IPA hàng loạt khi import: `POST /api/v1/tools/ipa/batch`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/tools/ipa, POST /api/v1/tools/ipa/batch`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-23: Tools] — Dịch thuật Song ngữ Anh - Việt Hai chiều

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-23-tools-bilingual-translation`
- **Pull Request:** `[FE] FE-23 - Dịch thuật Song ngữ Anh - Việt Hai chiều`
- **Labels:** `module: tools`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/tools/translate`

## Description
Chuyển đổi hộp thoại dịch câu và dịch văn bản sang API dịch thuật backend.

## Requirements
- Dịch Anh sang Việt & Việt sang Anh: `POST /api/v1/tools/translate`.
- Xử lý debounce 500ms khi gõ văn bản để tối ưu hiệu năng mạng.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/tools/translate`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-24: Tests] — Điều hướng & Lọc Danh mục Đề thi TOEIC

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-24-tests-categories-filtering`
- **Pull Request:** `[FE] FE-24 - Điều hướng & Lọc Danh mục Đề thi TOEIC`
- **Labels:** `module: tests`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/categories, GET /api/v1/categories/:id`

## Description
Viết lại `services/category.service.ts` lấy danh mục đề thi từ Backend.

## Requirements
- Lấy danh sách danh mục: `GET /api/v1/categories` (sắp xếp theo `order`).
- Xem chi tiết 1 danh mục: `GET /api/v1/categories/:id`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/categories, GET /api/v1/categories/:id`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-25: Tests] — Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-25-tests-library-pagination-search`
- **Pull Request:** `[FE] FE-25 - Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm`
- **Labels:** `module: tests`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/tests`

## Description
Chuyển đổi trang `app/community-tests/page.tsx` gọi danh sách đề thi từ backend.

## Requirements
- Lấy danh sách đề thi: `GET /api/v1/tests` kèm query `page`, `limit`, `categoryId`, `difficulty`, `search`.
- Hiển thị phân trang và bộ lọc linh hoạt.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/tests`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-26: Tests] — Chi tiết Đề thi & Khảo sát Cấu trúc Câu hỏi

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-26-test-detail-structure`
- **Pull Request:** `[FE] FE-26 - Chi tiết Đề thi & Khảo sát Cấu trúc Câu hỏi`
- **Labels:** `module: tests`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/tests/:id`

## Description
Chuyển đổi trang `app/test-detail/[id]/page.tsx` hiển thị thông tin bài thi.

## Requirements
- Lấy chi tiết đề thi: `GET /api/v1/tests/:id`.
- Hiển thị cấu trúc Part 1-7, số lượng câu, thời gian làm bài và tác giả.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/tests/:id`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-27: Exam] — Giao diện Phòng thi TOEIC & Điều khiển Bài thi

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-27-exam-room-ui-controller`
- **Pull Request:** `[FE] FE-27 - Giao diện Phòng thi TOEIC & Điều khiển Bài thi`
- **Labels:** `module: exam`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `Giao diện app/test/[id]`

## Description
Tái cấu trúc phòng thi `app/test/[id]/page.tsx` phục vụ làm bài thi thực tế.

## Requirements
- Hiển thị đồng hồ đếm ngược, thanh điều hướng 200 câu hỏi chia theo Part 1-7.
- Xử lý chọn đáp án A, B, C, D mượt mà không delay.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Giao diện app/test/[id]`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-28: Exam] — Tự động Lưu Tiến trình Thi (Auto-Save) & Khôi phục

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-28-exam-progress-autosave`
- **Pull Request:** `[FE] FE-28 - Tự động Lưu Tiến trình Thi (Auto-Save) & Khôi phục`
- **Labels:** `module: exam`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `PUT /exam-progress/:testId, GET /:testId, DELETE /:testId`

## Description
Chuyển đổi logic auto-save sang endpoint `exam-progress` của Backend.

## Requirements
- Lưu tạm tiến trình mỗi 30s hoặc khi tick đáp án: `PUT /api/v1/exam-progress/:testId`.
- Khôi phục khi tải lại trang: `GET /api/v1/exam-progress/:testId`.
- Xóa tiến trình khi hoàn thành: `DELETE /api/v1/exam-progress/:testId`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `PUT /exam-progress/:testId, GET /:testId, DELETE /:testId`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-29: Exam] — Nộp Bài thi TOEIC & Nhận Điểm Tự động

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-29-exam-submission-scoring`
- **Pull Request:** `[FE] FE-29 - Nộp Bài thi TOEIC & Nhận Điểm Tự động`
- **Labels:** `module: exam`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `POST /api/v1/exam-results`

## Description
Nộp bài thi về Backend và nhận kết quả chấm điểm tức thời theo barem chuẩn.

## Requirements
- Nộp bài: `POST /api/v1/exam-results` (`{ testId, answers, timeSpentSeconds, mode }`).
- Nhận điểm số Nghe, Đọc, Tổng điểm (10-990) và danh sách đáp án đúng/sai.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/exam-results`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-30: Exam] — Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-30-exam-result-detail-explanation`
- **Pull Request:** `[FE] FE-30 - Xem Chi tiết Báo cáo Kết quả & Giải thích Đáp án`
- **Labels:** `module: exam`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/exam-results/:id`

## Description
Hiển thị trang kết quả thi chi tiết sau khi nộp bài hoặc mở lại từ lịch sử.

## Requirements
- Lấy chi tiết kết quả bài thi: `GET /api/v1/exam-results/:id`.
- Hiển thị phân tích từng câu hỏi, lời giải thích chi tiết và audio bài nghe.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/exam-results/:id`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-31: Exam] — Lịch sử Khảo thí Cá nhân (Personal Exam Archive)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-31-exam-results-personal-history`
- **Pull Request:** `[FE] FE-31 - Lịch sử Khảo thí Cá nhân (Personal Exam Archive)`
- **Labels:** `module: exam`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/exam-results/my`

## Description
Hiển thị danh sách các bài thi người dùng đã từng tham gia.

## Requirements
- Lấy danh sách kết quả bài thi cá nhân: `GET /api/v1/exam-results/my`.
- Hỗ trợ sắp xếp theo điểm số, thời gian thi gần nhất.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/exam-results/my`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-32: Folders] — CRUD Thư mục Học tập Cá nhân & Công khai

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-32-folders-crud-management`
- **Pull Request:** `[FE] FE-32 - CRUD Thư mục Học tập Cá nhân & Công khai`
- **Labels:** `module: folders`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /folders, POST /folders, PUT /folders/:id, DELETE /:id, PATCH /:id/public`

## Description
Chuyển đổi quản lý thư mục học tập trong `app/my-space/page.tsx` sang API Backend.

## Requirements
- Danh sách thư mục: `GET /api/v1/folders`.
- Tạo/Sửa/Xóa thư mục: `POST /folders`, `PUT /folders/:id`, `DELETE /folders/:id`.
- Bật/tắt chia sẻ công khai: `PATCH /api/v1/folders/:id/public`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /folders, POST /folders, PUT /folders/:id, DELETE /:id, PATCH /:id/public`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-33: Folders] — Chi tiết Thư mục & Danh sách Học phần bên trong

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-33-folder-detail-modules-list`
- **Pull Request:** `[FE] FE-33 - Chi tiết Thư mục & Danh sách Học phần bên trong`
- **Labels:** `module: folders`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/folders/:id, GET /api/v1/folders/:id/study-modules`

## Description
Chuyển đổi trang `app/folder/[id]/page.tsx`.

## Requirements
- Lấy chi tiết thư mục: `GET /api/v1/folders/:id`.
- Lấy danh sách các học phần trong thư mục: `GET /api/v1/folders/:id/study-modules`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/folders/:id, GET /api/v1/folders/:id/study-modules`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-34: Folders] — Khám phá Thư mục Học tập Cộng đồng

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-34-community-folders-discovery`
- **Pull Request:** `[FE] FE-34 - Khám phá Thư mục Học tập Cộng đồng`
- **Labels:** `module: folders`, `type: feature`, `priority: low`
- **Backend API tương ứng:** `GET /api/v1/community/folders`

## Description
Hiển thị các thư mục học tập được người dùng khác chia sẻ công khai.

## Requirements
- Lấy danh sách thư mục cộng đồng: `GET /api/v1/community/folders`.
- Xem học phần bên trong và hỗ trợ lưu vào dấu trang cá nhân.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/community/folders`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-35: StudyModules] — CRUD Học phần Flashcard Cá nhân & Công khai

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-35-study-modules-crud`
- **Pull Request:** `[FE] FE-35 - CRUD Học phần Flashcard Cá nhân & Công khai`
- **Labels:** `module: studymodules`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `GET /study-modules, POST /study-modules, PUT /:id, DELETE /:id, PATCH /:id/public`

## Description
Chuyển đổi quản lý học phần trong `services/module.service.ts` sang API Backend.

## Requirements
- Danh sách học phần: `GET /api/v1/study-modules`.
- Tạo/Sửa/Xóa học phần: `POST /study-modules`, `PUT /:id`, `DELETE /:id`.
- Bật/tắt công khai: `PATCH /api/v1/study-modules/:id/public`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /study-modules, POST /study-modules, PUT /:id, DELETE /:id, PATCH /:id/public`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-36: StudyModules] — Sao chép Đề thi Thư viện thành Học phần Cá nhân

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-36-study-modules-clone-test`
- **Pull Request:** `[FE] FE-36 - Sao chép Đề thi Thư viện thành Học phần Cá nhân`
- **Labels:** `module: studymodules`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/study-modules/clone-from-test`

## Description
Cho phép học viên sao chép toàn bộ câu hỏi trong 1 đề thi thành 1 học phần flashcard để ôn luyện.

## Requirements
- Gọi API sao chép: `POST /api/v1/study-modules/clone-from-test` (`{ testId, targetFolderId }`).
- Chuyển hướng đến học phần mới tạo sau khi clone thành công.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/study-modules/clone-from-test`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-37: StudyModules] — Khám phá Học phần Flashcard Cộng đồng

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-37-community-study-modules`
- **Pull Request:** `[FE] FE-37 - Khám phá Học phần Flashcard Cộng đồng`
- **Labels:** `module: studymodules`, `type: feature`, `priority: low`
- **Backend API tương ứng:** `GET /api/v1/community/study-modules`

## Description
Hiển thị danh sách học phần flashcard chia sẻ bởi cộng đồng.

## Requirements
- Lấy danh sách học phần cộng đồng: `GET /api/v1/community/study-modules`.
- Hỗ trợ tìm kiếm theo tiêu đề, tác giả, số lượng từ vựng.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/community/study-modules`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-38: StudyModes] — Chế độ Học Flashcard Lật Thẻ 3D & Phát âm

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-38-flashcard-flip-mode`
- **Pull Request:** `[FE] FE-38 - Chế độ Học Flashcard Lật Thẻ 3D & Phát âm`
- **Labels:** `module: studymodes`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `Màn hình Flashcard app/module/[id]`

## Description
Nâng cấp màn hình học flashcard lật thẻ trong `app/module/[id]/page.tsx`.

## Requirements
- Hiệu ứng lật thẻ 3D mượt mà, phát âm audio chuẩn khi lật mặt sau.
- Đánh dấu trạng thái 'Đã nhớ' / 'Chưa nhớ' và lưu tiến trình học.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Màn hình Flashcard app/module/[id]`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-39: StudyModes] — Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-39-quiz-matching-game-mode`
- **Pull Request:** `[FE] FE-39 - Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ`
- **Labels:** `module: studymodes`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `Màn hình Quiz/Match app/module/[id]`

## Description
Tích hợp các chế độ học tập tương tác nâng cao cho học phần.

## Requirements
- Chế độ Quiz trắc nghiệm 4 đáp án tính thời gian.
- Chế độ Match game ghép thẻ từ vựng với định nghĩa tương ứng.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Màn hình Quiz/Match app/module/[id]`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-40: StudyModes] — Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-40-reading-comprehension-mode`
- **Pull Request:** `[FE] FE-40 - Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode)`
- **Labels:** `module: studymodes`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `PUT /api/v1/study-modules/:id/reading-articles`

## Description
Giao diện học bài đọc hiểu tích hợp từ vựng mục tiêu.

## Requirements
- Lưu nội dung bài đọc hiểu: `PUT /api/v1/study-modules/:id/reading-articles`.
- Hiển thị đoạn văn bài đọc in đậm từ vựng và câu hỏi đọc hiểu đi kèm.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `PUT /api/v1/study-modules/:id/reading-articles`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-41: ModuleItems] — Quản lý Thẻ Từ vựng trong Học phần (Items CRUD)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-41-study-module-vocabularies-crud`
- **Pull Request:** `[FE] FE-41 - Quản lý Thẻ Từ vựng trong Học phần (Items CRUD)`
- **Labels:** `module: moduleitems`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `POST /:id/vocabularies, PUT /:id/vocabularies/:vocabId, DELETE /:vocabId`

## Description
Thao tác thêm, sửa, xóa từng từ vựng trong học phần.

## Requirements
- Thêm từ vựng mới: `POST /api/v1/study-modules/:id/vocabularies`.
- Cập nhật từ vựng: `PUT /api/v1/study-modules/:id/vocabularies/:vocabId`.
- Xóa từ vựng: `DELETE /api/v1/study-modules/:id/vocabularies/:vocabId`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /:id/vocabularies, PUT /:id/vocabularies/:vocabId, DELETE /:vocabId`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-42: ModuleItems] — Import Hàng loạt Từ vựng từ Tệp Excel / CSV

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-42-study-module-vocabularies-batch`
- **Pull Request:** `[FE] FE-42 - Import Hàng loạt Từ vựng từ Tệp Excel / CSV`
- **Labels:** `module: moduleitems`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/study-modules/:id/vocabularies/batch`

## Description
Hỗ trợ giáo viên/học viên import danh sách từ vựng nhanh chóng từ file.

## Requirements
- Phân tích file Excel/CSV tại client và gửi batch: `POST /api/v1/study-modules/:id/vocabularies/batch`.
- Xử lý hàng trăm từ vựng trong 1 request.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/study-modules/:id/vocabularies/batch`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-43: ModuleItems] — Quản lý Câu hỏi Trắc nghiệm trong Học phần

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-43-study-module-questions-crud`
- **Pull Request:** `[FE] FE-43 - Quản lý Câu hỏi Trắc nghiệm trong Học phần`
- **Labels:** `module: moduleitems`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /:id/questions, PUT /:id/questions/:mcId, DELETE /:mcId`

## Description
Thao tác thêm, cập nhật, xóa câu hỏi trắc nghiệm của học phần.

## Requirements
- Thêm câu hỏi: `POST /api/v1/study-modules/:id/questions`.
- Cập nhật câu hỏi: `PUT /api/v1/study-modules/:id/questions/:mcId`.
- Xóa câu hỏi: `DELETE /api/v1/study-modules/:id/questions/:mcId`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /:id/questions, PUT /:id/questions/:mcId, DELETE /:mcId`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-44: ModuleItems] — Import Hàng loạt Câu hỏi Trắc nghiệm (Batch)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-44-study-module-questions-batch`
- **Pull Request:** `[FE] FE-44 - Import Hàng loạt Câu hỏi Trắc nghiệm (Batch)`
- **Labels:** `module: moduleitems`, `type: feature`, `priority: low`
- **Backend API tương ứng:** `POST /api/v1/study-modules/:id/questions/batch`

## Description
Import danh sách câu hỏi trắc nghiệm từ file cấu trúc.

## Requirements
- Gửi dữ liệu mảng câu hỏi trắc nghiệm: `POST /api/v1/study-modules/:id/questions/batch`.
- Validate tính hợp lệ của các lựa chọn A, B, C, D trước khi gửi.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/study-modules/:id/questions/batch`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-45: Bookmarks] — Chức năng Dấu trang (Bookmarks Toggle)

- [x]
- **Phụ trách:** Han
- **Branch:** `feat/FE-45-bookmarks-toggle-integration`
- **Pull Request:** `[FE] FE-45 - Chức năng Dấu trang (Bookmarks Toggle)`
- **Labels:** `module: bookmarks`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /bookmarks, POST /bookmarks/folders/:folderId/toggle, POST /study-modules/:id/toggle`

## Description
Chuyển đổi nút lưu/bỏ lưu thư mục và học phần sang API backend `BE-20`.

## Requirements
- Lấy danh sách ID đã bookmark: `GET /api/v1/bookmarks`.
- Toggle lưu thư mục: `POST /api/v1/bookmarks/folders/:folderId/toggle`.
- Toggle lưu học phần: `POST /api/v1/bookmarks/study-modules/:studyModuleId/toggle`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /bookmarks, POST /bookmarks/folders/:folderId/toggle, POST /study-modules/:id/toggle`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-46: Bookmarks] — Xem Danh sách Thư mục & Học phần Đã lưu

- [x]
- **Phụ trách:** Han
- **Branch:** `feat/FE-46-bookmarks-saved-items-view`
- **Pull Request:** `[FE] FE-46 - Xem Danh sách Thư mục & Học phần Đã lưu`
- **Labels:** `module: bookmarks`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/bookmarks/folders, GET /api/v1/bookmarks/study-modules`

## Description
Hiển thị danh sách chi tiết các thư mục và học phần đã đánh dấu lưu trong trang Không gian của tôi (`app/my-space/page.tsx`).

## Requirements
- Danh sách thư mục đã lưu: `GET /api/v1/bookmarks/folders`.
- Danh sách học phần đã lưu: `GET /api/v1/bookmarks/study-modules`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/bookmarks/folders, GET /api/v1/bookmarks/study-modules`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-47: AI] — AI Generator — Tự động Sinh Đáp án Gây nhiễu

- [x]
- **Phụ trách:** Han
- **Branch:** `feat/FE-47-ai-generate-distractors`
- **Pull Request:** `[FE] FE-47 - AI Generator — Tự động Sinh Đáp án Gây nhiễu`
- **Labels:** `module: ai`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/ai/generate-distractors`

## Description
Tích hợp nút 'Tạo đáp án bằng AI' trong form thêm từ vựng/câu hỏi.

## Requirements
- Gọi API AI: `POST /api/v1/ai/generate-distractors` (`{ word, partOfSpeech, exampleSentence }`).
- Điền tự động 3 đáp án gây nhiễu chuẩn ngữ pháp vào form.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/ai/generate-distractors`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-48: AI] — AI Generator — Tự động Sinh Bài đọc Hiểu TOEIC

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-48-ai-generate-reading-article`
- **Pull Request:** `[FE] FE-48 - AI Generator — Tự động Sinh Bài đọc Hiểu TOEIC`
- **Labels:** `module: ai`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /ai/generate-reading, POST /study-modules/:id/reading-articles/auto-generate`

## Description
Tích hợp sinh bài đọc TOEIC Part 7 tự động từ danh sách từ vựng mục tiêu.

## Requirements
- Gọi API sinh bài đọc: `POST /api/v1/ai/generate-reading`.
- Gắn tự động bài đọc vào học phần: `POST /api/v1/study-modules/:id/reading-articles/auto-generate`.

## Acceptance Criteria
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /ai/generate-reading, POST /study-modules/:id/reading-articles/auto-generate`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-49: Upload] — Tải lên Tệp Đa phương tiện (Media & Avatar Upload)

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-49-media-files-upload`
- **Pull Request:** `[FE] FE-49 - Tải lên Tệp Đa phương tiện (Media & Avatar Upload)`
- **Labels:** `module: upload`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/files/upload, GET /api/v1/files/:path`

## Description
Chuyển đổi upload ảnh đại diện và âm thanh sang API Files của Backend.

## Requirements
- Tải file lên server: `POST /api/v1/files/upload` (FormData `file`).
- Truy xuất file tĩnh: `GET /api/v1/files/:path`.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/files/upload, GET /api/v1/files/:path`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-50: E2E] — Gỡ bỏ Firebase Client SDK & Nghiệm thu Liên thông Toàn diện

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `chore/FE-50-remove-firebase-e2e-audit`
- **Pull Request:** `[FE] FE-50 - Gỡ bỏ Firebase Client SDK & Nghiệm thu Liên thông Toàn diện`
- **Labels:** `module: e2e`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `Toàn bộ 110 endpoints Backend`

## Description
Gỡ bỏ `firebase` và `firebase-admin` khỏi `package.json`, xóa toàn bộ `app/api/*` cũ và kiểm thử E2E liên thông 110 API endpoints.

## Requirements
- `package.json` không còn dependency firebase.
- Xóa sạch `app/api/*`, `lib/firebase.ts`, `lib/firebase-admin.ts`.
- Chạy `npm run build` thành công đạt 0 lỗi.
- Kiểm thử liên thông toàn bộ 19 luồng giao diện người dùng.

## Acceptance Criteria
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Toàn bộ 110 endpoints Backend`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-51: Auth] — Chuẩn hóa Thông báo Lỗi Xác thực & Banner Linh vật Scory

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-51-auth-notifications-and-banner`
- **Pull Request:** `[FE] FE-51 - Chuẩn hóa Thông báo Lỗi Xác thực & Banner Linh vật Scory`
- **Labels:** `module: auth`, `type: feature`, `priority: high`
- **Backend API tương ứng:** `POST /api/v1/auth/login, POST /api/v1/auth/send-register-otp, POST /api/v1/auth/verify-register-otp, POST /api/v1/auth/register`

## Description
Chuẩn hóa cơ chế hiển thị thông báo lỗi xác thực từ Backend NestJS và tích hợp banner linh vật Scory tương tác với giao diện Việt hóa hoàn chỉnh trong AuthModal.

## Requirements
- Bắt các mã lỗi NestJS: `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED`, `EMAIL_ALREADY_EXISTS`, `RATE_LIMIT_EXCEEDED`, `INVALID_OTP` và hiển thị thông báo tiếng Việt thân thiện chuẩn mẫu.
- Tích hợp banner linh vật Scory tương tác trên cột trái AuthModal kèm các lời thoại động sinh động.
- Việt hóa toàn bộ tiêu đề cột trái, nhãn form và lời thoại của linh vật Scory.
- Xử lý các luồng xác thực: `POST /api/v1/auth/login`, `POST /api/v1/auth/send-register-otp`, `POST /api/v1/auth/verify-register-otp`, `POST /api/v1/auth/register`.

## Acceptance Criteria
- [x] Bắt chính xác mã lỗi NestJS (`INVALID_CREDENTIALS`, `ACCOUNT_LOCKED`, `EMAIL_ALREADY_EXISTS`, `RATE_LIMIT_EXCEEDED`, `INVALID_OTP`) và hiển thị thông báo tiếng Việt thân thiện chuẩn mẫu.
- [x] Việt hóa toàn bộ tiêu đề cột trái và lời thoại Scory trong AuthModal.
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/auth/login, POST /api/v1/auth/send-register-otp, POST /api/v1/auth/verify-register-otp, POST /api/v1/auth/register`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-52: Navigation] — Khôi phục Trang Chi tiết Bài thi / Học phần Hợp nhất (/test/[id])

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-52-unified-test-module-detail`
- **Pull Request:** `[FE] FE-52 - Khôi phục Trang Chi tiết Bài thi / Học phần Hợp nhất (/test/[id])`
- **Labels:** `module: test-detail`, `type: architecture`, `priority: critical`
- **Backend API tương ứng:** `GET /api/v1/tests/:id, GET /api/v1/study-modules/:id`

## Description
Khôi phục route `/test/[id]` thành trang chi tiết bài thi / học phần hợp nhất (Unified Test Detail), đồng thời chuyển giao diện phòng thi độc lập sang route `/exam/[id]`.

## Requirements
- Khôi phục route `/test/[id]` thành Unified Test Detail với FlashcardPreview 3D, StudyModesSection và 3 chế độ xem Cards/Table/Compact.
- Chuyển phòng thi độc lập về route `/exam/[id]`.
- Thiết lập chuyển hướng mượt cho `/test-detail/[id]` và `/module/[id]` về `/test/[id]`.
- Tải dữ liệu bài thi hoặc học phần tương ứng qua `GET /api/v1/tests/:id` và `GET /api/v1/study-modules/:id`.

## Acceptance Criteria
- [x] Khôi phục `/test/[id]` thành Unified Test Detail với FlashcardPreview 3D, StudyModesSection, 3 chế độ xem Cards/Table/Compact.
- [x] Chuyển phòng thi về `/exam/[id]`, đảm bảo luồng làm bài và nộp bài hoạt động ổn định.
- [x] Thiết lập chuyển hướng mượt cho `/test-detail/[id]` và `/module/[id]` về `/test/[id]`.
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/tests/:id, GET /api/v1/study-modules/:id`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-53: Learn] — Hiệu ứng Hạt lửa & Chuỗi Streak Linh vật Scory trong Chế độ Học

- [x]
- **Phụ trách:** Han
- **Branch:** `feat/FE-53-learn-gamification-streak`
- **Pull Request:** `[FE] FE-53 - Hiệu ứng Hạt lửa & Chuỗi Streak Linh vật Scory trong Chế độ Học`
- **Labels:** `module: learn`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/tests/:id, GET /api/v1/study-modules/:id`

## Description
Tích hợp cơ chế Gamification vào Chế độ Học với huy hiệu chuỗi streak Scory, hiệu ứng canvas hạt lửa cháy và nâng cấp màn hình tổng kết vòng học chi tiết.

## Requirements
- Tích hợp `ScoryStreakBadge` hiển thị chuỗi câu trả lời đúng liên tiếp.
- Tích hợp hiệu ứng hạt lửa bay `ScoryEmberCanvas` kích hoạt khi streak >= 3.
- Phát âm thanh chúc mừng tại các mốc kỷ lục streak (milestone 5/10/15).
- Nâng cấp `LearnRoundSummary` hiển thị đầy đủ từ loại tiếng Việt, phiên âm IPA, câu ví dụ kèm dịch.

## Acceptance Criteria
- [x] Tích hợp `ScoryStreakBadge`, `ScoryEmberCanvas` hạt lửa bay khi streak >= 3.
- [x] Phát âm thanh milestone 5/10/15 đúng thời điểm với khả năng bật/tắt linh hoạt.
- [x] Nâng cấp `LearnRoundSummary` hiển thị đầy đủ từ loại tiếng Việt, phiên âm IPA, câu ví dụ kèm dịch.
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/tests/:id, GET /api/v1/study-modules/:id`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-54: Exam] — Chức năng Ôn luyện lại các Câu trả lời Sai (Retake Mistakes)

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-54-failed-questions-retake`
- **Pull Request:** `[FE] FE-54 - Chức năng Ôn luyện lại các Câu trả lời Sai (Retake Mistakes)`
- **Labels:** `module: exam`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/exam-results/:id/wrong-questions, POST /api/v1/exam-results`

## Description
Cung cấp chức năng cho phép thí sinh làm lại và ôn tập chuyên sâu các câu trả lời sai trực tiếp từ màn hình kết quả thi.

## Requirements
- Kích hoạt nút 'Luyện tập lại câu sai' trên `ExamResultView` khi `totalNeedingPractice > 0`.
- Lấy danh sách câu hỏi làm sai từ API `GET /api/v1/exam-results/:id/wrong-questions`.
- Khởi tạo phòng thi ôn tập chỉ gồm tập câu hỏi sai.
- Chấm điểm và lưu kết quả ôn tập thông qua `POST /api/v1/exam-results`.

## Acceptance Criteria
- [x] Kích hoạt nút Luyện tập lại câu sai trên ExamResultView khi totalNeedingPractice > 0.
- [x] Khởi tạo phòng thi ôn tập chỉ gồm tập câu hỏi sai.
- [x] Chấm điểm và ghi nhận kết quả thi ôn tập chính xác qua `POST /api/v1/exam-results`.
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/exam-results/:id/wrong-questions, POST /api/v1/exam-results`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-55: Learn] — Đồng bộ Trạng thái Độ thuộc Từ vựng trong Học phần

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-55-learn-mastery-persistence`
- **Pull Request:** `[FE] FE-55 - Đồng bộ Trạng thái Độ thuộc Từ vựng trong Học phần`
- **Labels:** `module: learn`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/study-modules/:id/mastery, PUT /api/v1/study-modules/:id/mastery`

## Description
Đồng bộ và lưu trữ trạng thái độ thuộc từ vựng (Mastery Level) của người học với Backend nhằm duy trì tiến độ học tập xuyên suốt giữa các phiên làm việc.

## Requirements
- Kết nối hook `useLearnSession` với API để lưu trữ và phục hồi trạng thái độ thuộc từ vựng `not_studied`, `familiar`, `mastered` sau mỗi vòng học.
- Lấy trạng thái độ thuộc hiện tại qua `GET /api/v1/study-modules/:id/mastery`.
- Cập nhật trạng thái độ thuộc từ vựng mới qua `PUT /api/v1/study-modules/:id/mastery`.

## Acceptance Criteria
- [x] Kết nối hook useLearnSession với API để lưu trữ và phục hồi trạng thái độ thuộc từ vựng not_studied, familiar, mastered sau mỗi vòng học.
- [x] Cập nhật đồng bộ và chính xác qua `PUT /api/v1/study-modules/:id/mastery`.
- [x] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/study-modules/:id/mastery, PUT /api/v1/study-modules/:id/mastery`.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-56: Gamification] — Tích hợp Chuỗi Ngày học (Daily Streaks) & Cấp độ Linh vật Scory

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-56-mascot-gamification-streaks`
- **Pull Request:** `[FE] FE-56 - Tích hợp Chuỗi Ngày học (Daily Streaks) & Cấp độ Linh vật Scory`
- **Labels:** `module: gamification`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/users/me/mascot-stats, POST /api/v1/users/me/mascot-xp`

## Description
Kết nối widget linh vật ScoryCompanionWidget và trang /mascot với dữ liệu thực từ Backend: hiển thị chuỗi ngày học liên tục (Streak Flame), thanh điểm kinh nghiệm (XP) và cấp bậc linh vật học tập.

## Requirements
- Gọi API `GET /api/v1/users/me/mascot-stats` để hiển thị: currentStreak, maxStreak, currentXp, nextLevelXp, companionLevel, companionMood.
- Hiển thị pop-up chúc mừng thăng cấp linh vật hoặc duy trì chuỗi ngày học sau khi nộp bài thi hoặc hoàn thành bài học.
- Đồng bộ hiệu ứng hình ảnh ScoryAvatar tương ứng với tâm trạng và cấp độ học viên.

## Acceptance Criteria
- [x] Widget Scory phản ánh chính xác chuỗi ngày học thật của tài khoản từ Backend.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-57: Analytics] — Biểu đồ Xu hướng Điểm TOEIC & Khuyến nghị Ôn tập theo Part

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-57-toeic-analytics-part-recommendations`
- **Pull Request:** `[FE] FE-57 - Biểu đồ Xu hướng Điểm TOEIC & Khuyến nghị Ôn tập theo Part`
- **Labels:** `module: analytics`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/exam-results/analytics/trends`

## Description
Xây dựng biểu đồ xu hướng điểm số TOEIC hai kỹ năng Listening & Reading qua các bài thi đã làm, đồng thời phân tích nhận diện điểm yếu theo từng Part trong 7 Part để gợi ý bài học phù hợp.

## Requirements
- Gọi API `GET /api/v1/exam-results/analytics/trends` để lấy dữ liệu tiến trình điểm số và tỷ lệ chính xác từng Part.
- Render biểu đồ đường (Line Chart) hoặc cột xu hướng điểm Listening, Reading và Tổng điểm (thang 990).
- Hiển thị khối "Điểm yếu cần khắc phục": phân tích 2 Part có tỷ lệ đúng thấp nhất kèm nút bấm mở ngay đề thi/học phần tương ứng để ôn tập.

## Acceptance Criteria
- [x] Biểu đồ hiển thị mượt mà trên cả Desktop và Mobile với dữ liệu thời gian thực.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-58: Social] — Trạng thái Trực tuyến (Online/Offline) & Soạn tin nhắn (Typing Indicator)

- [x]
- **Phụ trách:** Han
- **Branch:** `feat/FE-58-social-presence-typing-indicator`
- **Pull Request:** `[FE] FE-58 - Trạng thái Trực tuyến (Online/Offline) & Soạn tin nhắn (Typing Indicator)`
- **Labels:** `module: social`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `Socket.io Gateway (user_status_changed, typing_start, typing_stop)`

## Description
Bổ sung chấm tròn xanh hiển thị trạng thái trực tuyến của bạn bè và hiệu ứng đang soạn tin nhắn trong giao diện chat cộng đồng.

## Requirements
- Lắng nghe sự kiện WebSocket `user_status_changed`: cập nhật trạng thái online/offline của bạn bè trong danh sách sidebar.
- Gửi sự kiện `typing_start` khi người dùng nhập văn bản và `typing_stop` khi dừng nhập 1.5 giây.
- Hiển thị hiệu ứng ba chấm động (`...`) trong khung chat khi người đối diện đang soạn tin.

## Acceptance Criteria
- [x] Trạng thái online/offline cập nhật tức thời khi bạn bè kết nối hoặc ngắt kết nối.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-59: Search] — Thanh Tìm kiếm Toàn cục với Gợi ý Phân loại Đa đối tượng

- [x]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-59-search-with-classified-suggestions`
- **Pull Request:** `[FE] FE-59 - Thanh Tìm kiếm Toàn cục với Gợi ý Phân loại Đa đối tượng`
- **Labels:** `module: search`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `GET /api/v1/tests, GET /api/v1/study-modules/community, GET /api/v1/folders/community`

## Description
Tích hợp SearchWithSuggestions vào thanh Navbar và Thư viện đề: tự động gợi ý phân nhóm (Đề thi TOEIC, Bộ từ vựng, Thư mục chia sẻ) khi người dùng gõ từ khóa.

## Requirements
- Tự động debounce 300ms khi gõ tìm kiếm.
- Dropdown kết quả hiển thị chia thành 3 nhóm rõ ràng với icon đại diện và số lượng kết quả.
- Hỗ trợ phím mũi tên Lên/Xuống để duyệt danh sách và Enter để truy cập nhanh trang chi tiết.

## Acceptance Criteria
- [x] Tìm kiếm phản hồi nhanh, không lag giật giao diện khi nhập ký tự.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-60: Community] — Chức năng Sao chép Học phần Công khai về Không gian Cá nhân (Fork/Clone)

- [x]
- **Phụ trách:** Huy & Han
- **Branch:** `feat/FE-60-clone-community-study-module`
- **Pull Request:** `[FE] FE-60 - Chức năng Sao chép Học phần Công khai về Không gian Cá nhân (Fork/Clone)`
- **Labels:** `module: community`, `type: feature`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/study-modules/:id/clone`

## Description
Cho phép học viên lưu bản sao của bất kỳ học phần công khai nào từ cộng đồng về "My Space" của mình để tự do chỉnh sửa, bổ sung từ vựng và luyện tập riêng.

## Requirements
- Thêm nút hành động "Sao chép về học phần của tôi" trên thẻ học phần cộng đồng và trang chi tiết học phần.
- Gọi API `POST /api/v1/study-modules/:id/clone`: sao chép toàn bộ danh sách từ vựng, bài đọc và câu hỏi trắc nghiệm sang quyền sở hữu của user hiện tại.
- Hiển thị thông báo thành công và điều hướng học viên đến học phần mới tạo.

## Acceptance Criteria
- [x] Học phần clone xuất hiện ngay trong tab Học phần của My Space.
- [x] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [x] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-69: Detail] — Phân tách Layout Module Detail vs Real Exam Detail & Khắc phục lỗi 401 chặn khách vãng lai

- [ ]
- **Phụ trách:** Huy & Worker
- **Branch:** `feat/FE-69-module-detail-layout-and-guest-access`
- **Pull Request:** `[FE] FE-69 - Phân tách Layout Module Detail vs Real Exam Detail & Khắc phục lỗi 401 chặn khách vãng lai`
- **Labels:** `module: test-detail`, `type: bugfix & refactor`, `priority: critical`
- **Backend API tương ứng:** `GET /api/v1/study-modules/:id, GET /api/v1/tests/:id, GET /api/v1/bookmarks`
- **Ảnh mẫu đối chứng:**
  - 📸 Giao diện mẫu chuẩn: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_detail_hero.png
  - 📸 Giao diện lỗi hiện tại (văng về login): file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/current_detail_hero.png

## Description
Khắc phục lỗi tự động chuyển hướng về /login khi khách vãng lai (guest) mở học phần công khai do API /api/v1/bookmarks trả về 401; đồng thời tách biệt layout học phần từ vựng thanh thoát, độc lập với layout đề thi TOEIC Full Test.

## Requirements
- Kiểm tra access token trước khi gọi API getUserBookmarks(), trả về local bookmarks nếu chưa đăng nhập.
- Điều kiện hóa giao diện trang /test/[id]: render layout mở, Breadcrumb "Học phần Từ vựng", Hero gọn gàng cho học phần từ vựng thay vì bảng cấu trúc Part của đề thi.
- Giữ nguyên hiển thị PartStructureMatrix cho đề thi chuẩn TOEIC Real Exam.

## Acceptance Criteria
- [ ] Khách vãng lai xem được chi tiết học phần công khai không bị redirect về /login.
- [ ] Giao diện học phần từ vựng không còn xuất hiện tab Part Matrix.
- [ ] Đạt 100% tests pass và Turbopack build thành công.

---

# [FE-70: Detail] — Khôi phục Widget FlashcardPreview tương tác 3D & Bộ 3 Chế độ xem danh sách thuật ngữ

- [ ]
- **Phụ trách:** Huy & Worker
- **Branch:** `feat/FE-70-flashcard-preview-and-3-view-modes`
- **Pull Request:** `[FE] FE-70 - Khôi phục Widget FlashcardPreview tương tác 3D & Bộ 3 Chế độ xem danh sách thuật ngữ`
- **Labels:** `module: module-detail`, `type: feature & UI`, `priority: high`
- **Backend API tương ứng:** `GET /api/v1/study-modules/:id`
- **Ảnh mẫu đối chứng:**
  - 📸 Mặt trước Flashcard: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_flashcard_front.png
  - 📸 Mặt sau Flashcard: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_flashcard_back.png
  - 📸 Chế độ Lưới thẻ (Cards): file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_detail_cards_view.png
  - 📸 Chế độ Bảng tra cứu (Table): file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_detail_table_view.png
  - 📸 Chế độ Hàng rút gọn (Compact): file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_detail_compact_view.png

## Description
Đưa FlashcardPreview tương tác lật 3D lên đầu trang chi tiết học phần và cung cấp thanh Toolbar chuyển đổi giữa 3 chế độ xem (Cards, Table, Compact) kèm tìm kiếm tức thì.

## Requirements
- FlashcardPreview hỗ trợ lật thẻ 3D, nút nghe phát âm Web Speech API, tự động phát Auto Play và điều hướng qua lại các thẻ.
- Toolbar chọn chế độ xem lưu trạng thái vào localStorage (`scoreup_vocab_view_mode`).
- Hỗ trợ lọc danh sách từ vựng theo từ khóa tức thì trên cả 3 view modes.

## Acceptance Criteria
- [ ] Thẻ FlashcardPreview lật mặt 3D mượt mà và phát âm chuẩn khi bấm icon loa.
- [ ] Chuyển đổi linh hoạt giữa 3 chế độ Cards, Table, Compact và lưu trạng thái vào localStorage.
- [ ] Đạt 100% tests pass.

---

# [FE-71: Detail] — Chuẩn hóa 5 Phương thức Luyện tập (StudyModesSection) & Flow chuyển trang tương ứng

- [ ]
- **Phụ trách:** Huy & Worker
- **Branch:** `feat/FE-71-study-modes-section-and-navigation-flow`
- **Pull Request:** `[FE] FE-71 - Chuẩn hóa 5 Phương thức Luyện tập (StudyModesSection) & Flow chuyển trang tương ứng`
- **Labels:** `module: test-detail`, `type: feature & flow`, `priority: high`
- **Backend API tương ứng:** `GET /api/v1/study-modules/:id`
- **Ảnh mẫu đối chứng:**
  - 📸 Khối 5 Phương thức học: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_detail_hero.png
  - 📸 Modal Cấu hình bài kiểm tra: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_modal_test_config.png

## Description
Hiển thị khối StudyModesSection với 5 thẻ phương thức luyện tập chuẩn Quizlet (Flashcards, Learn, Match, Test, Reading) và điều phối luồng chuyển trang chính xác.

## Requirements
- 5 thẻ đại diện 5 chế độ: Thẻ ghi nhớ (Flashcards), Học (Learn), Ghép thẻ (Match), Kiểm tra (Test), Luyện đọc (Reading).
- Click "Kiểm tra" mở modal cấu hình bài thi (ExamTestConfigModal / QuestionCountModal) trước khi điều hướng.
- Điều phối query params và route chính xác đến các module thi tương ứng.

## Acceptance Criteria
- [ ] 5 thẻ hiển thị đầy đủ icon, màu sắc và mô tả theo mẫu.
- [ ] Click từng phương thức điều hướng chuẩn xác sang màn hình học tương ứng.
- [ ] Đạt 100% tests pass.

---

# [FE-72: Learn] — Tái lập màn hình Cấu hình Học thích ứng trước khi vào bài (/test/[id]/learn)

- [ ]
- **Phụ trách:** Huy & Worker
- **Branch:** `feat/FE-72-adaptive-learn-onboarding-setup`
- **Pull Request:** `[FE] FE-72 - Tái lập màn hình Cấu hình Học thích ứng trước khi vào bài (/test/[id]/learn)`
- **Labels:** `module: learn`, `type: feature & UX`, `priority: high`
- **Backend API tương ứng:** `GET /api/v1/study-modules/:id, POST /api/v1/mascot/activity`
- **Ảnh mẫu đối chứng:**
  - 📸 Màn hình Setup Onboarding: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_learn_page.png
  - 📸 Màn hình Câu hỏi trắc nghiệm: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_learn_question.png
  - 📸 Màn hình Phản hồi Đúng/Sai: file:///home/manhhuy/.config/orca/antigravity-chat/antigravity-acp/brain/d56f7ef7-eb31-4f35-8ee5-c9c39eb6ecba/sample_learn_feedback.png

## Description
Thêm màn hình thiết lập Onboarding trước khi vào bài học thích ứng tại /test/[id]/learn, cho phép chọn hình thức câu hỏi (Thích ứng / Trắc nghiệm / Tự luận) và chiều câu hỏi (Nghĩa -> Từ / Từ -> Nghĩa / Song ngữ).

## Requirements
- Component LearnSetupView hiển thị trước khi người dùng bắt đầu câu hỏi đầu tiên.
- Áp dụng cấu hình người dùng chọn vào phiên làm bài trắc nghiệm từ vựng.
- Tích hợp hiệu ứng hạt lửa streak (FE-53) và thanh cấp độ linh vật Scory (FE-56).

## Acceptance Criteria
- [ ] Màn hình Onboarding setup khớp 100% giao diện dự án mẫu.
- [ ] Lựa chọn hình thức và chiều câu hỏi có hiệu lực ngay trong phiên học.
- [ ] Đạt 100% tests pass.

---

# [FE-73: Management] — Hoàn thiện Bộ Modals Quản lý Học phần Cá nhân (Thêm/Sửa từ, Nhập hàng loạt, Cài đặt)

- [ ]
- **Phụ trách:** Huy & Worker
- **Branch:** `feat/FE-73-module-management-modals-and-crud`
- **Pull Request:** `[FE] FE-73 - Hoàn thiện Bộ Modals Quản lý Học phần Cá nhân (Thêm/Sửa từ, Nhập hàng loạt, Cài đặt)`
- **Labels:** `module: module-detail`, `type: feature & CRUD`, `priority: medium`
- **Backend API tương ứng:** `POST /api/v1/study-modules/:id/vocabularies, PATCH /api/v1/study-modules/:id/vocabularies/:vocabId, DELETE /api/v1/study-modules/:id/vocabularies/:vocabId, PATCH /api/v1/study-modules/:id`

## Description
Cung cấp đầy đủ các modal quản lý học phần cho chủ sở hữu: VocabModal (thêm/sửa từ có gợi ý IPA), SmartParserModal/BatchVocabModal (nhập hàng loạt), và ModuleSettingsModal (đổi tên, cài đặt công khai/thư mục).

## Requirements
- VocabModal: hỗ trợ form nhập đầy đủ và nút tra cứu IPA tự động.
- SmartParserModal: bóc tách văn bản dán vào dạng bảng từ - nghĩa.
- ModuleSettingsModal: cập nhật tiêu đề, mô tả, thư mục và trạng thái công khai.
- 100% tương tác qua REST API NestJS backend, không gọi Firebase Client SDK.

## Acceptance Criteria
- [ ] Thêm, sửa, xóa từ vựng hoạt động chính xác qua REST API.
- [ ] Nhập từ vựng hàng loạt bóc tách đúng định dạng văn bản.
- [ ] Đạt 100% tests pass và Turbopack build thành công.

---
