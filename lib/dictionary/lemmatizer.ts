/**
 * Core Lemmatizer Engine for English TOEIC & Oxford Vocabulary
 *
 * Normalizes inflected words (plurals, past tenses, progressive participles, 3rd-person singulars,
 * possessives) back to their base/dictionary lemma form.
 */

/**
 * Common TOEIC & academic irregular verbs, nouns, and adjectives
 */
export const IRREGULAR_LEMMA_MAP: Record<string, string> = {
  // High-Frequency Irregular Verbs (Past tense & past participle -> Base lemma)
  got: "get",
  gotten: "get",
  sat: "sit",
  held: "hold",
  met: "meet",
  chosen: "choose",
  chose: "choose",
  sent: "send",
  paid: "pay",
  repaid: "repay",
  sold: "sell",
  resold: "resell",
  bought: "buy",
  brought: "bring",
  built: "build",
  rebuilt: "rebuild",
  caught: "catch",
  dealt: "deal",
  found: "find",
  gave: "give",
  given: "give",
  grew: "grow",
  grown: "grow",
  heard: "hear",
  kept: "keep",
  known: "know",
  knew: "know",
  laid: "lay",
  led: "lead",
  left: "leave",
  lost: "lose",
  made: "make",
  remade: "remake",
  meant: "mean",
  risen: "rise",
  rose: "rise",
  ran: "run",
  said: "say",
  seen: "see",
  saw: "see",
  spoken: "speak",
  spoke: "speak",
  spent: "spend",
  taken: "take",
  took: "take",
  mistook: "mistake",
  mistaken: "mistake",
  overtook: "overtake",
  overtaken: "overtake",
  undertook: "undertake",
  undertaken: "undertake",
  taught: "teach",
  told: "tell",
  thought: "think",
  understood: "understand",
  withstood: "withstand",
  won: "win",
  written: "write",
  wrote: "write",
  begun: "begin",
  began: "begin",
  broken: "break",
  broke: "break",
  driven: "drive",
  drove: "drive",
  fallen: "fall",
  fell: "fall",
  flown: "fly",
  flew: "fly",
  forgotten: "forget",
  forgot: "forget",
  frozen: "freeze",
  froze: "freeze",
  hidden: "hide",
  hid: "hide",
  ridden: "ride",
  rode: "ride",
  shaken: "shake",
  shook: "shake",
  shone: "shine",
  sung: "sing",
  sang: "sing",
  sunk: "sink",
  sank: "sink",
  slept: "sleep",
  slid: "slide",
  struck: "strike",
  stricken: "strike",
  sworn: "swear",
  swore: "swear",
  swept: "sweep",
  swam: "swim",
  swum: "swim",
  torn: "tear",
  tore: "tear",
  thrown: "throw",
  threw: "throw",
  worn: "wear",
  wore: "wear",
  wound: "wind",
  withdrew: "withdraw",
  withdrawn: "withdraw",
  arose: "arise",
  arisen: "arise",
  became: "become",
  came: "come",
  overcame: "overcome",
  did: "do",
  done: "do",
  does: "do",
  undid: "undo",
  undone: "undo",
  redid: "redo",
  redone: "redo",
  went: "go",
  gone: "go",
  goes: "go",
  had: "have",
  has: "have",
  was: "be",
  were: "be",
  been: "be",
  am: "be",
  is: "be",
  are: "be",
  bound: "bind",
  bled: "bleed",
  bred: "breed",
  clung: "cling",
  crept: "creep",
  dug: "dig",
  drew: "draw",
  drawn: "draw",
  drank: "drink",
  drunk: "drink",
  ate: "eat",
  eaten: "eat",
  fed: "feed",
  felt: "feel",
  fought: "fight",
  fled: "flee",
  flung: "fling",
  forbade: "forbid",
  forbidden: "forbid",
  forgave: "forgive",
  forgiven: "forgive",
  foreseen: "foresee",
  foresaw: "foresee",
  hung: "hang",
  leapt: "leap",
  learnt: "learn",
  lent: "lend",
  lit: "light",
  oversaw: "oversee",
  overseen: "oversee",
  proven: "prove",
  rang: "ring",
  rung: "ring",
  shot: "shoot",
  showed: "show",
  shown: "show",
  shrank: "shrink",
  shrunk: "shrink",
  sought: "seek",
  sped: "speed",
  sprang: "spring",
  sprung: "spring",
  stood: "stand",
  stole: "steal",
  stolen: "steal",
  stuck: "stick",
  stung: "sting",
  stunk: "stink",
  stank: "stink",
  strung: "string",
  strove: "strive",
  striven: "strive",
  spun: "spin",
  underwent: "undergo",
  undergone: "undergo",
  upheld: "uphold",
  woke: "wake",
  woken: "wake",
  wept: "weep",
  withheld: "withhold",
  wrung: "wring",

  // Irregular Nouns (Plural -> Singular lemma)
  criteria: "criterion",
  criterion: "criterion",
  children: "child",
  child: "child",
  people: "person",
  men: "man",
  women: "woman",
  salesmen: "salesman",
  saleswomen: "saleswoman",
  spokesmen: "spokesman",
  spokeswomen: "spokeswoman",
  chairmen: "chairman",
  chairwomen: "chairwoman",
  businessmen: "businessman",
  businesswomen: "businesswoman",
  policemen: "policeman",
  policewomen: "policewoman",
  firemen: "fireman",
  gentlemen: "gentleman",
  feet: "foot",
  teeth: "tooth",
  mice: "mouse",
  geese: "goose",
  oxen: "ox",
  analyses: "analysis",
  hypotheses: "hypothesis",
  diagnoses: "diagnosis",
  crises: "crisis",
  theses: "thesis",
  parentheses: "parenthesis",
  syntheses: "synthesis",
  curricula: "curriculum",
  data: "data",
  media: "medium",
  alumni: "alumnus",
  alumnae: "alumna",
  phenomena: "phenomenon",
  vertices: "vertex",
  indices: "index",
  appendices: "appendix",
  matrices: "matrix",
  radii: "radius",
  foci: "focus",
  cacti: "cactus",
  fungi: "fungus",
  nuclei: "nucleus",
  syllabi: "syllabus",
  memoranda: "memorandum",
  strata: "stratum",

  // -ves Nouns
  halves: "half",
  calves: "calf",
  shelves: "shelf",
  knives: "knife",
  wives: "wife",
  lives: "life",
  leaves: "leaf",
  thieves: "thief",
  wolves: "wolf",
  scarves: "scarf",
  ourselves: "ourself",
  themselves: "themself",
  yourselves: "yourself",

  // Common Irregular Adjectives / Adverbs
  better: "good",
  best: "good",
  worse: "bad",
  worst: "bad",
  farther: "far",
  farthest: "far",
  further: "far",
  furthest: "far",
};

