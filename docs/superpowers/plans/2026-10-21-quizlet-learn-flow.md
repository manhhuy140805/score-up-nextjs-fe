# Quizlet Learn Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an adaptive, round-based Quizlet Learn mode (`features/learn`) where vocabulary is divided into manageable rounds, terms progress through mastery tiers (Chưa học -> Đang học -> Thành thạo), mistakes are immediately corrected and recycled within the round, and learners receive motivational round summaries.

**Architecture:** Create an isolated feature module `features/learn/` with a deterministic state machine hook `useLearnSession`, pure helper utilities for partitioning and queue state transitions, dedicated UI views for every phase (`config`, `learning`, `correction`, `round_summary`, `completed`), and integrate into the main app via `/test/[id]/learn`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Lucide React, Web Speech API (TTS).

**Spec:** `docs/superpowers/specs/2026-10-21-quizlet-learn-flow-design.md`

## Global Constraints

- Preserve existing `useExamSession.tsx` and standard exam routes without regressions.
- All code must pass `npx tsc --noEmit` and project linting rules.
- Test runner uses `npx tsx` with `node:assert` for pure logic and state machine verification.
- Use Conventional Commit format: `feat(learn): <description>`.
- Keyboard accessibility: Support `1-4` for multiple choice, `Enter` for written submit and correction acknowledgment.

## Review Focus

1. **Empty / Small study sets (< 4 terms):** Round size must clamp to total terms without creating infinite loops or index out-of-bounds.
2. **Distractor generation fallback:** When a question lacks `distractors`, generate distractors from other questions in the same module.
3. **Flexible written matching:** Ignore surrounding whitespace, casing, and punctuation for written responses (e.g. "Apple." matches "apple").
4. **Queue recycling on error:** When an answer is wrong or "Don't know" is chosen, the term must be appended to the current round queue and not marked as completed.
5. **State machine integrity:** Transitioning between `correction` -> `learning` must update the active prompt without losing streak or round index.

---

### Task 1: Core Types & Pure Round Helper Logic

**Files:**
- Create: `features/learn/types/index.ts`
- Create: `features/learn/utils/learnRoundHelper.ts`
- Test: `features/learn/utils/__tests__/learnRoundHelper.test.ts`

**Interfaces:**
- Produces:
  - Types: `WordMasteryStage`, `LearnQuestionType`, `LearnQuestionFormat`, `LearnConfig`, `LearnSessionPhase`, `LearnQueueItem`, `LearnWordProgress`, `LearnRoundSummaryData`
  - Functions in `learnRoundHelper.ts`:
    - `partitionIntoRounds(questions: Question[], roundSize: number): Question[][]`
    - `buildQueueItem(question: Question, targetType: LearnQuestionType, allQuestions: Question[]): LearnQueueItem`
    - `evaluateAnswer(userAnswer: string, expectedAnswer: string, isMultipleChoice: boolean): boolean`
    - `calculateMasteryTransitions(currentStage: WordMasteryStage, isCorrect: boolean): WordMasteryStage`

- [ ] **Step 1: Write the failing test for round partitioning, queue generation, and answer evaluation**

