# Design Spec: FE-26 Tests — Chi tiết Đề thi & Khảo sát Cấu trúc Câu hỏi

**Date**: 2026-11-24  
**Status**: DRAFT FOR APPROVAL  
**Branch**: `feat/FE-26-test-detail-structure`  
**PR**: `[FE] FE-26 - Chi tiết Đề thi & Khảo sát Cấu trúc Câu hỏi`  
**Assignee**: Han  
**Backend API**: `GET /api/v1/tests/:id`  

---

## 1. Intent & The Why

Trước khi bước vào phòng thi chính thức tính giờ hoặc luyện đề chuyên sâu (`/test/[id]`), học viên cần một trang tổng quan khảo sát đề thi (`/test-detail/[id]`):
- Nắm bắt đầy đủ thông tin bài thi: Tiêu đề, tác giả tạo đề, thời lượng làm bài, tổng số câu và độ khó.
- Nắm rõ cấu trúc phân bổ câu hỏi theo chuẩn TOEIC 7 phần (Part 1–4: Listening, Part 5–7: Reading), tỷ trọng % của từng phần trong đề.
- Khảo sát lướt câu hỏi dạng Accordion xem trước (preview) theo từng Part trước khi quyết định bấm "Bắt đầu làm bài".

Hiện trạng:
- Trang `app/test-detail/[id]/page.tsx` hiện tại chỉ là file chuyển hướng tạm thời (`redirect('/test/[id]')`).
- `services/test.service.ts` chưa có hàm `fetchTestById` gọi endpoint REST `GET /api/v1/tests/:id`. Trong khi đó, `services/exam.service.ts` vẫn còn truy vấn trực tiếp Firestore client SDK (`doc(db, "tests", id)`).
- Cần hoàn thiện trang `app/test-detail/[id]/page.tsx` và hàm `fetchTestById` sạch bóng Firebase Client SDK, kết nối thông suốt với Backend NestJS.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **G-1**: Bổ sung hàm `fetchTestById(id: string): Promise<ToeicTest | null>` vào `services/test.service.ts`, gọi `GET /api/v1/tests/:id` qua `lib/api-client.ts`.
- **G-2**: Tích hợp bộ đệm In-Memory cache `test_${id}` và fallback an toàn về `DEFAULT_TOEIC_TESTS` / local cache khi mạng lỗi hoặc offline.
- **G-3**: Xây dựng component `features/test-detail/components/PartStructureMatrix.tsx` hiển thị trực quan bảng ma trận cấu trúc 7 Part TOEIC (số lượng câu, tỷ trọng %, phân nhóm Listening vs Reading).
- **G-4**: Chuyển đổi `app/test-detail/[id]/page.tsx` thành trang khảo sát đề thi hoàn chỉnh với:
  - Hero Banner: Tiêu đề, tác giả, thời lượng (phút), tổng số câu, độ khó, nút CTA "Bắt đầu làm bài" điều hướng sang `/test/[id]`.
  - Ma trận cấu trúc Part 1–7 (`PartStructureMatrix`).
  - Accordion xem trước câu hỏi theo từng Part (mặc định thu gọn, người học bấm mở rộng để xem danh sách câu hỏi qua `TestDetailQuestionList`).
- **G-5**: Loại bỏ 100% truy vấn trực tiếp tới Firebase Client SDK trong luồng xem chi tiết đề thi.
- **G-6**: Tuân thủ kích thước PR: ≤ 15 files, diff sản phẩm ≤ 400 dòng (dự kiến ~180–220 dòng).
- **G-7**: Bổ sung bộ Unit test tự động kiểm thử `fetchTestById` (thành công, cache hit, fallback).

### Non-Goals
- Không can thiệp vào phòng thi tính giờ làm bài (`app/test/[id]/page.tsx` - thuộc ticket FE-27).
- Không sửa đổi mã nguồn Backend NestJS.
- Không cho phép chỉnh sửa/xóa câu hỏi trên màn hình khảo sát học viên (tính năng quản trị đề thi đã có trong `app/admin/tests`).

