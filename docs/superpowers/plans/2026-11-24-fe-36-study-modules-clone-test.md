# FE-36: Sao chép Đề thi Thư viện thành Học phần Cá nhân Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Triển khai tính năng sao chép toàn bộ câu hỏi trong 1 đề thi thư viện thành 1 học phần flashcard cá nhân qua Backend REST API `POST /api/v1/study-modules/clone-from-test`, xóa bỏ triệt để Firestore trong luồng clone, bổ sung nút Secondary CTA trên Hero Banner trang `app/test-detail/[id]/page.tsx`, và tự động chuyển hướng người dùng đến học phần mới sau khi clone thành công.

**Architecture:** Mở rộng `services/study-module.service.ts` với hàm `cloneTestToStudyModule` gửi request tới `POST /api/v1/study-modules/clone-from-test` qua `apiClient` và đồng bộ vào `localStorage` cache. Cập nhật `services/module.service.ts` để `saveTestToUserModule` chuyển tiếp sang `cloneTestToStudyModule` nhằm đảm bảo backward compatibility và loại bỏ hoàn toàn các lệnh gọi Firestore. Cập nhật `SaveModuleModal.tsx` để kích hoạt `router.push('/test/:clonedId')`, đồng thời gắn nút "Lưu thành học phần" trên Hero Banner của `app/test-detail/[id]/page.tsx`.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Lucide React, Node.js Native Test Runner (`node:test`, `node:assert/strict`).

**Spec:** `docs/superpowers/specs/2026-11-24-fe-36-study-modules-clone-test-design.md`

## Global Constraints

- Backend API endpoint: `POST /api/v1/study-modules/clone-from-test`.
- Payload schema: `{ testId: string; targetFolderId?: string; customTitle?: string; }`.
- Envelope unwrapping: Hỗ trợ cả `{ data: UserStudyModule }` lẫn `UserStudyModule` trực tiếp từ backend.
- Cache sync: Cập nhật `localStorage` (`scoreup_user_modules_${userId}`) khi clone thành công.
- Zero Firebase: 100% không còn lệnh gọi `collection(db, "user_modules")` hay `setDoc` trong luồng sao chép đề thi.
- Navigation: Tự động chuyển hướng đến `/test/:clonedId` sau khi sao chép thành công.
- PR limit: $\le 15$ files, product code diff $\le 400$ lines.

## Review Focus

- Input `testId` rỗng hoặc chỉ có khoảng trắng: Hàm `cloneTestToStudyModule` phải trả về `null` ngay lập tức mà không gửi request mạng.
- Phản hồi từ backend được bọc trong envelope `{ data: UserStudyModule }`: Hàm phải bóc tách chính xác `res.data` và lưu vào cache `localStorage`.
- Phản hồi từ backend trả về đối tượng `UserStudyModule` trực tiếp (không bọc envelope): Hàm phải nhận diện và lưu vào cache `localStorage` chính xác.
- Backend trả về mã lỗi HTTP (500 hoặc 404): Hàm phải bắt ngoại lệ êm dịu, ghi log warning và trả về `null` thay vì văng unhandled error.
- Đồng bộ cache `localStorage`: Học phần mới clone phải được đưa lên đầu danh sách cache, không tạo duplicate nếu ID đã tồn tại.

---

### Task 1: Unit Tests First (`tests/clone-test-module.test.ts`)

**Files:**
- Create: `tests/clone-test-module.test.ts`

**Interfaces:**
- Consumes:
  - `api` from `lib/api-client`
  - `UserStudyModule` from `types`
- Produces:
  - Tests validating all behaviors of `cloneTestToStudyModule` and `saveTestToUserModule`

- [x] **Step 1: Write failing unit tests for `cloneTestToStudyModule` and `saveTestToUserModule`**

