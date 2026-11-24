# [FE-31: Exam] Lịch sử Khảo thí Cá nhân (Personal Exam Archive) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng tính năng Lưu trữ và Tra cứu Lịch sử Khảo thí Cá nhân (Personal Exam Archive) với khả năng tìm kiếm, phân trang, sắp xếp linh hoạt theo ngày/điểm số và điều hướng mượt mà trong trang Profile.

**Architecture:** Mở rộng `fetchUserExamResults` trong `services/exam-result.service.ts` để nhận các tham số truy vấn (`sortBy`, `order`, `search`, `limit`) gửi lên Backend REST API `GET /api/v1/exam-results/my` kèm client-side fallback sorting/filtering offline. Bổ sung Tab thứ 4 "Lịch sử thi" (`history`) trong `ProfileTabNav.tsx`, triển khai component `ProfileHistoryTab.tsx` quản lý tìm kiếm, bộ lọc sắp xếp, thẻ điểm TOEIC (Nghe, Đọc, Tổng), liên kết báo cáo `/test-result/[id]` và làm lại đề `/exam/[testId]`.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Node.js Native Test Runner (`node:test`, `node:assert/strict`).

**Spec:** [docs/superpowers/specs/2026-11-24-fe-31-exam-results-personal-history-design.md](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-31-exam-results-personal-history-design.md)

## Global Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines, tổng số files ≤ 15.
- **Backend API:** `GET /api/v1/exam-results/my` (hoặc `GET /api/v1/exam-results/user/:id`).
- **Zero Firebase SDK:** 100% không còn lệnh gọi `collection(db, "exam_results")` hoặc Firebase Client Firestore SDK.
- **Resilience:** Fallback sang `localStorage` và client-side sort/filter mượt mà khi Backend API ngắt kết nối hoặc bảo trì.
- **Strict Quality:** 100% unit tests pass (`npm test`) và zero lỗi TypeScript compilation (`npx tsc --noEmit`).

## Review Focus

1. **Sort Parameter Defaults & Formatting:** Khi gọi `fetchUserExamResults()`, nếu không truyền options thì mặc định không thêm query string rác hoặc giữ nguyên hành vi trả về danh sách mới nhất.
2. **Offline Fallback Sắp xếp & Tìm kiếm:** Khi mạng offline và đọc từ `localStorage`, logic sắp xếp theo điểm số (`score` / `totalScore`) và ngày (`completedAt` / `createdAt`) phải hoạt động chính xác tương đương Backend.
3. **Empty State & Không có kết quả tìm kiếm:** Khi người dùng nhập từ khóa tìm kiếm không khớp bài thi nào, hiển thị empty state thông báo rõ ràng kèm nút xóa bộ lọc.
4. **Hiển thị điểm TOEIC chuẩn:** Card kết quả thi phải hiển thị rõ 3 chỉ số: Điểm Nghe, Điểm Đọc và Tổng điểm (hoặc số câu đúng/tỷ lệ nếu bài thi ngắn).
5. **Chuyển tab linh hoạt từ Dashboard:** Nút "Xem tất cả lịch sử →" ở Tab Thống kê (Dashboard) chuyển mượt mà sang Tab Lịch sử thi mà không làm reload trang.

---

### Task 1: Unit Tests for Exam Results History & Sorting/Filtering

**Files:**
- Create: `tests/exam-results-history.test.ts`

**Interfaces:**
- Consumes: `fetchUserExamResults(userId?: string, options?: FetchExamResultsOptions)` from `services/exam-result.service.ts`
- Produces: Test suite covering `sortBy`, `order`, `search`, query params serialization, and offline local cache sorting/filtering.

- [ ] **Step 1: Write the failing unit tests for `fetchUserExamResults` options**

