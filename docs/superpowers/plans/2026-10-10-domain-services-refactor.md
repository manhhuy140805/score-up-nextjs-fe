# Domain Services Refactoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deconstruct the monolithic 1,516-line `lib/storage.ts` into 5 clean, focused Domain Services under `services/`, while maintaining `lib/storage.ts` as a 100% backward-compatible Facade.

**Architecture:** Domain-Driven Service separation: Cache, Exam, Module, Category, and User services. `lib/storage.ts` becomes a thin facade re-exporting all domain APIs.

**Tech Stack:** Next.js 16, TypeScript 5, Firebase Firestore SDK v11.

**Spec:** [`docs/superpowers/specs/2026-10-10-domain-services-refactor-design.md`](file:///home/manhhuy/1.WorkSpace/toeic/score-up-toeic-fe/docs/superpowers/specs/2026-10-10-domain-services-refactor-design.md)

## Global Constraints

- Preserve exact function signatures, argument names, default values, and return types for all 48 exported functions.
- `lib/storage.ts` must re-export all domain functions so zero existing imports in the application break.
- No changes to business logic or Firestore collection names.

## Review Focus

- Cache TTL and prefix invalidation behavior must match the original implementation.
- `removeUndefinedFields` utility must remain available to prevent Firestore undefined write errors.
- Default test sync and category constants must not be duplicated or omitted.
- `fetchUserLearningStats` must maintain cross-collection aggregation without missing documents.
- `npm run build` must compile cleanly with 0 TypeScript errors across all 13 routes.

---

### Task 1: Create `services/cache.service.ts`

**Files:**
- Create: `services/cache.service.ts`

- [ ] **Step 1: Extract cache functions to `services/cache.service.ts`**
Extract `getFromMemoryCache`, `setToMemoryCache`, `invalidateMemoryCache`, `removeUndefinedFields`, `getLocalCachedTests`, `saveLocalCachedTests`, `updateSingleLocalTest`, `deleteSingleLocalTest`.

- [ ] **Step 2: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

---

### Task 2: Create `services/exam.service.ts`

**Files:**
- Create: `services/exam.service.ts`

- [ ] **Step 1: Extract exam functions to `services/exam.service.ts`**
Extract `fetchAllTestsFromFirebase`, `fetchTestById`, `updateToeicTestQuestionsInFirestore`, `saveExamProgress`, `getExamProgress`, `clearExamProgress`, `saveExamResult`, `fetchUserExamResults`, `fetchAllExamResultsFromFirestore`, `createToeicTestInFirestore`, `deleteToeicTestFromFirestore`, `updateToeicTestMetadataInFirestore`, `syncAllDefaultTestsToFirestore`.

- [ ] **Step 2: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

---

### Task 3: Create `services/module.service.ts`

**Files:**
- Create: `services/module.service.ts`

- [ ] **Step 1: Extract folder, module, vocab, and MC questions to `services/module.service.ts`**
Extract all folder management, module CRUD, vocabulary operations, multiple-choice question operations, and IPA synchronization.

- [ ] **Step 2: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

---

### Task 4: Create `services/category.service.ts` and `services/user.service.ts`

**Files:**
- Create: `services/category.service.ts`
- Create: `services/user.service.ts`
- Create: `services/index.ts`

- [ ] **Step 1: Extract category operations to `services/category.service.ts`**
Extract `DEFAULT_CATEGORIES`, category CRUD and sync functions.

- [ ] **Step 2: Extract user operations to `services/user.service.ts`**
Extract `fetchUserLearningStats`, `fetchAllUsersFromFirestore`, `updateUserRoleInFirestore`.

- [ ] **Step 3: Create `services/index.ts` barrel export**
Export all domain services cleanly.

- [ ] **Step 4: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

---

### Task 5: Convert `lib/storage.ts` into Backward-Compatible Facade & Verify Build

**Files:**
- Modify: `lib/storage.ts`

- [ ] **Step 1: Update `lib/storage.ts` as Facade**
Re-export all functions from `services/`.
- [ ] **Step 2: Verify full build**
Run: `npm run build`
Expected: PASS with 0 errors.
