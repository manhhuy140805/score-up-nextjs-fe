# [FE-25: Tests] Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi tầng dịch vụ đề thi TOEIC sang REST API Backend (`GET /api/v1/tests`) qua `services/test.service.ts`, cập nhật các hook thư viện đề thi (`useCommunityTests.ts`, `useTestLibrary.ts`) và loại bỏ hoàn toàn các truy vấn Firestore `tests` client-side.

**Architecture:** Tạo service chuyên biệt `services/test.service.ts` kết nối với Backend thông qua `lib/api-client.ts`. Service cung cấp 2 phương thức: `fetchTests(query)` (phân trang và lọc chuẩn REST) và `fetchAllTestsMetadata(forceRefresh)` (nạp toàn bộ metadata đề thi, có memory/localStorage cache và graceful fallback về `DEFAULT_TOEIC_TESTS`). Cập nhật `useCommunityTests.ts` và `useTestLibrary.ts` để sử dụng `fetchAllTestsMetadata`, bảo toàn khả năng lọc/tìm kiếm tức thì client-side 0ms.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Axios (`apiClient`), Jest, `@testing-library/react`.

**Spec:** [Design Spec: FE-25 Tests — Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-23-fe-25-tests-library-pagination-search-design.md)

## Global Constraints

- Backend API endpoint: `GET /api/v1/tests` (nhận `page`, `limit`, `category`, `difficulty`, `moduleType`, `search`).
- Định dạng dữ liệu trả về từ Backend: `{ data: ToeicTest[]; hasNextPage: boolean }`.
- PR Limits: $\le 15$ files, product code diff $\le 400$ lines.
- Firebase Decoupling: 0 direct queries to Firebase `tests` collection for tests library flow.
- TypeScript: `npx tsc --noEmit` phải đạt 0 errors.
- Test Coverage: 100% tests pass trên Jest.

## Review Focus

1. **Network failure / Offline resilience**: Khi Backend API không phản hồi hoặc trả về mã lỗi 500, `fetchAllTestsMetadata` phải fallback về cached data hoặc `DEFAULT_TOEIC_TESTS` để giao diện không bị crash hoặc trắng trang.
2. **Backward compatibility**: Đảm bảo các hook và component phụ thuộc vào `ToeicTest` interface không bị thay đổi chữ ký dữ liệu (`id`, `title`, `category`, `difficulty`, `moduleType`, `timeLimit`, `totalQuestions`).
3. **Cache synchronization**: Đảm bảo cờ `forceRefresh` cho phép bỏ qua bộ nhớ đệm khi cần dữ liệu mới nhất, đồng thời lưu đệm vào cả RAM memory cache lẫn `localStorage` an toàn (SSR-safe).
4. **Query Parameter mapping**: `fetchTests` phải format đúng các tham số query params (ví dụ: `page`, `limit`, `category`, `difficulty`, `moduleType`, `search`) khi gửi đến `GET /api/v1/tests`.
5. **No regression on client-side search**: Trang `community-tests` và trang chủ phải giữ nguyên trải nghiệm phân trang mượt mà và tìm kiếm tức thì cho Thư mục, Học phần và Đề thi.

---

### Task 1: Test Suite for `test.service.ts`

**Files:**
- Create: `tests/test-service.test.ts`
- Reference: `services/test.service.ts` (sẽ được implement ở Task 2)
- Reference: `data/defaultTests.ts`

**Test Cases to Implement:**
1. `fetchTests`: Gọi `api.get("/tests", { params })` với default params và trả về `{ data: [...], hasNextPage: false }`.
2. `fetchTests`: Truyền đúng các query parameters (`page`, `limit`, `category`, `difficulty`, `moduleType`, `search`).
3. `fetchTests`: Bắt lỗi khi API fail và trả về `{ data: [], hasNextPage: false }` an toàn.
4. `fetchAllTestsMetadata`: Gọi `api.get` với `limit: 50` và trả về mảng `ToeicTest[]`.
5. `fetchAllTestsMetadata`: Trả về dữ liệu từ bộ nhớ đệm khi `forceRefresh = false` mà không gọi lại API.
6. `fetchAllTestsMetadata`: Graceful fallback về `DEFAULT_TOEIC_TESTS` khi API bị lỗi và bộ nhớ đệm trống.

