# FE-35: StudyModules CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a dedicated service `services/study-module.service.ts` connecting study modules CRUD to Backend REST APIs (`GET /study-modules, POST /study-modules, PUT /:id, DELETE /:id, PATCH /:id/public`), provide offline localStorage caching, and eradicate 100% of direct Firestore `user_modules` calls from module CRUD functions.

**Architecture:** Implement `services/study-module.service.ts` covering 5 REST endpoints, local storage sync, and full backward-compatible signatures. Delegate `fetchUserModules`, `createStudyModule`, `updateStudyModuleMetadata`, `deleteStudyModule`, `updateModulePublicStatus` in `services/module.service.ts` to `study-module.service.ts`, removing Firestore `user_modules` queries. Re-export all functions and payloads in `services/index.ts`.

**Tech Stack:** Next.js (App Router), TypeScript, Axios / ApiClient (`@/lib/api-client`), Node Test Runner (`node:test`), Tailwind CSS, Lucide React.

**Spec:** [docs/superpowers/specs/2026-11-24-fe-35-study-modules-crud-design.md](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/docs/superpowers/specs/2026-11-24-fe-35-study-modules-crud-design.md)

## Global Constraints

- **Backend API Endpoints:**
  - `GET /api/v1/study-modules`
  - `POST /api/v1/study-modules`
  - `PUT /api/v1/study-modules/:id`
  - `DELETE /api/v1/study-modules/:id`
  - `PATCH /api/v1/study-modules/:id/public`
- **Envelope Handling:** Support both raw array `[...]` and envelope `{ data: [...] }`.
- **URI Encoding:** Module IDs in URL paths must be encoded via `encodeURIComponent`.
- **Resilience / Fallback:** Successful API calls write to `localStorage` (`scoreup_user_modules_${userId}`). On network failure or offline, read from cache.
- **Zero Firebase:** 100% eradicate Firestore `collection(db, "user_modules")`, `setDoc`, `deleteDoc` in these 5 module CRUD functions.
- **PR Size Limits:** ≤ 15 files changed, ≤ 400 lines product diff.

## Review Focus

1. **Dual Signature Compatibility:** `createStudyModule` must accept both a single `CreateStudyModulePayload` object and legacy positional parameters `(folderId, title, allowedModes, description, moduleType, isPublic)`.
2. **Metadata Alias Compatibility:** Both `updateStudyModule` and `updateStudyModuleMetadata` must be exported and function identically.
3. **Cache Coherence:** Cache in `localStorage` must update appropriately on create, update, delete, and public status toggle.
4. **Empty Input Safety:** Methods must guard against empty/blank module IDs and empty titles without throwing unhandled exceptions.
5. **SSR / Storage Safety:** Must check for `typeof window !== "undefined"` and wrap `localStorage` access in `try...catch`.

---

### Task 1: Unit Tests First (`tests/study-module.test.ts`)

**Files:**
- Create: `tests/study-module.test.ts`

- [ ] **Step 1.1: Write failing unit tests for study-module REST APIs**
  - Test 1: `fetchUserModules`: calls `GET /study-modules`, unwraps raw array & `{ data: [...] }`, writes to `localStorage`, falls back to cache on API error.
  - Test 2: `createStudyModule`: calls `POST /study-modules` with payload object; also tests legacy positional arguments; guards against empty title.
  - Test 3: `updateStudyModule`: calls `PUT /study-modules/:id` with URI encoding; verifies `updateStudyModuleMetadata` alias works identically; guards against empty ID.
  - Test 4: `deleteStudyModule`: calls `DELETE /study-modules/:id` with URI encoding; removes item from local cache; guards against empty ID.
  - Test 5: `updateModulePublicStatus`: calls `PATCH /study-modules/:id/public` with `{ isPublic }`; updates cache; guards against empty ID.
  - Test 6: `studyModuleService` namespace: exports all 5 functions on the namespace object.

- [ ] **Step 1.2: Run test suite to verify tests fail initially (Red)**
  - Run `npm test -- tests/study-module.test.ts`.
  - Expect failure because `services/study-module.service.ts` does not yet exist.

---

