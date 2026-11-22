# DANH SÁCH TICKETS PHÂN CÔNG CHO LẬP TRÌNH VIÊN: HAN
## Domain: Tools Utilities, Categories & Test Library, Exam Taking & Scoring, Study Folders & Modules, Bookmarks, AI Generator & E2E Verification

> **Nguyên tắc:** Ngay khi `FE-01` hoàn thành, có thể tiến hành ngay `FE-07` và `FE-08` song song với luồng Auth của Huy.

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
