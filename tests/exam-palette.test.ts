import test, { describe } from "node:test";
import assert from "node:assert/strict";
import {
  groupQuestionsByPart,
  getPartStats,
  filterPaletteQuestions,
} from "../features/exam/utils/examPaletteHelpers";
import { Question, UserAnswers } from "../types";

const mockQuestions: Question[] = [
  { id: 1, part: 1, partName: "Part 1", question: "Q1", options: ["A", "B"], answer: 0, explanation: "" },
  { id: 2, part: 1, partName: "Part 1", question: "Q2", options: ["A", "B"], answer: 1, explanation: "" },
  { id: 3, part: 2, partName: "Part 2", question: "Q3", options: ["A", "B"], answer: 0, explanation: "" },
  { id: 4, part: 5, partName: "Part 5", question: "Q4", options: ["A", "B"], answer: 1, explanation: "" },
  { id: 5, part: 7, partName: "Part 7", question: "Q5", options: ["A", "B"], answer: 0, explanation: "" },
];

describe("examPaletteHelpers - FE-27 Question Palette Part Grouping", () => {
  describe("groupQuestionsByPart", () => {
    test("should group questions accurately by part 1 to 7", () => {
      const grouped = groupQuestionsByPart(mockQuestions);
      assert.equal(grouped[1]?.length, 2);
      assert.equal(grouped[2]?.length, 1);
      assert.equal(grouped[3]?.length, 0);
      assert.equal(grouped[5]?.length, 1);
      assert.equal(grouped[7]?.length, 1);
    });

    test("should return empty groups when questions list is empty", () => {
      const grouped = groupQuestionsByPart([]);
      for (let p = 1; p <= 7; p++) {
        assert.deepEqual(grouped[p], []);
      }
    });
  });

  describe("getPartStats", () => {
    test("should compute total and answered count per part accurately", () => {
      const userAnswers: UserAnswers = {
        1: 0, // Q1 answered
        3: 1, // Q3 answered
      };

      const stats = getPartStats(mockQuestions, userAnswers);

      assert.deepEqual(stats[1], { total: 2, answered: 1 });
      assert.deepEqual(stats[2], { total: 1, answered: 1 });
      assert.deepEqual(stats[3], { total: 0, answered: 0 });
      assert.deepEqual(stats[5], { total: 1, answered: 0 });
      assert.deepEqual(stats[7], { total: 1, answered: 0 });
    });
  });

  describe("filterPaletteQuestions", () => {
    test("should return all questions with original indexes when activePartTab is 0 (All)", () => {
      const filtered = filterPaletteQuestions(mockQuestions, 0);
      assert.equal(filtered.length, 5);
      assert.equal(filtered[0].originalIndex, 0);
      assert.equal(filtered[4].originalIndex, 4);
    });

    test("should filter questions by specific part while preserving originalIndex", () => {
      const part1Filtered = filterPaletteQuestions(mockQuestions, 1);
      assert.equal(part1Filtered.length, 2);
      assert.equal(part1Filtered[0].question.id, 1);
      assert.equal(part1Filtered[0].originalIndex, 0);
      assert.equal(part1Filtered[1].question.id, 2);
      assert.equal(part1Filtered[1].originalIndex, 1);

      const part5Filtered = filterPaletteQuestions(mockQuestions, 5);
      assert.equal(part5Filtered.length, 1);
      assert.equal(part5Filtered[0].question.id, 4);
      assert.equal(part5Filtered[0].originalIndex, 3);
    });

    test("should return empty array for part with no questions", () => {
      const part4Filtered = filterPaletteQuestions(mockQuestions, 4);
      assert.deepEqual(part4Filtered, []);
    });
  });
});
