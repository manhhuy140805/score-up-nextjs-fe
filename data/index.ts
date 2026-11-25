import { ToeicTest } from "@/types";
import { suffixRulesTest } from "./suffix-rules";
import { wordformFullTest } from "./wordform-full";
import { specialPosTest } from "./special-pos";
import { passiveVoiceTest } from "./passive-voice";
import { DEFAULT_VOCABULARY_TESTS } from "./vocabulary-sets";
import {
  wordformBasicTest,
  verbTensesTest,
  prepositionsTest,
  conjunctionsTest,
  relativeClausesTest,
  conditionalsTest,
  reducedClausesTest,
  part5TrapsTest,
  etsFullPracticeTest,
  THEMATIC_PART5_TESTS,
  ALL_THEMATIC_AND_ETS_TESTS,
} from "./toeic-tests";

export const DEFAULT_TOEIC_TESTS: ToeicTest[] = [
  suffixRulesTest,
  wordformFullTest,
  specialPosTest,
  passiveVoiceTest,
  wordformBasicTest,
  verbTensesTest,
  prepositionsTest,
  conjunctionsTest,
  relativeClausesTest,
  conditionalsTest,
  reducedClausesTest,
  part5TrapsTest,
  etsFullPracticeTest,
  ...DEFAULT_VOCABULARY_TESTS,
];

export {
  suffixRulesTest,
  wordformFullTest,
  specialPosTest,
  passiveVoiceTest,
  wordformBasicTest,
  verbTensesTest,
  prepositionsTest,
  conjunctionsTest,
  relativeClausesTest,
  conditionalsTest,
  reducedClausesTest,
  part5TrapsTest,
  etsFullPracticeTest,
  THEMATIC_PART5_TESTS,
  ALL_THEMATIC_AND_ETS_TESTS,
  DEFAULT_VOCABULARY_TESTS,
};
