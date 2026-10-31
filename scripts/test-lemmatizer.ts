import { lemmatizeWord } from "../lib/dictionary/lemmatizer";

interface TestCase {
  input: string;
  expected: string;
  category: string;
}

const testCases: TestCase[] = [
  // 1. Core Review: High-Frequency Irregular Verbs
  { input: "got", expected: "get", category: "Irregular Verbs" },
  { input: "gotten", expected: "get", category: "Irregular Verbs" },
  { input: "sat", expected: "sit", category: "Irregular Verbs" },
  { input: "held", expected: "hold", category: "Irregular Verbs" },
  { input: "met", expected: "meet", category: "Irregular Verbs" },
  { input: "chosen", expected: "choose", category: "Irregular Verbs" },
  { input: "chose", expected: "choose", category: "Irregular Verbs" },
  { input: "sent", expected: "send", category: "Irregular Verbs" },
  { input: "paid", expected: "pay", category: "Irregular Verbs" },
  { input: "sold", expected: "sell", category: "Irregular Verbs" },
  { input: "bought", expected: "buy", category: "Irregular Verbs" },
  { input: "brought", expected: "bring", category: "Irregular Verbs" },
  { input: "built", expected: "build", category: "Irregular Verbs" },
  { input: "caught", expected: "catch", category: "Irregular Verbs" },
  { input: "dealt", expected: "deal", category: "Irregular Verbs" },
  { input: "found", expected: "find", category: "Irregular Verbs" },
  { input: "gave", expected: "give", category: "Irregular Verbs" },
  { input: "kept", expected: "keep", category: "Irregular Verbs" },
  { input: "lost", expected: "lose", category: "Irregular Verbs" },
  { input: "spent", expected: "spend", category: "Irregular Verbs" },
  { input: "won", expected: "win", category: "Irregular Verbs" },
  { input: "felt", expected: "feel", category: "Irregular Verbs" },

  // 2. Core Review: -ve verbs (-ving and -ved)
  { input: "having", expected: "have", category: "-ve Verbs" },
  { input: "saving", expected: "save", category: "-ve Verbs" },
  { input: "saved", expected: "save", category: "-ve Verbs" },
  { input: "leaving", expected: "leave", category: "-ve Verbs" },
  { input: "behaving", expected: "behave", category: "-ve Verbs" },
  { input: "behaved", expected: "behave", category: "-ve Verbs" },
  { input: "giving", expected: "give", category: "-ve Verbs" },
  { input: "living", expected: "live", category: "-ve Verbs" },
  { input: "moving", expected: "move", category: "-ve Verbs" },
  { input: "serving", expected: "serve", category: "-ve Verbs" },
  { input: "resolving", expected: "resolve", category: "-ve Verbs" },
  { input: "improved", expected: "improve", category: "-ve Verbs" },
  { input: "approved", expected: "approve", category: "-ve Verbs" },
  { input: "achieved", expected: "achieve", category: "-ve Verbs" },
  { input: "believed", expected: "believe", category: "-ve Verbs" },

  // 3. Core Review: Soft -ce verbs (-ced, -cing)
  { input: "convinced", expected: "convince", category: "Soft -ce Verbs" },
  { input: "convincing", expected: "convince", category: "Soft -ce Verbs" },
  { input: "forced", expected: "force", category: "Soft -ce Verbs" },
  { input: "forcing", expected: "force", category: "Soft -ce Verbs" },
  { input: "enhanced", expected: "enhance", category: "Soft -ce Verbs" },
  { input: "enhancing", expected: "enhance", category: "Soft -ce Verbs" },
  { input: "advanced", expected: "advance", category: "Soft -ce Verbs" },
  { input: "advancing", expected: "advance", category: "Soft -ce Verbs" },
  { input: "experienced", expected: "experience", category: "Soft -ce Verbs" },
  { input: "experiencing", expected: "experience", category: "Soft -ce Verbs" },
  { input: "influenced", expected: "influence", category: "Soft -ce Verbs" },
  { input: "influencing", expected: "influence", category: "Soft -ce Verbs" },
  { input: "noticed", expected: "notice", category: "Soft -ce Verbs" },
  { input: "noticing", expected: "notice", category: "Soft -ce Verbs" },
  { input: "practiced", expected: "practice", category: "Soft -ce Verbs" },
  { input: "practicing", expected: "practice", category: "Soft -ce Verbs" },
  { input: "producing", expected: "produce", category: "Soft -ce Verbs" },
  { input: "produced", expected: "produce", category: "Soft -ce Verbs" },

  // 4. Core Review: Soft -ge verbs (-ged, -ging)
  { input: "challenged", expected: "challenge", category: "Soft -ge Verbs" },
  { input: "challenging", expected: "challenge", category: "Soft -ge Verbs" },
  { input: "merged", expected: "merge", category: "Soft -ge Verbs" },
  { input: "merging", expected: "merge", category: "Soft -ge Verbs" },
  { input: "emerged", expected: "emerge", category: "Soft -ge Verbs" },
  { input: "emerging", expected: "emerge", category: "Soft -ge Verbs" },
  { input: "judged", expected: "judge", category: "Soft -ge Verbs" },
  { input: "judging", expected: "judge", category: "Soft -ge Verbs" },
  { input: "managed", expected: "manage", category: "Soft -ge Verbs" },
  { input: "managing", expected: "manage", category: "Soft -ge Verbs" },
  { input: "encouraged", expected: "encourage", category: "Soft -ge Verbs" },
  { input: "encouraging", expected: "encourage", category: "Soft -ge Verbs" },
  { input: "arranged", expected: "arrange", category: "Soft -ge Verbs" },
  { input: "arranging", expected: "arrange", category: "Soft -ge Verbs" },
  { input: "changed", expected: "change", category: "Soft -ge Verbs" },
  { input: "changing", expected: "change", category: "Soft -ge Verbs" },

  // 5. Core Review: Consonant + -le verbs (-led, -ling)
  { input: "enabled", expected: "enable", category: "Consonant + -le Verbs" },
  { input: "enabling", expected: "enable", category: "Consonant + -le Verbs" },
  { input: "handled", expected: "handle", category: "Consonant + -le Verbs" },
  { input: "handling", expected: "handle", category: "Consonant + -le Verbs" },
  { input: "settled", expected: "settle", category: "Consonant + -le Verbs" },
  { input: "settling", expected: "settle", category: "Consonant + -le Verbs" },
  { input: "assembled", expected: "assemble", category: "Consonant + -le Verbs" },
  { input: "assembling", expected: "assemble", category: "Consonant + -le Verbs" },
  { input: "scheduled", expected: "schedule", category: "Consonant + -le Verbs" },
  { input: "scheduling", expected: "schedule", category: "Consonant + -le Verbs" },

  // 6. Core Review: -ne verbs (-ned, -ning)
  { input: "defined", expected: "define", category: "-ne Verbs" },
  { input: "defining", expected: "define", category: "-ne Verbs" },
  { input: "determined", expected: "determine", category: "-ne Verbs" },
  { input: "determining", expected: "determine", category: "-ne Verbs" },
  { input: "combined", expected: "combine", category: "-ne Verbs" },
  { input: "combining", expected: "combine", category: "-ne Verbs" },
  { input: "examined", expected: "examine", category: "-ne Verbs" },
  { input: "examining", expected: "examine", category: "-ne Verbs" },
  { input: "postponed", expected: "postpone", category: "-ne Verbs" },
  { input: "postponing", expected: "postpone", category: "-ne Verbs" },
  { input: "opened", expected: "open", category: "-ne Verbs" },
  { input: "opening", expected: "open", category: "-ne Verbs" },
  { input: "trained", expected: "train", category: "-ne Verbs" },
  { input: "training", expected: "train", category: "-ne Verbs" },
  // Regular consonant + on verbs (should NOT get silent -e)
  { input: "reasoned", expected: "reason", category: "-on Verbs" },
  { input: "reasoning", expected: "reason", category: "-on Verbs" },
  { input: "abandoned", expected: "abandon", category: "-on Verbs" },
  { input: "abandoning", expected: "abandon", category: "-on Verbs" },
  { input: "summoned", expected: "summon", category: "-on Verbs" },
  { input: "summoning", expected: "summon", category: "-on Verbs" },
  { input: "questioned", expected: "question", category: "-on Verbs" },
  { input: "questioning", expected: "question", category: "-on Verbs" },

  // 7. Core Review: -ore verbs (-ored, -oring) vs regular multisyllabic -or verbs
  { input: "explored", expected: "explore", category: "-ore Verbs" },
  { input: "exploring", expected: "explore", category: "-ore Verbs" },
  { input: "ignored", expected: "ignore", category: "-ore Verbs" },
  { input: "ignoring", expected: "ignore", category: "-ore Verbs" },
  { input: "restored", expected: "restore", category: "-ore Verbs" },
  { input: "restoring", expected: "restore", category: "-ore Verbs" },
  // Regular multisyllabic -or verbs (should NOT get silent -e)
  { input: "monitored", expected: "monitor", category: "-or Verbs" },
  { input: "monitoring", expected: "monitor", category: "-or Verbs" },
  { input: "sponsored", expected: "sponsor", category: "-or Verbs" },
  { input: "sponsoring", expected: "sponsor", category: "-or Verbs" },
  { input: "tailored", expected: "tailor", category: "-or Verbs" },
  { input: "tailoring", expected: "tailor", category: "-or Verbs" },
  { input: "honored", expected: "honor", category: "-or Verbs" },
  { input: "honoring", expected: "honor", category: "-or Verbs" },
  { input: "favored", expected: "favor", category: "-or Verbs" },
  { input: "favoring", expected: "favor", category: "-or Verbs" },

  // 8. Core Review: Possessives stripping
  { input: "company's", expected: "company", category: "Possessives" },
  { input: "company’s", expected: "company", category: "Possessives" },
  { input: "director's", expected: "director", category: "Possessives" },
  { input: "employees'", expected: "employee", category: "Possessives" },
  { input: "employees’", expected: "employee", category: "Possessives" },

  // 9. Original baseline TOEIC cases
  { input: "addressed", expected: "address", category: "Baseline Cases" },
  { input: "negotiating", expected: "negotiate", category: "Baseline Cases" },
  { input: "concerns", expected: "concern", category: "Baseline Cases" },
  { input: "applied", expected: "apply", category: "Baseline Cases" },
  { input: "categories", expected: "category", category: "Baseline Cases" },
  { input: "criteria", expected: "criterion", category: "Baseline Cases" },
  { input: "children", expected: "child", category: "Baseline Cases" },
  { input: "people", expected: "person", category: "Baseline Cases" },
  { input: "analyses", expected: "analysis", category: "Baseline Cases" },
  { input: "running", expected: "run", category: "Baseline Cases" },
  { input: "planning", expected: "plan", category: "Baseline Cases" },
  { input: "stopped", expected: "stop", category: "Baseline Cases" },
  { input: "boxes", expected: "box", category: "Baseline Cases" },
  { input: "watches", expected: "watch", category: "Baseline Cases" },
  { input: "processes", expected: "process", category: "Baseline Cases" },
  { input: "addresses", expected: "address", category: "Baseline Cases" },
  { input: "address", expected: "address", category: "Baseline Cases" },
  { input: "status", expected: "status", category: "Baseline Cases" },
  { input: "focus", expected: "focus", category: "Baseline Cases" },
  { input: "basis", expected: "basis", category: "Baseline Cases" },
  { input: "logistics", expected: "logistics", category: "Baseline Cases" },
  { input: "economics", expected: "economics", category: "Baseline Cases" },
  { input: "waiting", expected: "wait", category: "Baseline Cases" },
  { input: "waited", expected: "wait", category: "Baseline Cases" },
  { input: "eating", expected: "eat", category: "Baseline Cases" },
];

let passed = 0;
let failed = 0;

console.log("=== Comprehensive Lemmatizer Test Suite ===\n");

for (const { input, expected, category } of testCases) {
  const result = lemmatizeWord(input);
  if (result === expected) {
    passed++;
    console.log(`[PASS] [${category}] "${input}" -> "${result}"`);
  } else {
    failed++;
    console.error(`[FAIL] [${category}] "${input}" -> Expected: "${expected}", Actual: "${result}"`);
  }
}

console.log(`\n========================================`);
console.log(`Results: ${passed} passed, ${failed} failed (${testCases.length} total)`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log("All lemmatizer tests passed with 100% success!");
}