Tạo file `tests/clone-test-module.test.ts` kiểm thử các trường hợp:
1. `cloneTestToStudyModule` gửi request POST tới `/study-modules/clone-from-test` với đúng payload `{ testId, targetFolderId, customTitle }`.
2. Bóc tách dữ liệu thành công khi API trả về envelope `{ data: UserStudyModule }` và cập nhật vào `localStorage`.
3. Bóc tách dữ liệu thành công khi API trả về direct object `UserStudyModule` và cập nhật vào `localStorage`.
4. Trả về `null` ngay lập tức khi `testId` rỗng hoặc toàn khoảng trắng mà không gọi API.
5. Xử lý lỗi từ backend một cách an toàn (trả về `null` khi backend ném `AppException`).
6. `saveTestToUserModule` trong `module.service.ts` chuyển tiếp chính xác sang `cloneTestToStudyModule`.

- [x] **Step 2: Run test to verify it fails**

Run: `node --test tests/clone-test-module.test.ts`
Expected: FAIL với lỗi import hoặc `cloneTestToStudyModule is not a function`.

---

### Task 2: Implement `cloneTestToStudyModule` & Eradicate Firestore in `module.service.ts`

**Files:**
- Modify: `services/study-module.service.ts`
- Modify: `services/module.service.ts`
- Modify: `services/index.ts`
- Test: `tests/clone-test-module.test.ts`

**Interfaces:**
- Consumes:
  - `api` from `lib/api-client`
  - `getLocalUserModules`, `saveLocalUserModules` from `services/study-module.service.ts`
- Produces:
  - `export interface CloneTestToStudyModulePayload { testId: string; targetFolderId?: string; customTitle?: string; }`
  - `export async function cloneTestToStudyModule(payload: CloneTestToStudyModulePayload): Promise<UserStudyModule | null>`
  - Re-exported in `services/module.service.ts` and `services/index.ts`

- [x] **Step 1: Implement `cloneTestToStudyModule` in `services/study-module.service.ts`**

1. Khai báo interface `CloneTestToStudyModulePayload`.
2. Triển khai hàm `cloneTestToStudyModule(payload: CloneTestToStudyModulePayload): Promise<UserStudyModule | null>`.
   - Kiểm tra `testId`: nếu rỗng hoặc chỉ có khoảng trắng, trả về `null`.
   - Gọi `api.post<any>("/study-modules/clone-from-test", { testId: payload.testId.trim(), targetFolderId: payload.targetFolderId?.trim() || undefined, customTitle: payload.customTitle?.trim() || undefined })`.
   - Bóc tách `created = res && res.data ? res.data : res`.
   - Lưu vào `localStorage` cache: `saveLocalUserModules([created, ...currentList.filter(m => m.id !== created.id)])`.
   - Trả về `created`.
   - Bắt lỗi trong `catch`, ghi `console.warn` và trả về `null`.
3. Bổ sung `cloneTestToStudyModule` vào `studyModuleService` object export.

- [x] **Step 2: Update `saveTestToUserModule` in `services/module.service.ts` & re-export**

1. Chuyển đổi `saveTestToUserModule`:
   ```typescript
   export async function saveTestToUserModule(
     folderId: string,
     test: ToeicTest,
     customTitle?: string
   ): Promise<UserStudyModule | null> {
     if (!test || !test.id) return null;
     return cloneTestToStudyModule({
       testId: test.id,
       targetFolderId: folderId,
       customTitle,
     });
   }
   ```
2. Xóa bỏ hoàn toàn hơn 80 dòng code Firestore (`doc(db, "user_modules", ...)`, `setDoc(...)`, `syncModuleToToeicTest(...)`).
3. Re-export `cloneTestToStudyModule` và `type CloneTestToStudyModulePayload` từ `services/study-module.service.ts`.
4. Re-export trong `services/index.ts`.

- [x] **Step 3: Run unit tests to verify they pass**

Run: `node --test tests/clone-test-module.test.ts`
Expected: PASS toàn bộ các test cases.

- [x] **Step 4: Commit Task 2 changes**

```bash
git add tests/clone-test-module.test.ts services/study-module.service.ts services/module.service.ts services/index.ts
git commit -m "feat(studymodules): implement cloneTestToStudyModule REST service and eradicate Firestore"
```

