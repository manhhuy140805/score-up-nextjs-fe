# Architecture Spec: Domain Services Refactoring

- **Date:** 2026-10-10
- **Status:** Approved
- **Scope:** `services/` and `lib/storage.ts`
- **Target Branch:** `refactor/modular-architecture`

---

## 1. Context & Motivation

`lib/storage.ts` is currently a 1,516-line "God File" containing all Firebase Firestore operations, caching logic, local storage synchronization, and business queries across 5 unrelated domains.

### Goals
1. Deconstruct `lib/storage.ts` into 5 cohesive domain services under `services/`:
   - `services/cache.service.ts`: In-memory runtime cache & LocalStorage persistence.
   - `services/exam.service.ts`: TOEIC tests, exam progress, result history, scoring.
   - `services/module.service.ts`: Personal folders, study modules, vocab flashcards, multiple-choice questions.
   - `services/category.service.ts`: Study category taxonomy and metadata.
   - `services/user.service.ts`: User learning statistics aggregation, user directory, role permissions.
2. Maintain `lib/storage.ts` as a **Facade Pattern** re-exporting all functions and constants to ensure 100% backward compatibility across all existing pages and components without breaking any imports.
3. Preserve zero-downtime build stability (`npm run build` must pass cleanly).

---

## 2. Architecture & File Structure

```text
services/
├── cache.service.ts       # Cache helpers & LocalStorage adapters
├── exam.service.ts        # TOEIC exams, questions, results, progress
├── module.service.ts      # Folders, modules, flashcard vocabulary, MC questions
├── category.service.ts    # Study categories & defaults
├── user.service.ts        # User stats calculation & administration
└── index.ts               # Barrel export of all domain services

lib/
└── storage.ts             # Facade re-exporting everything from @/services
```

---

## 3. Detailed Domain Allocations

### 3.1. `services/cache.service.ts`
- In-memory cache: `getFromMemoryCache`, `setToMemoryCache`, `invalidateMemoryCache`.
- Utility: `removeUndefinedFields`.
- LocalStorage caching: `getLocalCachedTests`, `saveLocalCachedTests`, `updateSingleLocalTest`, `deleteSingleLocalTest`.

### 3.2. `services/exam.service.ts`
- Fetching & syncing tests: `fetchAllTestsFromFirebase`, `fetchTestById`, `updateToeicTestQuestionsInFirestore`, `createToeicTestInFirestore`, `deleteToeicTestFromFirestore`, `updateToeicTestMetadataInFirestore`, `syncAllDefaultTestsToFirestore`.
- Progress tracking: `saveExamProgress`, `getExamProgress`, `clearExamProgress`.
- Results & history: `saveExamResult`, `fetchUserExamResults`, `fetchAllExamResultsFromFirestore`.

### 3.3. `services/module.service.ts`
- Folders: `fetchUserFolders`, `createUserFolder`, `deleteUserFolder`, `fetchModulesByFolder`.
- Modules: `createStudyModule`, `deleteStudyModule`, `fetchStudyModuleById`, `fetchAllModulesFromFirestore`.
- Vocab: `addVocabularyToModule`, `addMultipleVocabulariesToModule`, `updateVocabularyInModule`, `deleteVocabularyFromModule`, `deleteMultipleVocabulariesFromModule`, `syncAllVocabularyIpaInFirestore`.
- MC Questions: `addMcQuestionToModule`, `addParsedQuestionsToModule`, `updateMcQuestionInModule`, `deleteMcQuestionFromModule`, `deleteMultipleMcQuestionsFromModule`.

### 3.4. `services/category.service.ts`
- Constants: `DEFAULT_CATEGORIES`.
- CRUD & sync: `fetchAllCategoriesFromFirestore`, `createCategoryInFirestore`, `updateCategoryInFirestore`, `deleteCategoryFromFirestore`, `syncDefaultCategoriesToFirestore`.

### 3.5. `services/user.service.ts`
- Aggregated metrics: `fetchUserLearningStats` (cross-domain query across exam results, modules, folders).
- Administration: `fetchAllUsersFromFirestore`, `updateUserRoleInFirestore`.

### 3.6. `lib/storage.ts`
- Facade: Re-exports all functions from the 5 domain services.

---

## 4. Verification & Acceptance Criteria

1. `npm run build` succeeds with zero errors.
2. All 48 exported functions continue to be available from `@/lib/storage` and newly available from `@/services`.
3. No circular dependencies between domain services.
