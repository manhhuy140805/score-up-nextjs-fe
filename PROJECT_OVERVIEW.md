# ScoreUp TOEIC - Tổng quan dự án

## 1. Mục tiêu dự án

ScoreUp TOEIC là ứng dụng web luyện thi TOEIC, tập trung vào thư viện đề thi, luyện từ vựng, ngữ pháp TOEIC Part 5 và không gian học cá nhân. Ứng dụng cho phép người dùng làm bài theo nhiều chế độ, tạo học phần riêng, lưu kết quả, quản lý nội dung qua trang admin và kết nối với người học khác qua tính năng bạn bè/trò chuyện.

## 2. Chức năng chính

### Thư viện đề thi TOEIC

- Hiển thị danh sách đề/bài học từ dữ liệu mặc định và Firestore.
- Lọc bài học theo danh mục như Word Form, Ngữ pháp TOEIC, Câu bị động, Đuôi từ loại, Từ vựng TOEIC và Full Test.
- Hỗ trợ trang chi tiết đề thi tại `/test-detail/[id]`.
- Cho phép bắt đầu luyện tập với tùy chọn số câu và chế độ học.
- Sử dụng cache RAM và `localStorage` để tải danh sách đề nhanh hơn, đồng thời đồng bộ lại với Firestore.

### Làm bài và luyện tập

- Route làm bài chính: `/exam/[id]`.
- Hỗ trợ nhiều chế độ học:
  - Nhận biết loại từ (`pos`).
  - Trắc nghiệm nghĩa Việt -> Anh.
  - Trắc nghiệm nghĩa Anh -> Việt.
  - Tự luận Việt -> Anh.
  - Tự luận Anh -> Việt.
  - Trắc nghiệm Part 5 cho đề thi thực tế.
- Random thứ tự câu hỏi khi bắt đầu bài.
- Giới hạn số câu theo tùy chọn người dùng.
- Chấm đáp án tức thì, theo dõi câu đúng/sai, số lần thử và câu đã gắn cờ.
- Lưu kết quả bài thi vào Firestore.
- Hỗ trợ phát âm từ vựng bằng Web Speech API.
- Hiển thị IPA cho từ vựng thông qua component `IpaBadge`.

### Không gian cá nhân

- Route: `/my-space`.
- Yêu cầu đăng nhập để sử dụng.
- Người dùng có thể tạo, xem và xóa thư mục học tập.
- Mỗi thư mục chứa nhiều học phần.
- Học phần có 2 loại:
  - `vocabulary`: học phần từ vựng.
  - `real_exam`: đề trắc nghiệm thực tế.
- Khi bắt đầu học phần, ứng dụng tạo đề tương ứng với id dạng `custom_module_test_[moduleId]` và chuyển đến màn hình làm bài.

### Quản lý học phần

- Route chi tiết học phần: `/module/[id]`.
- Chủ sở hữu học phần hoặc admin có quyền quản lý nội dung.
- Hỗ trợ thêm, sửa, xóa từ vựng.
- Hỗ trợ thêm nhiều từ vựng theo batch.
- Tự động tra IPA khi thêm/sửa từ vựng.
- Hỗ trợ thêm, sửa, xóa câu hỏi trắc nghiệm.
- Có smart parser để tách câu hỏi, đáp án và lời giải từ văn bản thô.
- Đồng bộ học phần thành đề thi trong collection `tests` để có thể làm bài qua route `/exam/[id]`.

### Quản trị hệ thống

- Route: `/admin`.
- Chỉ người dùng có role `admin` mới truy cập được.
- Các tab quản trị hiện có:
  - Tổng quan.
  - Danh mục.
  - Đề thi.
  - Học phần.
  - Người dùng.
  - Kết quả bài thi.
- Quản lý danh mục bài học: tạo, sửa, xóa, đồng bộ danh mục mặc định.
- Quản lý đề thi: tạo đề, sửa metadata, xóa đề, đồng bộ đề mặc định lên Firestore.
- Smart parser để tạo đề thi Part 5 từ văn bản có định dạng câu hỏi/đáp án.
- Quản lý học phần người dùng.
- Quản lý role người dùng (`admin` / `user`).
- Xem danh sách kết quả làm bài gần đây.
- Đồng bộ IPA cho toàn bộ từ vựng trong học phần và đề thi trên Firestore.

### Đăng nhập và phân quyền

- Sử dụng Firebase Authentication.
- Đăng nhập/đăng ký bằng username và mật khẩu.
- Username được chuyển thành email nội bộ dạng `[username]@toeic.local`.
- Thông tin profile được đồng bộ vào collection `users`.
- Role mặc định là `user`.
- Username `admin` hoặc `quantri` được gán quyền admin nếu chưa có role riêng trong Firestore.
- `AuthProvider` bọc toàn bộ ứng dụng trong `app/layout.tsx`.

### Bạn bè và trò chuyện

- Route: `/community`.
- Yêu cầu đăng nhập.
- Tìm kiếm người dùng bằng username hoặc tên hiển thị.
- Gửi, chấp nhận và từ chối lời mời kết bạn.
- Khi chấp nhận kết bạn, hệ thống tạo conversation giữa hai người.
- Trò chuyện realtime bằng Firestore `onSnapshot`.
- Hỗ trợ tải thêm tin nhắn cũ theo cơ chế tăng `messageLimit`.
- Tự động cuộn đến tin nhắn mới khi người dùng đang ở gần cuối khung chat.