Create `tests/exam-results-history.test.ts` verifying:
- Query building: calling `fetchUserExamResults(undefined, { sortBy: 'score', order: 'desc', search: 'ETS' })` calls `GET /exam-results/my?sortBy=score&order=desc&search=ETS`.
- Calling `fetchUserExamResults("user-123", { sortBy: 'date', order: 'asc' })` calls `GET /exam-results/user/user-123?sortBy=date&order=asc`.
- Fallback local cache sorting by score descending (`score` / `totalScore`).
- Fallback local cache sorting by score ascending.
- Fallback local cache sorting by date descending and ascending.
- Fallback local cache filtering by search keyword (`testTitle`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/exam-results-history.test.ts`  
Expected: FAIL (options parameter not yet handled or query string not attached).

- [ ] **Step 3: Commit initial test scaffolding**

```bash
git add tests/exam-results-history.test.ts
git commit -m "test: add test suite for personal exam results history and sorting"
```

---

### Task 2: Service Extension with Sorting, Filtering & Offline Fallback

**Files:**
- Modify: `services/exam-result.service.ts`

**Interfaces:**
- Produces:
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

- [ ] **Step 1: Update `services/exam-result.service.ts`**

1. Define interface `FetchExamResultsOptions`.
2. In `fetchUserExamResults(userId?: string, options?: FetchExamResultsOptions)`:
   - Construct query string from `options`: `const params = new URLSearchParams()`; append `sortBy`, `order`, `search`, `limit` if present.
   - Append query string to `endpoint`: e.g. `${endpoint}${paramsStr ? `?${paramsStr}` : ""}`.
   - In fallback `getLocalResults(userId?: string, options?: FetchExamResultsOptions)`:
     - Apply search filter if `options?.search` is provided.
     - Apply sort: if `sortBy === 'score'`, compare `(b.totalScore ?? b.score ?? 0) - (a.totalScore ?? a.score ?? 0)` (or reverse if `order === 'asc'`); if `sortBy === 'date'` or default, compare `completedAt` or `createdAt` timestamp.
     - Slice with `limit` if provided.

- [ ] **Step 2: Run unit test to verify it passes**

Run: `npx tsx --test tests/exam-results-history.test.ts`  
Expected: PASS (all tests pass).

- [ ] **Step 3: Run full test suite to guarantee zero regression**

Run: `npm test`  
Expected: PASS (all tests pass, 0 regressions).

- [ ] **Step 4: Commit service enhancements**

```bash
git add services/exam-result.service.ts tests/exam-results-history.test.ts
git commit -m "feat(exam): support query options and offline fallback sorting in fetchUserExamResults"
```

---

### Task 3: Profile History Tab UI, Navigation, and Statistics Integration

**Files:**
- Modify: `features/profile/types/index.ts`
- Modify: `features/profile/components/ProfileTabNav.tsx`
- Create: `features/profile/components/ProfileHistoryTab.tsx`
- Modify: `features/profile/components/ProfileStatsTab.tsx`
- Modify: `features/profile/components/index.ts`
- Modify: `app/profile/page.tsx`

**Interfaces:**
- `ProfileTab`: `"stats" | "history" | "account" | "avatar"`
- `ProfileHistoryTabProps`:
  ```typescript
  interface ProfileHistoryTabProps {
    userId?: string;
    initialResults?: ExamResultHistory[];
    loading?: boolean;
  }
  ```

- [ ] **Step 1: Update `features/profile/types/index.ts`**

Update `ProfileTab`:
```typescript
export type ProfileTab = "stats" | "history" | "account" | "avatar";
```

- [ ] **Step 2: Update `ProfileTabNav.tsx`**

Add the 4th tab button:
- Icon: `History` from `lucide-react`.
- Label: "Lịch sử thi".
- Key: `"history"`.

- [ ] **Step 3: Create `features/profile/components/ProfileHistoryTab.tsx`**

Implement `ProfileHistoryTab`:
- State:
  - `searchTerm: string` (controlled input with debounce or immediate filter)
  - `sortOption: "date-desc" | "date-asc" | "score-desc" | "score-asc"`
  - `currentPage: number` (itemsPerPage = 6)
  - `results: ExamResultHistory[]` (initialized with `initialResults` or fetched via `fetchUserExamResults`)
  - `isLoading: boolean`
- UI Components:
  - Top Search & Sort toolbar:
    - Search input with `Search` icon and clear button.
    - Select dropdown with `ArrowUpDown` icon: Mới nhất, Cũ nhất, Điểm cao nhất, Điểm thấp nhất.
  - Fast stats bar (3 compact stat cards):
    - Tổng bài đã thi
    - Điểm cao nhất
    - Điểm trung bình
  - Exam list grid/cards:
    - Title, completed date, time spent (`X phút`).
    - ETS TOEIC score badges: Listening, Reading, and Total Score (accented `#0B2F64` / `#FFB800`).
    - Actions:
      - Link to `/test-result/${result.id || result.testId}` ("Chi tiết")
      - Link to `/exam/${result.testId}` ("Làm lại")
  - Empty state when no exam results match search.
  - Pagination controls: "Trang trước", "Trang sau", "Trang X / Y".

- [ ] **Step 4: Update `ProfileStatsTab.tsx`**

In the "Lịch sử làm bài gần đây" section:
- Accept optional prop `onNavigateTab?: (tab: ProfileTab) => void`.
- Beside the header "Lịch sử làm bài gần đây", add button/link:
  ```tsx
  {onNavigateTab && (
    <button
      type="button"
      onClick={() => onNavigateTab("history")}
      className="text-xs font-semibold text-[#0B2F64] hover:text-[#164282] hover:underline inline-flex items-center gap-1 cursor-pointer"
    >
      <span>Xem tất cả</span>
      <ArrowRight size={12} />
    </button>
  )}
  ```

- [ ] **Step 5: Export `ProfileHistoryTab` in `features/profile/components/index.ts`**

Export `ProfileHistoryTab`.

- [ ] **Step 6: Update `app/profile/page.tsx`**

- Import `ProfileHistoryTab`.
- Pass `onNavigateTab={actions.setActiveTab}` to `ProfileStatsTab`.
- Render `ProfileHistoryTab` when `state.activeTab === "history"`:
  ```tsx
  {state.activeTab === "history" && (
    <ProfileHistoryTab
      userId={user?.uid}
      initialResults={state.stats.recentResults}
      loading={state.loadingStats}
    />
  )}
  ```

- [ ] **Step 7: Verify TypeScript compilation & tests**

Run: `npx tsc --noEmit ; npm test`  
Expected: 0 TypeScript errors, 100% tests pass.

- [ ] **Step 8: Commit UI and Profile Tab implementation**

```bash
git add features/profile/ app/profile/page.tsx
git commit -m "feat(profile): add dedicated Personal Exam Archive history tab and navigation"
```

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Modify/Review: All changed files
- Verify: `git status`, `git diff --stat origin/main...HEAD`

- [ ] **Step 1: Check constraints & diff size**

Run:
```bash
git diff --stat origin/main...HEAD
git grep 'collection(db, "exam_results")'
```
Expected:
- ≤ 15 files changed.
- Product code diff ≤ 400 lines.
- 0 matches for Firebase Client SDK.

- [ ] **Step 2: Run full build and test verification**

Run: `npx tsc --noEmit ; npm test`  
Expected: Clean build and all unit tests passing.

- [ ] **Step 3: Push branch to GitHub**

```bash
git push -u origin feat/FE-31-exam-results-personal-history
```

- [ ] **Step 4: Create Pull Request with `gh pr create`**

Create PR with title:
`[FE] FE-31 - Lịch sử Khảo thí Cá nhân (Personal Exam Archive)`  
and detailed description matching ticket requirements.
