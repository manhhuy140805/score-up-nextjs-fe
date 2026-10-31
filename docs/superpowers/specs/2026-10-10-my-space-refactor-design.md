# Design Specification: Feature-based Refactoring for My-Space Module

- **Date:** 2026-10-10
- **Target:** `app/my-space/page.tsx` (1,102 lines)
- **Branch:** `refactor/modular-architecture`

---

## 1. Context & Objectives
`app/my-space/page.tsx` is currently a monolithic component of 1,102 lines combining:
- Auth check and unauthenticated fallback UI.
- Folder state, selection, and Firestore synchronization.
- Module state, study modal launching, and routing.
- Embedded text parsers for both Vocabulary batches and Real Exam Part 5 multiple choice questions (~120 lines).
- Inline modal UI for folder creation and complex module creation with AI prompt copy & checkboxes.
- Two-column responsive workspace grid.

### Objectives:
1. Refactor into `features/my-space/` adhering to the same Feature-based pattern established in `features/profile/`.
2. Extract parsing logic (`parseRawVocabText`, `parseRawExamQuestions`) into pure, testable utilities in `features/my-space/utils/parser.ts`.
3. Encapsulate data fetching, folder/module lifecycle, and modal triggers into `features/my-space/hooks/useMySpace.ts`.
4. Separate UI into clean presentational components:
   - `MySpaceAuthPrompt`
   - `MySpaceHeader`
   - `FolderSidebar`
   - `ModuleCard`
   - `ModuleGrid`
   - `CreateFolderModal`
   - `CreateModuleModal`
5. Reduce `app/my-space/page.tsx` to < 100 lines.
6. Guarantee 100% feature parity, no regression, and zero build/type errors.

---

## 2. Target File Structure
```
features/my-space/
├── types/
│   └── index.ts                # Local types (ParsedVocabItem, ParsedExamQuestion, etc.)
├── utils/
│   └── parser.ts               # Text parser algorithms for vocab & exam questions
├── hooks/
│   └── useMySpace.ts           # State machine for folders, modules, selection, dialogs
├── components/
│   ├── MySpaceAuthPrompt.tsx   # Login/Register prompt when unauthenticated
│   ├── MySpaceHeader.tsx       # Page header & quick action buttons
│   ├── FolderSidebar.tsx       # Left column folder manager
│   ├── ModuleCard.tsx          # Single module presentation card
│   ├── ModuleGrid.tsx          # Right column modules list & empty states
│   ├── CreateFolderModal.tsx   # Folder creation modal dialog
│   ├── CreateModuleModal.tsx   # Module creation modal (type selection, modes, raw text)
│   └── index.ts                # Barrel export for components
app/my-space/
└── page.tsx                    # Clean orchestrator (< 100 lines)
```

---

## 3. Verification Criteria
1. `npx tsc --noEmit` exits with 0 errors.
2. `npm run build` succeeds completely with static and dynamic routes intact.
3. Behavior verification:
   - Auth guard behaves identically (login modal opens when clicking buttons).
   - Creating/deleting folders updates UI and persists to Firestore.
   - Creating modules with vocabulary text parses items and adds IPA.
   - Creating modules with exam text parses questions, options, and explanations.
   - "Vào Học" triggers the study count modal and navigates correctly to `/exam/...`.