### Tra cứu IPA và phát âm

- API route: `/api/ipa`.
- Client helper: `lib/ipa.ts`.
- Có cache IPA trên RAM, `localStorage` và server memory.
- Nguồn tra IPA:
  - Free Dictionary API.
  - English Wiktionary.
  - Datamuse CMU Pronouncing API.
- Chuẩn hóa ký hiệu IPA về dạng phù hợp cho người học.
- API response có cache header để tối ưu hiệu năng.

## 3. Công nghệ đang sử dụng

### Frontend

- Next.js `16.3.2`.
- React `19.2.8`.
- React DOM `19.2.8`.
- TypeScript `^5`.
- App Router của Next.js trong thư mục `app/`.
- Client Components được sử dụng nhiều cho các màn hình tương tác (`"use client"`).
- CSS thuần trong `app/globals.css` với design system riêng theo phong cách Positivus.
- Font chính: Space Grotesk từ Google Fonts.

### Backend và dữ liệu

- Firebase Client SDK `^12.18.0`.
- Firebase Authentication cho đăng nhập/đăng ký.
- Cloud Firestore cho lưu trữ dữ liệu ứng dụng.
- Firebase Analytics được khởi tạo phía client khi trình duyệt hỗ trợ.
- Next.js API Route cho `/api/ipa`.

### Tooling và chất lượng mã nguồn

- ESLint `^9`.
- `eslint-config-next` `16.3.2`.
- Tailwind CSS `^4` và `@tailwindcss/postcss` `^4` đang có trong dependencies/tooling.
- TypeScript config trong `tsconfig.json`.
- Next config trong `next.config.ts`.

## 4. Cấu trúc route chính

| Route | Mô tả |
| --- | --- |
| `/` | Thư viện đề thi và danh mục bài học |
| `/exam/[id]` | Màn hình làm bài/luyện tập |
| `/test-detail/[id]` | Chi tiết đề thi trong thư viện |
| `/my-space` | Không gian cá nhân của người dùng |
| `/module/[id]` | Quản lý chi tiết học phần |
| `/community` | Bạn bè và trò chuyện |
| `/admin` | Bảng quản trị dành cho admin |
| `/api/ipa` | API tra cứu IPA |

## 5. Các collection Firestore đang được dùng

| Collection | Mục đích |
| --- | --- |
| `tests` | Lưu đề thi thư viện và đề được đồng bộ từ học phần |
| `categories` | Lưu danh mục bài học/đề thi |
| `exam_progress` | Lưu tiến trình làm bài đang dở |
| `exam_results` | Lưu kết quả bài thi |
| `user_folders` | Lưu thư mục học tập cá nhân |
| `user_modules` | Lưu học phần cá nhân |
| `users` | Lưu profile và role người dùng |
| `friend_requests` | Lưu lời mời kết bạn |
| `conversations` | Lưu danh sách hội thoại |
| `conversations/{id}/messages` | Lưu tin nhắn của từng hội thoại |

## 6. Biến môi trường

Firebase được cấu hình qua các biến môi trường chuẩn (Next.js config tự động map sang client bundle, không cần tiền tố `NEXT_PUBLIC_`):

- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_STORAGE_BUCKET`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_APP_ID`
- `FIREBASE_MEASUREMENT_ID`

Toàn bộ runtime trong `lib/firebase.ts`, `lib/firebase-admin.ts` và `next.config.ts` sử dụng trực tiếp các biến `FIREBASE_*`.

## 7. Scripts npm

| Lệnh | Mục đích |
| --- | --- |
| `npm run dev` | Chạy Next.js development server |
| `npm run build` | Build ứng dụng production |
| `npm run start` | Chạy production server sau khi build |
| `npm run lint` | Chạy ESLint |

## 8. Cấu trúc thư mục đáng chú ý

| Thư mục/File | Vai trò |
| --- | --- |
| `app/` | Route, layout, API route và CSS global |
| `components/` | Component dùng chung như Navbar, Footer, modal, card, admin layout |
| `context/AuthContext.tsx` | Quản lý auth state và role người dùng |
| `lib/firebase.ts` | Khởi tạo Firebase app, Firestore, Auth, Analytics |
| `lib/storage.ts` | Lớp thao tác dữ liệu chính với Firestore/cache/localStorage |
| `lib/chat.ts` | Logic bạn bè, conversation và messaging realtime |
| `lib/ipa.ts` | Tra cứu, cache, chuẩn hóa IPA và phát âm |
| `data/` | Bộ đề mặc định bundled trong source |
| `types/index.ts` | TypeScript types cho domain TOEIC, user, module, chat |
| `scripts/seed-firestore.ts` | Script seed dữ liệu lên Firestore |

## 9. Ghi chú kiến trúc

- Ứng dụng hiện đang nghiêng về client-side interactivity, nhiều page là Client Component.
- Firestore đóng vai trò backend chính; không có backend server riêng cho nghiệp vụ ngoài API tra IPA.
- Dữ liệu đề thi có chiến lược fallback: memory cache -> localStorage -> Firestore/default data.
- Học phần cá nhân được đồng bộ thành đề thi để tái sử dụng chung flow làm bài.
- Phân quyền chủ yếu được kiểm tra ở UI/client theo role trong Firestore.
- `next.config.ts` bật `reactStrictMode`, nén response và cấu hình cache cho `/api/ipa` cùng static assets.
