import type { VocabularyItem } from "@/types";
import {
  ParsedToken,
  ParsedSentence,
  ParsedParagraph,
  LookupTarget,
  SubWordItem
} from "../types";
import { lemmatizeWord } from "@/lib/dictionary/lemmatizer";

/**
 * Escapes special regex characters in a string
 */
export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Cleans a word or phrase by lowercasing and trimming non-alphanumeric boundaries
 */
export function cleanWord(raw: string): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .trim()
    .replace(/^[^a-z0-9]+/i, "")
    .replace(/[^a-z0-9]+$/i, "");
}

/**
 * Common POS mapping for Vietnamese UI display
 */
export function formatPosLabel(pos?: string, isPhrase: boolean = false): string {
  if (isPhrase) return "Cụm từ liên kết";
  if (!pos) return isPhrase ? "Cụm từ liên kết" : "Từ vựng";

  const clean = pos.toLowerCase().trim();
  switch (clean) {
    case "v":
    case "verb":
      return "Động từ";
    case "n":
    case "noun":
      return "Danh từ";
    case "adj":
    case "adjective":
      return "Tính từ";
    case "adv":
    case "adverb":
      return "Trạng từ";
    case "prep":
    case "preposition":
      return "Giới từ";
    case "conj":
    case "conjunction":
      return "Liên từ";
    case "phrase":
    case "phrasal verb":
    case "idiom":
    case "cụm từ":
    case "cụm từ liên kết":
      return "Cụm từ liên kết";
    default:
      return pos;
  }
}

/**
 * Known grammatical dictionary for constituent words in common English phrases/idioms
 */
const KNOWN_ARTICLES = new Set(["a", "an", "the"]);
const KNOWN_DETERMINERS = new Set(["this", "that", "these", "those", "some", "any", "each", "every", "all"]);
const KNOWN_PRONOUNS = new Set([
  "i", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us", "them",
  "my", "your", "his", "its", "our", "their", "myself", "yourself", "himself", "herself"
]);

const KNOWN_PREPOSITIONS = new Set([
  "across", "at", "by", "for", "from", "in", "into", "of", "off", "on", "onto",
  "out", "over", "through", "to", "under", "up", "with", "without", "about",
  "against", "between", "among", "towards", "upon", "along", "behind", "beyond",
  "within", "down", "around", "back", "away"
]);

const KNOWN_VERBS = new Set([
  "take", "make", "get", "have", "do", "set", "keep", "give", "come", "go",
  "put", "look", "bring", "run", "call", "hold", "turn", "find", "show", "leave",
  "generalize", "collaborate", "apply", "adapt", "comply", "rely", "adhere",
  "account", "focus", "contribute", "lead", "result", "belong", "succeed",
  "consist", "depend", "deal", "carry", "point", "stand", "break", "pay", "meet"
]);

const KNOWN_NOUNS = new Set([
  "advantage", "terms", "view", "order", "addition", "regard", "light", "favor",
  "charge", "spite", "respect", "consideration", "account", "touch", "place",
  "time", "part", "role", "access", "compliance", "way", "hand", "mind", "fact"
]);

const KNOWN_ADJECTIVES = new Set([
  "aware", "able", "capable", "due", "responsible", "prior", "subsequent",
  "contrary", "consistent", "similar", "different", "equal", "familiar"
]);

/**
 * Common English irregular verbs and their inflected forms
 * [3rd singular, past, past participle, gerund]
 */
