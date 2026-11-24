# FE-34: Community Folders Discovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect the community folders discovery on `/community-tests` to Backend REST API (`GET /api/v1/community/folders`), provide offline localStorage caching and 5 curated seed folders fallback, and eradicate 100% of Firestore queries from `fetchCommunityFolders`.

**Architecture:** Implement `fetchCommunityFolders()` with local caching and seed fallback in `services/folder.service.ts`. Delegate `fetchCommunityFolders()` in `services/module.service.ts` to `folder.service.ts` for 100% backward compatibility, eliminating the legacy Firestore `user_modules` and `users` collection queries. Re-export `fetchCommunityFolders` in `services/index.ts` and verify consumption across community UI components.

**Tech Stack:** Next.js (App Router), TypeScript, Axios / ApiClient (`@/lib/api-client`), Node Test Runner (`node:test`), Tailwind CSS, Lucide React.

**Spec:** [docs/superpowers/specs/2026-11-24-fe-34-community-folders-discovery-design.md](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-34-community-folders-discovery-design.md)

## Global Constraints

- **Backend API Endpoint:** `GET /api/v1/community/folders`
- **Envelope Handling:** Support both raw array `[...]` and envelope `{ data: [...] }`.
- **Resilience / Fallback:** Successful API calls write to `localStorage` (`scoreup_community_folders`). On network failure, read cache; if cache is empty, fallback to 5 curated seed folders.
- **Zero Firebase:** 100% eradicate Firestore `collection(db, "user_modules")` and `doc(db, "users")` queries in `fetchCommunityFolders`.
- **PR Size Limits:** ≤ 15 files changed, ≤ 400 lines product diff.

## Review Focus

1. **Envelope Unwrapping:** Response objects `{ data: [...] }` or direct arrays must both normalize correctly to `CommunityFolderItem[]`.
2. **Offline Seed Integrity:** When network is completely severed and cache is purged, the 5 default community seed folders must load seamlessly without throwing exceptions.
3. **SSR / Storage Safety:** Must check for `typeof window !== "undefined"` and wrap `localStorage` access in `try...catch`.
4. **Backward Compatibility:** All existing components consuming `fetchCommunityFolders` (e.g. `useCommunityTests`) must function without breaking signature or data structure.
5. **Bookmark Navigation:** Clicking any community folder card in the horizontal carousel must navigate to `/folder/:id`, where modules are listed and the bookmark button functions properly.

---

### Task 1: Unit Tests First (`tests/community-folders.test.ts`)

**Files:**
- Create: `tests/community-folders.test.ts`

- [ ] **Step 1.1: Write failing unit tests for `fetchCommunityFolders`**
  - Test 1: Successful API call with direct array response returns `CommunityFolderItem[]` and verifies endpoint is `/community/folders`.
  - Test 2: Successful API call with envelope `{ data: [...] }` unwraps properly and writes to `localStorage`.
  - Test 3: API failure falls back to `localStorage` cache if available.
  - Test 4: API failure with empty cache falls back to 5 default seed folders (`getDefaultCommunitySeedFolders`).
  - Test 5: Fallback functions safely even when `localStorage` throws an exception or is unavailable.

- [ ] **Step 1.2: Run test suite to verify tests fail initially (Red)**
  - Run `npm test -- tests/community-folders.test.ts`.
  - Expect failure because `fetchCommunityFolders` in `folder.service.ts` is not yet implemented or imported.

---

### Task 2: Implement `fetchCommunityFolders` & Eradicate Firestore in `module.service.ts`

**Files:**
- Modify: `services/folder.service.ts`
- Modify: `services/module.service.ts`
- Modify: `services/index.ts`

- [ ] **Step 2.1: Implement `CommunityFolderItem`, cache helpers, seed folders & `fetchCommunityFolders` in `services/folder.service.ts`**
  - Define `export interface CommunityFolderItem extends UserFolder { modulesCount?: number; questionsCount?: number; authorName?: string; }`.
  - Add `LOCAL_COMMUNITY_FOLDERS_KEY = "scoreup_community_folders"`.
  - Add `saveLocalCommunityFolders(list: CommunityFolderItem[]): void`.
  - Add `getLocalCommunityFolders(): CommunityFolderItem[]`.
  - Add `getDefaultCommunitySeedFolders(): CommunityFolderItem[]` containing the 5 seed folders.
  - Implement `fetchCommunityFolders(): Promise<CommunityFolderItem[]>`.
  - Add to `folderService` export object.

- [ ] **Step 2.2: Delegate in `services/module.service.ts` and remove Firestore queries**
  - Import `fetchCommunityFolders as fetchCommunityFoldersApi` from `./folder.service`.
  - Replace implementation of `fetchCommunityFolders()` in `services/module.service.ts` with direct delegation: `return fetchCommunityFoldersApi();`.
  - Remove all lines querying Firestore `user_modules` and `users` in `fetchCommunityFolders()`.

- [ ] **Step 2.3: Re-export in `services/index.ts`**
  - Add `fetchCommunityFolders`, `getDefaultCommunitySeedFolders` and `CommunityFolderItem` to exports.

- [ ] **Step 2.4: Run unit tests to verify they pass (Green)**
  - Run `npm test -- tests/community-folders.test.ts`.
  - Confirm all tests pass.

- [ ] **Step 2.5: Commit Task 2 changes**
  - `git add services/folder.service.ts services/module.service.ts services/index.ts tests/community-folders.test.ts`
  - `git commit -m "feat(folders): implement fetchCommunityFolders REST API and eradicate Firestore queries"`

---

### Task 3: Integrate and Verify with UI Components

**Files:**
- Verify: `features/community-tests/hooks/useCommunityTests.ts`
- Verify: `features/community-tests/components/CommunityFoldersSection.tsx`
- Verify: `app/community-tests/page.tsx`

- [ ] **Step 3.1: Verify hook and UI component data flow**
  - Verify that `useCommunityTests` receives community folders seamlessly and search filtering works.
  - Verify `CommunityFoldersSection` pagination and responsive carousel.
  - Confirm `/folder/:id` link on `CommunityFolderCard` functions and allows bookmarking.

- [ ] **Step 3.2: Verify TypeScript types**
  - Run `npx tsc --noEmit`.
  - Fix any type errors or warnings.

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Review: `docs/superpowers/plans/2026-11-24-fe-34-community-folders-discovery.md`

- [ ] **Step 4.1: Comprehensive test & type check**
  - Run `npm test`.
  - Run `npx tsc --noEmit`.
  - Confirm 0 failures and 0 type errors.

- [ ] **Step 4.2: Firebase eradication verification**
  - Run `git grep -n 'user_modules' services/module.service.ts` to ensure 0 folder queries remain.

- [ ] **Step 4.3: Diff and PR size check**
  - Run `git diff --stat origin/main...HEAD`.
  - Verify files changed ≤ 15, product lines diff ≤ 400.

- [ ] **Step 4.4: Push branch & create Pull Request**
  - `git push -u origin feat/FE-34-community-folders-discovery`
  - Create PR with title `[FE] FE-34 - Khám phá Thư mục Học tập Cộng đồng` using `gh pr create`.
