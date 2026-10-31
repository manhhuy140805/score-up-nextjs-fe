# Design Specification: Feature-based Refactoring for Module Detail Page

- **Date:** 2026-10-10
- **Target:** `app/module/[id]/page.tsx` (1,604 lines)
- **Branch:** `refactor/modular-architecture`

---

## 1. Context & Objectives
`app/module/[id]/page.tsx` is 1,604 lines long and handles:
- Fetching and displaying study module details (`UserStudyModule`).
- Authorization checks: Owner vs. Admin vs. Read-only viewer.
- Vocabulary CRUD (single add/edit, delete, IPA auto-fetch).
- Multiple-choice Part 5 question CRUD (single add/edit, delete).
- Bulk selection & deletion for both vocabularies and MC questions.
- Batch vocabulary text parser with AI prompt copying.
- Smart Part 5 Exam text parser with preview list and validation.
- Modal dialogs for all operations (~700 lines of modal markup).
- Exam launcher (`QuestionCountModal`).

### Objectives:
1. Modularize into `features/module-detail/` following the established Feature-based pattern (`features/profile/`, `features/my-space/`, `features/exam/`).
2. Extract text parsers into pure functions in `features/module-detail/utils/parser.ts`.
3. Encapsulate module loading, item CRUD, bulk selection, and modal states into `features/module-detail/hooks/useModuleDetail.ts`.
4. Separate presentational components:
   - `ModuleDetailHeader`
   - `ModuleInfoBanner`
   - `ModuleToolbar`
   - `ModuleSelectionBar`
   - `VocabCard`
   - `McQuestionCard`
   - `ModuleContentList`
   - `VocabModal`
   - `BatchVocabModal`
   - `McQuestionModal`
   - `McParserModal`
5. Reduce `app/module/[id]/page.tsx` to < 150 lines.
6. Verify zero TypeScript errors and successful Next.js build.

---

## 2. Target File Structure
```
features/module-detail/
├── types/
│   └── index.ts                 # Local form types, parser preview types
├── utils/
│   └── parser.ts                # parseRawExamText, parseBatchVocabText
├── hooks/
│   └── useModuleDetail.ts       # Main state machine hook
├── components/
│   ├── ModuleDetailHeader.tsx   # Header, back button, study CTA
│   ├── ModuleInfoBanner.tsx     # Module description & role badge
│   ├── ModuleToolbar.tsx        # Add / Import actions bar
│   ├── ModuleSelectionBar.tsx   # Bulk selection & delete bar
│   ├── VocabCard.tsx            # Single vocabulary display card
│   ├── McQuestionCard.tsx       # Single MC question display card
│   ├── ModuleContentList.tsx    # List container with empty states
│   ├── VocabModal.tsx           # Add/Edit single vocab modal
│   ├── BatchVocabModal.tsx      # Batch import vocab modal
│   ├── McQuestionModal.tsx      # Add/Edit single MC question modal
│   ├── McParserModal.tsx        # Smart MC text parser modal
│   └── index.ts                 # Barrel export
app/module/[id]/
└── page.tsx                     # Clean orchestrator (< 150 lines)
```

---

## 3. Verification Criteria
1. `npx tsc --noEmit` exits with 0 errors.
2. `npm run build` succeeds completely with dynamic route `/module/[id]`.
3. Behavior parity:
   - Add/edit/delete vocabularies works as before with auto-IPA.
   - Add/edit/delete MC questions works as before.
   - Batch selection and batch delete correctly remove items.
   - Smart parsers (vocab & exam) correctly parse raw text.
   - "Bắt Đầu Luyện Tập" opens modal and routes correctly.