const IRREGULAR_VERBS: Record<string, string[]> = {
  be: ["is", "am", "are", "was", "were", "been", "being"],
  sit: ["sits", "sat", "sitting"],
  hold: ["holds", "held", "holding"],
  make: ["makes", "made", "making"],
  take: ["takes", "took", "taken", "taking"],
  write: ["writes", "wrote", "written", "writing"],
  read: ["reads", "reading"],
  speak: ["speaks", "spoke", "spoken", "speaking"],
  go: ["goes", "went", "gone", "going"],
  come: ["comes", "came", "coming"],
  see: ["sees", "saw", "seen", "seeing"],
  do: ["does", "did", "done", "doing"],
  have: ["has", "had", "having"],
  get: ["gets", "got", "gotten", "getting"],
  give: ["gives", "gave", "given", "giving"],
  find: ["finds", "found", "finding"],
  tell: ["tells", "told", "telling"],
  leave: ["leaves", "left", "leaving"],
  feel: ["feels", "felt", "feeling"],
  hear: ["hears", "heard", "hearing"],
  meet: ["meets", "met", "meeting"],
  pay: ["pays", "paid", "paying"],
  stand: ["stands", "stood", "standing"],
  send: ["sends", "sent", "sending"],
  build: ["builds", "built", "building"],
  draw: ["draws", "drew", "drawn", "drawing"],
  break: ["breaks", "broke", "broken", "breaking"],
  bring: ["brings", "brought", "bringing"],
  buy: ["buys", "bought", "buying"],
  choose: ["chooses", "chose", "chosen", "choosing"],
  drive: ["drives", "drove", "driven", "driving"],
  fall: ["falls", "fell", "fallen", "falling"],
  fly: ["flies", "flew", "flown", "flying"],
  grow: ["grows", "grew", "grown", "growing"],
  keep: ["keeps", "kept", "keeping"],
  know: ["knows", "knew", "known", "knowing"],
  lead: ["leads", "led", "leading"],
  lose: ["loses", "lost", "losing"],
  mean: ["means", "meant", "meaning"],
  put: ["puts", "putting"],
  run: ["runs", "ran", "running"],
  say: ["says", "said", "saying"],
  sell: ["sells", "sold", "selling"],
  set: ["sets", "setting"],
  show: ["shows", "showed", "shown", "showing"],
  shut: ["shuts", "shutting"],
  sing: ["sings", "sang", "sung", "singing"],
  sleep: ["sleeps", "slept", "sleeping"],
  spend: ["spends", "spent", "spending"],
  swim: ["swims", "swam", "swum", "swimming"],
  teach: ["teaches", "taught", "teaching"],
  think: ["thinks", "thought", "thinking"],
  throw: ["throws", "threw", "thrown", "throwing"],
  understand: ["understands", "understood", "understanding"],
  wear: ["wears", "wore", "worn", "wearing"],
  win: ["wins", "won", "winning"],
  begin: ["begins", "began", "begun", "beginning"],
  become: ["becomes", "became", "becoming"],
  catch: ["catches", "caught", "catching"],
  cut: ["cuts", "cutting"],
  deal: ["deals", "dealt", "dealing"],
  eat: ["eats", "ate", "eaten", "eating"],
  feed: ["feeds", "fed", "feeding"],
  fight: ["fights", "fought", "fighting"],
  forget: ["forgets", "forgot", "forgotten", "forgetting"],
  forgive: ["forgives", "forgave", "forgiven", "forgiving"],
  freeze: ["freezes", "froze", "frozen", "freezing"],
  hang: ["hangs", "hung", "hanging"],
  hide: ["hides", "hid", "hidden", "hiding"],
  hit: ["hits", "hitting"],
  hurt: ["hurts", "hurting"],
  lay: ["lays", "laid", "laying"],
  lie: ["lies", "lay", "lain", "lying"],
  light: ["lights", "lit", "lighted", "lighting"],
  ride: ["rides", "rode", "ridden", "riding"],
  ring: ["rings", "rang", "rung", "ringing"],
  rise: ["rises", "rose", "risen", "rising"],
  shake: ["shakes", "shook", "shaken", "shaking"],
  shine: ["shines", "shone", "shining"],
  shoot: ["shoots", "shot", "shooting"],
  sink: ["sinks", "sank", "sunk", "sinking"],
  slide: ["slides", "slid", "sliding"],
  spread: ["spreads", "spreading"],
  steal: ["steals", "stole", "stolen", "stealing"],
  stick: ["sticks", "stuck", "sticking"],
  strike: ["strikes", "struck", "striking"],
  swear: ["swears", "swore", "sworn", "swearing"],
  sweep: ["sweeps", "swept", "sweeping"],
  tear: ["tears", "tore", "torn", "tearing"],
  wake: ["wakes", "woke", "woken", "waking"],
  withdraw: ["withdraws", "withdrew", "withdrawn", "withdrawing"]
};

