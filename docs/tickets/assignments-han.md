# DANH SÁCH 28 TICKETS PHÂN CÔNG CHO LẬP TRÌNH VIÊN: HAN
## Domain: Tools Utilities, Categories & Test Library, Exam Taking & Scoring, Folders & Modules, Flashcards, Bookmarks & AI Generator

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

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `GET /api/v1/bookmarks/folders, GET /api/v1/bookmarks/study-modules`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

---

# [FE-47: AI] — AI Generator — Tự động Sinh Đáp án Gây nhiễu

- [ ]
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
- [ ] Tính năng hoạt động ổn định, kết nối thông suốt với Backend qua `POST /api/v1/ai/generate-distractors`.
- [ ] Tuân thủ giới hạn kích thước PR (≤ 15 files hoặc ≤ 400 lines diff).
- [ ] Không còn bất kỳ truy vấn trực tiếp nào tới Firebase Client SDK.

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
