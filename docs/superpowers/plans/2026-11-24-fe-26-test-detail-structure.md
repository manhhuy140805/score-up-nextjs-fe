# FE-26: Tests — Chi tiết Đề thi & Khảo sát Cấu trúc Câu hỏi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi trang `app/test-detail/[id]/page.tsx` từ redirect tạm thời thành trang chi tiết & khảo sát cấu trúc đề thi TOEIC Part 1–7 kết nối Backend REST API `GET /api/v1/tests/:id`, thay thế 100% Firebase Client SDK.

**Architecture:** Mở rộng `services/test.service.ts` với hàm `fetchTestById` có bộ đệm In-Memory RAM cache `test_${id}` và fallback an toàn. Xây dựng component `PartStructureMatrix` trực quan hóa phân bổ câu hỏi 7 Part (Listening & Reading) và tích hợp vào trang `app/test-detail/[id]/page.tsx` cùng Hero Banner và Accordion xem trước câu hỏi theo Part.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide React, Axios API Client (`lib/api-client.ts`), Node.js Test Runner.

**Spec:** [`docs/superpowers/specs/2026-11-24-fe-26-test-detail-structure-design.md`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-26-test-detail-structure-design.md)

## Global Constraints

- **File Count Limit:** ≤ 15 files.
- **Product Code Diff Limit:** ≤ 400 lines diff (ước tính ~180–220 lines).
- **Backend API:** Kết nối qua `GET /api/v1/tests/:id` bằng `api.get` từ `lib/api-client.ts`.
- **Decoupling:** 0 truy vấn trực tiếp Firestore tới collection `tests` trong luồng xem chi tiết đề thi.
- **Type Safety:** `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage:** Toàn bộ test suite chạy đạt 100% pass với `npm test`.

## Review Focus

1. **ID chứa ký tự đặc biệt:** Xử lý `encodeURIComponent` khi gọi API backend và decode an toàn params từ Next.js App Router (`use(params)`).
2. **Cache Hit & Revalidation:** Chuyển đổi qua lại giữa trang khảo sát và phòng thi không kích hoạt request thừa lên Backend (`test_${id}`).
3. **Đề thi rỗng hoặc câu hỏi thiếu part:** Hàm tính toán ma trận `PartStructureMatrix` xử lý an toàn các câu hỏi không có trường `part` hoặc mảng `questions` rỗng.
4. **Offline / Backend 500 Failure:** Tự động fallback về `DEFAULT_TOEIC_TESTS` hoặc `localStorage` cache mà không làm sập trang.
5. **Giao diện Responsive & Phân quyền:** Giao diện co giãn tốt trên Mobile và Desktop; học viên chỉ có quyền xem trước câu hỏi (`canManage = false`), không hiển thị nút chỉnh sửa/xóa câu hỏi quản trị.

---

### Task 1: Chuẩn bị Git Branch & Data Service `fetchTestById`

**Files:**
- Modify: `services/test.service.ts:250-270`
- Test: `tests/test-service.test.ts`

**Interfaces:**
- Consumes:
  - `api.get<ToeicTest>(url: string)` từ `@/lib/api-client`
  - `getFromMemoryCache`, `setToMemoryCache`, `getLocalCachedTests`, `updateSingleLocalTest` từ `./cache.service`
  - `DEFAULT_TOEIC_TESTS` từ `@/data`
- Produces:
  - `fetchTestById(id: string): Promise<ToeicTest | null>`
  - `testService.fetchTestById`

- [ ] **Step 1: Tạo Git branch `feat/FE-26-test-detail-structure` từ `origin/main`**

```bash
git checkout -B feat/FE-26-test-detail-structure origin/main
```

- [ ] **Step 2: Viết Unit Test cho `fetchTestById` trong `tests/test-service.test.ts`**

Bổ sung `describe("fetchTestById - Single Test Detail API with Cache & Fallback")`:
- Gọi `GET /tests/:id` thành công và lưu vào in-memory cache `test_${id}`.
- Trả về dữ liệu từ in-memory cache khi đã có trong cache mà không gọi API lần 2.
- Fallback về `DEFAULT_TOEIC_TESTS` hoặc local cache khi API ném lỗi.
- Trả về `null` khi `id` rỗng hoặc không tồn tại.

- [ ] **Step 3: Chạy test để xác nhận test thất bại (Red)**

```bash
node --test tests/test-service.test.ts
```
Expected: FAIL với lỗi `testService.fetchTestById is not a function`.

- [ ] **Step 4: Cài đặt `fetchTestById` trong `services/test.service.ts`**

Thực hiện:
- Kiểm tra `!id || !id.trim()`, trả về `null`.
- Kiểm tra `getFromMemoryCache<ToeicTest>(`test_${cleanId}`)`.
- Gọi `api.get<ToeicTest>(`/tests/${encodeURIComponent(cleanId)}`)`.
- Khi có kết quả: gọi `setToMemoryCache` và `updateSingleLocalTest`.
- Trong khối `catch`: bắt lỗi an toàn và fallback sang `getLocalCachedTests` hoặc `DEFAULT_TOEIC_TESTS`.
- Export `fetchTestById` độc lập và trong object `testService`.

- [ ] **Step 5: Chạy lại test xác nhận test chuyển sang màu xanh (Green)**

```bash
node --test tests/test-service.test.ts
```
Expected: PASS toàn bộ các test case.

- [ ] **Step 6: Commit Task 1**

```bash
git add services/test.service.ts tests/test-service.test.ts
git commit -m "feat(tests): add fetchTestById with in-memory caching and fallback"
```

---

### Task 2: Xây dựng Component Ma trận Cấu trúc Part 1–7 (`PartStructureMatrix`)

**Files:**
- Create: `features/test-detail/components/PartStructureMatrix.tsx`
- Modify: `features/test-detail/components/index.ts`

**Interfaces:**
- Consumes:
  - `Question` từ `@/types`
- Produces:
  - `PartStructureMatrix`: Component React nhận props:
    ```ts
    interface PartStructureMatrixProps {
      questions: Question[];
      activePart: number | null;
      onSelectPart: (part: number) => void;
    }
    ```

- [ ] **Step 1: Viết component `features/test-detail/components/PartStructureMatrix.tsx`**

Tính toán số lượng câu hỏi và tỷ lệ % phân bổ cho 7 Part chuẩn TOEIC:
- Nhóm Listening (Part 1–4):
  - Part 1: Mô tả tranh (Photographs)
  - Part 2: Hỏi & Đáp (Question-Response)
  - Part 3: Đoạn hội thoại (Short Conversations)
  - Part 4: Bài nói ngắn (Short Talks)
- Nhóm Reading (Part 5–7):
  - Part 5: Điền vào câu (Incomplete Sentences)
  - Part 6: Điền đoạn văn (Text Completion)
  - Part 7: Đọc hiểu văn bản (Reading Comprehension)
Hiển thị:
- Header 2 khối kỹ năng: Listening (tổng số câu & %) và Reading (tổng số câu & %).
- Grid 7 thẻ Part tương tác: Số lượng câu, tỷ trọng %, badge trạng thái và hiệu ứng chọn (`activePart === partNumber`).
- Hỗ trợ click để mở rộng xem trước danh sách câu hỏi của Part đó.

- [ ] **Step 2: Export `PartStructureMatrix` qua `features/test-detail/components/index.ts`**

Export component trong file barrel:
```ts
export { default as PartStructureMatrix } from "./PartStructureMatrix";
```

- [ ] **Step 3: Kiểm tra biên dịch TypeScript**

```bash
npx tsc --noEmit
```
Expected: PASS (0 errors).

- [ ] **Step 4: Commit Task 2**

```bash
git add features/test-detail/components/PartStructureMatrix.tsx features/test-detail/components/index.ts
git commit -m "feat(test-detail): create PartStructureMatrix component for TOEIC 7-part breakdown"
```

---

### Task 3: Chuyển đổi Trang `app/test-detail/[id]/page.tsx` thành Trang Khảo Sát Đề Thi

**Files:**
- Modify: `app/test-detail/[id]/page.tsx`

**Interfaces:**
- Consumes:
  - `fetchTestById` từ `@/services/test.service`
  - `PartStructureMatrix` từ `@/features/test-detail/components`
  - `TestDetailQuestionList` từ `@/features/test-detail/components`
  - `Navbar`, `Footer` từ `@/components`
  - Icons: `Clock`, `HelpCircle`, `User`, `ArrowLeft`, `Play`, `ChevronDown`, `ChevronUp`, `BookOpen`, `ShieldCheck` từ `lucide-react`
- Produces:
  - Next.js Client Page `TestDetailPage` tại `app/test-detail/[id]/page.tsx`

- [ ] **Step 1: Cập nhật `app/test-detail/[id]/page.tsx` với giao diện khảo sát hoàn chỉnh**

Thực hiện:
- Chuyển thành `"use client"`.
- Dùng `use(params)` để lấy `id` an toàn theo chuẩn Next.js App Router mới.
- Fetch `testData` qua `fetchTestById(detailId)` trong `useEffect`.
- Hiển thị State Loading mượt mà với Skeleton / Spinner và State Không tìm thấy đề thi.
- Render **Hero Banner**:
  - Breadcrumbs & Nút "Quay lại thư viện đề thi" (`/community-tests` hoặc `/`).
  - Tiêu đề đề thi (`title`), danh mục (`category`), độ khó (`difficulty`).
  - Thông số tổng quan: Thời gian (`timeLimit || 120` phút), Tổng số câu hỏi (`questions.length`), Tác giả (`authorName || 'ScoreUp Academic Team'`).
  - Nút CTA chính: "Bắt đầu làm bài" nổi bật (`href={`/test/${detailId}`}`) có icon `Play`.
- Render **Ma trận cấu trúc**:
  - Nhúng `PartStructureMatrix` hiển thị tỷ trọng câu hỏi.
- Render **Accordion Xem trước câu hỏi theo Part**:
  - Cho phép người học mở rộng/thu gọn Part đã chọn.
  - Lọc mảng câu hỏi theo `q.part === activePart`.
  - Nhúng `TestDetailQuestionList` ở chế độ xem trước học viên (`canManage = false`, không hiển thị các nút Sửa/Xóa của Admin).

- [ ] **Step 2: Kiểm tra biên dịch TypeScript**

```bash
npx tsc --noEmit
```
Expected: PASS (0 errors).

- [ ] **Step 3: Commit Task 3**

```bash
git add app/test-detail/[id]/page.tsx
git commit -m "feat(test-detail): transform test-detail page into comprehensive exam structure overview"
```

---

### Task 4: Kiểm thử Tích Hợp Toàn Diện, Rà Soát Firebase SDK & Đo Lường Kích Thước PR

**Files:**
- Test check: Toàn bộ project

- [ ] **Step 1: Chạy toàn bộ bộ test suite**

```bash
npm test
```
Expected: 100% pass, không có test nào bị hồi quy.

- [ ] **Step 2: Kiểm tra loại bỏ triệt để Firebase Client SDK trong luồng xem chi tiết đề**

```bash
git grep "firebase" app/test-detail/
```
Expected: Không tìm thấy bất kỳ import hay tham chiếu nào tới Firebase trong `app/test-detail/`.

- [ ] **Step 3: Kiểm tra Typecheck toàn dự án**

```bash
npx tsc --noEmit
```
Expected: Exit code 0.

- [ ] **Step 4: Kiểm tra kích thước PR (Files & Lines diff)**

```bash
git diff --stat origin/main...HEAD
```
Expected:
- Số file thay đổi: ≤ 5 files (rất an toàn so với trần ≤ 15 files).
- Tổng lines diff: ≤ 250 lines (rất an toàn so với trần ≤ 400 lines).

- [ ] **Step 5: Ghi nhận và sẵn sàng tạo PR**

```bash
git status
```
Expected: Working tree clean, sẵn sàng push branch `feat/FE-26-test-detail-structure`.