/**
 * Generates all grammatical inflections (3rd singular -s/-es, past -ed, gerund -ing, plural)
 * for a single English root word.
 */
export function getWordInflections(rawWord: string): string[] {
  const w = cleanWord(rawWord);
  if (!w || w.length < 2) return [rawWord];

  const forms = new Set<string>([w]);

  // 1. Irregular forms
  if (IRREGULAR_VERBS[w]) {
    for (const f of IRREGULAR_VERBS[w]) forms.add(f);
  }

  // 2. Regular 3rd person singular / plural (-s, -es, -ies)
  if (/(?:[cs]h|[sxz])$/.test(w)) {
    forms.add(w + "es");
  } else if (/[bcdfghjklmnpqrstvwxyz]y$/.test(w)) {
    forms.add(w.slice(0, -1) + "ies");
  } else if (!w.endsWith("s")) {
    forms.add(w + "s");
  }

  // 3. Past tense / past participle (-ed, -d, -ied)
  if (w.endsWith("e")) {
    forms.add(w + "d");
  } else if (/[bcdfghjklmnpqrstvwxyz]y$/.test(w)) {
    forms.add(w.slice(0, -1) + "ied");
  } else if (
    /[bcdfghjklmnpqrstvwxyz][aeiou][bcdfghjklmnpqrstvz]$/.test(w) &&
    !/^(?:fix|mix|box|row|sew)$/.test(w)
  ) {
    forms.add(w + w[w.length - 1] + "ed");
    forms.add(w + "ed");
  } else {
    forms.add(w + "ed");
  }

  // 4. Present participle / Gerund (-ing)
  if (w.endsWith("ie")) {
    forms.add(w.slice(0, -2) + "ying");
  } else if (w.endsWith("e") && !/(?:ee|oe|ye)$/.test(w)) {
    forms.add(w.slice(0, -1) + "ing");
  } else if (
    /[bcdfghjklmnpqrstvwxyz][aeiou][bcdfghjklmnpqrstvz]$/.test(w) &&
    !/^(?:fix|mix|box|row|sew)$/.test(w)
  ) {
    forms.add(w + w[w.length - 1] + "ing");
    forms.add(w + "ing");
  } else {
    forms.add(w + "ing");
  }

  return Array.from(forms);
}

/**
 * Builds a regex pattern that matches the target word or phrase,
 * including grammatical inflections (sits at a desk, makes a phone call, holds a document).
 */
export function buildVocabPattern(rawPhrase: string): string {
  const sanitized = rawPhrase.replace(/[()]/g, "").trim();
  const words = sanitized.split(/\s+/).filter(Boolean);

  if (words.length === 0) return "";
  if (words.length === 1) {
    const inflections = getWordInflections(words[0]);
    return `(?<=^|[^a-zA-Z0-9])(?:${inflections.map(escapeRegex).join("|")})(?=$|[^a-zA-Z0-9])`;
  }

  let pattern = "";
  for (let i = 0; i < words.length; i++) {
    const w = cleanWord(words[i]);
    const isArticle = w === "a" || w === "an" || w === "the";

    if (isArticle) {
      if (i === 0) {
        pattern += `(?:(?:a|an|the|her|his|their|our|my|one|[a-zA-Z0-9]+['’]s)\\s+)?`;
      } else {
        pattern += `(?:\\s+(?:a|an|the|her|his|their|our|my|one|[a-zA-Z0-9]+['’]s))?`;
      }
    } else {
      if (pattern.length > 0 && !pattern.endsWith("\\s+)?")) {
        pattern += `\\s+`;
      }
      if (KNOWN_PREPOSITIONS.has(w)) {
        pattern += escapeRegex(w);
      } else {
        const inflections = getWordInflections(w);
        pattern += `(?:${inflections.map(escapeRegex).join("|")})`;
      }
    }
  }

  return `(?<=^|[^a-zA-Z0-9])` + pattern + `(?=$|[^a-zA-Z0-9])`;
}

/**
 * Decomposes a multi-word phrase into individual subwords with their grammatical POS
 */
