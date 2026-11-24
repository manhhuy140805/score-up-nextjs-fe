# FE-33: Folder Detail & Modules List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect the folder detail page `app/folder/[id]/page.tsx` and module loading to Backend REST APIs (`GET /api/v1/folders/:id`, `GET /api/v1/folders/:id/study-modules`), provide offline localStorage caching and seed fallback, and eradicate 100% of direct Firestore `user_modules` queries.

**Architecture:** Implement `fetchFolderModules(folderId)` with local caching and seed fallback in `services/folder.service.ts`. Delegate `fetchPublicModulesByFolder(folderId)` in `services/module.service.ts` to `fetchFolderModules` for seamless backward compatibility, removing the legacy Firestore `user_modules` collection query. Re-export `fetchFolderModules` in `services/index.ts` and ensure `app/folder/[id]/page.tsx` uses clean REST APIs.

**Tech Stack:** Next.js (App Router), TypeScript, Axios / ApiClient (`@/lib/api-client`), Jest (`@testing-library/react`), Tailwind CSS, Lucide React.

**Spec:** [docs/superpowers/specs/2026-11-24-fe-33-folder-detail-modules-design.md](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-33-folder-detail-modules-design.md)

## Global Constraints

- **Backend API Endpoints:** `GET /api/v1/folders/:id`, `GET /api/v1/folders/:id/study-modules`
- **Envelope Handling:** Handle both direct array and `{ data: UserStudyModule[] }` responses.
- **URI Encoding:** Folder IDs must be encoded via `encodeURIComponent`.
- **Zero Firebase:** 100% eradicate Firestore `collection(db, "user_modules")` query with `where("folderId", "==", folderId)`.
- **Offline / Resilience:** Successful requests cached to `localStorage` (`scoreup_folder_modules_${folderId}`); read cache on error; fallback to `getSampleModulesForSeedFolder` for `community_folder_*`.
- **PR Size Limits:** ≤ 15 files changed, ≤ 400 lines product diff.

## Review Focus

1. **Path URI Encoding:** Folders with special characters, spaces, or hashes must be properly encoded without crashing URL endpoints.
2. **Envelope Unwrapping:** Response structures with `{ data: [...] }` or raw array `[...]` must both unwrap cleanly without producing `undefined`.
3. **Cache Storage Safety:** SSR environments without `window` or `localStorage` must safely degrade without throwing unhandled exceptions.
4. **Seed Fallback Integrity:** Community seed folders (`community_folder_part5`, `community_folder_vocab600`) must continue displaying modules even in offline or disconnected states.
5. **No Regressions on Page Actions:** Test taking modal, search filtering, module type tabs, and folder deletion/edit on `app/folder/[id]/page.tsx` must continue operating without breaking changes.

---

### Task 1: Unit Tests First (`tests/folder-modules.test.ts`)

**Files:**
- Create: `tests/folder-modules.test.ts`

- [ ] **Step 1.1: Write failing unit tests for `fetchFolderModules`**
  - Test 1: Empty or whitespace `folderId` returns `[]` immediately without calling API.
  - Test 2: Successful API call with direct array unwrap and verifies `api.get` endpoint is `/folders/${encodedId}/study-modules`.
  - Test 3: Successful API call with envelope `{ data: [...] }` unwraps properly and writes to `localStorage`.
  - Test 4: API failure falls back to `localStorage` cache if available.
  - Test 5: API failure with empty cache for `community_folder_*` falls back to `getSampleModulesForSeedFolder`.
  - Test 6: API failure for normal folder with empty cache returns `[]`.

- [ ] **Step 1.2: Run test suite to verify tests fail initially (Red)**
  - Run `npm test -- tests/folder-modules.test.ts`.
  - Expect failure because `fetchFolderModules` is not yet implemented or imported.

---

### Task 2: Implement `fetchFolderModules` & Eradicate Firestore in `module.service.ts`

**Files:**
- Modify: `services/folder.service.ts`
- Modify: `services/module.service.ts`
- Modify: `services/index.ts`

- [ ] **Step 2.1: Implement storage helpers & `fetchFolderModules` in `services/folder.service.ts`**
  - Add `LOCAL_FOLDER_MODULES_KEY_PREFIX = "scoreup_folder_modules_"`.
  - Add `saveLocalFolderModules(folderId: string, list: UserStudyModule[]): void`.
  - Add `getLocalFolderModules(folderId: string): UserStudyModule[]`.
  - Implement `fetchFolderModules(folderId: string): Promise<UserStudyModule[]>`.
  - Safely catch API errors, check `getLocalFolderModules`, and fallback to `getSampleModulesForSeedFolder(cleanId)` if `cleanId.startsWith("community_folder_")`.

- [ ] **Step 2.2: Export `getSampleModulesForSeedFolder` and delegate in `services/module.service.ts`**
  - Export `getSampleModulesForSeedFolder`.
  - Update `fetchPublicModulesByFolder(folderId: string)` to directly call `fetchFolderModules(folderId)` from `./folder.service`.
  - Remove `collection(db, "user_modules")` query with `where("folderId", "==", folderId)`.

- [ ] **Step 2.3: Re-export `fetchFolderModules` in `services/index.ts`**
  - Add `fetchFolderModules` to the explicit re-exports from `./folder.service`.

- [ ] **Step 2.4: Run unit tests to verify they pass (Green)**
  - Run `npm test -- tests/folder-modules.test.ts`.
  - Confirm all tests pass.

- [ ] **Step 2.5: Commit Task 2 changes**
  - `git add services/folder.service.ts services/module.service.ts services/index.ts tests/folder-modules.test.ts`
  - `git commit -m "feat(folders): implement fetchFolderModules REST API and eradicate Firestore query"`

---

### Task 3: Integrate and Verify in `app/folder/[id]/page.tsx`

**Files:**
- Modify: `app/folder/[id]/page.tsx`

- [ ] **Step 3.1: Verify imports and API calls in `app/folder/[id]/page.tsx`**
  - Check whether `fetchFolderById` and `fetchFolderModules` (or `fetchPublicModulesByFolder`) are imported from `@/services/folder.service` or `@/services/module.service`.
  - Prefer importing `fetchFolderById` and `fetchFolderModules` from `@/services/folder.service`.
  - Verify that search filtering, module type tabs, pagination, modal opening, and delete/edit workflows work seamlessly.

- [ ] **Step 3.2: Verify TypeScript types**
  - Run `npx tsc --noEmit`.
  - Fix any type errors or warnings.

- [ ] **Step 3.3: Commit Task 3 changes**
  - `git add app/folder/[id]/page.tsx`
  - `git commit -m "refactor(folder-detail): use fetchFolderModules from folder.service in folder detail page"`

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Review: `docs/superpowers/plans/2026-11-24-fe-33-folder-detail-modules.md`

- [ ] **Step 4.1: Comprehensive test & type check**
  - Run `npm test`.
  - Run `npx tsc --noEmit`.
  - Confirm 0 failures and 0 type errors.

- [ ] **Step 4.2: Firebase eradication verification**
  - Run `git grep 'where("folderId"'` to ensure 0 direct Firestore folder queries remain.

- [ ] **Step 4.3: Diff and PR size check**
  - Run `git diff --stat origin/main...HEAD`.
  - Verify files changed ≤ 15, product lines diff ≤ 400.

- [ ] **Step 4.4: Push branch & create Pull Request**
  - `git push -u origin feat/FE-33-folder-detail-modules`
  - Create PR with title `[FE] FE-33 - Chi tiết Thư mục & Danh sách Học phần bên trong` using `gh pr create`.
