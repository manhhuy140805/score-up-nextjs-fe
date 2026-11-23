# Design Spec: FE-25 Tests — Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm

**Date**: 2026-11-23  
**Status**: DRAFT FOR APPROVAL  
**Branch**: `feat/FE-25-tests-library-pagination-search`  
**PR**: `[FE] FE-25 - Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm`  
**Assignee**: Han  
**Backend API**: `GET /api/v1/tests`  

---

## 1. Intent & The Why

Thư viện đề thi TOEIC là tính năng cốt lõi cho phép học viên khám phá, tìm kiếm và chọn bài thi để làm bài trên các màn hình chính: Trang chủ (`app/page.tsx`) và Trang đề thi cộng đồng (`app/community-tests/page.tsx`).

Hiện tại:
- Cả hai hook `useCommunityTests.ts` và `useTestLibrary.ts` đang gọi hàm cũ `fetchAllTestsFromFirebase` trong `services/exam.service.ts`, trực tiếp truy vấn collection Firestore `tests`.
- Backend NestJS (`score-up-toeic-be`) đã có sẵn endpoint chuẩn `GET /api/v1/tests` nhận query DTO (`page`, `limit`, `category`, `difficulty`, `moduleType`, `search`) và trả về metadata đề thi kèm phân trang `{ data: ToeicTest[], hasNextPage: boolean }`.
- Cần xây dựng service chuyên biệt `services/test.service.ts` gọi Backend qua `lib/api-client.ts`, chuyển đổi các trang thư viện sang API mới, loại bỏ hoàn toàn các truy vấn Firestore `tests` trực tiếp mà vẫn bảo toàn trải nghiệm tìm kiếm tức thì 0ms và phân trang mượt mà.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **G-1**: Xây dựng `services/test.service.ts` kết nối trực tiếp với Backend qua `GET /api/v1/tests` bằng `lib/api-client.ts`.
- **G-2**: Cung cấp hàm `fetchTests(query?: QueryToeicTestParams)` hỗ trợ đầy đủ các tham số lọc: `page`, `limit`, `category`, `difficulty`, `moduleType`, `search`.
- **G-3**: Cung cấp hàm `fetchAllTestsMetadata(forceRefresh?: boolean)` lấy danh sách toàn bộ đề thi metadata phục vụ thư viện đề thi, có tích hợp bộ nhớ đệm RAM / LocalStorage và graceful fallback về `DEFAULT_TOEIC_TESTS` khi lỗi mạng.
- **G-4**: Chuyển đổi `features/community-tests/hooks/useCommunityTests.ts` (`app/community-tests`) sang gọi `fetchAllTestsMetadata()`.
- **G-5**: Chuyển đổi `features/test-library/hooks/useTestLibrary.ts` (`app/page.tsx`) sang gọi `fetchAllTestsMetadata()`.
- **G-6**: Loại bỏ 100% truy vấn trực tiếp Firestore tới collection `tests` cho luồng khám phá đề thi.
- **G-7**: Tuân thủ kích thước PR: ≤ 15 files, diff sản phẩm ≤ 400 dòng (ước tính ~150 dòng).

### Non-Goals
- Không can thiệp hoặc thay đổi các API chi tiết đề thi (`GET /tests/:id`), phòng thi (`/exam/[id]`) hay chấm điểm thuộc các ticket tiếp theo (`FE-26`, `FE-27`, `FE-29`).
- Không sửa đổi mã nguồn Backend NestJS.

### Anti-Goals
- Không thực hiện gọi API server mỗi ký tự gõ phím trên trang `community-tests` vì trang này hiển thị đồng thời cả Thư mục, Học phần và Đề thi; việc lọc client-side cho dữ liệu đã nạp giúp trải nghiệm tìm kiếm đạt 0ms tức thì, không bị lệch pha dữ liệu giữa các mục.

---

## 3. Constraints & PR Sizing

