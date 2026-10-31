import { lookupCoreDictionary, CORE_DICTIONARY_MAP } from "../lib/dictionary/coreDictionary";

interface VerificationTest {
  name: string;
  run: () => void;
}

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: unknown, message: string) {
  totalTests++;
  if (!condition) {
    failedTests++;
    console.error(`❌ FAIL: ${message}`);
    throw new Error(message);
  }
  passedTests++;
  console.log(`✅ PASS: ${message}`);
}

const tests: VerificationTest[] = [
  // =========================================================================
  // 1. In-Memory Map Loaded & Populated
  // =========================================================================
  {
    name: "Dictionary Map Population",
    run: () => {
      assert(CORE_DICTIONARY_MAP.size >= 400, `Map has ${CORE_DICTIONARY_MAP.size} entries (>= 400 required)`);
      assert(CORE_DICTIONARY_MAP.has("address"), "Map contains 'address'");
      assert(CORE_DICTIONARY_MAP.has("contract"), "Map contains 'contract'");
      assert(CORE_DICTIONARY_MAP.has("applicant"), "Map contains 'applicant'");
    },
  },

  // =========================================================================
  // 2. Multi-Sense Disambiguation Tests
  // =========================================================================
  {
    name: "Multi-Sense: address (noun + verb)",
    run: () => {
      const entry = lookupCoreDictionary("address");
      assert(entry !== null, "Entry found for 'address'");
      assert(entry?.word === "address", "Normalized word is 'address'");
      assert(entry?.source === "local_dict", "Source is 'local_dict'");
      assert(entry?.senses.length === 2, "'address' has exactly 2 senses (noun and verb)");

      const nounSense = entry?.senses.find((s) => s.posCode === "n");
      const verbSense = entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense, "Has noun sense");
      assert(nounSense!.meanings.some((m) => m.includes("địa chỉ") || m.includes("diễn văn")), "Noun sense contains 'địa chỉ' / 'diễn văn'");
      assert(!!verbSense, "Has verb sense");
      assert(verbSense!.meanings.some((m) => m.includes("giải quyết") || m.includes("xử lý")), "Verb sense contains 'giải quyết' / 'xử lý'");
    },
  },
  {
    name: "Multi-Sense: interest (noun + verb)",
    run: () => {
      const entry = lookupCoreDictionary("interest");
      assert(entry !== null, "Entry found for 'interest'");
      const nounSense = entry?.senses.find((s) => s.posCode === "n");
      const verbSense = entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense && !!verbSense, "'interest' has both noun and verb senses");
      assert(nounSense!.meanings.some((m) => m.includes("lãi suất")), "Noun sense includes 'lãi suất'");
    },
  },
  {
    name: "Multi-Sense: contract (noun + verb)",
    run: () => {
      const entry = lookupCoreDictionary("contract");
      assert(entry !== null, "Entry found for 'contract'");
      const nounSense = entry?.senses.find((s) => s.posCode === "n");
      const verbSense = entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense && !!verbSense, "'contract' has both noun and verb senses");
      assert(nounSense!.meanings.some((m) => m.includes("hợp đồng")), "Noun sense includes 'hợp đồng'");
      assert(verbSense!.meanings.some((m) => m.includes("thu nhỏ") || m.includes("ký kết")), "Verb sense includes 'ký kết' or 'thu nhỏ'");
    },
  },
  {
    name: "Multi-Sense: record (noun + verb)",
    run: () => {
      const entry = lookupCoreDictionary("record");
      assert(entry !== null, "Entry found for 'record'");
      const nounSense = entry?.senses.find((s) => s.posCode === "n");
      const verbSense = entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense && !!verbSense, "'record' has both noun and verb senses");
      assert(nounSense!.meanings.some((m) => m.includes("kỷ lục") || m.includes("hồ sơ")), "Noun sense includes 'kỷ lục' / 'hồ sơ'");
      assert(verbSense!.meanings.some((m) => m.includes("ghi âm") || m.includes("ghi chép")), "Verb sense includes 'ghi âm' / 'ghi chép'");
    },
  },
  {
    name: "Multi-Sense: produce (noun + verb)",
    run: () => {
      const entry = lookupCoreDictionary("produce");
      assert(entry !== null, "Entry found for 'produce'");
      const nounSense = entry?.senses.find((s) => s.posCode === "n");
      const verbSense = entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense && !!verbSense, "'produce' has both noun and verb senses");
      assert(nounSense!.meanings.some((m) => m.includes("nông sản")), "Noun sense includes 'nông sản'");
      assert(verbSense!.meanings.some((m) => m.includes("sản xuất")), "Verb sense includes 'sản xuất'");
    },
  },
  {
    name: "Multi-Sense: schedule (noun + verb)",
    run: () => {
      const entry = lookupCoreDictionary("schedule");
      assert(entry !== null, "Entry found for 'schedule'");
      const nounSense = entry?.senses.find((s) => s.posCode === "n");
      const verbSense = entry?.senses.find((s) => s.posCode === "v");
      assert(!!nounSense && !!verbSense, "'schedule' has both noun and verb senses");
      assert(nounSense!.meanings.some((m) => m.includes("lịch trình")), "Noun sense includes 'lịch trình'");
      assert(verbSense!.meanings.some((m) => m.includes("lên lịch")), "Verb sense includes 'lên lịch'");
    },
  },
  {
    name: "Multi-Sense: present (noun + verb + adj)",
    run: () => {
      const entry = lookupCoreDictionary("present");
      assert(entry !== null, "Entry found for 'present'");
      assert(entry!.senses.length >= 3, "'present' has 3 senses (noun, verb, adj)");
      assert(entry!.senses.some((s) => s.posCode === "n"), "Has noun sense");
      assert(entry!.senses.some((s) => s.posCode === "v"), "Has verb sense");
      assert(entry!.senses.some((s) => s.posCode === "adj"), "Has adj sense");
    },
  },
  {
    name: "Multi-Sense: monitor & process",
    run: () => {
      const monitor = lookupCoreDictionary("monitor");
      assert(monitor !== null, "Found 'monitor'");
      assert(monitor!.senses.some((s) => s.posCode === "n") && monitor!.senses.some((s) => s.posCode === "v"), "'monitor' has noun and verb senses");

      const processEntry = lookupCoreDictionary("process");
      assert(processEntry !== null, "Found 'process'");
      assert(processEntry!.senses.some((s) => s.posCode === "n") && processEntry!.senses.some((s) => s.posCode === "v"), "'process' has noun and verb senses");
    },
  },

  // =========================================================================
  // 3. Inflected Word Fallback via Lemmatizer (Core Review Focus)
  // =========================================================================
  {
    name: "Inflection: 'addressed' -> 'address'",
    run: () => {
      const entry = lookupCoreDictionary("addressed");
      assert(entry !== null, "'addressed' resolves via lemmatizer");
      assert(entry?.word === "address", "Base word is 'address'");
      assert(entry?.source === "local_dict", "Source is 'local_dict'");
      assert(entry?.senses.some((s) => s.posCode === "v"), "Contains verb sense");
      assert(entry?.senses.some((s) => s.posCode === "n"), "Contains noun sense");
    },
  },
  {
    name: "Inflection: 'monitoring' -> 'monitor'",
    run: () => {
      const entry = lookupCoreDictionary("monitoring");
      assert(entry !== null, "'monitoring' resolves via lemmatizer");
      assert(entry?.word === "monitor", "Base word is 'monitor'");
      assert(entry?.source === "local_dict", "Source is 'local_dict'");
      assert(entry?.senses.some((s) => s.posCode === "v"), "Contains verb sense");
      assert(entry?.senses.some((s) => s.posCode === "n"), "Contains noun sense");
    },
  },
  {
    name: "Inflection: 'contracted' -> 'contract'",
    run: () => {
      const entry = lookupCoreDictionary("contracted");
      assert(entry !== null, "'contracted' resolves via lemmatizer");
      assert(entry?.word === "contract", "Base word is 'contract'");
      assert(entry?.source === "local_dict", "Source is 'local_dict'");
      assert(entry?.senses.some((s) => s.posCode === "n"), "Contains noun sense");
      assert(entry?.senses.some((s) => s.posCode === "v"), "Contains verb sense");
    },
  },
  {
    name: "Inflection: 'applicants' -> 'applicant'",
    run: () => {
      const entry = lookupCoreDictionary("applicants");
      assert(entry !== null, "'applicants' resolves via lemmatizer");
      assert(entry?.word === "applicant", "Base word is 'applicant'");
      assert(entry?.source === "local_dict", "Source is 'local_dict'");
      assert(entry?.senses[0].meanings.some((m) => m.includes("ứng viên")), "Meanings contain 'ứng viên'");
    },
  },
  {
    name: "Inflection: 'scheduled' -> 'schedule'",
    run: () => {
      const entry = lookupCoreDictionary("scheduled");
      assert(entry !== null, "'scheduled' resolves via lemmatizer");
      assert(entry?.word === "schedule", "Base word is 'schedule'");
      assert(entry?.source === "local_dict", "Source is 'local_dict'");
      assert(entry?.senses.some((s) => s.posCode === "n"), "Contains noun sense");
      assert(entry?.senses.some((s) => s.posCode === "v"), "Contains verb sense");
    },
  },

  // =========================================================================
  // 4. Normalization: Outer Punctuation, Whitespace & Case Insensitivity
  // =========================================================================
  {
    name: "Input Normalization",
    run: () => {
      const dirty1 = lookupCoreDictionary('  "ADDrESSED"!? ');
      assert(dirty1 !== null && dirty1.word === "address", 'Normalized \'  "ADDrESSED"!? \' -> address');

      const dirty2 = lookupCoreDictionary("SCHEDULED...");
      assert(dirty2 !== null && dirty2.word === "schedule", "Normalized 'SCHEDULED...' -> schedule");

      const dirty3 = lookupCoreDictionary(" applicants! ");
      assert(dirty3 !== null && dirty3.word === "applicant", "Normalized ' applicants! ' -> applicant");
    },
  },

  // =========================================================================
  // 5. Immutability & Clean Clones
  // =========================================================================
  {
    name: "Cloning & Immutability",
    run: () => {
      const entry1 = lookupCoreDictionary("address");
      assert(entry1 !== null, "Entry 1 found");
      // Attempt mutation on cloned entry
      entry1!.word = "tampered";
      entry1!.senses[0].meanings.push("tampered meaning");

      const entry2 = lookupCoreDictionary("address");
      assert(entry2 !== null, "Entry 2 found");
      assert(entry2!.word === "address", "In-memory word was not mutated");
      assert(!entry2!.senses[0].meanings.includes("tampered meaning"), "In-memory meanings were not mutated");
    },
  },

  // =========================================================================
  // 6. Unknown Words & Edge Cases
  // =========================================================================
  {
    name: "Unknown Words & Falsy Inputs",
    run: () => {
      assert(lookupCoreDictionary("") === null, "Empty string returns null");
      assert(lookupCoreDictionary("   ") === null, "Whitespace returns null");
      assert(lookupCoreDictionary("xyznonexistentword99") === null, "Nonexistent word returns null");
    },
  },

  // =========================================================================
  // 7. Core Single-Sense Vocabulary Coverage
  // =========================================================================
  {
    name: "High-Frequency Business Vocabulary Coverage",
    run: () => {
      const coreWords = [
        "revenue", "warranty", "itinerary", "complimentary", "confidential",
        "feasible", "lucrative", "reimburse", "renovate", "commute", "terminate",
        "agenda", "minutes", "candidate", "resume", "qualification", "colleague",
        "supervisor", "executive", "payroll", "compensation", "clause", "provision",
        "compliance", "mandatory", "liability", "deficit", "surplus", "mortgage",
        "dividend", "portfolio", "campaign", "commercial", "brochure", "catalog",
        "patron", "courier", "accommodation", "amenities", "convene", "adjourn",
        "unanimous", "consensus", "software", "hardware", "database", "troubleshoot",
        "manufacturer", "assemble", "premises", "tenant", "landlord", "defective",
        "capacity", "output", "crucial", "vital", "essential", "urgent", "promptly",
        "approximately", "substantially", "significantly", "drastically", "gradually",
        "consistently", "routinely", "subsequently", "previously", "currently",
        "furthermore", "nevertheless", "despite", "regarding"
      ];

      for (const w of coreWords) {
        const found = lookupCoreDictionary(w);
        assert(found !== null && found.word === w, `Core vocabulary word '${w}' found with IPA '${found?.ipa}'`);
      }
    },
  },
];

console.log("\n==================================================");
console.log("   RUNNING CORE DICTIONARY VERIFICATION SUITE    ");
console.log("==================================================\n");

let suiteFailed = false;

for (const test of tests) {
  console.log(`\n--- Test: ${test.name} ---`);
  try {
    test.run();
  } catch (err) {
    suiteFailed = true;
    console.error(`Test failed with error:`, err);
  }
}

console.log("\n==================================================");
console.log(`Total assertions: ${totalTests}`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);
console.log("==================================================\n");

if (suiteFailed || failedTests > 0) {
  console.error("❌ Verification Suite FAILED!");
  process.exit(1);
} else {
  console.log("🎉 All Core Dictionary Verification Tests PASSED!");
  process.exit(0);
}
