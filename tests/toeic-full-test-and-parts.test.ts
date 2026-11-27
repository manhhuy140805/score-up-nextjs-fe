import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { api } from "../lib/api-client";
import {
  normalizeStudyModule,
  addMcQuestionToModuleApi,
  updateMcQuestionInModuleApi,
  addBatchQuestionsToModuleApi,
} from "../services/study-module.service";
import { moduleToToeicTest } from "../services/module.service";
import {
  buildToeicQuestionsFromUnifiedItem,
  getPartQuestionCounts,
  getDefaultActivePart,
  computeDefaultToeicMinutes,
  buildToeicExamUrl,
} from "../features/test-detail/utils/toeicExamHelpers";
import {
  parseSelectedPartsParams,
  prepareExamQuestionPool,
  resolveExamDurationSeconds,
  computeToeicPartResultBreakdown,
  estimateToeicSectionScores,
} from "../features/exam/utils/toeicExamSessionHelpers";
import { parseRawExamText } from "../features/module-detail/utils/parser";
import PartStructureMatrix from "../features/test-detail/components/PartStructureMatrix";
import { ExamQuestionCard } from "../features/exam/components/ExamQuestionCard";
import { ExamQuestionPalette } from "../features/exam/components/ExamQuestionPalette";
import { Question, UserStudyModule } from "../types";
import { TransformedQuestion } from "../features/exam/types";

