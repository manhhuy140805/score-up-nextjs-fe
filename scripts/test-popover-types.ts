import { LookupTarget } from "../features/reading/types";
import { DictionaryEntry } from "../lib/dictionary/types";

// Verify LookupTarget interface extension
const sampleEntry: DictionaryEntry = {
  word: "conduct",
  ipa: "/kənˈdʌkt/",
  senses: [
    {
      pos: "Động từ",
      posCode: "v",
      meanings: ["tiến hành", "chỉ đạo", "dẫn đường"],
      examples: ["The committee will conduct a thorough investigation."],
    },
    {
      pos: "Danh từ",
      posCode: "n",
      meanings: ["hành vi", "cách cư xử"],
      examples: ["Code of conduct."],
    },
  ],
  contextMeaning: "tiến hành",
  source: "local_dict",
};

const sampleTarget: LookupTarget = {
  word: "conduct",
  cleanWord: "conduct",
  sentenceIndex: 0,
  sentenceText: "We will conduct an inspection.",
  isModuleVocab: false,
  dictionaryEntry: sampleEntry,
  selectedSenseMeaning: "tiến hành",
};

console.log("Types validation passed successfully!");
console.log("Target word:", sampleTarget.word);
console.log("Dictionary senses count:", sampleTarget.dictionaryEntry?.senses.length);
console.log("Selected sense meaning:", sampleTarget.selectedSenseMeaning);
