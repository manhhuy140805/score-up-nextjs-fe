# FE-37: Khám phá Học phần Flashcard Cộng đồng Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển đổi tính năng Khám phá Học phần Flashcard Cộng đồng sang Backend REST API `GET /api/v1/community/study-modules`, xóa bỏ hoàn toàn 150+ dòng truy vấn Firestore $N+1$, cung cấp bộ nhớ đệm `localStorage` kèm fallback danh sách học phần seed mẫu, đồng thời nâng cấp bộ lọc tìm kiếm tức thì 0ms theo tiêu đề, tác giả và số lượng từ vựng trong `useCommunityTests.ts`.

**Architecture:** Mở rộng `services/study-module.service.ts` với hàm `fetchCommunityModules(params?: CommunityStudyModulesQueryParams)` kết nối `GET /api/v1/community/study-modules`, hỗ trợ query params (`search`, `author`, `minVocab`), unwrap envelope, và cache `localStorage` (`scoreup_community_study_modules`). Chuyển tiếp `fetchCommunityModules` trong `services/module.service.ts` để đảm bảo 100% tương thích ngược và xóa sạch toàn bộ Firestore client SDK. Cập nhật `useCommunityTests.ts` để bộ lọc tức thì 0ms hỗ trợ tìm kiếm theo số lượng từ vựng.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Node.js Native Test Runner (`node:test`, `node:assert/strict`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-37-community-study-modules-design.md`

## Global Constraints

- Backend API endpoint: `GET /api/v1/community/study-modules`.
- Query params schema: `{ search?: string; author?: string; minVocab?: number; }`.
- Envelope unwrapping: Hỗ trợ cả `{ data: UserStudyModule[] }` lẫn mảng `UserStudyModule[]` trực tiếp từ backend.
- Cache & Fallback: Lưu kết quả thành công vào `localStorage` (`scoreup_community_study_modules`). Khi mất mạng hoặc API lỗi, đọc từ cache hoặc danh sách học phần seed mẫu (`getSampleModulesForSeedFolder`).
- Zero Firebase: 100% không còn lệnh gọi `collection(db, "user_modules")` hay `doc(db, "users")` trong luồng khám phá học phần cộng đồng.
- Search: Hỗ trợ tìm kiếm tức thì 0ms trên Client theo tiêu đề, tác giả và số lượng từ vựng (`(\d+)\s*(từ|câu)?` hoặc so khớp `(t.questions || []).length`).
- PR limit: $\le 15$ files, product code diff $\le 400$ lines.

## Review Focus

- Tham số query params rỗng: Khi gọi `fetchCommunityModules()` không truyền params, không gửi params thừa lên URL.
- Tham số `minVocab`: Khi truyền `minVocab: 20`, URL params phải kèm `minVocab=20`.
- Phản hồi từ backend được bọc trong envelope `{ data: UserStudyModule[] }`: Hàm phải trích xuất chính xác `res.data` và lưu vào cache `localStorage`.
- Backend lỗi (HTTP 500/404): Bắt lỗi êm dịu, không crash ứng dụng và fallback về `localStorage` cache hoặc học phần seed mẫu.
- Tìm kiếm tức thì trong `useCommunityTests`: Người dùng gõ "50 từ", "20 từ", hoặc "ETS" đều phải lọc chính xác học phần tương ứng.

---

### Task 1: Unit Tests First (`tests/community-study-modules.test.ts`)

**Files:**
- Create: `tests/community-study-modules.test.ts`

**Interfaces:**
- Consumes:
  - `api` from `lib/api-client`
  - `UserStudyModule` from `types`
- Produces:
  - Unit tests validating all behaviors of `fetchCommunityModules` and backward delegation

- [x] **Step 1: Write failing unit tests for `fetchCommunityModules`**

Tạo file `tests/community-study-modules.test.ts` kiểm thử các trường hợp:
1. `fetchCommunityModules` gọi `GET /community/study-modules` kèm đúng query params `{ search, author, minVocab }`.
2. Bóc tách dữ liệu thành công khi API trả về envelope `{ data: UserStudyModule[] }` và lưu vào cache `localStorage`.
3. Bóc tách dữ liệu thành công khi API trả về direct array `UserStudyModule[]`.
4. Fallback đọc từ cache `localStorage` khi backend ném `AppException`.
5. Fallback về danh sách học phần mẫu (seed modules) khi cả backend và cache đều rỗng.
6. `fetchCommunityModules` trong `services/module.service.ts` chuyển tiếp chính xác sang `study-module.service.ts`.

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/community-study-modules.test.ts`
Expected: FAIL với lỗi import hoặc hàm chưa hỗ trợ query params / cache key.

---

### Task 2: Implement `fetchCommunityModules` in `study-module.service.ts` & Eradicate Firestore in `module.service.ts`

**Files:**
- Modify: `services/study-module.service.ts`
- Modify: `services/module.service.ts`
- Modify: `services/index.ts`
- Test: `tests/community-study-modules.test.ts`

**Interfaces:**
- Consumes:
  - `api` from `lib/api-client`
  - `getSampleModulesForSeedFolder` from `services/folder.service.ts`
- Produces:
  - `export interface CommunityStudyModulesQueryParams { search?: string; author?: string; minVocab?: number; }`
  - `export async function fetchCommunityModules(params?: CommunityStudyModulesQueryParams): Promise<UserStudyModule[]>`
  - Re-exported in `services/module.service.ts` and `services/index.ts`

- [x] **Step 1: Implement `fetchCommunityModules` in `services/study-module.service.ts`**

1. Khai báo interface `CommunityStudyModulesQueryParams`.
2. Khai báo hàm lưu/đọc `localStorage`: `LOCAL_COMMUNITY_MODULES_KEY = "scoreup_community_study_modules"`.
3. Triển khai hàm `fetchCommunityModules(params?: CommunityStudyModulesQueryParams): Promise<UserStudyModule[]>`.
   - Chuẩn bị `queryParams`: chỉ thêm các trường có giá trị (`search?.trim()`, `author?.trim()`, `minVocab`).
   - Gửi request `api.get<any>("/community/study-modules", { params: ... })`.
   - Trích xuất danh sách: `Array.isArray(res) ? res : res?.data`.
   - Nếu có dữ liệu hợp lệ, lưu vào `localStorage` và trả về danh sách.
   - Khi có lỗi hoặc danh sách rỗng, thử đọc từ cache `localStorage`.
   - Nếu cache rỗng, nạp học phần seed mẫu từ `getSampleModulesForSeedFolder("community_folder_part5")` và `getSampleModulesForSeedFolder("community_folder_vocab600")`.
4. Thêm `fetchCommunityModules` vào `studyModuleService` object export.

- [x] **Step 2: Update `services/module.service.ts` & re-export**

1. Import `fetchCommunityModules as fetchCommunityModulesApi` và `CommunityStudyModulesQueryParams` từ `./study-module.service`.
2. Thay thế toàn bộ hàm `fetchCommunityModules` cũ (hơn 150 dòng Firestore queries) bằng việc chuyển tiếp:
   ```typescript
   export async function fetchCommunityModules(
     params?: CommunityStudyModulesQueryParams
   ): Promise<UserStudyModule[]> {
     return fetchCommunityModulesApi(params);
   }
   ```
3. Xóa bỏ hoàn toàn các câu lệnh Firestore `collection(db, "user_modules")`, `getDocs`, và `doc(db, "users", uId)`.
4. Re-export `fetchCommunityModules` và `type CommunityStudyModulesQueryParams`.
5. Re-export trong `services/index.ts`.

- [x] **Step 3: Run unit tests to verify they pass**

Run: `npx tsx --test tests/community-study-modules.test.ts`
Expected: PASS toàn bộ các test cases.

- [x] **Step 4: Commit Task 2 changes**

```bash
git add tests/community-study-modules.test.ts services/study-module.service.ts services/module.service.ts services/index.ts
git commit -m "feat(studymodules): implement fetchCommunityModules REST service and eradicate Firestore"
```

---

### Task 3: Enhance Instant Filter in `features/community-tests/hooks/useCommunityTests.ts`

**Files:**
- Modify: `features/community-tests/hooks/useCommunityTests.ts`

**Interfaces:**
- Consumes:
  - `fetchCommunityModules` from `@/services`
- Produces:
  - Enhanced client-side filter matching title, author, and vocabulary count (`(\d+)\s*(từ|câu)?` or count `>= qNum`)

- [x] **Step 1: Update `filteredTests` in `useCommunityTests.ts`**

Trong `filteredTests`, nâng cấp đoạn so khớp từ khóa tìm kiếm:
```typescript
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase().trim();

    // Nhận diện số lượng từ vựng nếu người dùng gõ số hoặc cụm từ như "50 từ", "20 câu"
    const parsedNum = parseInt(q.replace(/\D/g, ""), 10);
    const hasVocabKeyword = q.includes("từ") || q.includes("câu") || q.includes("vocab");

    return result.filter((t) => {
      const title = (t.title || "").toLowerCase();
      const author = (t.authorName || "").toLowerCase();
      const subtopic = (t.subtopic || "").toLowerCase();
      const lesson = (t.lesson || t.category || "").toLowerCase();
      const typeLabel = isVocabularyTest(t) ? "từ vựng" : "đề thi";

      const questionCount = (t.questions || []).length || t.totalQuestions || 0;
      const matchesVocabCount =
        !isNaN(parsedNum) &&
        parsedNum > 0 &&
        (hasVocabKeyword ? questionCount >= parsedNum : questionCount === parsedNum);

      return (
        title.includes(q) ||
        author.includes(q) ||
        subtopic.includes(q) ||
        lesson.includes(q) ||
        typeLabel.includes(q) ||
        matchesVocabCount
      );
    });
```

- [x] **Step 2: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: 0 errors.

- [x] **Step 3: Commit Task 3 changes**

```bash
git add features/community-tests/hooks/useCommunityTests.ts
git commit -m "feat(studymodules): enhance community instant filter to support vocab count search"
```

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Modify: `docs/superpowers/plans/2026-11-24-fe-37-community-study-modules.md`

- [x] **Step 1: Run complete test suite and TypeScript check**

Run: `npm test ; npx tsc --noEmit`
Expected: 100% tests pass, 0 type errors.

- [x] **Step 2: Verify zero Firestore queries remain in community study modules flow**

Run: `git grep -n "fetchCommunityModules"`
Expected: 0 Firestore collection/document calls remain.

- [x] **Step 3: Verify PR size limits**

Run: `git diff --stat origin/main...HEAD`
Expected: $\le 15$ files, product code diff $\le 400$ lines.

- [x] **Step 4: Push branch and create Pull Request**

1. Đẩy branch lên GitHub: `git push -u origin feat/FE-37-community-study-modules-discovery`.
2. Tạo file nội dung PR `temp_pr_body.md` và chạy `gh pr create --title "[FE] FE-37 - Khám phá Học phần Flashcard Cộng đồng" --body-file temp_pr_body.md`.
3. Xóa file tạm `temp_pr_body.md`.
