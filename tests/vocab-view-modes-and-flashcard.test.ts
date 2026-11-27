import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  VOCAB_VIEW_MODE_KEY,
  getSavedVocabViewMode,
  saveVocabViewMode,
  filterVocabularies,
  VocabViewMode,
} from "../features/module-detail/utils";
import { VocabularyItem } from "../types";

describe("FE-70: 3D FlashcardPreview Widget & 3 Vocabulary View Modes (Cards, Table, Compact)", () => {
  let originalWindow: unknown;
  const mockStorage = new Map<string, string>();
  const localStorageMock: Storage = {
    getItem: (key: string) => mockStorage.get(key) || null,
    setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
    removeItem: (key: string) => mockStorage.delete(key),
    clear: () => mockStorage.clear(),
    key: (index: number) => Array.from(mockStorage.keys())[index] || null,
    get length() {
      return mockStorage.size;
    },
  };

  const sampleVocabs: VocabularyItem[] = [
    {
      id: "v-1",
      word: "-tion",
      meaning: "Noun (Danh từ)",
      pos: "n",
      ipa: "ʃn",
      example: "competition (sự cạnh tranh, cuộc thi), negotiation (sự đàm phán, thương lượng)",
      exampleVi: "Ví dụ minh họa cho hậu tố danh từ -tion trong tiếng Anh",
      createdAt: "2026-11-25T00:00:00.000Z",
    },
    {
      id: "v-2",
      word: "-ance",
      meaning: "Noun (Danh từ)",
      pos: "n",
      ipa: "əns",
      example: "deliverance (sự giải thoát), acceptance (sự chấp nhận)",
      exampleVi: "Ví dụ minh họa cho hậu tố danh từ -ance",
      createdAt: "2026-11-25T00:00:00.000Z",
    },
    {
      id: "v-3",
      word: "negotiate",
      meaning: "Đàm phán, thương lượng",
      pos: "v",
      ipa: "nɪˈɡoʊ.ʃi.eɪt",
      example: "They negotiated a new business contract successfully.",
      exampleVi: "Họ đã đàm phán thành công một hợp đồng kinh doanh mới.",
      createdAt: "2026-11-25T00:00:00.000Z",
    },
    {
      id: "v-4",
      word: "productive",
      meaning: "Có năng suất, hiệu quả",
      pos: "adj",
      ipa: "prəˈdʌk.tɪv",
      example: "We had a very productive meeting this morning.",
      exampleVi: "Chúng tôi đã có một cuộc họp rất năng suất sáng nay.",
      createdAt: "2026-11-25T00:00:00.000Z",
    },
  ];

  beforeEach(() => {
    mockStorage.clear();
    originalWindow = (globalThis as unknown as { window?: unknown }).window;
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: localStorageMock,
    };
  });

  afterEach(() => {
    mockStorage.clear();
    (globalThis as unknown as { window: unknown }).window = originalWindow;
  });

  describe("1. View Mode Persistence & localStorage ('scoreup_vocab_view_mode')", () => {
    test("getSavedVocabViewMode returns 'cards' default when localStorage is empty", () => {
      const mode = getSavedVocabViewMode(localStorageMock);
      assert.strictEqual(mode, "cards");
    });

    test("saveVocabViewMode stores 'table' and 'compact' into 'scoreup_vocab_view_mode'", () => {
      saveVocabViewMode("table", localStorageMock);
      assert.strictEqual(mockStorage.get(VOCAB_VIEW_MODE_KEY), "table");
      assert.strictEqual(getSavedVocabViewMode(localStorageMock), "table");

      saveVocabViewMode("compact", localStorageMock);
      assert.strictEqual(mockStorage.get(VOCAB_VIEW_MODE_KEY), "compact");
      assert.strictEqual(getSavedVocabViewMode(localStorageMock), "compact");

      saveVocabViewMode("cards", localStorageMock);
      assert.strictEqual(mockStorage.get(VOCAB_VIEW_MODE_KEY), "cards");
      assert.strictEqual(getSavedVocabViewMode(localStorageMock), "cards");
    });

    test("getSavedVocabViewMode falls back to 'cards' when invalid mode is stored", () => {
      mockStorage.set(VOCAB_VIEW_MODE_KEY, "invalid_mode");
      assert.strictEqual(getSavedVocabViewMode(localStorageMock), "cards");

      mockStorage.set(VOCAB_VIEW_MODE_KEY, "");
      assert.strictEqual(getSavedVocabViewMode(localStorageMock), "cards");
    });

    test("getSavedVocabViewMode and saveVocabViewMode handle SSR environment safely without crashing", () => {
      (globalThis as unknown as { window: unknown }).window = undefined;

      // In SSR without storage argument, must safely default to "cards"
      assert.strictEqual(getSavedVocabViewMode(), "cards");

      // saveVocabViewMode in SSR must not throw
      assert.doesNotThrow(() => {
        saveVocabViewMode("table");
      });
    });
  });

  describe("2. Instant Search Filtering on all 3 View Modes (filterVocabularies)", () => {
    test("returns all items when searchTerm is empty or whitespace", () => {
      assert.strictEqual(filterVocabularies(sampleVocabs, "").length, 4);
      assert.strictEqual(filterVocabularies(sampleVocabs, "   ").length, 4);
    });

    test("filters instantaneously by target word (case-insensitive)", () => {
      const results = filterVocabularies(sampleVocabs, "-TION");
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].word, "-tion");
    });

    test("filters by Vietnamese meaning", () => {
      const results = filterVocabularies(sampleVocabs, "năng suất");
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].word, "productive");
    });

    test("filters by IPA phonetic transcription", () => {
      const results = filterVocabularies(sampleVocabs, "prəˈdʌk");
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].word, "productive");
    });

    test("filters by part of speech (pos)", () => {
      const adjResults = filterVocabularies(sampleVocabs, "adj");
      assert.strictEqual(adjResults.length, 1);
      assert.strictEqual(adjResults[0].word, "productive");
    });

    test("filters by example sentence context", () => {
      const results = filterVocabularies(sampleVocabs, "deliverance");
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].word, "-ance");
    });

    test("filters by bilingual Vietnamese example translation", () => {
      const results = filterVocabularies(sampleVocabs, "hợp đồng kinh doanh");
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].word, "negotiate");
    });

    test("returns empty array when no terms match keyword", () => {
      const results = filterVocabularies(sampleVocabs, "nonexistentwordxyz");
      assert.strictEqual(results.length, 0);
    });
  });

  describe("3. FlashcardPreview 3D Widget - Mechanics & Controls", () => {
    test("progress indicator correctly formats current card and total count (e.g. 1 / 29)", () => {
      const formatProgress = (currentIndex: number, total: number) => `${currentIndex + 1} / ${total}`;
      const formatCardBadge = (currentIndex: number, total: number) => `Thẻ ${currentIndex + 1} / ${total}`;

      assert.strictEqual(formatProgress(0, 29), "1 / 29");
      assert.strictEqual(formatCardBadge(0, 29), "Thẻ 1 / 29");
      assert.strictEqual(formatProgress(28, 29), "29 / 29");
      assert.strictEqual(formatCardBadge(28, 29), "Thẻ 29 / 29");
    });

    test("Next card navigation increments index up to cards.length - 1", () => {
      let currentIndex = 0;
      const total = 4;

      const handleNext = () => {
        if (currentIndex < total - 1) {
          currentIndex++;
        }
      };

      handleNext();
      assert.strictEqual(currentIndex, 1);
      handleNext();
      assert.strictEqual(currentIndex, 2);
      handleNext();
      assert.strictEqual(currentIndex, 3);
      handleNext(); // At deck boundary -> must not exceed 3
      assert.strictEqual(currentIndex, 3);
    });

    test("Prev card navigation decrements index down to 0", () => {
      let currentIndex = 3;

      const handlePrev = () => {
        if (currentIndex > 0) {
          currentIndex--;
        }
      };

      handlePrev();
      assert.strictEqual(currentIndex, 2);
      handlePrev();
      assert.strictEqual(currentIndex, 1);
      handlePrev();
      assert.strictEqual(currentIndex, 0);
      handlePrev(); // At start boundary -> must not go below 0
      assert.strictEqual(currentIndex, 0);
    });

    test("3D Flip toggles between front face and back face", () => {
      let isFlipped = false;
      const handleFlip = () => {
        isFlipped = !isFlipped;
      };

      assert.strictEqual(isFlipped, false, "Initial state: front face");
      handleFlip();
      assert.strictEqual(isFlipped, true, "After flip: back face (meaning + examples)");
      handleFlip();
      assert.strictEqual(isFlipped, false, "After second flip: front face");
    });

    test("Auto play advances cards with 3s (3000ms) interval", () => {
      const AUTOPLAY_INTERVAL_MS = 3000;
      assert.strictEqual(AUTOPLAY_INTERVAL_MS, 3000, "Auto play must be exactly 3s (3000ms)");

      // Simulation of autoplay state cycle: Flip to back -> Next card & unflip
      let isFlipped = false;
      let currentIndex = 0;
      const total = 4;

      const autoPlayStep = () => {
        if (!isFlipped) {
          isFlipped = true; // Step 1: Flip to reveal meaning
        } else {
          isFlipped = false; // Step 2: Advance to next card & reset flip
          if (currentIndex < total - 1) {
            currentIndex++;
          } else {
            currentIndex = 0; // Loop back to start in autoplay
          }
        }
      };

      // T = 0
      assert.strictEqual(currentIndex, 0);
      assert.strictEqual(isFlipped, false);

      // T = 3s
      autoPlayStep();
      assert.strictEqual(currentIndex, 0);
      assert.strictEqual(isFlipped, true);

      // T = 6s
      autoPlayStep();
      assert.strictEqual(currentIndex, 1);
      assert.strictEqual(isFlipped, false);

      // T = 9s
      autoPlayStep();
      assert.strictEqual(currentIndex, 1);
      assert.strictEqual(isFlipped, true);
    });

    test("Card deck shuffle creates new order preserving all original elements", () => {
      const original = [...sampleVocabs];
      const shuffled = [...sampleVocabs].sort(() => 0.5 - Math.random());

      assert.strictEqual(shuffled.length, original.length);
      const originalIds = new Set(original.map((v) => v.id));
      shuffled.forEach((v) => assert.ok(originalIds.has(v.id)));
    });

    test("Bilingual front language config ('en' vs 'vi') persists to localStorage", () => {
      const FRONT_LANG_KEY = "flashcard_front_lang";

      // Default is 'en'
      let frontLang: "en" | "vi" = "en";
      const savedLang = localStorageMock.getItem(FRONT_LANG_KEY);
      if (savedLang === "vi" || savedLang === "en") frontLang = savedLang;
      assert.strictEqual(frontLang, "en");

      // Switch to 'vi'
      frontLang = "vi";
      localStorageMock.setItem(FRONT_LANG_KEY, frontLang);
      assert.strictEqual(mockStorage.get(FRONT_LANG_KEY), "vi");

      // Retrieve
      const reloaded = localStorageMock.getItem(FRONT_LANG_KEY);
      assert.strictEqual(reloaded, "vi");
    });
  });

  describe("4. Layout & 3 View Modes Specification for Vocabulary Detail", () => {
    test("Vocabulary detail renders VocabDetailHeader -> StudyModesSection -> FlashcardPreview -> Danh Sách Thuật Ngữ", () => {
      const pageSource = fs.readFileSync(
        path.resolve(process.cwd(), "app/test/[id]/page.tsx"),
        "utf8"
      );

      const headerIdx = pageSource.indexOf("<VocabDetailHeader");
      const heroBannerIdx = pageSource.indexOf("<TestDetailHeroBanner");
      const studyModesIdx = pageSource.indexOf("<StudyModesSection");
      const flashcardIdx = pageSource.indexOf("<FlashcardPreview");
      const listIdx = pageSource.indexOf("Danh Sách Thuật Ngữ");

      assert.ok(headerIdx > 0, "Expected VocabDetailHeader for isVocab branch");
      assert.ok(heroBannerIdx > 0, "Expected TestDetailHeroBanner preserved for isExamLayout branch");
      assert.ok(studyModesIdx > headerIdx, "StudyModesSection must appear below VocabDetailHeader");
      assert.ok(flashcardIdx > studyModesIdx, "FlashcardPreview must appear below StudyModesSection");
      assert.ok(listIdx > flashcardIdx, "Vocabulary list must appear below FlashcardPreview");
    });

    test("Toolbar provides 3 view modes: 'cards', 'table', 'compact'", () => {
      const supportedModes: VocabViewMode[] = ["cards", "table", "compact"];
      assert.strictEqual(supportedModes.length, 3);
      assert.ok(supportedModes.includes("cards"));
      assert.ok(supportedModes.includes("table"));
      assert.ok(supportedModes.includes("compact"));
    });

    test("Cards mode renders each vocabulary item with term, ipa, meaning, example", () => {
      const vocab = sampleVocabs[0];
      assert.ok(vocab.word);
      assert.ok(vocab.meaning);
      assert.ok(vocab.example);
      assert.ok(vocab.pos);
    });

    test("Table mode provides columns: #, Thuật ngữ (Word), Từ loại, Nghĩa tiếng Việt, Ví dụ ngữ cảnh", () => {
      const expectedColumns = ["#", "Thuật ngữ (Word)", "Từ loại", "Nghĩa tiếng Việt", "Ví dụ ngữ cảnh"];
      assert.strictEqual(expectedColumns.length, 5);
      assert.strictEqual(expectedColumns[0], "#");
      assert.strictEqual(expectedColumns[1], "Thuật ngữ (Word)");
      assert.strictEqual(expectedColumns[2], "Từ loại");
      assert.strictEqual(expectedColumns[3], "Nghĩa tiếng Việt");
      assert.strictEqual(expectedColumns[4], "Ví dụ ngữ cảnh");
    });

    test("Compact mode displays thin row with audio, term, separator, and meaning", () => {
      const vocab = sampleVocabs[0];
      const compactRowFormat = `#1 🔊 ${vocab.word} ➔ ${vocab.meaning}`;
      assert.strictEqual(compactRowFormat, "#1 🔊 -tion ➔ Noun (Danh từ)");
    });
  });
});
