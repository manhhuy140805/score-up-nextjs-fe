# Implementation Plan: My-Space Feature-based Refactoring

- **Spec:** [`docs/superpowers/specs/2026-10-10-my-space-refactor-design.md`](file:///home/manhhuy/1.WorkSpace/toeic/score-up-toeic-fe/docs/superpowers/specs/2026-10-10-my-space-refactor-design.md)
- **Target Branch:** `refactor/modular-architecture`

---

## Tasks Breakdown

### Task 1: Setup types and parser utility
- Create `features/my-space/types/index.ts`
- Create `features/my-space/utils/parser.ts` (`parseRawVocabText`, `parseRawExamQuestions`)

### Task 2: Create useMySpace hook
- Create `features/my-space/hooks/useMySpace.ts`:
  - Folder & Module loading logic
  - URL query parameter sync (`paramFolderId`)
  - Folder CRUD handlers
  - Module CRUD handlers (invoking parsers)
  - Modal toggle states (CreateFolder, CreateModule, QuestionCount, ConfirmModal)

### Task 3: Create UI Components
- `features/my-space/components/MySpaceAuthPrompt.tsx`
- `features/my-space/components/MySpaceHeader.tsx`
- `features/my-space/components/FolderSidebar.tsx`
- `features/my-space/components/ModuleCard.tsx`
- `features/my-space/components/ModuleGrid.tsx`
- `features/my-space/components/CreateFolderModal.tsx`
- `features/my-space/components/CreateModuleModal.tsx`
- `features/my-space/components/index.ts`

### Task 4: Refactor `app/my-space/page.tsx`
- Replace 1,102 lines with clean orchestrator using `useMySpace` and feature components.
- Ensure `<Suspense>` wrapper and Next.js requirements are maintained.

### Task 5: Verification & Commit
- Run `npx tsc --noEmit`
- Run `npm run build`
- Git commit with Conventional Commits
