# DANH SÁCH TICKETS PHÂN CÔNG CHO LẬP TRÌNH VIÊN: HUY
## Domain: Hạ tầng Core API Client, Auth/Session, User Profile/Stats, Notifications, Realtime Chat, Admin Portal & E2E Verification

> **Nguyên tắc:** Tập trung hoàn thiện `FE-01` làm nền tảng cho cả đội ngũ, sau đó làm `FE-02` để mở khóa các phân hệ cần xác thực.

---

# [FE-01: Foundation] — Xây dựng Hạ tầng API Client Trung tâm & Interceptors

- [ ]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-01-api-client-foundation`
- **Pull Request:** `[FE] FE-01 - Central API Client, Interceptors & Token Lifecycle`
- **Labels:** `module: foundation`, `type: feature`, `priority: high`

## Description
Xây dựng module HTTP Client trung tâm (`lib/api-client.ts`) quản lý toàn bộ giao tiếp mạng từ Frontend tới Backend NestJS (`http://localhost:3000/api/v1` hoặc qua `NEXT_PUBLIC_API_URL`), tự động đính kèm Bearer Token, giải mã Response Envelope và xử lý refresh token khi gặp lỗi 401.

## Requirements
- Cung cấp instance Axios / Fetch chuẩn cấu hình `baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'`.
- Request Interceptor: Tự động trích xuất `accessToken` từ Cookie hoặc LocalStorage và gán Header `Authorization: Bearer <token>`.
- Response Interceptor: Tự động trích xuất payload từ Response Envelope `{ success: true, data: T, message: string }`, ném Error rõ ràng khi `success: false`.
- Token Refresh Flow: Khi nhận mã lỗi `401 Unauthorized` từ API (ngoại trừ các endpoint public), hệ thống tạm hoãn các request đang chờ, gửi request `POST /api/v1/auth/refresh-token` kèm `refreshToken`, cập nhật token mới và tự động thực thi lại (retry) các request trước đó. Nếu refresh thất bại, xóa session và điều hướng về trang `/login`.

## Acceptance Criteria
- [ ] Mọi request gửi đi từ `apiClient` đều có header `Authorization: Bearer ...` khi người dùng đã đăng nhập.
- [ ] Dữ liệu trả về qua `apiClient.get/post/...` là payload thuần `data`, không yêu cầu component phải unwrap thủ công envelope `res.data.data`.
- [ ] Khi access token hết hạn (giả lập 401), hệ thống tự động refresh token ngầm và hoàn thành request ban đầu mà không làm gián đoạn trải nghiệm người dùng.

## Scope / Out of Scope
_In Scope:_ `lib/api-client.ts`, `lib/auth-tokens.ts`, types response envelope.  
_Out of Scope:_ Logic giao diện của các trang hoặc component cụ thể.

---

# [FE-02: Authentication] — Chuyển đổi AuthContext & Toàn bộ Luồng Xác thực sang Backend API

