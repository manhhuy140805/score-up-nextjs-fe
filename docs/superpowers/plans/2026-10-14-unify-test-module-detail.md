# Kế Hoạch Hợp Nhất Trang Chi Tiết: /test-detail & /module -> /test/[id]

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hợp nhất hai trang chi tiết đang bị phân mảnh ([`app/test-detail/[id]`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/app/test-detail/%5Bid%5D/page.tsx) và [`app/module/[id]`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/app/module/%5Bid%5D/page.tsx)) thành một trang duy nhất chuẩn hóa tại [`app/test/[id]/page.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/app/test/%5Bid%5D/page.tsx), dùng chung Data Adapter, Component UI và logic phân quyền.

**Architecture:** 
1. Xây dựng Data Adapter Hook `useStudyDetail(id)` có khả năng tự động nhận diện nạp dữ liệu từ cả 2 nguồn Firestore (`user_modules` cho học phần cá nhân và `tests` cho đề thi hệ thống), đồng thời chuẩn hóa quyền sở hữu (`canManage = isAdmin || (user?.uid === item.userId)`).
2. Xây dựng trang đích hợp nhất tại `app/test/[id]/page.tsx` sử dụng bộ component thống nhất (Header, Toolbar, ContentList, FlashcardPreview, StudyModesSection, Modals).
3. Đặt Redirect 308/Client Redirect tại 2 route cũ (`/test-detail/[id]` và `/module/[id]`) chuyển hướng sang `/test/[id]` để bảo toàn 100% link cũ và bookmark.
4. Cập nhật các component liên kết ngoài ([`TestCard.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/components/TestCard.tsx), [`ModuleCard.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/my-space/components/ModuleCard.tsx)) trỏ trực tiếp về `/test/[id]`.

**Tech Stack:** Next.js 16.3 (Turbopack, App Router), React 19, TypeScript, Firebase Firestore, Tailwind CSS v4.

---

## Global Constraints

- Phải đảm bảo backward compatibility: Tất cả URL cũ dạng `/module/[id]` và `/test-detail/[id]` đều chuyển hướng mượt mà sang `/test/[id]`.
- Giữ nguyên ranh giới nghiệp vụ đã chốt: Học phần Từ vựng có Flashcard preview & StudyModesSection; Đề thi thực tế chỉ có danh sách câu hỏi và popup chọn Thi thử / Luyện đề (không có dictation/flashcard).
- Tuyệt đối không tự ý chạy `git commit` khi người dùng chưa yêu cầu rõ ràng.

---

## Review Focus

1. **Khả năng phân giải ID hỗn hợp:** URL `/test/[id]` có thể nhận vào `moduleId` thuần (`module_xxx`), `custom_module_test_${moduleId}` hoặc `testId` hệ thống (`ets_xxx`). Hook adapter phải tìm đúng dữ liệu và không bị lỗi 404.
2. **Quyền quản trị & chỉnh sửa:** Người tạo học phần (`isOwner`) hoặc Admin (`isAdmin`) có đầy đủ quyền Thêm/Sửa/Xóa và Dán đề; người học khác chỉ có quyền Bookmark và Luyện tập.
3. **Chuyển đổi dữ liệu câu hỏi / từ vựng:** Khi nạp từ `tests`, tách rạch ròi các câu trắc nghiệm thuần và các câu từ vựng (nếu có).
4. **Trạng thái Bookmark & Public:** Thao tác lưu học phần hoặc chuyển trạng thái Công khai/Riêng tư phải đồng bộ đúng collection nguồn.
5. **Đồng bộ điều hướng trong ứng dụng:** Các trang Home, Thư viện đề, Không gian cá nhân, Thông báo, Thư mục khi click vào thẻ đều trỏ đến `/test/[id]`.

---

## Tasks

### Task 1: Xây Dựng Unified Data Service & Hook (`useUnifiedTestDetail`)

**Files:**
- Create: `features/test-detail/hooks/useUnifiedTestDetail.ts`
- Modify: `services/module.service.ts` / `services/exam.service.ts`

**Interfaces:**
- Consumes: `fetchStudyModuleById(id)`, `fetchTestById(id)`, `useAuth()`
- Produces: `useUnifiedTestDetail(id)` trả về:
  - `data`: Thông tin thống nhất (`id`, `title`, `description`, `authorName`, `isPublic`, `isOwner`, `canManage`, `isRealExam`, `isVocab`, `vocabs`, `mcQuestions`, `totalCount`, `allowedModes`)
  - `handlers`: Các hàm CRUD (thêm/sửa/xóa từ vựng, câu trắc nghiệm, dán đề parser, toggle public, toggle bookmark, bắt đầu học)

- [x] **Step 1: Tạo hook `useUnifiedTestDetail.ts`**
  - Nhận `id: string`.
  - Nếu `id` có tiền tố `custom_module_test_`, tách lấy `rawModuleId`.
  - Thử tải từ `fetchStudyModuleById(id)` trước. Nếu tìm thấy, xác định đây là học phần người dùng (`source = "module"`).
  - Nếu không tìm thấy, thử tải từ `fetchTestById(id)` (`source = "test"`).
  - Chuẩn hóa thành đối tượng `UnifiedStudyItem`.

- [x] **Step 2: Viết các action CRUD đồng bộ theo `source`**
  - Nếu `source === "module"`, gọi `addVocabularyToModule`, `updateVocabularyInModule`, `addMcQuestionToModule`, v.v.
  - Nếu `source === "test"`, gọi `updateToeicTestQuestionsInFirestore`.

- [x] **Step 3: Kiểm thử Typecheck với `npx tsc --noEmit`**

---

### Task 2: Xây Dựng Trang Hợp Nhất `/test/[id]/page.tsx`

**Files:**
- Create: `app/test/[id]/page.tsx`
- Modify: Tái sử dụng các UI components chất lượng cao nhất từ `features/module-detail/components/` và `features/test-detail/components/`

- [x] **Step 1: Tạo file `app/test/[id]/page.tsx`**
  - Gọi `use(params)` lấy `id`.
  - Sử dụng `useUnifiedTestDetail(id)`.
  - Render Navbar, Footer, Loader khi đang tải.
  - Render Header hợp nhất (hiển thị title, tác giả, bookmark, nút công khai nếu là owner, nút Bắt đầu / Phương thức học).

- [x] **Step 2: Render nội dung theo loại học phần**
  - Nếu `isVocab`: Hiển thị `FlashcardPreview` và `StudyModesSection` tối giản.
  - Nếu `isRealExam`: Ẩn FlashcardPreview và StudyModesSection, giữ giao diện thuần đề thi tập trung.
  - Hiển thị Toolbar quản trị (Thêm từ / Thêm câu hỏi / Dán đề) cho Admin/Owner.
  - Hiển thị danh sách câu hỏi / từ vựng.

- [x] **Step 3: Tích hợp đầy đủ các Modal thao tác**
  - `QuestionCountModal`: Mở popup chọn thi thử / luyện tập (cho đề thực tế) hoặc chọn số câu (cho từ vựng).
  - `EditModal`: Modal sửa/thêm câu hỏi hoặc từ vựng.
  - `SmartParserModal`: Modal dán đề thông minh.
  - `ConfirmModal`: Xác nhận xóa.

- [x] **Step 4: Kiểm thử Typecheck và Build Next.js**
  - Chạy `npx tsc --noEmit` và `npm run build`.

---

### Task 3: Chuyển Hướng (Redirect) Các Route Cũ & Cập Nhật Toàn Bộ Link Trong Dự Án

**Files:**
- Modify: `app/test-detail/[id]/page.tsx` (Chuyển thành Redirect sang `/test/[id]`)
- Modify: `app/module/[id]/page.tsx` (Chuyển thành Redirect sang `/test/[id]`)
- Modify: `components/TestCard.tsx` (Trỏ trực tiếp về `/test/${encodeURIComponent(test.id)}`)
- Modify: `features/my-space/components/ModuleCard.tsx` (Trỏ về `/test/${m.id}`)
- Modify: Các liên kết `href` còn lại trong thư mục và kết quả thi.

- [x] **Step 1: Đặt redirect tại `app/test-detail/[id]/page.tsx`**
  - Nhận params và gọi `redirect(`/test/${encodeURIComponent(resolvedParams.id)}`)`.

- [x] **Step 2: Đặt redirect tại `app/module/[id]/page.tsx`**
  - Nhận params và gọi `redirect(`/test/${encodeURIComponent(resolvedParams.id)}`)`.

- [x] **Step 3: Cập nhật `components/TestCard.tsx`**
  - Đơn giản hóa thẻ link nút Chi Tiết: Luôn trỏ về `/test/${encodeURIComponent(test.id)}`, loại bỏ hoàn toàn ternary check `custom_module_test_`.

- [x] **Step 4: Cập nhật `features/my-space/components/ModuleCard.tsx`**
  - Link thẻ trỏ về `/test/${m.id}`.

- [x] **Step 5: Rà soát toàn bộ dự án tìm các link `/test-detail/` hoặc `/module/` còn sót lại**
  - Chạy `grep -rn "/test-detail/" .` và `grep -rn "/module/" .` để cập nhật đồng bộ.

---

### Task 4: Kiểm Thử Toàn Diện & Tinh Gọn Mã Nguồn

**Files:**
- Cleanup / Deprecate các component trùng lặp không còn dùng.

- [x] **Step 1: Chạy Typecheck kiểm tra toàn bộ ứng dụng**
  - `npx tsc --noEmit`

- [x] **Step 2: Chạy kiểm thử Build Turbopack**
  - `npm run build` xác nhận route `/test/[id]` được tạo thành công cùng với 16 static routes khác.

- [x] **Step 3: Kiểm tra hành vi thực tế (Verification)**
  - Thử truy cập một đề hệ thống (`/test-detail/xxx` -> redirect `/test/xxx`).
  - Thử truy cập một học phần cá nhân (`/module/xxx` -> redirect `/test/xxx`).
  - Xác nhận đề thi thực tế không có flashcard/chính tả; học phần từ vựng có flashcard/study modes tối giản.