export function extractSubWords(phrase: string, parentPos?: string): SubWordItem[] {
  const words = phrase.trim().split(/\s+/);
  if (words.length <= 1) {
    return [
      {
        word: phrase.trim(),
        pos: formatPosLabel(parentPos, false)
      }
    ];
  }

  return words.map((w, index) => {
    const lower = cleanWord(w);
    const lemma = lemmatizeWord(lower);
    let inferredPos = "Từ thành phần";

    if (KNOWN_ARTICLES.has(lower)) {
      inferredPos = "Mạo từ";
    } else if (KNOWN_DETERMINERS.has(lower)) {
      inferredPos = "Chỉ định từ";
    } else if (KNOWN_PRONOUNS.has(lower)) {
      inferredPos = "Đại từ";
    } else if (KNOWN_PREPOSITIONS.has(lower)) {
      inferredPos = "Giới từ";
    } else if (
      KNOWN_VERBS.has(lower) ||
      KNOWN_VERBS.has(lemma) ||
      lower.endsWith("ize") ||
      lower.endsWith("ise") ||
      lower.endsWith("ate")
    ) {
      inferredPos = "Động từ";
    } else if (
      KNOWN_NOUNS.has(lower) ||
      KNOWN_NOUNS.has(lemma) ||
      lower.endsWith("tion") ||
      lower.endsWith("ment") ||
      lower.endsWith("ness")
    ) {
      inferredPos = "Danh từ";
    } else if (
      KNOWN_ADJECTIVES.has(lower) ||
      KNOWN_ADJECTIVES.has(lemma) ||
      lower.endsWith("able") ||
      lower.endsWith("ive") ||
      lower.endsWith("ful")
    ) {
      inferredPos = "Tính từ";
    } else if (lower.endsWith("ly")) {
      inferredPos = "Trạng từ";
    } else if (index === 0 && (parentPos === "v" || parentPos === "verb")) {
      inferredPos = "Động từ";
    }

    const cleanedDisplay = w.replace(/^[^\w\s]+|[^\w\s]+$/g, "");
    return {
      word: cleanedDisplay || w,
      pos: inferredPos
    };
  });
}

/**
 * Pre-protects common abbreviations so they don't cause false sentence breaks
 */
const ABBREVIATIONS = [
  "Mr.", "Mrs.", "Ms.", "Dr.", "Prof.", "Sr.", "Jr.",
  "e.g.", "i.e.", "vs.", "Inc.", "Ltd.", "Corp.", "Co.", "No.", "St."
];
const DOT_PLACEHOLDER = "___SENTENCE_DOT___";

function protectAbbreviations(text: string): string {
  let result = text;
  for (const abbr of ABBREVIATIONS) {
    const escaped = escapeRegex(abbr);
    const replacement = abbr.replace(/\./g, DOT_PLACEHOLDER);
    result = result.replace(new RegExp(`\\b${escaped}`, "gi"), replacement);
  }
  return result;
}

function restoreAbbreviations(text: string): string {
  return text.replace(new RegExp(DOT_PLACEHOLDER, "g"), ".");
}

/**
 * Splits paragraph text into individual sentences while preserving exact positions and punctuation
 */
