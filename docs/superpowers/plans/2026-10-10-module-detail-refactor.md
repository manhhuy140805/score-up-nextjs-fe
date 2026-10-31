# Implementation Plan: Module Detail Feature-based Refactoring

- **Spec:** [`docs/superpowers/specs/2026-10-10-module-detail-refactor-design.md`](file:///home/manhhuy/1.WorkSpace/toeic/score-up-toeic-fe/docs/superpowers/specs/2026-10-10-module-detail-refactor-design.md)
- **Target Branch:** `refactor/modular-architecture`

---

## Tasks Breakdown

### Task 1: Setup types & parser utility
- Create `features/module-detail/types/index.ts`
- Create `features/module-detail/utils/parser.ts` (`parseRawExamText`, `parseBatchVocabText`)

### Task 2: Create useModuleDetail hook
- Create `features/module-detail/hooks/useModuleDetail.ts`:
  - Fetch study module & permissions
  - Vocab CRUD handlers (with auto-IPA)
  - MC CRUD handlers
  - Bulk select & bulk delete
  - Smart parser state & save handlers
  - Study modal trigger & routing
  - Confirmation modals

### Task 3: Create UI Components
- `features/module-detail/components/ModuleDetailHeader.tsx`
- `features/module-detail/components/ModuleInfoBanner.tsx`
- `features/module-detail/components/ModuleToolbar.tsx`
- `features/module-detail/components/ModuleSelectionBar.tsx`
- `features/module-detail/components/VocabCard.tsx`
- `features/module-detail/components/McQuestionCard.tsx`
- `features/module-detail/components/ModuleContentList.tsx`
- `features/module-detail/components/VocabModal.tsx`
- `features/module-detail/components/BatchVocabModal.tsx`
- `features/module-detail/components/McQuestionModal.tsx`
- `features/module-detail/components/McParserModal.tsx`
- `features/module-detail/components/index.ts`

### Task 4: Refactor `app/module/[id]/page.tsx`
- Replace 1,604-line file with clean orchestrator (< 150 lines).
- Retain Suspense boundary and route params unwrapping via `React.use()`.

### Task 5: Verification & Commit
- Run `npx tsc --noEmit`
- Run `npm run build`
- Git commit with Conventional Commits