/**
 * Words that naturally end in 's' / 'ss' / 'us' / 'is' / 'ics' and MUST NOT have 's' stripped
 */
const INVARIANT_S_WORDS = new Set([
  "address", "process", "business", "access", "assess", "success", "express",
  "impress", "progress", "witness", "stress", "loss", "cross", "class", "glass",
  "pass", "boss", "mass", "grass", "discuss",
  "status", "focus", "campus", "bonus", "virus", "plus", "minus", "surplus",
  "stimulus", "syllabus", "radius", "genius", "census", "apparatus",
  "basis", "crisis", "analysis", "thesis", "diagnosis", "hypothesis",
  "parenthesis", "emphasis", "axis", "tennis",
  "economics", "logistics", "politics", "statistics", "electronics",
  "mechanics", "physics", "analytics", "metrics", "tactics", "graphics", "ethics",
  "series", "species", "news", "means", "headquarters", "lens", "gas", "bus",
  "canvas", "chaos", "alias", "bias", "premises", "always", "yes", "this",
  "us", "as", "is", "has", "his", "was"
]);

/**
 * Words ending in '-ing' in root form that must not be stripped
 */
const INVARIANT_ING_WORDS = new Set([
  "ring", "sing", "king", "wing", "bring", "cling", "fling", "sling",
  "sting", "swing", "wring", "thing", "spring", "string", "during",
  "morning", "evening", "ceiling", "sibling", "sterling", "duckling",
  "darling", "underling", "sapling", "seedling"
]);

