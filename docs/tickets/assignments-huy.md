# DANH SÁCH 20 TICKETS PHÂN CÔNG CHO LẬP TRÌNH VIÊN: HUY
## Domain: Core API Client, Auth JWT, User Profile/Stats, Notifications, Realtime Chat, Admin Portal & Media Upload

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

- [ ]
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

- [ ]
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

- [ ]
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

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/users/profile, PUT /api/v1/users/profile, PATCH /api/v1/users/:id`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-08: Profile] — Dashboard Thống kê Hiệu suất Học tập Cá nhân

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/users/stats`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-09: Profile] — Xem Hồ sơ Người dùng Khác & Tìm kiếm Bạn bè

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/users/search, GET /api/v1/users/:id/profile`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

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

- [ ]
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

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/social/friends, DELETE /api/v1/social/friends/:friendId`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-13: Social] — Gửi, Nhận & Phản hồi Lời mời Kết bạn

- [ ]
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

- [ ]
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

- [ ]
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

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/admin/dashboard`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-17: Admin] — Admin Quản lý Người dùng, Phân quyền RBAC & Khóa TK

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /admin/users, PATCH /:id/role, POST /:id/lock, POST /:id/unlock`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-18: Admin] — Admin Giám sát Khảo thí & Kiểm duyệt Học phần

- [ ]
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

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /categories, PUT /categories/:id, DELETE /categories/:id, POST /categories/sync-defaults`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-20: Admin] — Admin Quản lý Thư viện Đề thi, Câu hỏi & Bài đọc

- [ ]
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

# [FE-49: Upload] — Tải lên Tệp Đa phương tiện (Media & Avatar Upload)

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/files/upload, GET /api/v1/files/:path`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-50: E2E] — Gỡ bỏ Firebase Client SDK & Nghiệm thu Liên thông Toàn diện

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `Toàn bộ 110 endpoints Backend`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---
