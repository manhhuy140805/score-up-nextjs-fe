# Implementation Plan: Exam Feature-based Refactoring

- **Spec:** [`docs/superpowers/specs/2026-10-10-exam-refactor-design.md`](file:///home/manhhuy/1.WorkSpace/toeic/score-up-toeic-fe/docs/superpowers/specs/2026-10-10-exam-refactor-design.md)
- **Target Branch:** `refactor/modular-architecture`

---

## Tasks Breakdown

### Task 1: Setup types & pure utilities
- Create `features/exam/types/index.ts`
- Create `features/exam/utils/textHelpers.ts`
- Create `features/exam/utils/modeTransform.ts`
- Create `features/exam/utils/speech.ts`

### Task 2: Create useExamSession hook
- Create `features/exam/hooks/useExamSession.ts`:
  - Test loading and mode resolution
  - Queue initialization and shuffling
  - Selection and input state (`selectedChoice`, `typedAnswer`, `isAnswerConfirmed`, `isCurrentCorrect`)
  - Answer verification & retry queue handling
  - Keyboard event listeners
  - Exam completion & Firestore saving
  - Restart / Practice wrong questions handlers
  - Auto-translation API fetcher

### Task 3: Create UI Components
- `features/exam/components/ExamLoading.tsx`
- `features/exam/components/ExamHeader.tsx`
- `features/exam/components/ExamQuestionCard.tsx`
- `features/exam/components/ExamChoices.tsx`
- `features/exam/components/ExamEssayInput.tsx`
- `features/exam/components/ExamFeedback.tsx`
- `features/exam/components/ExamFooter.tsx`
- `features/exam/components/ResultSummaryCard.tsx`
- `features/exam/components/ResultQuestionItem.tsx`
- `features/exam/components/ExamResultView.tsx`
- `features/exam/components/index.ts`

### Task 4: Refactor `app/exam/[id]/page.tsx`
- Replace 2,612-line monolith with clean orchestrator (< 120 lines).
- Retain Suspense boundary and route params unwrapping via `React.use()`.

### Task 5: Verification & Commit
- Run `npx tsc --noEmit`
- Run `npm run build`
- Git commit with Conventional Commits
