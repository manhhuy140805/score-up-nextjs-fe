# Kế Hoạch Thiết Kế Lại Trang Chi Tiết Học Phần Từ Vựng (/test/[id])

> **Goal:** Nâng cấp toàn diện trải nghiệm học từ vựng trên trang chi tiết học phần ([`app/test/[id]/page.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/app/test/%5Bid%5D/page.tsx)) theo chuẩn Quizlet hiện đại: Flashcard tương tác 3D nổi bật, 5 phương thức học tinh gọn bắt mắt, danh sách thẻ từ vựng trực quan kèm audio phát âm tức thì, và thanh công cụ quản lý thông minh.

---

## 🎨 Kiến Trúc Giao Diện Mới (New Design Architecture)

```
+-------------------------------------------------------------------------------+
| HEADER HỌC PHẦN (Title, Author, Total Words, Bookmark, Public Toggle)       |
+-------------------------------------------------------------------------------+
| 1. QUIZLET FLASHCARD PREVIEW NỔI BẬT (3D Flip, Audio, Shuffle, Shortcuts)     |
|    - Thẻ to trung tâm (min-height 280px-320px)                                |
|    - Mặt trước: Từ vựng to, IPA, Loại từ (màu riêng), Loa phát âm lớn         |
|    - Mặt sau: Nghĩa tiếng Việt, Câu ví dụ song ngữ, Highlight từ khóa         |
|    - Thanh điều khiển: [<] [1/25] [>] | [Trộn thẻ] [Tự động chạy] [Phóng to]  |
|    - Gợi ý phím tắt: [Space] Lật thẻ • [← / →] Chuyển từ                      |
+-------------------------------------------------------------------------------+
| 2. KHỐI PHƯƠNG THỨC HỌC TẬP TINH GỌN (5 Study Modes Cards)                   |
|    - Thẻ ghi nhớ (Flashcard) • Học & Luyện tập • Chính tả • Tự luận • Kiểm tra|
|    - Icon màu sắc riêng biệt, hiệu ứng hover nhấc thẻ, nút "Vào học →"        |
|    - Nút "Tùy chỉnh số câu" mở modal phân đoạn học tập                        |
+-------------------------------------------------------------------------------+
| 3. THANH CÔNG CỤ TÌM KIẾM & QUẢN TRỊ (Sticky Filter & Action Toolbar)         |
|    - Ô tìm kiếm từ vựng thời gian thực + đếm kết quả ("Hiển thị 12/25 từ")   |
|    - Quản trị viên: [+ Thêm từ vựng] [✨ Dán đề AI] [🗑️ Xóa đã chọn]         |
+-------------------------------------------------------------------------------+
| 4. DANH SÁCH THẺ TỪ VỰNG HIỆN ĐẠI (Enhanced VocabCard List)                   |
|    - Thẻ 2 cột hoặc hàng ngang rộng rãi, bo góc mềm mại                       |
|    - Nút phát âm trực tiếp ngay trên mỗi từ (Web Speech API)                  |
|    - Phân biệt màu loại từ: Danh từ (Xanh dương), Động từ (Xanh lá),          |
|      Tính từ (Cam/Hổ phách), Trạng từ (Tím)                                   |
|    - Câu ví dụ song ngữ được highlight từ khóa chính                         |
+-------------------------------------------------------------------------------+
```

---

## 📋 Chi Tiết Các Hạng Mục Nâng Cấp

### Task 1: Nâng Cấp Thẻ Flashcard Preview Đỉnh Cao (`components/FlashcardPreview.tsx`)
- **Visuals**: Thiết kế thẻ to hơn (min-height 280px - 320px), hiệu ứng xoay lật 3D CSS `transform-style: preserve-3d` và `perspective: 1000px` mượt mà, bóng đổ mềm mại (`shadow-md hover:shadow-xl`).
- **Phát âm & Thông tin**:
  - Mặt trước: Từ vựng kích thước lớn (`text-4xl sm:text-5xl font-black`), phiên âm IPA rõ nét, huy hiệu loại từ được phối màu chuẩn, nút loa âm thanh to tròn với hiệu ứng ripple sóng âm khi click.
  - Mặt sau: Nghĩa tiếng Việt nổi bật, câu ví dụ tiếng Anh kèm dịch nghĩa tiếng Việt, làm nổi bật từ khóa bằng font đậm hoặc màu xanh.
- **Tính năng điều khiển**:
  - Hỗ trợ phím tắt bàn phím: `Space` (Lật thẻ), `ArrowLeft` / `ArrowRight` (Chuyển thẻ trước/sau).
  - Nút **Trộn thẻ (Shuffle)** ngẫu nhiên thứ tự.
  - Nút **Tự động lật (Auto-play)**: Tự động chuyển thẻ sau 3.5 giây giúp người học rảnh tay.
  - Nút **Mở toàn màn hình (Fullscreen)** chuyển sang chế độ học sâu.

### Task 2: Hiện Đại Hóa Khối Phương Thức Học (`components/StudyModesSection.tsx`)
- Phối màu biểu tượng đặc trưng cho từng phương thức:
  - 🎴 **Thẻ ghi nhớ**: Tím/Indigo (`bg-indigo-50 text-indigo-600 border-indigo-200`)
  - ⚡ **Học & Luyện tập**: Xanh lá/Emerald (`bg-emerald-50 text-emerald-600 border-emerald-200`)
  - 🎧 **Luyện chính tả**: Hổ phách/Amber (`bg-amber-50 text-amber-600 border-amber-200`)
  - ✍️ **Tự luận (Viết)**: Xanh lam/Sky (`bg-sky-50 text-sky-600 border-sky-200`)
  - 📝 **Kiểm tra**: Hoa hồng/Rose (`bg-rose-50 text-rose-600 border-rose-200`)
- Thẻ có hiệu ứng tương tác: `hover:-translate-y-1 hover:shadow-md transition-all duration-200`.
- Hiển thị nút "Bắt đầu →" rõ ràng khi hover, kích thích cảm hứng học tập.

### Task 3: Nâng Cấp Danh Sách Thẻ Từ Vựng (`features/module-detail/components/VocabCard.tsx`)
- **Tích hợp nút phát âm (Speaker Audio)** ngay trên từng thẻ từ vựng để người học có thể nghe trực tiếp khi cuộn xem danh sách từ mà không cần lật flashcard.
- **Huy hiệu Loại từ (Part of Speech)**:
  - Danh từ (`n`): Badge Xanh dương
  - Động từ (`v`): Badge Xanh lá
  - Tính từ (`adj`): Badge Cam/Hổ phách
  - Trạng từ (`adv`): Badge Tím
- **Câu ví dụ song ngữ**: Thiết kế khung nền mềm `bg-slate-50/80` tinh tế, tự động làm đậm từ vựng khóa trong câu ví dụ.
- Hiển thị bẫy trắc nghiệm (distractors) dạng tag nhỏ gọn cho người biên soạn.

### Task 4: Nâng Cấp Thanh Công Cụ & Tích Hợp Vào Trang `/test/[id]`
- Cập nhật [`app/test/[id]/page.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/app/test/%5Bid%5D/page.tsx):
  - Thanh tìm kiếm từ vựng với nút xóa nhanh `(x)`, hiển thị số từ tìm thấy (`Tìm thấy X/Y từ`).
  - Thanh công cụ quản lý dạng nút bo tròn hiện đại, hiển thị thanh checkbox "Chọn tất cả" rõ ràng.
  - Tối ưu responsive trên màn hình điện thoại (Mobile) và máy tính (Desktop).
- **Kiểm thử**: Chạy `npx tsc --noEmit` (0 lỗi) và `npm run build` (Next.js Turbopack).

---

## 🚀 Các Bước Thực Hiện Cụ Thể

- [x] **Step 1:** Nâng cấp `components/FlashcardPreview.tsx` với giao diện 3D, autoplay, phím tắt và ripple audio.
- [x] **Step 2:** Nâng cấp `components/StudyModesSection.tsx` với phối màu hiện đại và hiệu ứng hover nhấc thẻ.
- [x] **Step 3:** Bổ sung nút loa phát âm trực tiếp và màu sắc loại từ vào `features/module-detail/components/VocabCard.tsx`.
- [x] **Step 4:** Cập nhật bố cục trang `app/test/[id]/page.tsx` và thanh công cụ tìm kiếm/quản lý.
- [x] **Step 5:** Kiểm thử Typecheck (`npx tsc --noEmit`) và Build (`npm run build`).