- **File Count Limit**: ≤ 15 files (dự kiến ~5 files).
- **Product Code Diff Limit**: ≤ 400 lines (dự kiến ~150–180 lines).
- **Decoupling**: 0 direct queries to Firebase `tests` collection.
- **Type Safety**: `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage**: 100% pass với unit tests mới cho `test.service.ts`.

---

## 4. Approaches & Selected Direction

1. **Phương án 1 (ĐƯỢC CHỌN) - Dedicated `services/test.service.ts` + Client-Side Unified Filtering:**
   - Tạo service mới `services/test.service.ts` tách biệt, gọi `GET /api/v1/tests` qua `lib/api-client.ts`.
   - Cung cấp `fetchTests()` với đầy đủ query parameters và `fetchAllTestsMetadata()` phục vụ thư viện đề thi.
   - Refactor `useCommunityTests.ts` và `useTestLibrary.ts` chuyển sang dùng `fetchAllTestsMetadata()`.
   - *Lý do chọn:* Tách bạch tầng dịch vụ chuẩn REST API, dễ dàng viết unit test độc lập, giữ trải nghiệm tìm kiếm tức thì mượt mà và diff gọn gàng (~150–180 dòng).

2. **Phương án 2 - Nhồi REST API trực tiếp vào file legacy `services/exam.service.ts`:**
   - *Hạn chế:* Làm phức tạp thêm file cũ (574 dòng hỗn hợp Firestore), khó viết unit test mock API sạch và không theo mô hình module mới như các ticket FE-21 đến FE-24.

---

## 5. Technical Architecture & Data Contract

### 5.1. Backend Contract (`score-up-toeic-be`)
- **Endpoint**: `GET /api/v1/tests`
- **Query Parameters (`QueryToeicTestDto`)**:
  ```ts
  export interface QueryToeicTestParams {
    page?: number;        // Default 1
    limit?: number;       // Default 20, max 50
    category?: string;    // Lọc theo category slug/name
    difficulty?: string;  // Lọc theo độ khó (Dễ, Trung bình, Khó)
    moduleType?: string;  // Lọc theo real_exam hoặc vocabulary
    search?: string;      // Tìm kiếm theo tiêu đề bài thi
  }
  ```
- **Response Structure (`InfinityPaginationResponseDto<ToeicTest>`)**:
  ```json
  {
    "data": [
      {
        "id": "672750e32b6e5111d402fa11",
        "title": "ETS TOEIC 2024 Test 1",
        "category": "ETS TOEIC",
        "difficulty": "Trung bình",
        "moduleType": "real_exam",
        "timeLimit": 45,
        "totalQuestions": 100
      }
    ],
    "hasNextPage": false
  }
  ```

### 5.2. Service Architecture (`services/test.service.ts`)
```ts
export interface PaginatedTestsResponse {
  data: ToeicTest[];
  hasNextPage: boolean;
}

// 1. Phân trang & lọc theo query params chuẩn REST
export async function fetchTests(
  query?: QueryToeicTestParams
): Promise<PaginatedTestsResponse>;

// 2. Lấy toàn bộ metadata đề thi phục vụ thư viện (kèm cache và fallback DEFAULT_TOEIC_TESTS)
export async function fetchAllTestsMetadata(
  forceRefresh?: boolean
): Promise<ToeicTest[]>;

export const testService = {
  fetchTests,
  fetchAllTestsMetadata,
};
```

### 5.3. Integration Points
1. `features/community-tests/hooks/useCommunityTests.ts`:
   - Thay thế `fetchAllTestsFromFirebase(true)` bằng `fetchAllTestsMetadata(true)`.
2. `features/test-library/hooks/useTestLibrary.ts`:
   - Thay thế `fetchAllTestsFromFirebase(true)` bằng `fetchAllTestsMetadata(true)`.

---

## 6. Verification & Test Plan

- **Unit Tests (`tests/test-service.test.ts`)**:
  - Test 1: `fetchTests` gọi `GET /tests` với default params và trả về `{ data, hasNextPage }`.
  - Test 2: `fetchTests` truyền đúng các query parameters (`page`, `limit`, `category`, `difficulty`, `search`).
  - Test 3: `fetchTests` trả về `{ data: [], hasNextPage: false }` khi API bị lỗi.
  - Test 4: `fetchAllTestsMetadata` gọi backend và lưu/đọc bộ nhớ đệm.
  - Test 5: `fetchAllTestsMetadata` graceful fallback về `DEFAULT_TOEIC_TESTS` khi API backend gặp sự cố.
- **TypeScript Typecheck**: `npx tsc --noEmit` đạt 0 lỗi.
- **Suite Test Runner**: `npm test` vượt qua 100% tests.
- **Production Build**: `npm run build` hoàn thành không lỗi.
- **Firebase Audit**: Xác nhận không còn lệnh gọi `fetchAllTestsFromFirebase` trong `useCommunityTests.ts` và `useTestLibrary.ts`.