### Anti-Goals
- Không gọi lại API chi tiết đề thi nhiều lần khi người dùng chuyển hướng qua lại giữa trang khảo sát và trang thi nhờ cơ chế in-memory caching.
- Không tải trước toàn bộ nội dung mở rộng của cả 200 câu hỏi gây quá tải DOM, mà phân nhóm theo Part với cơ chế đóng/mở linh hoạt.

---

## 3. Constraints & PR Sizing

- **File Count Limit**: ≤ 15 files (dự kiến 4 files: `services/test.service.ts`, `app/test-detail/[id]/page.tsx`, `features/test-detail/components/PartStructureMatrix.tsx`, `tests/test-service.test.ts`, kèm cập nhật barrel export `features/test-detail/components/index.ts`).
- **Product Code Diff Limit**: ≤ 400 lines (dự kiến ~180–220 lines).
- **Decoupling**: 0 direct queries to Firebase `tests` collection.
- **Type Safety**: `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage**: 100% pass với unit tests cho `fetchTestById`.

---

## 4. Approaches & Selected Direction

1. **Phương án 1 (ĐƯỢC CHỌN) — Feature-Based Modular (Tách `PartStructureMatrix` + `fetchTestById` chuyên biệt):**
   - Bổ sung `fetchTestById(id)` vào `services/test.service.ts` gọi `GET /api/v1/tests/:id`.
   - Tạo component `PartStructureMatrix.tsx` chuyên biệt tính toán cấu trúc Part 1–7.
   - Ghép nối trang `app/test-detail/[id]/page.tsx` kết hợp Hero Banner, Matrix và Accordion Preview (tái sử dụng `TestDetailQuestionList`).
   - *Lý do chọn:* Tách bạch trách nhiệm, tuân thủ kiến trúc feature-based của dự án, tái sử dụng tối đa component sẵn có, giữ diff cực kỳ tinh gọn (~180–220 dòng).

2. **Phương án 2 — Tái cấu trúc hook monolithic `useTestDetail.tsx` cũ:**
   - *Hạn chế:* Hook cũ chứa nhiều logic quản trị cũ (Smart Parser, CRUD modal, import Excel) không cần thiết cho trang khảo sát học viên; việc refactor hook này dễ gây phình to diff (> 350–450 lines) và tăng nguy cơ regression.

3. **Phương án 3 — Inline toàn bộ UI & State trong `app/test-detail/[id]/page.tsx`:**
   - *Hạn chế:* File `page.tsx` dài trên 280 dòng, vi phạm định hướng tách module của dự án và khó viết unit test cho ma trận Part.

---

## 5. Technical Architecture & Data Contract

### 5.1. Backend Contract (`score-up-toeic-be`)
- **Endpoint**: `GET /api/v1/tests/:id`
- **Response Structure (`ToeicTest`)**:
  ```ts
  export interface ToeicTest {
    id: string;
    title: string;
    description?: string;
    timeLimit?: number;        // Ví dụ: 120 (phút)
    category?: string;         // Ví dụ: "ETS TOEIC"
    difficulty?: string;       // Ví dụ: "Trung bình", "Khó"
    authorName?: string;       // Ví dụ: "ScoreUp Academic Team"
    authorId?: string;
    moduleType?: "vocabulary" | "real_exam";
    questions: Question[];     // Mảng câu hỏi kèm part (1..7), partName, options, answer...
  }
  ```

### 5.2. Service Layer (`services/test.service.ts`)
```ts
export async function fetchTestById(id: string): Promise<ToeicTest | null> {
  if (!id || !id.trim()) return null;
  const cleanId = id.trim();

  // 1. Kiểm tra In-Memory RAM Cache
  const cached = getFromMemoryCache<ToeicTest>(`test_${cleanId}`);
  if (cached) return cached;

  // 2. Gọi Backend REST API
  try {
    const encodedId = encodeURIComponent(cleanId);
    const testData = await api.get<ToeicTest>(`/tests/${encodedId}`);
    if (testData && testData.id) {
      setToMemoryCache(`test_${cleanId}`, testData);
      updateSingleLocalTest(testData);
      return testData;
    }
  } catch (err) {
    console.warn(`Failed to fetch test ${cleanId} from backend API, using fallback:`, err);
  }

  // 3. Fallback: LocalStorage Cache hoặc DEFAULT_TOEIC_TESTS
  const localList = getLocalCachedTests();
  const localFound = localList.find((t) => t.id === cleanId);
  if (localFound) {
    setToMemoryCache(`test_${cleanId}`, localFound);
    return localFound;
  }

  const defaultTest = DEFAULT_TOEIC_TESTS.find((t) => t.id === cleanId);
  if (defaultTest) {
    setToMemoryCache(`test_${cleanId}`, defaultTest);
    return defaultTest;
  }

  return null;
}
```

### 5.3. UI Component Layer

#### Component: `features/test-detail/components/PartStructureMatrix.tsx`
- **Props**:
  - `questions: Question[]`
  - `activePart: number | null`
  - `onSelectPart: (part: number) => void`
- **Tính toán chuẩn 7 Part TOEIC**:
  - Part 1: Photographs (Mô tả tranh)
  - Part 2: Question-Response (Hỏi & Đáp)
  - Part 3: Conversations (Đoạn hội thoại)
  - Part 4: Short Talks (Bài nói ngắn)
  - Part 5: Incomplete Sentences (Điền câu)
  - Part 6: Text Completion (Điền đoạn văn)
  - Part 7: Reading Comprehension (Đọc hiểu)
- **Hiển thị**:
  - Nhóm Listening (Part 1–4): Tổng số câu nghe & % tỷ lệ.
  - Nhóm Reading (Part 5–7): Tổng số câu đọc & % tỷ lệ.
  - Từng thẻ Part hiển thị: Tên Part, số câu, thanh phần trăm, trạng thái click để xem trước câu hỏi.

#### Page: `app/test-detail/[id]/page.tsx`
- Nhận `params: Promise<{ id: string }>`.
- Fetch `testData` thông qua `fetchTestById(id)`.
- Render:
  1. Header/Navbar & Breadcrumbs quay lại danh sách đề thi.
  2. Hero Banner: Tiêu đề bài thi, thẻ danh mục, tác giả, thời gian làm bài (`timeLimit` phút), tổng số câu hỏi, độ khó, và nút "Bắt đầu làm bài" nổi bật (`href={`/test/${id}`}`).
  3. Bảng ma trận cấu trúc `PartStructureMatrix`.
  4. Accordion xem trước câu hỏi: Cho phép chọn/chuyển đổi giữa các Part để xem lướt danh sách câu hỏi bằng `TestDetailQuestionList` (chế độ học viên `canManage = false`).

---

## 6. Implementation Steps

1. **Step 1**: Tạo nhánh `feat/FE-26-test-detail-structure` từ `origin/main`.
2. **Step 2**: Bổ sung `fetchTestById` vào `services/test.service.ts` kèm memory cache `test_${id}` và fallback an toàn.
3. **Step 3**: Viết Unit Test cho `fetchTestById` trong `tests/test-service.test.ts`.
4. **Step 4**: Xây dựng component `features/test-detail/components/PartStructureMatrix.tsx` và export qua `components/index.ts`.
5. **Step 5**: Tái cấu trúc trang `app/test-detail/[id]/page.tsx` thành trang chi tiết & khảo sát cấu trúc đề thi.
6. **Step 6**: Kiểm thử Typecheck (`npx tsc --noEmit`), chạy toàn bộ test suite (`npm test`), và kiểm tra diff git để đảm bảo ≤ 15 files và ≤ 400 lines diff.