function splitParagraphIntoSentences(
  paragraphRaw: string,
  paragraphStartOffset: number,
  startSentenceIndex: number
): ParsedSentence[] {
  const protectedText = protectAbbreviations(paragraphRaw);

  // Split on sentence-ending punctuation followed by whitespace or end of line
  const sentenceEndRegex = /([.!?]["”']?)(?=\s+|$)/g;

  const rawSentences: { text: string; start: number; end: number }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = sentenceEndRegex.exec(protectedText)) !== null) {
    const endOfSentence = match.index + match[0].length;
    const sentencePiece = protectedText.substring(lastIndex, endOfSentence).trim();
    if (sentencePiece.length > 0) {
      const restored = restoreAbbreviations(sentencePiece);
      const startInPara = paragraphRaw.indexOf(restored, Math.max(0, lastIndex - 5));
      const actualStart = startInPara >= 0 ? startInPara : lastIndex;
      rawSentences.push({
        text: restored,
        start: paragraphStartOffset + actualStart,
        end: paragraphStartOffset + actualStart + restored.length
      });
    }

    let nextIndex = endOfSentence;
    while (nextIndex < protectedText.length && /\s/.test(protectedText[nextIndex])) {
      nextIndex++;
    }
    sentenceEndRegex.lastIndex = nextIndex;
    lastIndex = nextIndex;
  }

  // Handle any remaining text at the end of the paragraph without sentence punctuation
  if (lastIndex < protectedText.length) {
    const remaining = protectedText.substring(lastIndex).trim();
    if (remaining.length > 0) {
      const restored = restoreAbbreviations(remaining);
      const startInPara = paragraphRaw.indexOf(restored, Math.max(0, lastIndex - 5));
      const actualStart = startInPara >= 0 ? startInPara : lastIndex;
      rawSentences.push({
        text: restored,
        start: paragraphStartOffset + actualStart,
        end: paragraphStartOffset + actualStart + restored.length
      });
    }
  }

  // If no sentences were found, treat entire paragraph as one sentence
  if (rawSentences.length === 0 && paragraphRaw.trim().length > 0) {
    const trimmed = paragraphRaw.trim();
    const actualStart = paragraphRaw.indexOf(trimmed);
    rawSentences.push({
      text: trimmed,
      start: paragraphStartOffset + (actualStart >= 0 ? actualStart : 0),
      end: paragraphStartOffset + (actualStart >= 0 ? actualStart : 0) + trimmed.length
    });
  }

  return rawSentences.map((s, idx) => ({
    index: startSentenceIndex + idx,
    text: s.text,
    tokens: [],
    startOffset: s.start,
    endOffset: s.end
  }));
}

/**
 * Tokenizes a single sentence into non-target tokens and target vocabulary tokens.
 * Target vocabularies are matched greedily by length descending.
 */