**Checklist:**
- [ ] Viết test file `tests/test-service.test.ts` mock `api` từ `@/lib/api-client`.
- [ ] Chạy `npm test -- tests/test-service.test.ts` và xác nhận test FAIL (vì `services/test.service.ts` chưa tồn tại).
- [ ] Commit test suite: `test(tests): add unit tests for test.service.ts`.

---

### Task 2: Implement `services/test.service.ts` & Refactor Hooks

**Files:**
- Create: `services/test.service.ts`
- Modify: `services/index.ts`
- Modify: `features/community-tests/hooks/useCommunityTests.ts:6-14,70-76`
- Modify: `features/test-library/hooks/useTestLibrary.ts:5-11,68-73`

**Step-by-step Implementation:**
1. **Tạo `services/test.service.ts`:**
   - Định nghĩa `QueryToeicTestParams` và `PaginatedTestsResponse`.
   - Implement `fetchTests(query?: QueryToeicTestParams): Promise<PaginatedTestsResponse>`.
   - Implement `fetchAllTestsMetadata(forceRefresh?: boolean): Promise<ToeicTest[]>`.
   - Tích hợp in-memory cache + `localStorage` (`scoreup_tests_cache`) an toàn SSR.
   - Fallback về `DEFAULT_TOEIC_TESTS` khi API gặp sự cố.
   - Export alias `testService = { fetchTests, fetchAllTestsMetadata }`.
2. **Cập nhật `services/index.ts`:**
   - Re-export toàn bộ từ `./test.service`.
3. **Refactor `useCommunityTests.ts`:**
   - Đổi import `fetchAllTestsFromFirebase` thành `fetchAllTestsMetadata`.
   - Thay `fetchAllTestsFromFirebase(true)` bằng `fetchAllTestsMetadata(true)`.
4. **Refactor `useTestLibrary.ts`:**
   - Đổi import `fetchAllTestsFromFirebase` thành `fetchAllTestsMetadata` từ `@/services`.
   - Thay `fetchAllTestsFromFirebase(true)` bằng `fetchAllTestsMetadata(true)`.

**Checklist:**
- [ ] Tạo file `services/test.service.ts` và export từ `services/index.ts`.
- [ ] Chạy `npm test -- tests/test-service.test.ts` và xác nhận tất cả test PASS 100%.
- [ ] Cập nhật `features/community-tests/hooks/useCommunityTests.ts`.
- [ ] Cập nhật `features/test-library/hooks/useTestLibrary.ts`.
- [ ] Chạy toàn bộ test liên quan: `npm test -- tests/test-service.test.ts tests/community-tests-modal.test.tsx`.
- [ ] Commit implementation: `feat(tests): implement test.service.ts and refactor community-tests and test-library hooks`.

---

### Task 3: Full Verification, Whole-Branch Review & PR Creation

**Files:**
- Audit all modified files:
  - `services/test.service.ts`
  - `services/index.ts`
  - `features/community-tests/hooks/useCommunityTests.ts`
  - `features/test-library/hooks/useTestLibrary.ts`
  - `tests/test-service.test.ts`

**Checklist:**
- [ ] Chạy toàn bộ test suite dự án: `npm test`.
- [ ] Kiểm tra kiểu dữ liệu TypeScript: `npx tsc --noEmit`.
- [ ] Kiểm tra production build: `npm run build`.
- [ ] Audit Firestore usage: Xác nhận không còn truy vấn trực tiếp Firestore `tests` collection trong các hook thư viện.
- [ ] Kiểm tra kích thước PR:
  - Số lượng file thay đổi $\le 15$ (dự kiến ~5 files).
  - Số dòng thay đổi mã nguồn $\le 400$ lines diff (dự kiến ~160 lines).
- [ ] Khởi chạy subagent `research` để thực hiện whole-branch code review độc lập.
- [ ] Xử lý các điểm góp ý từ review (nếu có).
- [ ] Push branch `feat/FE-25-tests-library-pagination-search` lên remote GitHub.
- [ ] Tạo Pull Request qua `gh pr create` với tiêu đề `[FE] FE-25 - Thư viện Đề thi TOEIC, Phân trang & Tìm kiếm`.