```typescript
// features/learn/utils/__tests__/learnRoundHelper.test.ts
import assert from "node:assert";
import {
  partitionIntoRounds,
  evaluateAnswer,
  calculateMasteryTransitions,
  buildQueueItem,
} from "../learnRoundHelper";
import { Question } from "@/types";

async function runTests() {
  console.log("Starting learnRoundHelper tests...");

  // 1. Partition into rounds
  const mockQuestions = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    word: `word_${i + 1}`,
    meaning: `meaning_${i + 1}`,
    options: [],
    question: `word_${i + 1}`,
    answer: 0,
    explanation: "",
    part: 5,
    partName: "Vocab",
  })) as Question[];

  const rounds = partitionIntoRounds(mockQuestions, 5);
  assert.strictEqual(rounds.length, 3, "12 items with roundSize 5 should produce 3 rounds");
  assert.strictEqual(rounds[0].length, 5);
  assert.strictEqual(rounds[1].length, 5);
  assert.strictEqual(rounds[2].length, 2);

  // 2. Answer evaluation
  assert.strictEqual(evaluateAnswer("Apple", "apple", false), true, "Case-insensitive written");
  assert.strictEqual(evaluateAnswer("  apple. ", "apple", false), true, "Punctuation & whitespace stripped");
  assert.strictEqual(evaluateAnswer("banana", "apple", false), false, "Wrong answer rejected");
  assert.strictEqual(evaluateAnswer("1", "1", true), true, "MC exact match");

  // 3. Mastery transitions
  assert.strictEqual(calculateMasteryTransitions("not_studied", true), "familiar");
  assert.strictEqual(calculateMasteryTransitions("familiar", true), "mastered");
  assert.strictEqual(calculateMasteryTransitions("not_studied", false), "not_studied");
  assert.strictEqual(calculateMasteryTransitions("familiar", false), "familiar");

  console.log("All learnRoundHelper tests passed!");
}

runTests();
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx features/learn/utils/__tests__/learnRoundHelper.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `types/index.ts` and `learnRoundHelper.ts`**

Define types and implement `partitionIntoRounds`, `evaluateAnswer`, `calculateMasteryTransitions`, and `buildQueueItem`. Ensure fallback distractors are drawn from other questions in `allQuestions` when `question.distractors` is absent or incomplete.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx features/learn/utils/__tests__/learnRoundHelper.test.ts`
Expected: PASS with "All learnRoundHelper tests passed!"

- [ ] **Step 5: Commit**

```bash
git add features/learn/types/ features/learn/utils/
git commit -m "feat(learn): add core types, helper utilities and unit tests"
```

---

### Task 2: State Machine Hook `useLearnSession`

**Files:**
- Create: `features/learn/hooks/useLearnSession.ts`
- Consumes: `learnRoundHelper.ts`, `fetchTestById`, `saveExamResult`, `playSpeechAudio`
- Produces: `useLearnSession(testId: string)` hook managing phases, queues, mastery progress, score tracking, and audio.

- [ ] **Step 1: Define Hook State & Actions Interface**

Define the state machine contracts:
```typescript
export interface UseLearnSessionReturn {
  loading: boolean;
  testData: ToeicTest | null;
  phase: LearnSessionPhase;
  config: LearnConfig;
  currentRoundIndex: number;
  totalRounds: number;
  currentItem: LearnQueueItem | null;
  currentWordProgress: LearnWordProgress | null;
  overallStats: {
    notStudiedCount: number;
    familiarCount: number;
    masteredCount: number;
    totalCount: number;
    progressPercent: number;
  };
  roundStats: LearnRoundSummaryData | null;
  lastUserAnswer: string | null;
  isCorrect: boolean | null;
  updateConfig: (newConfig: Partial<LearnConfig>) => void;
  startSession: () => void;
  submitAnswer: (answer: string) => void;
  skipAsUnknown: () => void;
  acknowledgeCorrection: () => void;
  proceedToNextRound: () => void;
  retryMissedInRound: () => void;
  restartModule: () => void;
  playCurrentAudio: () => void;
}
```

- [ ] **Step 2: Implement `useLearnSession.ts`**

Implement state machine logic:
- `fetchTestById` on mount.
- `startSession` partitions questions into rounds and populates the first round queue.
- `submitAnswer` evaluates the answer using `evaluateAnswer`.
  - If correct: advances stage via `calculateMasteryTransitions`, pops from queue. If queue empty -> `phase = 'round_summary'`.
  - If wrong: sets `lastUserAnswer`, sets `phase = 'correction'`, re-appends item to end of round queue.
- `skipAsUnknown`: treats as wrong answer with empty user answer, triggers correction immediately.
- `acknowledgeCorrection`: sets `phase = 'learning'`, shifts to next item in queue.
- `proceedToNextRound`: increments `currentRoundIndex`, seeds queue with next round items. When all rounds done and all words mastered -> `phase = 'completed'`.

