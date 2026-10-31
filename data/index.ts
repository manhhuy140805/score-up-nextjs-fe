import { ToeicTest } from "@/types";
import { suffixRulesTest } from "./suffix-rules";
import { wordformFullTest } from "./wordform-full";
import { specialPosTest } from "./special-pos";
import { passiveVoiceTest } from "./passive-voice";
import { DEFAULT_VOCABULARY_TESTS } from "./vocabulary-sets";

export const DEFAULT_TOEIC_TESTS: ToeicTest[] = [
  suffixRulesTest,
  wordformFullTest,
  specialPosTest,
  passiveVoiceTest,
  ...DEFAULT_VOCABULARY_TESTS,
];

export {
  suffixRulesTest,
  wordformFullTest,
  specialPosTest,
  passiveVoiceTest,
  DEFAULT_VOCABULARY_TESTS,
};