describe("TOEIC Full Test (Part 1–7) & Part-based Practice Upgrade", () => {
  let originalPost: typeof api.post;
  let originalPut: typeof api.put;

  beforeEach(() => {
    originalPost = api.post;
    originalPut = api.put;
  });

  afterEach(() => {
    api.post = originalPost;
    api.put = originalPut;
  });

  describe("1. Metadata Preservation for real_exam (Part 1–7, Media, Passage)", () => {
    test("normalizeStudyModule preserves part, partName, groupId, passage, passageTitle, imageUrl, audioUrl, transcript", () => {
      const raw = {
        id: "mod-toeic-full",
        title: "ETS Full Test Sample",
        moduleType: "real_exam",
        userId: "u1",
        folderId: "f1",
        mcQuestions: [
          {
            id: "q1",
            part: 1,
            partName: "Photographs",
            imageUrl: "https://cdn.example.com/p1.jpg",
            audioUrl: "https://cdn.example.com/p1.mp3",
            transcript: "Look at the picture marked number 1.",
            question: "Select the statement that best describes the picture.",
            options: ["A", "B", "C", "D"],
            answer: 0,
            explanation: "He is typing.",
          },
          {
            id: "q2",
            part: 7,
            partName: "Reading Comprehension",
            groupId: "g-147-148",
            passageTitle: "Memo to All Staff",
            passage: "Please note that the elevator will be under maintenance.",
            question: "What is the memo mainly about?",
            options: ["Maintenance", "Hiring", "Budget", "Travel"],
            answer: 0,
          },
        ],
      };

      const normalized = normalizeStudyModule(raw);
      assert.strictEqual(normalized.mcQuestions?.length, 2);
      assert.strictEqual(normalized.mcQuestions?.[0].part, 1);
      assert.strictEqual(normalized.mcQuestions?.[0].partName, "Photographs");
      assert.strictEqual(normalized.mcQuestions?.[0].imageUrl, "https://cdn.example.com/p1.jpg");
      assert.strictEqual(normalized.mcQuestions?.[0].audioUrl, "https://cdn.example.com/p1.mp3");
      assert.strictEqual(normalized.mcQuestions?.[0].transcript, "Look at the picture marked number 1.");
      assert.strictEqual(normalized.mcQuestions?.[1].part, 7);
      assert.strictEqual(normalized.mcQuestions?.[1].groupId, "g-147-148");
      assert.strictEqual(normalized.mcQuestions?.[1].passageTitle, "Memo to All Staff");
      assert.ok(normalized.mcQuestions?.[1].passage?.includes("elevator"));
    });

    test("moduleToToeicTest preserves part 1-7 and media instead of hardcoding part 5", () => {
      const mod: UserStudyModule = {
        id: "mod-real-1",
        folderId: "f-1",
        userId: "u-1",
        title: "Mixed Part 1-7 Exam",
        moduleType: "real_exam",
        allowedModes: ["standard_mc", "standard_mc_practice"],
        vocabularies: [],
        mcQuestions: [
          {
            id: "m1",
            part: 2,
            partName: "Question-Response",
            audioUrl: "https://cdn.example.com/p2.mp3",
            question: "Where is the conference room?",
            options: ["A. Second floor", "B. At 3 PM", "C. Yes, I did"],
            answer: 0,
            createdAt: "2026-11-26T00:00:00Z",
          },
          {
            id: "m2",
            part: 6,
            passage: "We are pleased to _____ our new branch.",
            passageTitle: "Announcement",
            question: "Choose the best word for blank 131.",
            options: ["A. announce", "B. announcement", "C. announcing", "D. announced"],
            answer: 0,
            createdAt: "2026-11-26T00:00:00Z",
          },
          {
            id: "m3",
            question: "Default question without explicit part",
            options: ["A. a", "B. b", "C. c", "D. d"],
            answer: 1,
            createdAt: "2026-11-26T00:00:00Z",
          },
        ],
        createdAt: "2026-11-26T00:00:00Z",
        updatedAt: "2026-11-26T00:00:00Z",
      };

      const testObj = moduleToToeicTest(mod);
      assert.strictEqual(testObj.questions.length, 3);
      assert.strictEqual(testObj.questions[0].id, 1);
      assert.strictEqual(testObj.questions[0].part, 2);
      assert.strictEqual(testObj.questions[0].partName, "Question-Response");
      assert.strictEqual(testObj.questions[0].audioUrl, "https://cdn.example.com/p2.mp3");
      assert.strictEqual(testObj.questions[1].id, 2);
      assert.strictEqual(testObj.questions[1].part, 6);
      assert.strictEqual(testObj.questions[1].partName, "Part 6");
      assert.strictEqual(testObj.questions[1].passageTitle, "Announcement");
      assert.strictEqual(testObj.questions[2].id, 3);
      assert.strictEqual(testObj.questions[2].part, 5);
    });

    test("add/update/batch question API helpers forward part & partName when provided", async () => {
      let postBody: Record<string, unknown> | null = null;
      let putBody: Record<string, unknown> | null = null;

      api.post = (async (_url: string, body: unknown) => {
        postBody = body as Record<string, unknown>;
        return { success: true };
      }) as typeof api.post;

      api.put = (async (_url: string, body: unknown) => {
        putBody = body as Record<string, unknown>;
        return { success: true };
      }) as typeof api.put;

      await addMcQuestionToModuleApi("m1", {
        question: "Q part 3",
        options: ["A", "B", "C", "D"],
        answer: 2,
        part: 3,
        partName: "Part 3",
      });
      assert.strictEqual((postBody as Record<string, unknown> | null)?.part, 3);
      assert.strictEqual((postBody as Record<string, unknown> | null)?.partName, "Part 3");

      await updateMcQuestionInModuleApi("m1", "q1", { part: 7, partName: "Part 7" });
      assert.strictEqual((putBody as Record<string, unknown> | null)?.part, 7);
      assert.strictEqual((putBody as Record<string, unknown> | null)?.partName, "Part 7");

      await addBatchQuestionsToModuleApi("m1", [
        {
          question: "Q part 6",
          options: ["A", "B", "C", "D"],
          answer: 1,
          part: 6,
        },
      ]);
      const batchQuestions = (postBody as { questions?: Array<{ part?: number; partName?: string }> } | null)?.questions;
      assert.strictEqual(batchQuestions?.[0]?.part, 6);
      assert.strictEqual(batchQuestions?.[0]?.partName, "Part 6");
    });

    test("parseRawExamText supports Part headers and defaultPart fallback", () => {
      const raw = [
        "Part 6",
        "1. Select the best transition.",
        "A. However",
        "B. Because",
        "C. Although",
        "D. Unless",
        "Đáp án: A",
        "Part 7",
        "2. Who is the email addressed to?",
        "A. Customers",
        "B. Managers",
        "C. Suppliers",
        "D. Interns",
        "Đáp án: B",
      ].join("\n");

      const { items, error } = parseRawExamText(raw, 5);
      assert.strictEqual(error, "");
      assert.strictEqual(items.length, 2);
      assert.strictEqual(items[0].part, 6);
      assert.strictEqual(items[1].part, 7);
    });
  });

  describe("2. Test Detail Helpers & TOEIC Config URL Builder", () => {
    test("buildToeicQuestionsFromUnifiedItem maps real_exam study_modules mcQuestions into Question[] for PartStructureMatrix", () => {
      const questions = buildToeicQuestionsFromUnifiedItem({
        source: "module",
        isRealExam: true,
        rawTestData: null,
        mcQuestions: [
          { id: "a", part: 1, question: "P1 Q", options: ["A", "B", "C", "D"], answer: 0, createdAt: "" },
          { id: "b", part: 5, question: "P5 Q1", options: ["A", "B", "C", "D"], answer: 1, createdAt: "" },
          { id: "c", part: 5, question: "P5 Q2", options: ["A", "B", "C", "D"], answer: 2, createdAt: "" },
        ],
      });

      assert.strictEqual(questions.length, 3);
      const counts = getPartQuestionCounts(questions);
      assert.strictEqual(counts[1], 1);
      assert.strictEqual(counts[5], 2);
      assert.strictEqual(counts[7], 0);
      assert.strictEqual(getDefaultActivePart(questions), 1);
    });

    test("getDefaultActivePart selects Part 5 when module only has Part 5 questions", () => {
      const questions = buildToeicQuestionsFromUnifiedItem({
        source: "module",
        isRealExam: true,
        rawTestData: null,
        mcQuestions: [
          { id: "a", part: 5, question: "P5 Q1", options: ["A", "B", "C", "D"], answer: 0, createdAt: "" },
        ],
      });

      assert.strictEqual(getDefaultActivePart(questions), 5);
    });

    test("buildToeicExamUrl generates clean URLs for Full Test and multi-part / single-part sessions", () => {
      const fullUrl = buildToeicExamUrl(
        "ets-2024-1",
        {
          mode: "simulation",
          selectedParts: [1, 2, 3, 4, 5, 6, 7],
          timeLimitMinutes: 120,
          questionLimit: null,
          shuffle: false,
        },
        { allAvailableParts: [1, 2, 3, 4, 5, 6, 7] }
      );
      assert.ok(fullUrl.includes("mode=simulation"));
      assert.ok(fullUrl.includes("timeLimit=120"));
      assert.ok(fullUrl.includes("shuffle=false"));
      assert.ok(!fullUrl.includes("parts="));

      const multiPartUrl = buildToeicExamUrl(
        "ets-2024-1",
        {
          mode: "standard_mc_practice",
          selectedParts: [5, 7],
          timeLimitMinutes: null,
          questionLimit: 20,
          shuffle: false,
        },
        { allAvailableParts: [1, 2, 3, 4, 5, 6, 7] }
      );
      assert.ok(multiPartUrl.includes("mode=standard_mc_practice"));
      assert.ok(multiPartUrl.includes("parts=5%2C7") || multiPartUrl.includes("parts=5,7"));
      assert.ok(multiPartUrl.includes("limit=20"));
      assert.ok(multiPartUrl.includes("timeLimit=unlimited"));

      assert.strictEqual(
        computeDefaultToeicMinutes({ timeLimit: 120, questions: new Array(200) as Question[] }, 200, true),
        120
      );
    });
  });

  describe("3. Exam Room Filtering, Ordering, Duration & Analytics", () => {
    const samplePool: Question[] = [
      { id: 10, part: 7, partName: "Part 7", question: "P7-10", options: ["A", "B"], answer: 0, explanation: "" },
      { id: 2, part: 1, partName: "Part 1", question: "P1-2", options: ["A", "B"], answer: 0, explanation: "" },
      { id: 1, part: 1, partName: "Part 1", question: "P1-1", options: ["A", "B"], answer: 0, explanation: "" },
      { id: 5, part: 5, partName: "Part 5", question: "P5-5", options: ["A", "B"], answer: 0, explanation: "" },
      { id: 3, part: 2, partName: "Part 2", question: "P2-3", options: ["A", "B"], answer: 0, explanation: "" },
    ];

    test("parseSelectedPartsParams parses single part and comma-separated parts", () => {
      assert.deepStrictEqual(parseSelectedPartsParams("5", null), [5]);
      assert.deepStrictEqual(parseSelectedPartsParams(null, "7, 2, 5, 99, 2"), [2, 5, 7]);
    });

    test("prepareExamQuestionPool sorts Part 1 -> Part 7 then ID asc by default for Full Test simulation", () => {
      const { questions, shouldShuffle } = prepareExamQuestionPool(samplePool, {
        isSimulationMode: true,
        isRealExam: true,
        shuffleParam: null,
      });

      assert.strictEqual(shouldShuffle, false);
      assert.deepStrictEqual(
        questions.map((q) => `${q.part}-${q.id}`),
        ["1-1", "1-2", "2-3", "5-5", "7-10"]
      );
    });

    test("prepareExamQuestionPool filters by parts before applying limit and handles empty part cleanly", () => {
      const { questions } = prepareExamQuestionPool(samplePool, {
        partsParam: "1,5",
        limitParam: 2,
        isSimulationMode: false,
        isRealExam: true,
      });

      assert.strictEqual(questions.length, 2);
      assert.deepStrictEqual(
        questions.map((q) => q.part),
        [1, 1]
      );

      const empty = prepareExamQuestionPool(samplePool, {
        partParam: "4",
        isRealExam: true,
      });
      assert.strictEqual(empty.questions.length, 0);
    });

    test("resolveExamDurationSeconds prioritizes timeLimit query, then test.timeLimit*60 for Full Test, then fallback", () => {
      assert.strictEqual(
        resolveExamDurationSeconds({ timeLimit: 120, questions: samplePool }, 5, {
          timeLimitParam: "45",
        }),
        2700
      );

      assert.strictEqual(
        resolveExamDurationSeconds({ timeLimit: 120, questions: samplePool }, 5, {
          timeLimitParam: null,
          selectedPartsCount: 0,
          limitParam: null,
        }),
        7200
      );

      assert.strictEqual(
        resolveExamDurationSeconds({ timeLimit: 120, questions: samplePool }, 2, {
          timeLimitParam: null,
          selectedPartsCount: 1,
          limitParam: null,
        }),
        600
      );
    });

    test("computeToeicPartResultBreakdown & estimateToeicSectionScores calculate per-part accuracy & Listening/Reading scores", () => {
      const solved = new Set<number>([1, 3, 5]); // P1(1/2), P2(1/1), P5(1/1), P7(0/1)
      const breakdown = computeToeicPartResultBreakdown(samplePool, solved, { 1: 0, 2: 1, 3: 0, 5: 0, 10: 1 });

      assert.strictEqual(breakdown.length, 4);
      const p1 = breakdown.find((b) => b.part === 1);
      const p2 = breakdown.find((b) => b.part === 2);
      const p7 = breakdown.find((b) => b.part === 7);
      assert.strictEqual(p1?.correct, 1);
      assert.strictEqual(p1?.total, 2);
      assert.strictEqual(p1?.accuracyPct, 50);
      assert.strictEqual(p2?.accuracyPct, 100);
      assert.strictEqual(p7?.accuracyPct, 0);

      const scores = estimateToeicSectionScores(samplePool, solved);
      assert.strictEqual(scores.listeningTotal, 3);
      assert.strictEqual(scores.listeningCorrect, 2);
      assert.strictEqual(scores.readingTotal, 2);
      assert.strictEqual(scores.readingCorrect, 1);
      assert.ok(scores.listeningScore !== null && scores.listeningScore > 300);
      assert.ok(scores.readingScore !== null && scores.readingScore >= 245);
    });
  });

  describe("4. Component Rendering (PartStructureMatrix, ExamQuestionCard, ExamQuestionPalette)", () => {
    test("PartStructureMatrix renders counts for real_exam Part 1-7 questions", () => {
      const qs: Question[] = [
        { id: 1, part: 1, partName: "Part 1", question: "Q1", options: ["A", "B"], answer: 0, explanation: "" },
        { id: 2, part: 5, partName: "Part 5", question: "Q2", options: ["A", "B"], answer: 0, explanation: "" },
        { id: 3, part: 7, partName: "Part 7", question: "Q3", options: ["A", "B"], answer: 0, explanation: "" },
      ];
      const html = renderToStaticMarkup(
        React.createElement(PartStructureMatrix, {
          questions: qs,
          activePart: 5,
          onSelectPart: () => {},
        })
      );
      assert.ok(html.includes("Part 1"));
      assert.ok(html.includes("Part 5"));
      assert.ok(html.includes("Part 7"));
      assert.ok(html.includes("Kỹ Năng Nghe (Listening)"));
      assert.ok(html.includes("Kỹ Năng Đọc (Reading)"));
    });

    test("ExamQuestionCard renders Part badge, audio player, image, and passage when present", () => {
      const q: TransformedQuestion = {
        id: 1,
        part: 7,
        partName: "Reading Comprehension",
        partLabel: "Part 7",
        displayPrompt: "What is the purpose of this notice?",
        question: "What is the purpose of this notice?",
        passageTitle: "Office Renovation Notice",
        passage: "The third floor lobby will be painted this weekend.",
        imageUrl: "https://cdn.example.com/floorplan.png",
        audioUrl: "https://cdn.example.com/sample.mp3",
        options: ["A. Maintenance", "B. Hiring", "C. Party", "D. Training"],
        answer: 0,
        explanation: "",
      };

      const html = renderToStaticMarkup(
        React.createElement(ExamQuestionCard, {
          currentQ: q,
          currentQuestionIndex: 0,
          originalTotalQuestions: 10,
          isVocabExercise: false,
          englishWord: "",
          promptText: q.displayPrompt,
          activeMode: "simulation",
          isAnswerConfirmed: false,
          isFlagged: false,
          onToggleFlag: () => {},
          onPlayAudio: () => {},
        })
      );

      assert.ok(html.includes("Part 7"));
      assert.ok(html.includes("Office Renovation Notice"));
      assert.ok(html.includes("The third floor lobby will be painted this weekend."));
      assert.ok(html.includes("https://cdn.example.com/floorplan.png"));
      assert.ok(html.includes("https://cdn.example.com/sample.mp3"));
    });

    test("ExamQuestionPalette renders Part tabs and Part headers when multiple Parts exist", () => {
      const qs: Question[] = [
        { id: 1, part: 1, partName: "Part 1", question: "Q1", options: ["A", "B"], answer: 0, explanation: "" },
        { id: 2, part: 5, partName: "Part 5", question: "Q2", options: ["A", "B"], answer: 0, explanation: "" },
      ];

      const html = renderToStaticMarkup(
        React.createElement(ExamQuestionPalette, {
          totalQuestions: 2,
          currentQuestionIndex: 0,
          userAnswers: { 1: 0 },
          flaggedQuestions: {},
          isSimulationMode: true,
          questions: qs,
          onJumpToQuestion: () => {},
        })
      );

      assert.ok(html.includes("P1"));
      assert.ok(html.includes("P5"));
      assert.ok(html.includes("Part 1"));
      assert.ok(html.includes("Part 5"));
    });
  });
});