- [ ] **Step 3: Verification via Type Check**

Run: `npx tsc --noEmit`
Expected: PASS without type errors in `features/learn/hooks/useLearnSession.ts`.

- [ ] **Step 4: Commit**

```bash
git add features/learn/hooks/
git commit -m "feat(learn): implement adaptive useLearnSession state machine hook"
```

---

### Task 3: Header, Segmented Progress & Configuration Components

**Files:**
- Create: `features/learn/components/LearnProgressSegments.tsx`
- Create: `features/learn/components/LearnHeader.tsx`
- Create: `features/learn/components/LearnConfigModal.tsx`

**Interfaces:**
- `LearnProgressSegments`: renders 3-color segmented bar with smooth CSS transitions (`notStudied`, `familiar`, `mastered`).
- `LearnHeader`: top fixed navigation, back button, round indicator (`Vòng 1/4`), progress segments, audio toggle & settings modal button.
- `LearnConfigModal`: customizable question format (Smart Hybrid, MC only, Written only), round size selector (5, 7, 10), and TTS switch.

- [ ] **Step 1: Implement `LearnProgressSegments.tsx`**

Build the multi-segment bar using Tailwind CSS with color tokens:
- Slate-200 for `not_studied`
- Amber-500 for `familiar`
- Emerald-500 for `mastered`
- Hover tooltip showing precise counts.

- [ ] **Step 2: Implement `LearnHeader.tsx`**

Integrate router back link, module title, round badge, `LearnProgressSegments`, audio playback rate / mute toggle, and settings button.

- [ ] **Step 3: Implement `LearnConfigModal.tsx`**

Provide clean radio cards for Question Format, chip buttons for Round Size (5, 7, 10), and an instant "Bắt đầu học" button.

- [ ] **Step 4: Verification via Type Check**

Run: `npx tsc --noEmit`
Expected: PASS without type errors.

- [ ] **Step 5: Commit**

```bash
git add features/learn/components/LearnProgressSegments.tsx features/learn/components/LearnHeader.tsx features/learn/components/LearnConfigModal.tsx
git commit -m "feat(learn): create header, progress segments, and config modal"
```

---

### Task 4: Interactive Question & Correction Components

**Files:**
- Create: `features/learn/components/LearnChoiceList.tsx`
- Create: `features/learn/components/LearnWrittenInput.tsx`
- Create: `features/learn/components/LearnQuestionCard.tsx`
- Create: `features/learn/components/LearnCorrectionView.tsx`

