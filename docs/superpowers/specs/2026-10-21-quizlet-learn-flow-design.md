# Quizlet Learn Flow Design Spec

**Date:** 2026-10-21  
**Feature:** Adaptive Quizlet Learn Mode (Phương thức học thích ứng chia vòng theo chuẩn Quizlet)  
**Target Branch:** `feat/study-practice-modes`

---

## 1. Context & Purpose

The existing application provides vocabulary modules, test sheets, flashcard preview, and standard Part 5 simulation exams. However, vocabulary learners need an adaptive, structured study flow modeled after Quizlet's acclaimed **Learn Mode**.

Quizlet Learn delivers high memory retention by:
- Grouping a study set into bite-sized **Rounds** (e.g. 5 words per round).
- Classifying word mastery into 3 progressive tiers: **Not Studied (Chưa học)** ➔ **Familiar (Đang học)** ➔ **Mastered (Thành thạo)**.
- Implementing an in-round repetition loop: if a user misses a term, immediate feedback is displayed with full phonetic/meaning details, and the term is recirculated to the back of the current round's queue until answered correctly.
- Providing motivational round summaries with progress distributions and next-round transitions.
- Celebrating 100% mastery upon set completion.

---

## 2. Architecture & Directory Layout

To preserve modularity and avoid adding complexity to the existing 1,180-line `useExamSession.tsx` (which handles timed TOEIC simulation and test sheets), Quizlet Learn is isolated into a dedicated feature module: `features/learn/` and routed via Next.js App Router at `app/test/[id]/learn/page.tsx`.

```text
features/learn/
├── components/
│   ├── LearnHeader.tsx             # Header navigation, round title & quick settings toggle
│   ├── LearnProgressSegments.tsx   # Tri-color segmented progress bar (Grey / Amber / Emerald)
│   ├── LearnConfigModal.tsx        # Pre-study setup modal (Question format, round size, audio toggle)
│   ├── LearnQuestionCard.tsx       # Core question container displaying term/meaning/POS/examples
│   ├── LearnChoiceList.tsx         # 4 Multiple Choice buttons with 1-4 hotkeys & 'Don't know' option
│   ├── LearnWrittenInput.tsx       # Auto-focused text input for written spelling with instant check
│   ├── LearnCorrectionView.tsx     # Immediate correction card (diff answer, IPA audio, example, continue key)
│   ├── LearnRoundSummary.tsx       # Round completion breakdown (Mastered/Familiar/Unstudied counts, next round CTA)
│   └── LearnCompleteView.tsx       # Full module completion view (congrats badge, accuracy stats, test CTA)
├── hooks/
│   └── useLearnSession.ts          # State machine managing queue, rounds, word stages, grading, and timers
├── types/
│   └── index.ts                    # TypeScript types and interfaces for the Learn feature
└── utils/
    ├── learnRoundHelper.ts         # Pure functions for partitioning rounds, managing queues, and mastery transitions
    └── __tests__/
        └── learnRoundHelper.test.ts # Unit tests for partitioning, queuing, and mastery state transitions
```

---

## 3. Data Types & Interfaces

```typescript
export type WordMasteryStage = 'not_studied' | 'familiar' | 'mastered';

export type LearnQuestionType = 'mc' | 'written';

export type LearnQuestionFormat = 'mc_only' | 'written_only' | 'smart_hybrid';

export interface LearnConfig {
  questionFormat: LearnQuestionFormat;
  roundSize: number;       // Default: 5 (range 3-10)
  audioAutoplay: boolean;  // Default: true
  promptDirection: 'vi_to_en' | 'en_to_vi' | 'bilingual'; // Default: 'bilingual'
}

export type LearnSessionPhase =
  | 'config'
  | 'learning'
  | 'correction'
  | 'round_summary'
  | 'completed';

export interface LearnQueueItem {
  questionId: number;
  questionType: LearnQuestionType;
  prompt: string;
  correctAnswer: string;
  options?: string[]; // for mc
  pos?: string;
  ipa?: string;
  meaning?: string;
  example?: string;
  exampleVi?: string;
}

export interface LearnWordProgress {
  stage: WordMasteryStage;
  correctStreak: number;
  lastAttemptWrong: boolean;
  history: { isCorrect: boolean; timestamp: number }[];
}
```

---

## 4. State Machine & Transition Rules

1. **Initialization (`phase = 'config'` or auto-start)**:
   - Partition total questions into rounds of size `config.roundSize`.
   - Initialize all words with `stage = 'not_studied'`.

2. **In-Round Active Queue (`phase = 'learning'`)**:
   - For each word in the round:
     - If `config.questionFormat === 'mc_only'`: question type is `'mc'`.
     - If `config.questionFormat === 'written_only'`: question type is `'written'`.
     - If `config.questionFormat === 'smart_hybrid'`:
       - If word is `'not_studied'`: question type is `'mc'` (recognition).
       - If word is `'familiar'`: question type is `'written'` (active recall).

3. **Answer Evaluation**:
   - **Correct Answer**:
     - If stage is `'not_studied'`: advance to `'familiar'`.
     - If stage is `'familiar'`: advance to `'mastered'`.
     - Remove active item from current round queue.
     - If queue is not empty: show next item in queue.
     - If queue is empty: transition to `phase = 'round_summary'`.
   - **Incorrect Answer / "Don't know"**:
     - Mark `lastAttemptWrong = true`. Stage remains unchanged or demoted to familiar if already there.
     - Transition to `phase = 'correction'`.
     - Re-insert item at the **end of current round queue**.

4. **Correction Feedback (`phase = 'correction'`)**:
   - Display correct answer vs user's input.
   - Show phonetic IPA, play English TTS audio, show definition and example sentence.
   - For written format: user types the correct word to reinforce memory.
   - On pressing "Đã hiểu / Tiếp tục" (`Enter` or button): return to `phase = 'learning'` with next queue item.

5. **Round Summary (`phase = 'round_summary'`)**:
   - Display summary stats for the completed round:
     - Total Mastered (`mastered`)
     - Total Learning (`familiar`)
     - Total Remaining (`not_studied`)
   - If next round exists: Action button **"Tiếp tục vòng tiếp theo"** seeds the queue with the next chunk of words and transitions to `phase = 'learning'`.
   - If all rounds done and all words reach `mastered`: transition to `phase = 'completed'`.

6. **Full Completion (`phase = 'completed'`)**:
   - Display celebration trophy, accuracy percentage, time spent.
   - Action buttons: "Làm bài kiểm tra (Test Mode)", "Học lại từ đầu", "Về trang học phần".

---

## 5. UI / UX Design Specifications

- **Color Palette & Styling**: Tailwind CSS tokens aligned with positive blue primary (`#0B2F64`), emerald green for correct/mastered (`#10b981`), amber for familiar/learning (`#f59e0b`), rose for mistakes (`#ef4444`).
- **Keyboard Shortcuts**:
  - Multiple choice: `1`, `2`, `3`, `4`.
  - Enter: Submit written answer or acknowledge correction.
  - Escape: Close modals.
- **Audio Autoplay**: Uses browser Web Speech API (`playSpeechAudio`) with fallback, respecting `audioAutoplay` preference.

---

## 6. Integration Points

1. **`components/StudyModesSection.tsx`**:
   - Ensure the "Học & Luyện tập" card calls `onSelectMode('learn')` or links directly to `/test/[id]/learn`.
2. **`features/test-detail/hooks/useUnifiedTestDetail.ts`**:
   - Route `learn` mode to `/test/[id]/learn`.
3. **`services/index.ts`**:
   - Call `saveExamResult` upon session completion for authenticated users to persist mastery stats.