function tokenizeSentence(
  sentence: ParsedSentence,
  sortedVocabs: VocabularyItem[]
): ParsedToken[] {
  const sentenceText = sentence.text;
  const sentenceIndex = sentence.index;

  // 1. Find all non-overlapping matches for target vocabs (greedy longest first)
  interface RangeMatch {
    start: number;
    end: number;
    matchedText: string;
    vocab: VocabularyItem;
  }

  const matchedRanges: RangeMatch[] = [];

  for (const vocab of sortedVocabs) {
    const rawWord = vocab.word.trim();
    if (!rawWord) continue;

    const pattern = buildVocabPattern(rawWord);
    const regex = new RegExp(pattern, "gi");

    let match: RegExpExecArray | null;
    while ((match = regex.exec(sentenceText)) !== null) {
      const start = match.index;
      const matchedText = match[0];
      const end = start + matchedText.length;

      // Check if this range overlaps with any already registered range
      const overlaps = matchedRanges.some(
        (r) => !(end <= r.start || start >= r.end)
      );

      if (!overlaps) {
        matchedRanges.push({
          start,
          end,
          matchedText,
          vocab
        });
      }
    }
  }

  // Sort ranges by start position
  matchedRanges.sort((a, b) => a.start - b.start);

  // 2. Build tokens by interleaving non-target text and target vocab matches
  const tokens: ParsedToken[] = [];
  let cursor = 0;
  let tokenIdCounter = 0;

  const pushNonTargetSegment = (segment: string) => {
    if (!segment) return;
    // Split into words, punctuation, and whitespace
    const parts = segment.match(/[a-zA-Z0-9]+(?:[-'’][a-zA-Z0-9]+)*|[^\w\s]|\s+/g) || [segment];

    for (const part of parts) {
      const isWhitespace = /^\s+$/.test(part);
      const isPunctuation = !isWhitespace && /^[^\w\s]+$/.test(part);

      tokens.push({
        id: `tok-${sentenceIndex}-${tokenIdCounter++}`,
        text: part,
        cleanWord: isWhitespace || isPunctuation ? part : cleanWord(part),
        isTargetVocab: false,
        sentenceIndex,
        isPunctuation,
        isWhitespace
      });
    }
  };

  for (const range of matchedRanges) {
    if (cursor < range.start) {
      pushNonTargetSegment(sentenceText.slice(cursor, range.start));
    }

    // Push target vocab token
    const targetText = sentenceText.slice(range.start, range.end);
    tokens.push({
      id: `tok-${sentenceIndex}-${tokenIdCounter++}`,
      text: targetText,
      cleanWord: cleanWord(targetText),
      isTargetVocab: true,
      vocabData: range.vocab,
      sentenceIndex,
      isPunctuation: false,
      isWhitespace: false
    });

    cursor = range.end;
  }

  if (cursor < sentenceText.length) {
    pushNonTargetSegment(sentenceText.slice(cursor));
  }

  return tokens;
}

/**
 * Main Tokenizer: Parses reading content into paragraphs, sentences, and interactive tokens.
 * - Divides paragraphs by `\n+`
 * - Divides sentences by sentence boundaries while preserving punctuation
 * - Greedily matches target vocabulary (longest multi-word phrases first)
 */
export function tokenizeReadingPassage(
  content: string,
  targetVocabs: VocabularyItem[] = []
): ParsedParagraph[] {
  if (!content || !content.trim()) return [];

  // Sort target vocabs by length descending for greedy match
  const sortedVocabs = [...targetVocabs].sort(
    (a, b) => b.word.trim().length - a.word.trim().length
  );

  // Protect abbreviations, then insert missing space after sentence-ending punctuation followed by an uppercase letter (e.g. "morning.She" -> "morning. She")
  const preProtected = protectAbbreviations(content.replace(/\r\n/g, "\n"));
  const spaced = preProtected.replace(/([a-zA-Z0-9][.!?]["”']?)([A-Z])/g, "$1 $2");
  const normalized = restoreAbbreviations(spaced);

  // Split paragraphs by 2 or more newlines, or single newline if no double newlines exist
  let rawParagraphs = normalized.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (rawParagraphs.length <= 1 && normalized.includes("\n")) {
    const singleSplit = normalized.split(/\n+/).map((p) => p.trim()).filter((p) => p.length > 0);
    if (singleSplit.length > 1) {
      rawParagraphs = singleSplit;
    }
  }

  let globalSentenceIndex = 0;
  let runningOffset = 0;

  const parsedParagraphs: ParsedParagraph[] = [];

  for (let pIndex = 0; pIndex < rawParagraphs.length; pIndex++) {
    const rawP = rawParagraphs[pIndex];
    const pStartOffset = normalized.indexOf(rawP, runningOffset);
    const actualStart = pStartOffset >= 0 ? pStartOffset : runningOffset;

    const sentences = splitParagraphIntoSentences(
      rawP,
      actualStart,
      globalSentenceIndex
    );

    for (const sentence of sentences) {
      sentence.tokens = tokenizeSentence(sentence, sortedVocabs);
    }

    parsedParagraphs.push({
      index: pIndex,
      rawText: rawP,
      sentences
    });

    globalSentenceIndex += sentences.length;
    runningOffset = actualStart + rawP.length;
  }

  return parsedParagraphs;
}

/**
 * Creates a LookupTarget from a clicked ParsedToken and its parent sentence
 */
export function createLookupTarget(
  token: ParsedToken,
  sentence: ParsedSentence,
  boundingBox?: { top: number; left: number; bottom: number; right: number; width?: number; height?: number }
): LookupTarget {
  const isMultiWord = token.text.trim().split(/\s+/).length > 1;

  if (token.isTargetVocab && token.vocabData) {
    const v = token.vocabData;
    return {
      word: token.text,
      cleanWord: token.cleanWord,
      pos: formatPosLabel(v.pos, isMultiWord),
      meaning: v.meaning,
      ipa: v.ipa,
      isModuleVocab: true,
      vocabData: v,
      subWords: isMultiWord ? extractSubWords(token.text, v.pos) : undefined,
      sentenceIndex: sentence.index,
      sentenceText: sentence.text,
      boundingBox
    };
  }

  return {
    word: token.text,
    cleanWord: token.cleanWord,
    pos: isMultiWord ? "Cụm từ liên kết" : undefined,
    meaning: undefined,
    ipa: undefined,
    isModuleVocab: false,
    vocabData: undefined,
    subWords: isMultiWord ? extractSubWords(token.text) : undefined,
    sentenceIndex: sentence.index,
    sentenceText: sentence.text,
    boundingBox
  };
}
