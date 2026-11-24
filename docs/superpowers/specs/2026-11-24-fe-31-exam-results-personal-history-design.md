# Technical Design Spec: FE-31 Lịch sử Khảo thí Cá nhân (Personal Exam Archive)

**Ticket:** FE-31: Exam — Lịch sử Khảo thí Cá nhân (Personal Exam Archive)  
**Module:** `exam`  
**Branch:** `feat/FE-31-exam-results-personal-history`  
**Pull Request:** `[FE] FE-31 - Lịch sử Khảo thí Cá nhân (Personal Exam Archive)`  
**Labels:** `module: exam`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `GET /api/v1/exam-results/my`

---

## 1. Intent & The Why

Trong quá trình ôn luyện TOEIC, việc theo dõi sự tiến bộ theo thời gian và đánh giá phong độ qua từng đề thi là yếu tố tối quan trọng.
Trước đây, giao diện cá nhân chỉ hiển thị cố định 5 bài gần nhất trong tab Thống kê mà không có khả năng:
1. **Duyệt toàn bộ kho bài thi đã làm (Archive):** Xem lại toàn bộ các bài thi đã làm từ trước đến nay.
2. **Sắp xếp linh hoạt:** Sắp xếp theo ngày thi (mới nhất/cũ nhất) hoặc theo điểm số đạt được (cao nhất/thấp nhất) để học viên nhận diện bài làm tốt nhất và bài cần khắc phục.
3. **Tìm kiếm & Phân trang:** Nhanh chóng tìm kiếm đề thi theo tên hoặc mã đề, không bị tràn trang khi làm nhiều đề.
4. **Kết nối trực tiếp tới báo cáo:** Bấm vào xem lại báo cáo chi tiết (`/test-result/:id`) hoặc làm lại ngay (`/exam/:testId`).

Mục tiêu của **FE-31** là nâng cấp endpoint `GET /api/v1/exam-results/my` hỗ trợ sắp xếp, tách riêng Tab thứ 4 *"Lịch sử thi"* trong Profile (`ProfileTabNav`) với giao diện lưu trữ trực quan và các bộ lọc tương tác mượt mà.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Mở rộng hàm `fetchUserExamResults(userId?, options?)` trong [services/exam-result.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/exam-result.service.ts):
  - Hỗ trợ options: `sortBy?: 'date' | 'score'`, `order?: 'asc' | 'desc'`, `search?: string`, `limit?: number`.
  - Gửi query params chuẩn REST lên Backend `GET /api/v1/exam-results/my?sortBy=...&order=...`.
  - Tích hợp bộ lọc và thuật toán sắp xếp client-side dự phòng khi offline.
- Cập nhật kiểu `ProfileTab`: Thêm `"history"` vào `features/profile/types/index.ts`.
- Bổ sung Tab *"Lịch sử thi"* trong `ProfileTabNav.tsx`.
- Xây dựng component `features/profile/components/ProfileHistoryTab.tsx`:
  - Thanh tìm kiếm theo tên đề thi.
  - Dropdown sắp xếp: Mới nhất (`date-desc`), Cũ nhất (`date-asc`), Điểm cao nhất (`score-desc`), Điểm thấp nhất (`score-asc`).
  - Hàng chỉ số nhanh: Tổng số bài thi đã làm, Điểm cao nhất, Điểm trung bình.
  - Danh sách bài thi dạng card hiển thị: Tên bài thi, Ngày giờ thi, Thời gian làm bài, Điểm TOEIC (Nghe | Đọc | Tổng 10–990).
  - Hành động: Nút *"Chi tiết"* (`/test-result/[id]`) và nút *"Làm lại"* (`/exam/[testId]`).
  - Phân trang gọn gàng (6 bài/trang) kèm nút Previous / Next.
- Cập nhật `ProfileStatsTab.tsx`: Thêm nút *"Xem tất cả lịch sử →"* kích hoạt chuyển nhanh sang tab `history`.
- 100% unit tests pass, zero lỗi TypeScript compilation, không phụ thuộc Firebase Client SDK.