### Task 2: Implement `services/study-module.service.ts` & Eradicate Firestore in `module.service.ts`

**Files:**
- Create: `services/study-module.service.ts`
- Modify: `services/module.service.ts`
- Modify: `services/index.ts`

- [ ] **Step 2.1: Implement `services/study-module.service.ts`**
  - Define `CreateStudyModulePayload`, `UpdateStudyModulePayload`.
  - Add cache helpers: `saveLocalUserModules`, `getLocalUserModules`.
  - Implement `fetchUserModules(): Promise<UserStudyModule[]>`.
  - Implement `createStudyModule(...)`: handle both payload object and legacy positional arguments.
  - Implement `updateStudyModule(moduleId: string, payload: UpdateStudyModulePayload): Promise<boolean>`.
  - Export `updateStudyModuleMetadata = updateStudyModule`.
  - Implement `deleteStudyModule(moduleId: string): Promise<boolean>`.
  - Implement `updateModulePublicStatus(moduleId: string, isPublic: boolean): Promise<boolean>`.
  - Export namespace `studyModuleService`.

- [ ] **Step 2.2: Delegate in `services/module.service.ts` and eradicate Firestore calls**
  - Import all 5 functions from `./study-module.service`.
  - Replace `fetchUserModules`, `createStudyModule`, `updateStudyModuleMetadata`, `deleteStudyModule`, `updateModulePublicStatus` implementations with direct calls to `study-module.service`.
  - Remove all lines querying Firestore `user_modules` in these 5 functions.

- [ ] **Step 2.3: Re-export in `services/index.ts`**
  - Export `fetchUserModules`, `createStudyModule`, `updateStudyModule`, `updateStudyModuleMetadata`, `deleteStudyModule`, `updateModulePublicStatus`, `studyModuleService`, and payload types from `./study-module.service`.

- [ ] **Step 2.4: Run unit tests to verify they pass (Green)**
  - Run `npm test -- tests/study-module.test.ts`.
  - Confirm all tests pass.

- [ ] **Step 2.5: Commit Task 2 changes**
  - `git add services/study-module.service.ts services/module.service.ts services/index.ts tests/study-module.test.ts`
  - `git commit -m "feat(studymodules): implement study-module REST service and eradicate Firestore CRUD"`

---

### Task 3: Integrate and Verify with UI Components

**Files:**
- Verify: `features/my-space/hooks/useMySpace.tsx`
- Verify: `app/folder/[id]/page.tsx`
- Verify: `features/module-detail/hooks/useModuleDetail.tsx`
- Verify: `features/test-detail/hooks/useUnifiedTestDetail.ts`

- [ ] **Step 3.1: Verify UI component imports and data flow**
  - Check that all callers of `fetchUserModules`, `createStudyModule`, `deleteStudyModule`, `updateStudyModuleMetadata`, `updateModulePublicStatus` continue functioning smoothly.
  - Verify that no compilation or runtime errors occur in `useMySpace`, `useModuleDetail`, `useUnifiedTestDetail`, `app/folder/[id]/page.tsx`.

- [ ] **Step 3.2: Verify TypeScript types**
  - Run `npx tsc --noEmit`.
  - Fix any type errors or warnings.

---

### Task 4: Full Verification, Documentation & Pull Request Creation

**Files:**
- Review: `docs/superpowers/plans/2026-11-24-fe-35-study-modules-crud.md`

- [ ] **Step 4.1: Comprehensive test & type check**
  - Run `npm test`.
  - Run `npx tsc --noEmit`.
  - Confirm 0 failures and 0 type errors.

- [ ] **Step 4.2: Firebase eradication verification**
  - Verify 0 Firestore `user_modules` calls remain in study module CRUD functions.

- [ ] **Step 4.3: Diff and PR size check**
  - Run `git diff --stat origin/main...HEAD`.
  - Verify files changed ≤ 15, product lines diff ≤ 400.

- [ ] **Step 4.4: Push branch & create Pull Request**
  - `git push -u origin feat/FE-35-study-modules-crud`
  - Create PR with title `[FE] FE-35 - CRUD Học phần Flashcard Cá nhân & Công khai` using `gh pr create`.
