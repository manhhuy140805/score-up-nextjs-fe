import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TOEIC_TESTS,
  DEFAULT_VOCABULARY_TESTS,
  THEMATIC_PART5_TESTS,
  ALL_THEMATIC_AND_ETS_TESTS,
  wordformBasicTest,
  suffixRulesTest,
  passiveVoiceTest,
  verbTensesTest,
  prepositionsTest,
  conjunctionsTest,
  relativeClausesTest,
  conditionalsTest,
  reducedClausesTest,
  part5TrapsTest,
  etsFullPracticeTest,
} from "../data";

describe("FE Seed Data Expansion - Comprehensive Verification", () => {
  describe("1. Vocabulary Datasets (Học phần Từ vựng)", () => {
    test("should have at least 10 vocabulary modules", () => {
      assert.ok(
        DEFAULT_VOCABULARY_TESTS.length >= 10,
        `Expected >= 10 modules, got ${DEFAULT_VOCABULARY_TESTS.length}`
      );
    });

    test("should cover all 10 required domain topics with correct IDs", () => {
      const requiredTopicIds = [
        "vocab-daily-conversation",
        "vocab-social-smalltalk",
        "vocab-workplace-meetings",
        "vocab-workplace-email-writing",
        "vocab-toeic-contracts-negotiations",
        "vocab-travel-hospitality",
        "vocab-job-recruitment-interview",
        "vocab-finance-banking",
        "vocab-marketing-sales",
        "vocab-office-it-tech",
      ];

      for (const id of requiredTopicIds) {
        const found = DEFAULT_VOCABULARY_TESTS.find((m) => m.id === id);
        assert.ok(found, `Required vocabulary module with id "${id}" was not found`);
        assert.equal(found.moduleType, "vocabulary");
        assert.equal(found.isPublic, true);
      }
    });

    test("every vocabulary module must contain between 10 and 25 well-formed questions", () => {
      for (const mod of DEFAULT_VOCABULARY_TESTS) {
        assert.ok(
          mod.questions.length >= 10 && mod.questions.length <= 25,
          `Module "${mod.id}" has ${mod.questions.length} questions, expected between 10 and 25`
        );

        for (const q of mod.questions) {
          // Word & IPA
          assert.ok(q.word && q.word.trim().length > 0, `Question ${q.id} in ${mod.id} missing word`);
          assert.ok(q.ipa && q.ipa.startsWith("/") && q.ipa.endsWith("/"), `Question ${q.id} in ${mod.id} has invalid IPA: ${q.ipa}`);
          assert.ok(q.pos && q.pos.trim().length > 0, `Question ${q.id} in ${mod.id} missing part of speech`);
          assert.ok(q.meaning && q.meaning.trim().length > 0, `Question ${q.id} in ${mod.id} missing Vietnamese meaning`);

          // Bilingual context example
          assert.ok(q.example && q.example.trim().length > 0, `Question ${q.id} in ${mod.id} missing English example`);
          assert.ok(q.exampleVi && q.exampleVi.trim().length > 0, `Question ${q.id} in ${mod.id} missing Vietnamese example`);

          // Options & distractors
          assert.equal(q.options.length, 4, `Question ${q.id} in ${mod.id} must have 4 options`);
          assert.ok(q.answer >= 0 && q.answer <= 3, `Question ${q.id} in ${mod.id} has invalid answer index`);
          assert.ok(q.distractors && q.distractors.length >= 3, `Question ${q.id} in ${mod.id} missing >=3 distractors`);
          assert.ok(q.explanation && q.explanation.trim().length > 0, `Question ${q.id} in ${mod.id} missing explanation`);
        }
      }
    });
  });

  describe("2. Part 5 Thematic Grammar Tests (Đề thi chuyên đề)", () => {
    test("THEMATIC_PART5_TESTS must contain at least 10 thematic test modules", () => {
      assert.ok(
        THEMATIC_PART5_TESTS.length >= 10,
        `Expected >= 10 thematic tests, got ${THEMATIC_PART5_TESTS.length}`
      );
    });

    test("must contain all 10 specific thematic areas", () => {
      const thematicTests = [
        { test: wordformBasicTest, expectedId: "toeic-grammar-wordform-basic", title: "Word Form cơ bản" },
        { test: suffixRulesTest, expectedId: "toeic-grammar-suffix-rules", title: "Đuôi danh từ/tính từ" },
        { test: passiveVoiceTest, expectedId: "toeic-grammar-passive-voice", title: "Câu bị động" },
        { test: verbTensesTest, expectedId: "toeic-grammar-verb-tenses", title: "Thì của động từ" },
        { test: prepositionsTest, expectedId: "toeic-grammar-prepositions", title: "Giới từ" },
        { test: conjunctionsTest, expectedId: "toeic-grammar-conjunctions", title: "Liên từ" },
        { test: relativeClausesTest, expectedId: "toeic-grammar-relative-clauses", title: "Mệnh đề quan hệ" },
        { test: conditionalsTest, expectedId: "toeic-grammar-conditionals", title: "Câu điều kiện" },
        { test: reducedClausesTest, expectedId: "toeic-grammar-reduced-clauses", title: "Rút gọn mệnh đề" },
        { test: part5TrapsTest, expectedId: "toeic-grammar-part5-traps", title: "Bẫy Part 5" },
      ];

      for (const item of thematicTests) {
        assert.ok(item.test, `Thematic test "${item.title}" must be defined`);
        assert.equal(item.test.id, item.expectedId);
        assert.ok(item.test.questions.length >= 10, `${item.title} must have at least 10 questions`);
        assert.equal(item.test.moduleType, "real_exam");
        assert.equal(item.test.isPublic, true);

        // Verify each question has valid 4 options and answer index
        for (const q of item.test.questions) {
          assert.equal(q.options.length, 4, `Question ${q.id} in ${item.test.id} must have 4 options`);
          assert.ok(q.answer >= 0 && q.answer <= 3, `Question ${q.id} in ${item.test.id} has invalid answer index`);
          assert.ok(q.explanation && q.explanation.length > 0, `Question ${q.id} in ${item.test.id} missing explanation`);
        }
      }
    });
  });

  describe("3. ETS Full Practice Test Simulation (Đề thi mẫu ETS)", () => {
    test("ETS Full Test must follow standard ETS format across parts", () => {
      assert.ok(etsFullPracticeTest, "etsFullPracticeTest must be defined");
      assert.equal(etsFullPracticeTest.id, "toeic-ets-actual-test-01");
      assert.equal(etsFullPracticeTest.categoryType, "full-test");
      assert.equal(etsFullPracticeTest.timeLimit, 120);
      assert.equal(etsFullPracticeTest.isPublic, true);

      // Verify Part representation
      const parts = new Set(etsFullPracticeTest.questions.map((q) => q.part));
      assert.ok(parts.has(1), "Must include Part 1 (Photographs)");
      assert.ok(parts.has(2), "Must include Part 2 (Question-Response)");
      assert.ok(parts.has(3), "Must include Part 3 (Conversations)");
      assert.ok(parts.has(4), "Must include Part 4 (Short Talks)");
      assert.ok(parts.has(5), "Must include Part 5 (Incomplete Sentences)");
      assert.ok(parts.has(6), "Must include Part 6 (Text Completion)");
      assert.ok(parts.has(7), "Must include Part 7 (Reading Comprehension)");

      // Verify Listening parts have audio/transcripts
      const part1 = etsFullPracticeTest.questions.find((q) => q.part === 1);
      assert.ok(part1?.imageUrl, "Part 1 question must have imageUrl");
      assert.ok(part1?.transcript, "Part 1 question must have transcript");

      const part3 = etsFullPracticeTest.questions.find((q) => q.part === 3);
      assert.ok(part3?.transcript, "Part 3 question must have dialogue transcript");

      // Verify Reading parts have passage
      const part7 = etsFullPracticeTest.questions.find((q) => q.part === 7);
      assert.ok(part7?.passage, "Part 7 question must have reading passage");
      assert.ok(part7?.passageTitle, "Part 7 question must have passage title");
    });
  });

  describe("4. Integration & Backward Compatibility in DEFAULT_TOEIC_TESTS", () => {
    test("DEFAULT_TOEIC_TESTS[0] must remain suffixRulesTest for unit test compatibility", () => {
      assert.equal(
        DEFAULT_TOEIC_TESTS[0].id,
        "toeic-grammar-suffix-rules",
        "DEFAULT_TOEIC_TESTS[0] must be toeic-grammar-suffix-rules"
      );
    });

    test("DEFAULT_TOEIC_TESTS must contain all thematic tests, ETS test, and vocabulary tests", () => {
      const allIds = new Set(DEFAULT_TOEIC_TESTS.map((t) => t.id));

      // Thematic tests
      for (const t of THEMATIC_PART5_TESTS) {
        assert.ok(allIds.has(t.id), `DEFAULT_TOEIC_TESTS missing thematic test ${t.id}`);
      }

      // ETS test
      assert.ok(allIds.has("toeic-ets-actual-test-01"), "DEFAULT_TOEIC_TESTS missing ETS test");

      // Vocabulary tests
      for (const v of DEFAULT_VOCABULARY_TESTS) {
        assert.ok(allIds.has(v.id), `DEFAULT_TOEIC_TESTS missing vocabulary test ${v.id}`);
      }

      assert.ok(
        DEFAULT_TOEIC_TESTS.length >= 20,
        `Expected >= 20 tests total in DEFAULT_TOEIC_TESTS, got ${DEFAULT_TOEIC_TESTS.length}`
      );
    });

    test("ALL_THEMATIC_AND_ETS_TESTS is exported properly", () => {
      assert.ok(ALL_THEMATIC_AND_ETS_TESTS.length >= 11);
    });
  });
});