---

### Task 3: Connect `SaveModuleModal` & Hero Banner in `app/test-detail/[id]/page.tsx`

**Files:**
- Modify: `features/test-detail/components/SaveModuleModal.tsx`
- Modify: `app/test-detail/[id]/page.tsx`

**Interfaces:**
- Consumes:
  - `cloneTestToStudyModule` from `@/services`
  - `useRouter` from `next/navigation`
  - `SaveModuleModal` from `@/features/test-detail`
- Produces:
  - Secondary CTA button on Hero Banner of `app/test-detail/[id]/page.tsx`
  - Automatic redirect to `/test/:clonedId` upon modal confirmation

- [x] **Step 1: Update `SaveModuleModal.tsx` with navigation and `cloneTestToStudyModule`**

1. Thêm `useRouter` từ `next/navigation`.
2. Trong `SaveModuleModalContent`:
   - Gọi `cloneTestToStudyModule({ testId: test.id, targetFolderId, customTitle: moduleTitle.trim() })`.
   - Khi có kết quả `savedModule`:
     - Gọi `onSuccess(savedModule)`.
     - Gọi `onClose()`.
     - Gọi `router.push('/test/' + encodeURIComponent(savedModule.id))`.

- [x] **Step 2: Add Secondary CTA button and `SaveModuleModal` to `app/test-detail/[id]/page.tsx`**

1. Khai báo state `isSaveModalOpen` (mặc định `false`).
2. Import `FolderPlus` từ `lucide-react` và `SaveModuleModal` từ `@/features/test-detail`.
3. Trên Hero Banner, cạnh nút `Bắt đầu làm bài`:
   - Thêm nút "Lưu thành học phần":
     ```tsx
     <button
       type="button"
       onClick={() => setIsSaveModalOpen(true)}
       className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all border border-slate-200/90 shadow-2xs hover:border-slate-300 active:scale-98 cursor-pointer"
     >
       <FolderPlus size={18} className="text-amber-500" />
       <span>Lưu thành học phần</span>
     </button>
     ```
4. Render `SaveModuleModal` khi `isSaveModalOpen` là true và `testData` có sẵn:
   ```tsx
   {testData && (
     <SaveModuleModal
       isOpen={isSaveModalOpen}
       onClose={() => setIsSaveModalOpen(false)}
       test={testData}
       onSuccess={() => setIsSaveModalOpen(false)}
     />
   )}
   ```

- [x] **Step 3: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: 0 errors.

- [x] **Step 4: Commit Task 3 changes**

```bash
git add features/test-detail/components/SaveModuleModal.tsx app/test-detail/[id]/page.tsx
git commit -m "feat(studymodules): connect SaveModuleModal and add hero banner CTA button"
```

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Modify: `docs/superpowers/plans/2026-11-24-fe-36-study-modules-clone-test.md`

- [x] **Step 1: Run complete test suite and TypeScript check**

Run: `npm test ; npx tsc --noEmit`
Expected: 100% tests pass, 0 type errors.

- [x] **Step 2: Verify zero Firestore queries remain in clone flow**

Run: `git grep -n "user_modules"`
Expected: Không còn bất kỳ câu lệnh `collection(db, "user_modules")` nào trong luồng `saveTestToUserModule` hay `SaveModuleModal`.

- [x] **Step 3: Verify PR size limits**

Run: `git diff --stat origin/main...HEAD`
Expected: $\le 15$ files, product code diff $\le 400$ lines.

- [x] **Step 4: Push branch and create Pull Request**

1. Đẩy branch lên GitHub: `git push -u origin feat/FE-36-study-modules-clone-test`.
2. Tạo file nội dung PR `temp_pr_body.md` và chạy `gh pr create --title "[FE] FE-36 - Sao chép Đề thi Thư viện thành Học phần Cá nhân" --body-file temp_pr_body.md`.
3. Xóa file tạm `temp_pr_body.md`.
