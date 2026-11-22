# ĐẶC TẢ CHI TIẾT TOÀN BỘ CÁC TICKETS FRONTEND (FE-01 ĐẾN FE-13)
## Dự án: Score Up TOEIC (`score-up-nextjs-fe`)
## Mục tiêu: Decoupling Firebase Client SDK và Tích hợp Backend API (`score-up-toeic-be`)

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

# [FE-07: Tools & Utilities] — Tích hợp Bộ Tiện ích Từ điển, Phiên âm IPA & Dịch thuật

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-07-tools-dictionary-translate`
- **Pull Request:** `[FE] FE-07 - Smart Dictionary, IPA & Translation Integration`
- **Labels:** `module: tools`, `type: feature`, `priority: medium`

## Description
Chuyển đổi toàn bộ logic tra cứu từ vựng popup, phiên âm IPA trên `components/IpaBadge.tsx` và màn hình học từ vựng từ Next.js Route Handlers cũ (`app/api/dictionary`, `app/api/ipa`, `app/api/translate`) sang gọi Backend API (`/api/v1/tools/*`).

## Requirements
- Tra từ điển thông minh: `POST /api/v1/tools/dictionary` (`{ word: string }`), nhận định nghĩa, từ loại, câu ví dụ và audio phát âm.
- Tra cứu & đồng bộ phiên âm IPA:
  - Tra 1 từ: `POST /api/v1/tools/ipa` (`{ word: string }`).
  - Đồng bộ hàng loạt phiên âm IPA: `POST /api/v1/tools/ipa/batch` (`{ words: string[] }`).
- Dịch thuật hai chiều Anh - Việt / Việt - Anh: `POST /api/v1/tools/translate` (`{ text: string, sourceLang: "en"|"vi", targetLang: "vi"|"en" }`).

## Acceptance Criteria
- [ ] Click tra từ trên giao diện học tập trả về đúng định nghĩa, phát âm audio và phiên âm IPA từ Backend.
- [ ] Dịch văn bản song ngữ chính xác, có cơ chế debounce để tránh spam API.
- [ ] Tận dụng cơ chế In-Memory Cache của Backend, phản hồi nhanh chóng (< 100ms cho từ đã cache).

---

# [FE-08: Categories & Tests] — Tích hợp Danh mục & Thư viện Đề thi TOEIC

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-08-categories-tests-library`
- **Pull Request:** `[FE] FE-08 - Categories & TOEIC Tests Library Integration`
- **Labels:** `module: tests`, `type: feature`, `priority: medium`

## Description
Viết lại `services/category.service.ts` và các trang thư viện đề thi (`app/community-tests/`, `app/test-detail/[id]/`) để lấy danh mục và danh sách đề thi TOEIC từ Backend NestJS thay vì truy vấn trực tiếp Firestore.

## Requirements
- Lấy danh sách danh mục đề thi: `GET /api/v1/categories` (sắp xếp theo `order`).
- Lấy danh sách đề thi TOEIC: `GET /api/v1/tests?page=...&limit=...&categoryId=...&difficulty=...&search=...`.
- Chi tiết đề thi và thông tin cấu trúc (số câu hỏi, thời gian làm bài, tác giả): `GET /api/v1/tests/:id`.
- Quản trị danh mục (cho Admin trong `app/admin/categories`): `POST /api/v1/categories`, `PUT /api/v1/categories/:id`, `DELETE /api/v1/categories/:id`.

## Acceptance Criteria
- [ ] Trang danh sách đề thi hiển thị đầy đủ danh mục, hỗ trợ lọc theo thể loại, độ khó và tìm kiếm từ khóa mượt mà.
- [ ] Trang chi tiết đề thi tải đầy đủ thông tin mô tả, danh sách câu hỏi phân loại theo Part 1 - Part 7.
- [ ] Không còn bất kỳ query Firestore nào trong `category.service.ts` hay màn hình đề thi.

---

# [FE-09: Exam Taking] — Tích hợp Làm bài thi, Tự động lưu Tiến trình & Nộp bài Chấm điểm

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-09-exam-taking-scoring`
- **Pull Request:** `[FE] FE-09 - Exam Taking, Auto-save Progress & Submission Scoring`
- **Labels:** `module: exam`, `type: feature`, `priority: high`

## Description
Chuyển đổi toàn bộ dịch vụ khảo thí trong `services/exam.service.ts` và phòng thi `app/test/[id]/page.tsx`. Tích hợp cơ chế tự động lưu bài thi dở dang (Auto-save) và nộp bài chấm điểm tự động từ Backend.

## Requirements
- Tự động lưu tiến trình (Auto-save): `POST /api/v1/exam-progress/:testId` (`{ answers: Record<string, string>, currentQuestionIndex, timeLeft }`).
- Khôi phục tiến trình khi thí sinh quay lại bài thi: `GET /api/v1/exam-progress/:testId`.
- Xóa tiến trình dở dang: `DELETE /api/v1/exam-progress/:testId`.
- Nộp bài thi: `POST /api/v1/exam-results/submit` (`{ testId, answers, timeSpentSeconds, mode }`).
- Nhận kết quả chấm điểm tức thời: điểm nghe, điểm đọc, tổng điểm TOEIC (10-990), danh sách câu đúng/sai kèm giải thích chi tiết.
- Lịch sử bài thi cá nhân: `GET /api/v1/exam-results/my-history`.
- Chi tiết kết quả một bài thi: `GET /api/v1/exam-results/:id`.

## Acceptance Criteria
- [ ] Trong khi làm bài, tiến trình tự động lưu ngầm định kỳ (mỗi 30s hoặc mỗi khi chọn đáp án) không gây giật lag UI.
- [ ] F5 hoặc vô tình đóng tab mở lại sẽ hiển thị modal xác nhận tiếp tục làm bài thi dở dang.
- [ ] Nộp bài tính điểm chính xác theo barem TOEIC Part 1 - Part 7, hiển thị giao diện báo cáo kết quả chi tiết.

---

# [FE-10: Study Folders & Modules] — Tích hợp Thư mục Học tập Cá nhân & Học phần Flashcards

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-10-folders-study-modules`
- **Pull Request:** `[FE] FE-10 - Study Folders, Modules & Items Management`
- **Labels:** `module: study-modules`, `type: feature`, `priority: high`

## Description
Chuyển đổi toàn bộ logic quản lý học tập trong `services/module.service.ts`, `app/my-space/`, `app/folder/[id]`, `app/module/[id]` sang kết nối Backend API. Hỗ trợ CRUD Thư mục, Học phần Flashcard, sao chép đề thi và quản lý items (từ vựng, câu hỏi, bài đọc).

## Requirements
- Quản lý Thư mục:
  - Danh sách thư mục cá nhân: `GET /api/v1/folders`.
  - CRUD Thư mục: `POST /api/v1/folders`, `PUT /api/v1/folders/:id`, `DELETE /api/v1/folders/:id`.
  - Khám phá thư mục cộng đồng: `GET /api/v1/community/folders`.
- Quản lý Học phần Flashcard:
  - Danh sách học phần cá nhân: `GET /api/v1/study-modules`.
  - CRUD Học phần: `POST /api/v1/study-modules`, `PUT /api/v1/study-modules/:id`, `DELETE /api/v1/study-modules/:id`.
  - Sao chép đề thi thành học phần: `POST /api/v1/study-modules/clone-test` (`{ testId, targetFolderId }`).
  - Khám phá học phần cộng đồng: `GET /api/v1/community/study-modules`.
- Quản lý Nội dung bên trong Học phần (Items):
  - Thêm thẻ từ vựng: `POST /api/v1/study-modules/:id/vocabularies` (và batch import: `/batch`).
  - Sửa/Xóa từ vựng: `PUT /api/v1/study-modules/:id/vocabularies/:vocabId`, `DELETE /...`.
  - Thêm câu hỏi trắc nghiệm: `POST /api/v1/study-modules/:id/mc-questions`.
  - Cập nhật bài đọc hiểu: `PUT /api/v1/study-modules/:id/reading`.

## Acceptance Criteria
- [ ] Tạo thư mục, di chuyển học phần vào thư mục mượt mà.
- [ ] Chức năng học Flashcard lật thẻ, học trắc nghiệm và chế độ ghép thẻ vận hành trơn tru với dữ liệu từ Backend.
- [ ] Sao chép đề thi tạo thành công học phần mới chứa đầy đủ toàn bộ câu hỏi.

---

# [FE-11: Bookmarks] — Tích hợp Hệ thống Dấu trang (Bookmarks)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-11-bookmarks-integration`
- **Pull Request:** `[FE] FE-11 - Bookmarks System for Folders & Modules Integration`
- **Labels:** `module: bookmarks`, `type: feature`, `priority: medium`

## Description
Chuyển đổi `services/bookmark.service.ts` sang kết nối Backend API Bookmarks (`BE-20`). Cho phép người dùng đánh dấu lưu hoặc bỏ lưu các thư mục và học phần cộng đồng yêu thích để ôn tập nhanh chóng từ Không gian của tôi (`app/my-space/page.tsx`).

## Requirements
- Lấy danh sách ID các thư mục & học phần đã lưu: `GET /api/v1/bookmarks`.
- Chuyển đổi trạng thái lưu/bỏ lưu thư mục: `POST /api/v1/bookmarks/folders/:folderId/toggle`.
- Chuyển đổi trạng thái lưu/bỏ lưu học phần: `POST /api/v1/bookmarks/study-modules/:moduleId/toggle`.
- Xem danh sách chi tiết thư mục đã bookmark: `GET /api/v1/bookmarks/folders`.
- Xem danh sách chi tiết học phần đã bookmark: `GET /api/v1/bookmarks/study-modules`.

## Acceptance Criteria
- [ ] Nhấn icon bookmark trên card học phần/thư mục cộng đồng cập nhật trạng thái ngay lập tức (Optimistic UI update).
- [ ] Tab "Đã lưu" trong trang Không gian của tôi (`/my-space`) hiển thị chuẩn xác toàn bộ các thư mục và học phần đã bookmark.
- [ ] Không còn lưu bookmark trực tiếp vào Firestore User document.

---

# [FE-12: AI Services] — Tích hợp AI Generator (Sinh Distractor & Bài đọc TOEIC)

- [ ]
- **Phụ trách:** Han
- **Branch:** `feat/FE-12-ai-services-integration`
- **Pull Request:** `[FE] FE-12 - AI Services Integration for Distractors & Reading`
- **Labels:** `module: ai`, `type: feature`, `priority: medium`

## Description
Tích hợp các tính năng AI hỗ trợ học tập vào giao diện tạo nội dung học phần (`app/module/[id]/`): tự động sinh 3 đáp án gây nhiễu ngữ cảnh thông minh khi tạo từ vựng và tự động tạo bài đọc hiểu TOEIC Part 7 tích hợp từ vựng mục tiêu.

## Requirements
- Sinh đáp án gây nhiễu cho từ vựng: `POST /api/v1/ai/generate-distractors` (`{ word, partOfSpeech, exampleSentence }`).
- Tự động sinh bài đọc hiểu TOEIC: `POST /api/v1/ai/generate-reading` (`{ targetWords, topic, level }`).
- Tự động tạo bài đọc và gắn trực tiếp vào học phần: `POST /api/v1/study-modules/:id/auto-reading`.
- Hiển thị loading skeleton chuyên nghiệp trong quá trình chờ mô hình AI xử lý.

## Acceptance Criteria
- [ ] Nhấn nút "Tạo đáp án bằng AI" trong modal thêm từ vựng tự động điền 3 đáp án gây nhiễu chất lượng cao.
- [ ] Tạo bài đọc TOEIC sinh đầy đủ tiêu đề, nội dung bài đọc in đậm từ vựng mục tiêu và 2-4 câu hỏi trắc nghiệm kiểm tra khả năng đọc hiểu.
- [ ] Xử lý an toàn khi mất mạng hoặc nhà cung cấp AI quá tải: hiển thị thông báo lỗi thân thiện thay vì làm đơ ứng dụng.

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