**Interfaces:**
- `LearnChoiceList`: renders 4 option cards, binds keyboard listeners `1, 2, 3, 4`, and includes a "Tôi chưa biết từ này" (Don't know) button.
- `LearnWrittenInput`: auto-focused input box, handles `Enter` key, shows character count or first letter hint.
- `LearnQuestionCard`: card container that renders prompt (meaning/term), POS badge, example context, and dynamically embeds `LearnChoiceList` or `LearnWrittenInput`.
- `LearnCorrectionView`: displays side-by-side answer comparison ("Bạn chọn: X" vs "Đáp án đúng: Y"), IPA pronunciation badge, audio button, example translation, and an Enter-to-continue button.

- [ ] **Step 1: Implement `LearnChoiceList.tsx`**

Add keyboard event listener for `1`, `2`, `3`, `4`. Highlight selected state and call `onSelectChoice(option)`. Include secondary button "Tôi chưa biết từ này" calling `onSkip()`.

- [ ] **Step 2: Implement `LearnWrittenInput.tsx`**

Add auto-focus `useRef<HTMLInputElement>`, form submission on `Enter`, and clear action.

- [ ] **Step 3: Implement `LearnQuestionCard.tsx`**

Display card prompt with clean typography, part of speech badge, and conditionally render `LearnChoiceList` or `LearnWrittenInput` based on `currentItem.questionType`.

- [ ] **Step 4: Implement `LearnCorrectionView.tsx`**

Render alert container:
- Mistake badge and diff comparison
- English term in large bold font + IPA badge + audio speaker button
- Definition and bilingual example sentence
- If written mode: input box requiring the user to type the correct spelling to proceed
- Primary button: "Đã hiểu, tiếp tục (Enter)" with `window.addEventListener('keydown', handleEnter)`.

- [ ] **Step 5: Verification via Type Check**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add features/learn/components/LearnChoiceList.tsx features/learn/components/LearnWrittenInput.tsx features/learn/components/LearnQuestionCard.tsx features/learn/components/LearnCorrectionView.tsx
git commit -m "feat(learn): build question card, choices list, written input, and correction view"
```

---

### Task 5: Summary, Completion Views, App Router Page & Integration

**Files:**
- Create: `features/learn/components/LearnRoundSummary.tsx`
- Create: `features/learn/components/LearnCompleteView.tsx`
- Create: `features/learn/components/index.ts`
- Create: `app/test/[id]/learn/page.tsx`
- Modify: `components/StudyModesSection.tsx:67-79`
- Modify: `features/test-detail/hooks/useUnifiedTestDetail.ts:293-308`

**Interfaces:**
- `LearnRoundSummary`: displays cards finished in this round with status badges (🟡 Familiar, 🟢 Mastered) and "Tiếp tục vòng sau" button.
- `LearnCompleteView`: displays achievement trophy, total terms mastered, accuracy rate, and buttons to retake, test, or return.
- `app/test/[id]/learn/page.tsx`: Next.js client component hosting `useLearnSession` and rendering views based on `phase`.
- Integration: clicking "Học & Luyện tập" in `StudyModesSection` navigates to `/test/[id]/learn`.

- [ ] **Step 1: Implement `LearnRoundSummary.tsx` and `LearnCompleteView.tsx`**

Build motivational round breakdown and full completion screens with Lucide icons (`Trophy`, `Sparkles`, `RotateCcw`, `FileText`, `ArrowRight`).

- [ ] **Step 2: Export components via `features/learn/components/index.ts`**

Export all Learn components cleanly.

- [ ] **Step 3: Implement `app/test/[id]/learn/page.tsx`**

Wire all phases (`config`, `learning`, `correction`, `round_summary`, `completed`) to `useLearnSession(testId)`. Include loading skeleton when `loading === true`.

- [ ] **Step 4: Update `StudyModesSection.tsx` and `useUnifiedTestDetail.ts`**

Update `handleStartStudyMode` in `useUnifiedTestDetail.ts`:
```typescript
if (studyMode === 'meaning_mc_bilingual' || (studyMode as string) === 'learn') {
  router.push(`/test/${encodeURIComponent(data.id)}/learn`);
  return;
}
```
Update `StudyModesSection.tsx` so the "Học & Luyện tập" mode card directs users into the Quizlet Learn flow.

- [ ] **Step 5: Verification via Type Check and Build**

Run: `npx tsc --noEmit`
Expected: PASS with 0 type errors.

- [ ] **Step 6: Commit**

```bash
git add features/learn/ app/test/[id]/learn/ components/StudyModesSection.tsx features/test-detail/hooks/useUnifiedTestDetail.ts
git commit -m "feat(learn): connect round summary, complete view, route page, and study modes entry"
```

---

### Task 6: End-to-End Verification & Sanity Checks

**Files:**
- Test all previous deliverables

- [ ] **Step 1: Run unit tests**

Run: `npx tsx features/learn/utils/__tests__/learnRoundHelper.test.ts`
Expected: PASS.

- [ ] **Step 2: Run linter and type check**

Run: `npm run lint` and `npx tsc --noEmit`
Expected: PASS without errors.

- [ ] **Step 3: Verify git status**

Run: `git status`
Expected: Clean working tree on branch `feat/study-practice-modes`.