- [ ]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-02-auth-jwt-migration`
- **Pull Request:** `[FE] FE-02 - AuthContext & Authentication Flows Migration`
- **Labels:** `module: auth`, `type: feature`, `priority: high`

## Description
Loại bỏ hoàn toàn Firebase Auth khỏi `context/AuthContext.tsx`, `components/AuthModal.tsx` và `app/login/page.tsx`. Thay thế bằng hệ thống xác thực JWT của Backend (`/api/v1/auth/*`), bao gồm đăng ký qua Email OTP, đăng nhập bằng mật khẩu, quên mật khẩu và khôi phục phiên làm việc.

## Requirements
- Gửi mã OTP xác thực email đăng ký: `POST /api/v1/auth/email/send-otp` (`{ email }`).
- Xác thực OTP và đăng ký tài khoản mới: `POST /api/v1/auth/email/register` (`{ email, password, otp, fullName }`).
- Đăng nhập: `POST /api/v1/auth/email/login` (`{ email, password }`), nhận cặp `{ token: string, refreshToken: string, tokenExpires: number, user: User }`.
- Lấy thông tin tài khoản hiện tại khi khởi động app: `GET /api/v1/users/me`.
- Đăng xuất: `POST /api/v1/auth/logout`.
- Quên mật khẩu: `POST /api/v1/auth/forgot-password` (`{ email }`) và `POST /api/v1/auth/reset-password` (`{ email, otp, newPassword }`).

## Acceptance Criteria
- [ ] Đăng ký, Đăng nhập, Đăng xuất và Quên mật khẩu hoạt động hoàn hảo 100% không còn gọi tới Firebase Auth SDK.
- [ ] `AuthContext` cung cấp đầy đủ: `user`, `role` (`admin`, `teacher`, `user`), `isAuthenticated`, `isLoading`, `login`, `register`, `logout`.
- [ ] Khi F5 tải lại trang, trạng thái đăng nhập được giữ nguyên nhờ `GET /api/v1/users/me`.

## Scope / Out of Scope
_In Scope:_ `context/AuthContext.tsx`, `components/AuthModal.tsx`, `app/login/page.tsx`.  
_Out of Scope:_ Chỉnh sửa giao diện ngoài việc thay thế hàm gọi API xác thực.

---

# [FE-03: Users & Profile] — Tích hợp Hồ sơ Cá nhân, Cài đặt & Dashboard Học tập

- [ ]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-03-users-profile-stats`
- **Pull Request:** `[FE] FE-03 - User Profile, Settings & Performance Stats Dashboard`
- **Labels:** `module: profile`, `type: feature`, `priority: medium`

## Description
Chuyển đổi các trang hồ sơ người dùng (`app/profile/page.tsx`), cài đặt tài khoản (`app/settings/page.tsx`) và service `services/user.service.ts` sang kết nối REST API của Backend. Hiển thị Dashboard phân tích học tập cá nhân từ endpoint `BE-21`.

## Requirements
- Xem thông tin hồ sơ: `GET /api/v1/users/me`.
- Cập nhật thông tin cá nhân (họ tên, bio, avatar preset): `PATCH /api/v1/users/me`.
- Đổi mật khẩu: `POST /api/v1/auth/change-password` (`{ oldPassword, newPassword }`).
- Lấy số liệu thống kê Dashboard học tập: `GET /api/v1/users/stats`:
  - `completedExamsCount`, `totalQuestionsPracticed`, `totalVocabCount`, `averageAccuracy`, `recentResults`.
- Tìm kiếm người dùng công khai: `GET /api/v1/users/search?q=...`.

## Acceptance Criteria
- [ ] Chỉnh sửa họ tên, bio hoặc chọn avatar cập nhật tức thời và lưu thành công trên Backend.
- [ ] Dashboard trang profile hiển thị đầy đủ các chỉ số thống kê từ `GET /api/v1/users/stats`.
- [ ] Đổi mật khẩu kiểm tra chính xác mật khẩu cũ và hiển thị thông báo lỗi/thành công rõ ràng.

---

# [FE-04: Notifications] — Tích hợp Hệ thống Thông báo REST API & WebSocket Realtime

- [ ]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-04-notifications-websocket`
- **Pull Request:** `[FE] FE-04 - Notifications REST API & Realtime Socket Integration`
- **Labels:** `module: notifications`, `type: feature`, `priority: medium`

## Description
Thay thế toàn bộ logic thông báo trong `services/notification.service.ts`, `app/notifications/page.tsx` và chuông thông báo trên `components/Navbar.tsx` sang sử dụng REST API thông báo và lắng nghe thông báo đẩy thời gian thực qua WebSocket Gateway.

## Requirements
- Lấy danh sách thông báo phân trang: `GET /api/v1/notifications?page=1&limit=20`.
- Đánh dấu 1 thông báo đã đọc: `PATCH /api/v1/notifications/:id/read`.
- Đánh dấu tất cả thông báo đã đọc: `PATCH /api/v1/notifications/read-all`.
- Kết nối Socket.io client tới Backend với handshake token: `io(API_URL, { auth: { token } })`.
- Lắng nghe event `notification`: Khi nhận sự kiện, tự động tăng badge số thông báo chưa đọc trên Navbar và hiển thị Toast popup nếu người dùng đang online.

## Acceptance Criteria
- [ ] Trang thông báo tải danh sách chính xác từ Backend, hỗ trợ đánh dấu từng thông báo hoặc đọc tất cả.
- [ ] Badge thông báo trên Navbar cập nhật theo số lượng chưa đọc thực tế.
- [ ] Nhận thông báo realtime tức thời khi hoàn thành bài thi hoặc có thông báo hệ thống mới mà không cần F5.

---

# [FE-05: Social & Chat] — Tích hợp Kết bạn, Tin nhắn & Giao diện Chat Realtime

- [ ]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-05-social-realtime-chat`
- **Pull Request:** `[FE] FE-05 - Social Friends, Conversations & Realtime Chat`
- **Labels:** `module: social`, `type: feature`, `priority: high`

## Description
Chuyển đổi trang mạng xã hội & chat (`app/community/page.tsx`) cùng thư viện `lib/chat.ts` từ Firestore direct queries sang gọi hệ thống REST API Friends, Chat của Backend kết hợp kết nối WebSocket Socket.io (kết nối với tầng dữ liệu Firebase phía Backend từ `BE-22`).

## Requirements
- Bạn bè & Lời mời kết bạn:
  - Gửi lời mời: `POST /api/v1/friends/request` (`{ targetUserId }`).
  - Phản hồi lời mời (chấp nhận/từ chối): `POST /api/v1/friends/respond` (`{ requestId, accept }`).
  - Danh sách bạn bè: `GET /api/v1/friends`.
  - Danh sách lời mời đang chờ: `GET /api/v1/friends/requests`.
- Cuộc trò chuyện & Tin nhắn:
  - Lấy danh sách cuộc trò chuyện: `GET /api/v1/chat/conversations`.
  - Bắt đầu hoặc mở cuộc hội thoại: `POST /api/v1/chat/conversations` (`{ recipientId }`).
  - Lịch sử tin nhắn: `GET /api/v1/chat/conversations/:id/messages?limit=25&before=...`.
  - Gửi tin nhắn qua REST fallback: `POST /api/v1/chat/conversations/:id/messages` (`{ text }`).
- Realtime WebSocket:
  - Join room cuộc trò chuyện qua event: `join_conversation` (`{ conversationId }`).
  - Gửi tin nhắn realtime: event `send_message` (`{ conversationId, text }`).
  - Nhận tin nhắn mới: event `new_message` và render vào khung chat.
  - Lắng nghe sự kiện lời mời kết bạn mới: event `friend_request`.

## Acceptance Criteria
- [ ] Danh sách bạn bè, lời mời kết bạn và danh sách cuộc hội thoại hiển thị đầy đủ, đồng bộ.
- [ ] Nhắn tin giữa 2 tài khoản diễn ra tức thời qua WebSocket, tin nhắn gửi và nhận đúng thứ tự thời gian.
- [ ] Hỗ trợ lazy loading tin nhắn cũ khi cuộn lên đầu cuộc trò chuyện (`before` cursor).

---

# [FE-06: Admin Portal] — Tích hợp Admin Portal & Giám sát Khảo thí Dashboard

- [ ]
- **Phụ trách:** Huy
- **Branch:** `feat/FE-06-admin-portal-integration`
- **Pull Request:** `[FE] FE-06 - Admin Portal & Exam Monitoring Integration`
- **Labels:** `module: admin`, `type: feature`, `priority: medium`

## Description
Kết nối các trang quản trị trong `app/admin/` (`users`, `results`, `page.tsx`) với các API quản trị hệ thống (`/api/v1/admin/*`), bảo vệ trang với Route Guard chỉ cho phép người dùng có `role === 'admin'`.

## Requirements
- Bảo vệ phân quyền: Kiểm tra `user.role === 'admin'`, nếu không phải chuyển hướng về `/`.
- Quản trị người dùng (`app/admin/users/page.tsx`):
  - Danh sách người dùng: `GET /api/v1/admin/users?page=...&limit=...&search=...`.
  - Phân quyền (Gán role Admin/Teacher/User): `PATCH /api/v1/admin/users/:id/role`.
  - Khóa / Mở khóa tài khoản: `PATCH /api/v1/admin/users/:id/status` (`{ isBlocked: boolean }`).
- Giám sát khảo thí (`app/admin/results/page.tsx`):
  - Lấy tất cả lượt làm bài thi trong hệ thống: `GET /api/v1/admin/exam-results`.
- Thống kê Admin Dashboard (`app/admin/page.tsx`):
  - Chỉ số tổng quan: `GET /api/v1/admin/dashboard/stats` (tổng user, tổng đề thi, lượt thi trong ngày).
  - Biểu đồ tăng trưởng: `GET /api/v1/admin/dashboard/charts`.

## Acceptance Criteria
- [ ] Người dùng thường hoặc khách truy cập vào `/admin` bị chặn và chuyển hướng an toàn.
- [ ] Admin thao tác khóa/mở khóa tài khoản hoặc phân quyền RBAC thành công, phản ánh ngay lập tức trên UI.
- [ ] Giám sát khảo thí và biểu đồ thống kê hiển thị số liệu thực tế từ cơ sở dữ liệu.

---

# [FE-13: Cleanup & E2E] — Gỡ bỏ Firebase Client SDK, Xóa Route Handlers Cũ & Kiểm thử E2E

- [ ]
- **Phụ trách:** Huy & Han
- **Branch:** `chore/FE-13-cleanup-firebase-e2e`
- **Pull Request:** `[FE] FE-13 - Remove Firebase Client SDK, Route Handlers & E2E Verification`
- **Labels:** `module: cleanup`, `type: chore`, `priority: high`

## Description
Nhiệm vụ nghiệm thu và tinh gọn toàn diện dự án Frontend sau khi hoàn thành 12 tasks tích hợp: gỡ bỏ hoàn toàn package `firebase` và `firebase-admin` khỏi `package.json`, xóa sạch các Next.js Route Handlers cũ không còn sử dụng, và tiến hành kiểm thử liên thông toàn bộ các tính năng từ Presentation Layer tới Backend API.

## Requirements
- Gỡ bỏ dependencies: `npm uninstall firebase firebase-admin`.
- Dọn dẹp thư mục: Xóa toàn bộ file trong `app/api/*` (`dictionary`, `translate`, `ipa`, `auth`, `ai`).
- Dọn dẹp file cấu hình: Xóa `lib/firebase.ts`, `lib/firebase-admin.ts`, `scripts/seed-firestore.ts`.
- Rà soát toàn bộ mã nguồn: Đảm bảo không còn bất kỳ dòng import nào liên quan tới `firebase/auth`, `firebase/firestore`, `firebase/storage`.
- Chạy kiểm tra: `npm run lint` và `npm run build` đạt 0 lỗi TypeScript hay biên dịch.
- Thực hiện kiểm thử liên thông (End-to-End Smoke Test) toàn diện tất cả các phân hệ:
  1. Đăng ký OTP Email -> Đăng nhập JWT -> Nhận thông tin cá nhân.
  2. Tra từ điển, xem phiên âm IPA và dịch song ngữ.
  3. Làm bài thi TOEIC -> Tự động lưu tiến trình -> Nộp bài chấm điểm -> Xem kết quả & lịch sử.
  4. Quản lý thư mục -> Tạo học phần Flashcard -> Tạo đáp án bằng AI -> Sinh bài đọc hiểu -> Bookmark học phần.
  5. Tìm kiếm bạn bè -> Gửi lời mời -> Nhắn tin realtime qua WebSocket.
  6. Đăng nhập quyền Admin -> Xem Dashboard số liệu -> Khóa/Mở khóa tài khoản -> Giám sát khảo thí.

## Acceptance Criteria
- [ ] `package.json` không còn `firebase` hay `firebase-admin`.
- [ ] Lệnh `npm run build` thành công xuất sắc (Production build ready).
- [ ] Tất cả luồng người dùng hoạt động hoàn hảo, bảo mật và kết nối mượt mà với Backend `score-up-toeic-be`.