/**
 * Words ending in '-ed' in root form that must not be stripped
 */
const INVARIANT_ED_WORDS = new Set([
  "bed", "red", "led", "shed", "fed", "bleed", "breed", "feed",
  "need", "seed", "speed", "succeed", "proceed", "exceed", "creed"
]);

/**
 * Strip possessives ('s, ’s) and leading/trailing non-alphanumeric punctuation
 */
function cleanRawWord(rawWord: string): string {
  if (!rawWord || typeof rawWord !== "string") return "";
  let trimmed = rawWord.trim().toLowerCase();

  // 1. Strip trailing singular possessive 's or ’s (e.g. company's -> company, director's -> director)
  trimmed = trimmed.replace(/['’]s$/gi, "");

  // 2. Strip trailing plural possessive apostrophe (e.g. employees' -> employees, users' -> users)
  trimmed = trimmed.replace(/['’]$/gi, "");

  // 3. Remove leading and trailing punctuation (quotes, periods, commas, brackets, parentheses)
  return trimmed.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "");
}

/**
 * Lemmatizes an inflected English word back to its base dictionary form.
 *
 * Handles:
 * - Irregulars (e.g. `got` -> `get`, `sat` -> `sit`, `held` -> `hold`, `criteria` -> `criterion`)
 * - Invariant words (e.g. `address`, `status`, `logistics`)
 * - Possessives (e.g. `company's` -> `company`, `employees'` -> `employee`)
 * - `-ve` verbs (e.g. `having` -> `have`, `saving` / `saved` -> `save`, `leaving` -> `leave`, `behaved` -> `behave`)
 * - Soft `-ce` verbs (e.g. `convinced` / `convincing` -> `convince`, `forcing` -> `force`, `enhanced` -> `enhance`)
 * - Soft `-ge` verbs (e.g. `challenging` / `challenged` -> `challenge`, `merging` -> `merge`, `managing` -> `manage`)
 * - Consonant + `-le` verbs (e.g. `enabling` / `enabled` -> `enable`, `handling` -> `handle`, `settled` -> `settle`)
 * - `-ne` verbs (e.g. `defining` / `defined` -> `define`, `determining` -> `determine`, `postponed` -> `postpone`)
 * - `-ore` verbs (e.g. `exploring` / `explored` -> `explore`, `ignored` -> `ignore`, `restored` -> `restore`)
 * - Regular inflections: `-ied`, `-ies`, `-ing`, `-ed`, `-es`, `-s`
 */
export function lemmatizeWord(rawWord: string): string {
  const word = cleanRawWord(rawWord);
  if (!word) return "";

  // 1. Check exact irregular table match
  if (IRREGULAR_LEMMA_MAP[word]) {
    return IRREGULAR_LEMMA_MAP[word];
  }

  // 2. Short words (<= 2 chars) or invariant words
  if (word.length <= 2) {
    return word;
  }
  if (INVARIANT_S_WORDS.has(word) || INVARIANT_ING_WORDS.has(word) || INVARIANT_ED_WORDS.has(word)) {
    return word;
  }

  // 3. Suffix: -ied -> -y (e.g. applied -> apply, verified -> verify, replied -> reply)
  if (word.endsWith("ied")) {
    if (word === "tied") return "tie";
    if (word === "died") return "die";
    if (word === "lied") return "lie";
    if (word.length > 4) {
      return word.slice(0, -3) + "y";
    }
  }

  // 4. Suffix: -ies -> -y (e.g. categories -> category, companies -> company, policies -> policy)
  if (word.endsWith("ies")) {
    if (word === "ties") return "tie";
    if (word === "dies") return "die";
    if (word === "lies") return "lie";
    if (word.length > 4) {
      return word.slice(0, -3) + "y";
    }
  }

  // 5. Suffix: -ing participles
  if (word.endsWith("ing") && word.length > 4 && !INVARIANT_ING_WORDS.has(word)) {
    // 5a. Double consonants: running -> run, planning -> plan, shipping -> ship, submitting -> submit
    const doubleConsonantMatch = word.match(/([bdgmnprt])\1ing$/);
    if (doubleConsonantMatch) {
      return word.slice(0, -4);
    }

    // 5b. Invariant double-letter endings: addressing -> address, calling -> call, staffing -> staff
    if (word.endsWith("ssing") || word.endsWith("lling") || word.endsWith("ffing")) {
      return word.slice(0, -3);
    }

    // 5c. -ying: lying -> lie, dying -> die, tying -> tie
    if (word === "lying") return "lie";
    if (word === "dying") return "die";
    if (word === "tying") return "tie";

    // 5d. -ving verbs: in English, -ving almost universally derives from -ve base verbs
    // e.g. having -> have, saving -> save, leaving -> leave, behaving -> behave, giving -> give, living -> live,
    // moving -> move, serving -> serve, resolving -> resolve, proving -> prove, receiving -> receive, achieving -> achieve
    if (word.endsWith("ving")) {
      return word.slice(0, -3) + "e";
    }

    // 5e. Soft -ce verbs (-cing -> -ce):
    // e.g. convincing -> convince, forcing -> force, enhancing -> enhance, advancing -> advance,
    // experiencing -> experience, influencing -> influence, noticing -> notice, practicing -> practice, producing -> produce
    if (word === "syncing") return "sync";
    if (word.endsWith("cing")) {
      return word.slice(0, -3) + "e";
    }

    // 5f. Soft -ge verbs (-ging -> -ge):
    // e.g. challenging -> challenge, merging -> merge, emerging -> emerge, judging -> judge,
    // managing -> manage, encouraging -> encourage, arranging -> arrange, changing -> change, charging -> charge
    const INVARIANT_ROOT_NG_ING = new Set([
      "belonging", "prolonging", "hanging", "banging", "singing", "ringing",
      "winging", "bringing", "clinging", "flinging", "slinging", "stinging",
      "swinging", "wringing", "springing", "stringing"
    ]);
    if (INVARIANT_ROOT_NG_ING.has(word)) {
      return word.slice(0, -3);
    }
    if (word.endsWith("ging")) {
      return word.slice(0, -3) + "e";
    }

    // 5g. Consonant + -le & -ule verbs (-ling -> -le):
    // e.g. enabling -> enable, handling -> handle, settling -> settle, assembling -> assemble,
    // scheduling -> schedule, ruling -> rule, recycling -> recycle, tackling -> tackle, compiling -> compile, scaling -> scale
    // (Exceptions with -el-: traveling -> travel, canceling -> cancel, modeling -> model, signaling -> signal)
    if (word.endsWith("eling") || word.endsWith("aling")) {
      return word.slice(0, -3);
    }
    if (word.endsWith("uling") || /[bcdfghjkpstz]ling$/.test(word)) {
      return word.slice(0, -3) + "e";
    }

    // 5h. -ne verbs (-ning -> -ne):
    // e.g. defining -> define, determining -> determine, combining -> combine, examining -> examine,
    // postponing -> postpone, declining -> decline, outlining -> outline, tuning -> tune
    // (Exceptions with vowel pair before n: training -> train, maintaining -> maintain, joining -> join)
    // (Exceptions with -en-: opening -> open, listening -> listen, happening -> happen)
    // (Exceptions with consonant before n: warning -> warn, returning -> return, learning -> learn)
    if (
      /[aeiou]{2}ning$/.test(word) ||
      word.endsWith("ening") ||
      /[b-df-hj-np-tv-z]ning$/.test(word)
    ) {
      return word.slice(0, -3);
    }
    // Targeted -one verbs: postponing -> postpone, cloning -> clone, phoning -> phone, zoning -> zone
    if (/(postpon|clon|phon|telephon|zon|ton|hon)ing$/.test(word)) {
      return word.slice(0, -3) + "e";
    }
    // -ine and -une verbs: defining -> define, combining -> combine, tuning -> tune
    if (/[b-df-hj-np-tv-z](in|un)ing$/.test(word)) {
      return word.slice(0, -3) + "e";
    }

    // 5i. Targeted root -ore verbs (-oring -> -ore):
    // e.g. exploring -> explore, ignoring -> ignore, restoring -> restore, scoring -> score, storing -> store
    // (Multisyllabic -or verbs like monitoring, sponsoring, tailoring cleanly fall through to standard -ing)
    if (/(explor|ignor|restor|scor|stor|ador|implor|deplor|snor|shor|bor)ing$/.test(word)) {
      return word.slice(0, -3) + "e";
    }

    // 5j. Vowel-pair exceptions that do NOT take 'e': waiting -> wait, eating -> eat, floating -> float, heating -> heat
    const vowelPairMatch = word.match(/(ea|ai|oa|ee|oo|ou|ui)t?ing$/);
    if (vowelPairMatch && !word.endsWith("creating") && !word.endsWith("delineating")) {
      return word.slice(0, -3);
    }

    // 5k. Verbs ending in -ate: negotiating -> negotiate, operating -> operate, creating -> create
    if (word.endsWith("ating")) {
      return word.slice(0, -3) + "e";
    }
    // 5l. Verbs ending in -ute / -ote: distributing -> distribute, promoting -> promote, voting -> vote
    if (word.endsWith("uting") || word.endsWith("oting")) {
      return word.slice(0, -3) + "e";
    }
    // 5m. Verbs ending in -ite: writing -> write, inviting -> invite, exciting -> excite (consonant + iting)
    if (
      /[b-df-hj-np-tv-z]iting$/.test(word) &&
      !/(visit|limit|audit|deposit|exhibit|prohibit|credit|transit)ing$/.test(word)
    ) {
      return word.slice(0, -3) + "e";
    }
    // Verbs with vowel before iting: waiting -> wait, suiting -> suit
    if (/[aeiou]iting$/.test(word)) {
      return word.slice(0, -3);
    }
    // 5n. Verbs ending in -ize / -ise: organizing -> organize, realizing -> realize, advertising -> advertise, supervising -> supervise
    if (word.endsWith("izing") || word.endsWith("ising")) {
      return word.slice(0, -3) + "e";
    }
    // 5o. Verbs ending in -ide / -ude: providing -> provide, deciding -> decide, including -> include
    if (word.endsWith("iding") || word.endsWith("uding")) {
      return word.slice(0, -3) + "e";
    }
    // 5p. Verbs ending in -ase / -ease / -ose / -use: purchasing -> purchase, increasing -> increase, closing -> close, using -> use
    if (word.endsWith("asing") || word.endsWith("easing") || word.endsWith("osing") || word.endsWith("using")) {
      return word.slice(0, -3) + "e";
    }
    // 5q. Verbs ending in -ire / -are / -ure: requiring -> require, preparing -> prepare, ensuring -> ensure
    if (word.endsWith("iring") || word.endsWith("aring") || word.endsWith("uring")) {
      return word.slice(0, -3) + "e";
    }
    // 5r. Verbs ending in -ake: making -> make, taking -> take
    if (word.endsWith("aking")) {
      return word.slice(0, -3) + "e";
    }

    // Default regular -ing removal: working -> work, helping -> help, looking -> look
    return word.slice(0, -3);
  }

  // 6. Suffix: -ed past tenses / participles
  if (word.endsWith("ed") && word.length > 3 && !INVARIANT_ED_WORDS.has(word)) {
    // 6a. -ssed, -lled, -ffed: addressed -> address, called -> call, staffed -> staff
    if (word.endsWith("ssed") || word.endsWith("lled") || word.endsWith("ffed")) {
      return word.slice(0, -2);
    }

    // 6b. Double consonants: stopped -> stop, planned -> plan, shipped -> ship, submitted -> submit
    const doubleConsonantMatch = word.match(/([bdgmnprt])\1ed$/);
    if (doubleConsonantMatch) {
      return word.slice(0, -3);
    }

    // 6c. -ved verbs: in English, -ved almost universally derives from -ve base verbs
    // e.g. saved -> save, behaved -> behave, lived -> live, derived -> derive, survived -> survive,
    // moved -> move, improved -> improve, approved -> approve, served -> serve, resolved -> resolve, received -> receive
    if (word.endsWith("ved")) {
      return word.slice(0, -1);
    }

    // 6d. Soft -ce verbs (-ced -> -ce):
    // e.g. convinced -> convince, forced -> force, enhanced -> enhance, advanced -> advance,
    // experienced -> experience, influenced -> influence, noticed -> notice, practiced -> practice, produced -> produce
    if (word === "synced") return "sync";
    if (word.endsWith("ced")) {
      return word.slice(0, -1);
    }

    // 6e. Soft -ge verbs (-ged -> -ge):
    // e.g. challenged -> challenge, merged -> merge, emerged -> emerge, judged -> judge,
    // managed -> manage, encouraged -> encourage, arranged -> arrange, changed -> change, charged -> charge
    const INVARIANT_ROOT_NG_ED = new Set([
      "belonged", "prolonged", "hanged", "banged", "wronged", "winged"
    ]);
    if (INVARIANT_ROOT_NG_ED.has(word)) {
      return word.slice(0, -2);
    }
    if (word.endsWith("ged")) {
      return word.slice(0, -1);
    }

    // 6f. Consonant + -le & -ule verbs (-led -> -le):
    // e.g. enabled -> enable, handled -> handle, settled -> settle, assembled -> assemble,
    // scheduled -> schedule, ruled -> rule, recycled -> recycle, tackled -> tackle, compiled -> compile, scaled -> scale
    // (Exceptions with -el-: traveled -> travel, canceled -> cancel, modeled -> model, signaled -> signal)
    if (word.endsWith("eled") || word.endsWith("aled")) {
      return word.slice(0, -2);
    }
    if (word.endsWith("uled") || /[bcdfghjkpstz]led$/.test(word)) {
      return word.slice(0, -1);
    }

    // 6g. -ne verbs (-ned -> -ne):
    // e.g. defined -> define, determined -> determine, combined -> combine, examined -> examine,
    // postponed -> postpone, declined -> decline, outlined -> outline, tuned -> tune
    // (Exceptions with vowel pair before n: trained -> train, maintained -> maintain, joined -> join)
    // (Exceptions with -en-: opened -> open, listened -> listen, happened -> happen)
    // (Exceptions with consonant before n: warned -> warn, returned -> return, learned -> learn)
    if (
      /[aeiou]{2}ned$/.test(word) ||
      word.endsWith("ened") ||
      /[b-df-hj-np-tv-z]ned$/.test(word)
    ) {
      return word.slice(0, -2);
    }
    // Targeted -one verbs: postponed -> postpone, cloned -> clone, phoned -> phone, zoned -> zone
    if (/(postpon|clon|phon|telephon|zon|ton|hon)ed$/.test(word)) {
      return word.slice(0, -1);
    }
    // -ine and -une verbs: defined -> define, combined -> combine, tuned -> tune
    if (/[b-df-hj-np-tv-z](in|un)ed$/.test(word)) {
      return word.slice(0, -1);
    }

    // 6h. Targeted root -ore verbs (-ored -> -ore):
    // e.g. explored -> explore, ignored -> ignore, restored -> restore, scored -> score, stored -> store
    // (Multisyllabic -or verbs like monitored, sponsored, tailored cleanly fall through to standard -ed)
    if (/(explor|ignor|restor|scor|stor|ador|implor|deplor|snor|shor|bor)ed$/.test(word)) {
      return word.slice(0, -1);
    }

    // 6i. Silent -e verbs (strip 'd' only):
    // -ated: created -> create, negotiated -> negotiate, operated -> operate, motivated -> motivate
    if (
      word.endsWith("ated") &&
      !/(treated|heated|cheated|floated|coated|defeated|repeated)/.test(word)
    ) {
      return word.slice(0, -1);
    }
    // -uted, -oted: distributed -> distribute, promoted -> promote, voted -> vote
    if (word.endsWith("uted") || word.endsWith("oted")) {
      return word.slice(0, -1);
    }
    // -ited: invited -> invite, excited -> excite (consonant + ited)
    if (
      /[b-df-hj-np-tv-z]ited$/.test(word) &&
      !/(visited|limited|audited|deposited|exhibited|prohibited|credited|transited)/.test(word)
    ) {
      return word.slice(0, -1);
    }
    // Vowel + ited: waited -> wait, suited -> suit
    if (/[aeiou]ited$/.test(word)) {
      return word.slice(0, -2);
    }
    // -ized, -ised: organized -> organize, realized -> realize, advertised -> advertise, supervised -> supervise
    if (word.endsWith("ized") || word.endsWith("ised")) {
      return word.slice(0, -1);
    }
    // -ided, -uded: provided -> provide, decided -> decide, included -> include
    if (word.endsWith("ided") || word.endsWith("uded")) {
      return word.slice(0, -1);
    }
    // -ased, -eased, -osed, -used: purchased -> purchase, increased -> increase, closed -> close, used -> use
    if (word.endsWith("ased") || word.endsWith("eased") || word.endsWith("osed") || word.endsWith("used")) {
      return word.slice(0, -1);
    }
    // -ired, -ared, -ured: required -> require, prepared -> prepare, ensured -> ensure
    if (word.endsWith("ired") || word.endsWith("ared") || word.endsWith("ured")) {
      return word.slice(0, -1);
    }
    // -aked: baked -> bake
    if (word.endsWith("aked")) {
      return word.slice(0, -1);
    }
    // -reed: agreed -> agree, guaranteed -> guarantee
    if (word.endsWith("greed") || word.endsWith("anteed")) {
      return word.slice(0, -1);
    }

    // Default regular -ed removal: ordered -> order, worked -> work, helped -> help, started -> start
    return word.slice(0, -2);
  }

  // 7. Suffix: -es (plural / 3rd person singular)
  if (word.endsWith("es") && word.length > 3) {
    // 7a. -sses: addresses -> address, processes -> process, businesses -> business, classes -> class
    if (word.endsWith("sses")) {
      return word.slice(0, -2);
    }
    // 7b. -ches, -shes, -xes: watches -> watch, searches -> search, dishes -> dish, boxes -> box, fixes -> fix
    if (word.endsWith("ches") || word.endsWith("shes") || word.endsWith("xes")) {
      return word.slice(0, -2);
    }
    // 7c. -zzes: quizzes -> quiz
    if (word.endsWith("zzes")) {
      return word.slice(0, -3);
    }
    // 7d. -oes: heroes -> hero, potatoes -> potato
    if (word.endsWith("oes")) {
      return word.slice(0, -2);
    }
  }

  // 8. Suffix: -s (plural / 3rd person singular)
  if (word.endsWith("s") && word.length > 3) {
    // Protected endings: -ss, -us, -is, -ics
    if (
      word.endsWith("ss") ||
      /[a-z]{2,}us$/.test(word) ||
      /[a-z]{2,}is$/.test(word) ||
      /[a-z]{2,}ics$/.test(word)
    ) {
      return word;
    }
    // Regular plural/singular -s removal: concerns -> concern, products -> product, clients -> client
    return word.slice(0, -1);
  }

  return word;
}
