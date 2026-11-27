import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TOEIC_TESTS,
  DEFAULT_VOCABULARY_TESTS,
  THEMATIC_PART5_TESTS,
  ALL_THEMATIC_AND_ETS_TESTS,
} from "../data";

describe("FE Seed Data - Clean State Verification", () => {
  test("DEFAULT_VOCABULARY_TESTS is clean and empty", () => {
    assert.ok(Array.isArray(DEFAULT_VOCABULARY_TESTS));
    assert.equal(DEFAULT_VOCABULARY_TESTS.length, 0);
  });

  test("THEMATIC_PART5_TESTS and ALL_THEMATIC_AND_ETS_TESTS are clean and empty", () => {
    assert.ok(Array.isArray(THEMATIC_PART5_TESTS));
    assert.equal(THEMATIC_PART5_TESTS.length, 0);
    assert.ok(Array.isArray(ALL_THEMATIC_AND_ETS_TESTS));
    assert.equal(ALL_THEMATIC_AND_ETS_TESTS.length, 0);
  });

  test("DEFAULT_TOEIC_TESTS is clean and empty", () => {
    assert.ok(Array.isArray(DEFAULT_TOEIC_TESTS));
    assert.equal(DEFAULT_TOEIC_TESTS.length, 0);
  });
});