### 2.2 Non-Goals
- Không thay đổi trang chi tiết bài thi `/test-result/[id]` đã hoàn thiện ở FE-30.
- Không sửa đổi logic tính điểm ETS ở FE-29.

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, ...)`).
- **Không nhồi nhét quá tải vào Tab Thống kê:** Giữ tab Thống kê làm Dashboard tổng quan và tab Lịch sử thi làm Archive chuyên biệt.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size:** Product code diff ≤ 400 lines, tổng số files ≤ 15.
- **Backend API:** `GET /api/v1/exam-results/my` (hoặc `GET /api/v1/exam-results/user/:id`).
- **Resilience:** Fallback mượt mà sang `localStorage` nếu API bảo trì.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tạo `ProfileHistoryTab.tsx` chuyên trách + Nâng cấp tham số sắp xếp trong `exam-result.service.ts`
- **Mô tả:** 
  - Nâng cấp `fetchUserExamResults` với options `{ sortBy, order, search }`.
  - Thêm tab `history` vào `ProfileTabNav` và tạo component `ProfileHistoryTab.tsx`.
  - Tab `stats` giữ làm dashboard rút gọn, có nút chuyển nhanh sang `history`.
- **Ưu điểm:** Bố cục rõ ràng, chuyên nghiệp; không phải tải lại toàn bộ trang; diff tinh gọn (~200 dòng).

### Phương án 2: Tạo route URL riêng `/profile/history/page.tsx`
- **Mô tả:** Tách hẳn ra route mới ngoài Profile tabs.
- **Lý do loại bỏ:** Bắt người dùng reload toàn trang và không dùng được state chung của `useProfile`.

---

## 5. Detailed Technical Specifications

### 5.1 Service: `fetchUserExamResults` Options
```typescript
export interface FetchExamResultsOptions {
  sortBy?: "date" | "score";
  order?: "asc" | "desc";
  search?: string;
  limit?: number;
}

export async function fetchUserExamResults(
  userId?: string,
  options?: FetchExamResultsOptions
): Promise<ExamResultHistory[]>;
```
- Query building:
  - Nối các params `sortBy`, `order`, `search`, `limit` vào URL: `/exam-results/my?sortBy=...&order=...`.
  - Client-side fallback sorting:
    - Khi `sortBy === 'score'`: sắp xếp theo `totalScore` (hoặc `score`).
    - Khi `sortBy === 'date'` (mặc định): sắp xếp theo `completedAt` hoặc `createdAt`.
    - Khi có `search`: lọc tên đề thi không phân biệt hoa thường (`title.toLowerCase().includes(search)`).

### 5.2 Component: `ProfileHistoryTab.tsx`
- **Props:**
  - `results: ExamResultHistory[]`
  - `loading?: boolean`
  - `onRefresh?: () => void`
- **State nội bộ:**
  - `searchTerm: string`
  - `sortBy: 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc'`
  - `currentPage: number` (itemsPerPage = 6)
- **Computed stats:**
  - `maxScore = Math.max(...results.map(r => r.totalScore || 0))`
  - `avgScore = Math.round(results.reduce((s, r) => s + (r.totalScore || 0), 0) / results.length)`
- **UI Elements:**
  - Input tìm kiếm với icon `Search`.
  - Dropdown `<select>` sắp xếp với icon `ArrowUpDown`.
  - 3 Thẻ thống kê nhanh: Tổng bài đã thi, Điểm kỷ lục, Điểm trung bình.
  - Thẻ bài thi với badge điểm TOEIC 3 cột, ngày thi, thời gian làm, nút "Xem chi tiết" và "Làm lại".
  - Thanh phân trang với nút "Trước", "Sau" và chỉ số trang hiện tại.

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/exam-results-history.test.ts`)**
   - Test `fetchUserExamResults` với options `sortBy`, `order`, `search`.
   - Test fallback sorting và filtering offline qua `localStorage`.
2. **Task 2: Service Extension (`services/exam-result.service.ts`)**
   - Cập nhật hàm `fetchUserExamResults` hỗ trợ `FetchExamResultsOptions`.
3. **Task 3: Profile Tab Navigation & `ProfileHistoryTab` Component**
   - Mở rộng `ProfileTab` trong `features/profile/types/index.ts`.
   - Cập nhật `ProfileTabNav.tsx`.
   - Tạo `ProfileHistoryTab.tsx`.
   - Tích hợp vào `app/profile/page.tsx` và thêm nút chuyển tab từ `ProfileStatsTab.tsx`.
4. **Task 4: Full Verification & PR Creation**
   - Run `npm test`, `npx tsc --noEmit`.
   - Check diff limit (≤ 15 files, ≤ 400 lines diff) và tạo PR.
