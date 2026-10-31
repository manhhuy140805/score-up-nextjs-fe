import { moduleToToeicTest } from "../services/module.service";
import { isUserPublicTest, isVocabularyTest, isAdminTest } from "../features/test-library/utils/filterTests";
import { UserStudyModule } from "../types";

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`✅ PASS: ${msg}`);
}

console.log("=== Testing Community Modules & Adapter ===");

const sampleVocabModule: UserStudyModule = {
  id: "mod_vocab_123",
  userId: "user_abc",
  authorName: "Minh Huy",
  folderId: "folder_xyz",
  title: "50 Từ Vựng Hợp Đồng",
  description: "Từ vựng hợp đồng thông dụng",
  moduleType: "vocabulary",
  isPublic: true,
  allowedModes: ["flashcard", "meaning_mc"],
  vocabularies: [
    {
      id: "v1",
      word: "contract",
      pos: "n",
      meaning: "hợp đồng",
      ipa: "/ˈkɒntrækt/",
      createdAt: new Date().toISOString()
    },
    {
      id: "v2",
      word: "negotiate",
      pos: "v",
      meaning: "đàm phán",
      ipa: "/nɪˈɡəʊʃieɪt/",
      createdAt: new Date().toISOString()
    }
  ],
  mcQuestions: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

const vocabTest = moduleToToeicTest(sampleVocabModule);

assert(vocabTest.id === "custom_module_test_mod_vocab_123", "vocabTest.id has custom_module_test_ prefix");
assert(vocabTest.moduleSetId === "mod_vocab_123", "vocabTest.moduleSetId equals module id");
assert(vocabTest.authorName === "Minh Huy", "authorName matches");
assert(vocabTest.moduleType === "vocabulary", "moduleType is vocabulary");
assert(vocabTest.categoryType === "vocabulary", "categoryType is vocabulary");
assert(vocabTest.questions.length === 2, "questions length is 2");
assert(vocabTest.questions[0].word === "contract", "question word is contract");
assert(vocabTest.questions[0].meaning === "hợp đồng", "question meaning is hợp đồng");
assert(vocabTest.isPublic === true, "vocabTest isPublic is true");
assert(isUserPublicTest(vocabTest) === true, "isUserPublicTest returns true for public module");
assert(isVocabularyTest(vocabTest) === true, "isVocabularyTest returns true for vocab module");
assert(isAdminTest(vocabTest) === false, "isAdminTest returns false for user module");

const sampleExamModule: UserStudyModule = {
  id: "mod_exam_456",
  userId: "user_def",
  authorName: "ScoreUp Teacher",
  folderId: "folder_p5",
  title: "Part 5 ETS Practice Test",
  description: "Đề thi thử Part 5",
  moduleType: "real_exam",
  isPublic: true,
  allowedModes: ["standard_mc"],
  vocabularies: [],
  mcQuestions: [
    {
      id: "q1",
      question: "The contract was _____ signed yesterday.",
      options: ["A. formal", "B. formally", "C. form", "D. formalize"],
      answer: 1,
      explanation: "Trạng từ bổ nghĩa cho động từ signed.",
      createdAt: new Date().toISOString()
    }
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

const examTest = moduleToToeicTest(sampleExamModule);

assert(examTest.id === "custom_module_test_mod_exam_456", "examTest.id prefix correct");
assert(examTest.moduleType === "real_exam", "exam moduleType is real_exam");
assert(examTest.categoryType === "part5-mc", "exam categoryType is part5-mc");
assert(examTest.questions.length === 1, "questions length is 1");
assert(examTest.questions[0].question.includes("The contract was"), "question text preserved");
assert(examTest.questions[0].answer === 1, "answer index is 1");
assert(isUserPublicTest(examTest) === true, "isUserPublicTest returns true for public exam module");
assert(isVocabularyTest(examTest) === false, "isVocabularyTest returns false for exam module");
assert(isAdminTest(examTest) === false, "isAdminTest returns false for user exam module");

// Test private module
const privateModule: UserStudyModule = {
  ...sampleVocabModule,
  id: "mod_private_789",
  isPublic: false
};
const privateTest = moduleToToeicTest(privateModule);
assert(privateTest.isPublic === false, "privateTest isPublic is false");
assert(isUserPublicTest(privateTest) === false, "isUserPublicTest returns false for private module");

console.log("All community module adapter tests passed! 🚀");
