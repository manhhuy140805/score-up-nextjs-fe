# Design Specification: Feature-based Refactoring for Exam Module

- **Date:** 2026-10-10
- **Target:** `app/exam/[id]/page.tsx` (2,612 lines)
- **Branch:** `refactor/modular-architecture`

---

## 1. Context & Objectives
`app/exam/[id]/page.tsx` is currently the largest file in the entire application (2,612 lines). It combines:
- Test loading & dynamic parameter resolving (`testId`, `limit`, `mode`).
- Question transformations for 8 distinct study modes (`pos`, `meaning_mc_vi_en`, `meaning_mc_en_vi`, `standard_mc`, `meaning_essay_vi_en`, `meaning_essay_en_vi`, etc.).
- Complex interactive state machine:
  - Instant answer validation (correct/incorrect states).
  - Retry queue: incorrect questions are dynamically pushed to the back of the queue until mastered.
  - First-attempt tracking vs. retry-attempt tracking for accurate scoring.
  - Global keyboard shortcuts (`Enter` to submit/advance, `1-4`/`A-D` to select choice, `F` to flag, `Ctrl` to speak).
  - Web Speech synthesis with adjustable playback rates.
  - Auto-translation API integration for standard MC questions.
- Active Exam UI (card layout, progress bar, instant feedback accordion).
- Result View (~1,000 lines):
  - Score summary, grade calculation, accuracy percentage.
  - Question filters (`all`, `correct`, `wrong`, `unlearned`).
  - Question review list with deep explanation and translation expanders.

### Objectives:
1. Modularize `app/exam/[id]/page.tsx` into `features/exam/` adhering to the established Feature-based pattern.
2. Separate pure transformations and text utilities into `features/exam/utils/` (`textHelpers.ts`, `modeTransform.ts`, `speech.ts`).
3. Encapsulate session state, keyboard shortcuts, queue rotation, and Firestore result saving into `features/exam/hooks/useExamSession.ts`.
4. Divide UI into modular components:
   - `ExamLoading`
   - `ExamHeader`
   - `ExamQuestionCard`
   - `ExamChoices`
   - `ExamEssayInput`
   - `ExamFeedback`
   - `ExamFooter`
   - `ExamResultView` (with `ResultSummaryCard` & `ResultQuestionItem`)
5. Reduce `app/exam/[id]/page.tsx` to < 120 lines.
6. Ensure 100% backward compatibility, exact same behavior, zero regression, and passing builds.

---

## 2. Target File Structure
```
features/exam/
├── types/
│   └── index.ts                 # TransformedQuestion, ExamState, ResultStats, FilterType
├── utils/
│   ├── textHelpers.ts           # Text extraction, clean questions, examples, translations
│   ├── modeTransform.ts         # transformQuestionsForMode algorithm
│   └── speech.ts                # Web SpeechSynthesis helper
├── hooks/
│   └── useExamSession.ts        # Comprehensive exam session hook
├── components/
│   ├── ExamLoading.tsx          # Loading spinner & Test-not-found screen
│   ├── ExamHeader.tsx           # Progress bar, title, mode badge, playback rate, exit
│   ├── ExamQuestionCard.tsx     # Question prompt, IPA badge, audio speaker, example sentence
│   ├── ExamChoices.tsx          # Multiple choice option cards with status colors
│   ├── ExamEssayInput.tsx       # Essay typing input with auto-focus
│   ├── ExamFeedback.tsx         # Instant feedback box (correct/incorrect, explanation, translation)
│   ├── ExamFooter.tsx           # Action bar (Flag, Confirm, Next question)
│   ├── ExamResultView.tsx       # Results view container
│   ├── ResultSummaryCard.tsx    # Result score, accuracy, mastery breakdown
│   ├── ResultQuestionItem.tsx   # Detailed item in question review list
│   └── index.ts                 # Barrel export
app/exam/[id]/
└── page.tsx                     # Clean page orchestrator (< 120 lines)
```

---

## 3. Verification Criteria
1. `npx tsc --noEmit` exits with 0 errors.
2. `npm run build` succeeds with zero errors, generating dynamic route `/exam/[id]`.
3. All modes (`pos`, `meaning_mc_*`, `meaning_essay_*`, `standard_mc`) transform and function correctly.
4. Hotkeys (`Ctrl`, `Enter`, `1-4`, `F`) behave identically.
5. Wrong questions are cycled to the back of the queue until answered correctly.
6. Result view renders with accurate grade, breakdown, and question review accordion.
