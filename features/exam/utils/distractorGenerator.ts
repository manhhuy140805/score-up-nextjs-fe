import type { Question } from "../../../types";
import { getMeaningFromQuestion } from "./textHelpers";
import { CORE_DICTIONARY_ENTRIES } from "@/lib/dictionary/coreDictionary";
import { lemmatizeWord } from "@/lib/dictionary/lemmatizer";

/**
 * Tính khoảng cách biên tập Levenshtein giữa 2 chuỗi
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/**
 * Kiểm tra xem 2 từ có thuộc cùng một họ từ (Word Family / Derivations) hay không.
 * Dùng để loại bỏ các từ biến thể hình thái (như type -> typing, collaborate -> collaboration),
 * đảm bảo đáp án gây nhiễu là các từ vựng độc lập khác nhau, dễ nhầm lẫn.
 */
export function isSameWordFamily(word1: string, word2: string): boolean {
  const w1 = word1.toLowerCase().trim();
  const w2 = word2.toLowerCase().trim();
  if (w1 === w2) return true;

  // 1. Kiểm tra ngân hàng họ từ TOEIC_WORD_FAMILIES đã định nghĩa sẵn
  if (TOEIC_WORD_FAMILIES[w1]?.some((x) => x.toLowerCase() === w2)) return true;
  if (TOEIC_WORD_FAMILIES[w2]?.some((x) => x.toLowerCase() === w1)) return true;

  // 2. Kiểm tra lemmatization
  const lemma1 = lemmatizeWord(w1);
  const lemma2 = lemmatizeWord(w2);
  if (lemma1 && lemma2 && lemma1 === lemma2) return true;

  // 3. Phân tích gốc từ (root stem) và hậu tố biến thể (derivational suffixes)
  const shorter = w1.length <= w2.length ? w1 : w2;
  const longer = w1.length > w2.length ? w1 : w2;
  if (shorter.length < 3) return false;

  const stem = shorter.replace(/e$/, "");
  if (stem.length >= 3 && longer.startsWith(stem)) {
    const rem = longer.slice(stem.length);
    const commonFamilySuffixes = [
      "s", "es", "ed", "d", "ing", "er", "r", "or", "ist", "ism", "ee",
      "ion", "tion", "ation", "ition", "sion", "ment", "ness", "ity", "ty", "ance", "ence",
      "ive", "ative", "able", "ible", "ous", "ious", "ful", "less", "al", "ial", "ic",
      "ify", "ize", "ized", "izing", "ise", "ly", "ship", "hood", "ant", "ent"
    ];
    if (commonFamilySuffixes.some((s) => rem === s || rem === "e" + s)) {
      return true;
    }
  }

  return false;
}

/**
 * Chuẩn hóa loại từ (Part of Speech) thành 4 nhóm chính: v, n, adj, adv
 */
export function normalizePos(pos?: string): "v" | "n" | "adj" | "adv" | "other" {
  if (!pos) return "other";
  const p = pos.toLowerCase().trim();
  if (p === "v" || p.startsWith("verb") || p.includes("động từ")) return "v";
  if (p === "n" || p.startsWith("noun") || p.includes("danh từ")) return "n";
  if (p === "adj" || p.startsWith("adjective") || p.includes("tính từ")) return "adj";
  if (p === "adv" || p.startsWith("adverb") || p.includes("trạng từ")) return "adv";
  return "other";
}

/**
 * Tự động suy đoán loại từ nếu không được cung cấp dựa trên cấu trúc hình thái (suffix)
 */
export function inferPosFromWord(word: string): "v" | "n" | "adj" | "adv" | "other" {
  const w = word.toLowerCase().trim();
  if (w.endsWith("ly")) return "adv";
  if (
    w.endsWith("tion") ||
    w.endsWith("sion") ||
    w.endsWith("ment") ||
    w.endsWith("ness") ||
    w.endsWith("ity") ||
    w.endsWith("ance") ||
    w.endsWith("ence") ||
    w.endsWith("ship") ||
    w.endsWith("er") ||
    w.endsWith("or")
  ) {
    return "n";
  }
  if (
    w.endsWith("ive") ||
    w.endsWith("able") ||
    w.endsWith("ible") ||
    w.endsWith("ous") ||
    w.endsWith("ful") ||
    w.endsWith("less") ||
    w.endsWith("al") ||
    w.endsWith("ic")
  ) {
    return "adj";
  }
  if (w.endsWith("ate") || w.endsWith("ify") || w.endsWith("ize") || w.endsWith("ise")) {
    return "v";
  }
  return "other";
}

/**
 * Tính điểm tương đồng về mặt chữ viết (Orthographic Look-alike Similarity)
 * Điểm càng cao nghĩa là 2 từ nhìn càng giống nhau (cùng tiền tố, hậu tố, độ dài, ký tự)
 */
export function calculateLookAlikeScore(word1: string, word2: string): number {
  const w1 = word1.toLowerCase().trim();
  const w2 = word2.toLowerCase().trim();
  if (!w1 || !w2 || w1 === w2) return 0;

  let score = 0;

  // 1. Độ dài tương đồng
  const lenDiff = Math.abs(w1.length - w2.length);
  if (lenDiff === 0) score += 20;
  else if (lenDiff === 1) score += 15;
  else if (lenDiff === 2) score += 10;
  else if (lenDiff > 3) return 0; // Chênh lệch quá nhiều thì khó gây nhầm lẫn thị giác

  // 2. Tiền tố (Prefix) giống nhau
  if (w1.length >= 3 && w2.length >= 3 && w1.slice(0, 3) === w2.slice(0, 3)) {
    score += 35;
  } else if (w1.length >= 2 && w2.length >= 2 && w1.slice(0, 2) === w2.slice(0, 2)) {
    score += 20;
  } else if (w1[0] === w2[0]) {
    score += 10;
  }

  // 3. Hậu tố (Suffix) giống nhau
  if (w1.length >= 3 && w2.length >= 3 && w1.slice(-3) === w2.slice(-3)) {
    score += 35;
  } else if (w1.length >= 2 && w2.length >= 2 && w1.slice(-2) === w2.slice(-2)) {
    score += 20;
  } else if (w1.slice(-1) === w2.slice(-1)) {
    score += 10;
  }

  // 4. Ký tự chung
  const set1 = new Set(w1);
  let commonChars = 0;
  for (const c of new Set(w2)) {
    if (set1.has(c)) commonChars++;
  }
  score += commonChars * 2;

  return score;
}

/**
 * Ngân hàng các cặp/nhóm từ nhìn hao hao giống nhau, phát âm tương tự hoặc dễ gây nhầm lẫn
 * (Look-alikes / Sound-alikes / Confusable Words) trong đề thi TOEIC.
 */
export const TOEIC_LOOKALIKE_WORDS: Record<string, string[]> = {
  access: ["assess", "excess", "asset"],
  assess: ["access", "excess", "assert"],
  expand: ["expend", "extend", "expect"],
  expend: ["expand", "extend", "expense"],
  extend: ["expand", "expend", "intent"],
  confirm: ["conform", "perform", "inform"],
  conform: ["confirm", "reform", "perform"],
  adopt: ["adapt", "adept", "admit"],
  adapt: ["adopt", "adept", "adult"],
  adept: ["adapt", "adopt", "adeptly"],
  affect: ["effect", "afford", "effort"],
  effect: ["affect", "effort", "effective"],
  accept: ["except", "expect", "aspect"],
  except: ["accept", "expect", "exempt"],
  expect: ["accept", "except", "inspect"],
  aspect: ["accept", "expect", "respect"],
  collaborate: ["corroborate", "cooperate", "elaborate"],
  cooperate: ["collaborate", "coordinate", "operate"],
  eligible: ["illegible", "negligible", "electable"],
  illegible: ["eligible", "legible", "ineligible"],
  negligible: ["eligible", "neglect", "negligent"],
  prescribe: ["subscribe", "describe", "inscribe"],
  subscribe: ["prescribe", "describe", "transcribe"],
  describe: ["prescribe", "subscribe", "inscribe"],
  proceed: ["precede", "exceed", "recede"],
  precede: ["proceed", "recede", "concede"],
  exceed: ["proceed", "succeed", "excel"],
  assure: ["ensure", "insure", "reassure"],
  ensure: ["assure", "insure", "endure"],
  insure: ["assure", "ensure", "issue"],
  inspire: ["expire", "aspire", "conspire"],
  expire: ["inspire", "aspire", "expect"],
  aspire: ["inspire", "expire", "admire"],
  respectful: ["respective", "respectable", "respected"],
  respective: ["respectful", "respectable", "perspective"],
  sensitive: ["sensible", "sensory", "sentimental"],
  sensible: ["sensitive", "sensibly", "senseless"],
  economic: ["economical", "economy", "economize"],
  economical: ["economic", "economy", "economics"],
  considerable: ["considerate", "consistent", "consolidate"],
  considerate: ["considerable", "considering", "conscious"],
  complement: ["compliment", "component", "complete"],
  compliment: ["complement", "complain", "compliance"],
  stationary: ["stationery", "stationed", "stature"],
  stationery: ["stationary", "station", "stationing"],
  personal: ["personnel", "personalized", "personable"],
  personnel: ["personal", "personality", "persons"],
  adverse: ["averse", "advertise", "adversary"],
  averse: ["adverse", "reverse", "diverse"],
  eminent: ["imminent", "prominent", "permanent"],
  imminent: ["eminent", "prominent", "immune"],
  prominent: ["eminent", "imminent", "permanent"],
  council: ["counsel", "cancel", "console"],
  counsel: ["council", "consult", "counselor"],
  principal: ["principle", "primary", "participial"],
  principle: ["principal", "practice", "priority"],
  continuous: ["continual", "contained", "continuing"],
  continual: ["continuous", "continually", "continue"],
  appreciate: ["depreciate", "appropriate", "approximate"],
  permissive: ["permissible", "permission", "permitting"],
  permissible: ["permissive", "permission", "permitted"],
  reliable: ["reliant", "relatable", "relying"],
  comprehensive: ["apprehensive", "comprehensible", "compress"],
  apprehensive: ["comprehensive", "apprehend", "apprehension"],
  confident: ["confidential", "confiding", "confidence"],
  confidential: ["confident", "confidence", "confidentiality"],
  successful: ["successive", "succeeding", "successor"],
  successive: ["successful", "successor", "success"],
  competent: ["competitive", "competition", "competing"],
  competitive: ["competent", "competition", "competitor"],
  postpone: ["propose", "postponement", "suspend"],
  attract: ["contract", "distract", "extract"],
  contract: ["attract", "distract", "contact"],
  distract: ["attract", "contract", "extract"],
  produce: ["reduce", "introduce", "reproduce"],
  reduce: ["produce", "deduce", "induce"],
  require: ["acquire", "inquire", "request"],
  acquire: ["require", "inquire", "achieve"],
  inquire: ["require", "acquire", "inspire"],
  compete: ["complete", "compile", "comply"],
  complete: ["compete", "complex", "compliment"],
  inform: ["reform", "perform", "conform"],
  perform: ["inform", "reform", "deform"],
  negotiate: ["navigate", "negotiable", "renovate"],
  invest: ["invent", "investigate", "invite"],
  invent: ["invest", "intent", "invite"],
  submit: ["admit", "permit", "commit"],
  admit: ["submit", "permit", "commit"],
  permit: ["submit", "admit", "commit"],
  propose: ["purpose", "suppose", "oppose"],
  suppose: ["propose", "oppose", "impose"],
  conclude: ["include", "exclude", "preclude"],
  include: ["exclude", "conclude", "preclude"],
  exclude: ["include", "conclude", "preclude"],
  promote: ["demote", "prompt", "provide"],
  operate: ["cooperate", "moderate", "tolerate"],
  resolve: ["dissolve", "evolve", "involve"],
  participate: ["anticipate", "precipitate", "partake"],
  anticipate: ["participate", "anticipation", "participating"],
  hesitate: ["meditate", "facilitate", "agitate"],
  estimate: ["intimate", "ultimate", "evaluate"],
  communicate: ["commute", "community", "commemorate"],
  coordinate: ["subordinate", "corporate", "cooperate"],
  terminate: ["determine", "germinate", "nominate"],
  determine: ["terminate", "deter", "determined"],
  budget: ["bullet", "badge", "target"],
  revenue: ["avenue", "venue", "retinue"],
  warranty: ["guarantee", "warrant", "warning"],
  guarantee: ["warranty", "guardian", "warrant"],
  facility: ["faculty", "felicity", "capacity"],
  policy: ["police", "polite", "politics"],
  deadline: ["headline", "guideline", "timeline"],
  type: ["tape", "trace", "tweak", "touch", "topic", "tempo"],
  tape: ["type", "taste", "tame"],
  advice: ["advise", "device", "advance"],
  advise: ["advice", "devise", "advertise"],
  borrow: ["lend", "bother", "burrow"],
  lend: ["borrow", "lean", "land", "lead"],
  quite: ["quiet", "quit", "quote"],
  quiet: ["quite", "quit", "quick"],
  loose: ["lose", "loss", "choose"],
  lose: ["loose", "loss", "lone"],
  dessert: ["desert", "deserve", "detect"],
  desert: ["dessert", "desire", "deserve"],
  cite: ["site", "sight", "suit"],
  site: ["cite", "sight", "size"],
  sight: ["cite", "site", "slight"]
};

/**
 * Ngân hàng các họ từ (Word Families) kinh điển hay gặp nhất trong đề thi TOEIC.
 * Đóng vai trò bẫy ngữ pháp & từ loại: cùng gốc từ nhưng khác hậu tố (suffix).
 */
export const TOEIC_WORD_FAMILIES: Record<string, string[]> = {
  // Động từ & các biến thể từ loại
  collaborate: ["collaboration", "collaborative", "collaboratively"],
  postpone: ["postponement", "postponing", "postponed"],
  decide: ["decision", "decisive", "decisively"],
  manage: ["management", "managerial", "manageable"],
  produce: ["product", "production", "productive"],
  require: ["requirement", "requisite", "requiring"],
  compete: ["competition", "competitive", "competitor"],
  inform: ["information", "informative", "informally"],
  negotiate: ["negotiation", "negotiable", "negotiator"],
  apply: ["application", "applicant", "applicable"],
  attend: ["attention", "attendant", "attentive"],
  expand: ["expansion", "expansive", "expansively"],
  invest: ["investment", "investor", "investing"],
  recommend: ["recommendation", "recommended", "recommending"],
  submit: ["submission", "submitting", "submitted"],
  propose: ["proposal", "proposition", "proposing"],
  permit: ["permission", "permissive", "permissible"],
  qualify: ["qualification", "qualified", "qualifying"],
  resolve: ["resolution", "resolute", "resolutely"],
  satisfy: ["satisfaction", "satisfactory", "satisfying"],
  perform: ["performance", "performer", "performing"],
  organize: ["organization", "organizer", "organizational"],
  develop: ["development", "developer", "developing"],
  improve: ["improvement", "improving", "improved"],
  reduce: ["reduction", "reducible", "reducing"],
  maintain: ["maintenance", "maintainable", "maintained"],
  achieve: ["achievement", "achievable", "achieving"],
  provide: ["provision", "provider", "providing"],
  conclude: ["conclusion", "conclusive", "conclusively"],
  promote: ["promotion", "promotional", "promoter"],
  describe: ["description", "descriptive", "descriptively"],
  attract: ["attraction", "attractive", "attractively"],
  evaluate: ["evaluation", "evaluative", "evaluating"],
  examine: ["examination", "examiner", "examining"],
  distribute: ["distribution", "distributor", "distributive"],
  contribute: ["contribution", "contributor", "contributory"],
  participate: ["participation", "participant", "participating"],
  appreciate: ["appreciation", "appreciative", "appreciating"],
  hesitate: ["hesitation", "hesitant", "hesitantly"],
  estimate: ["estimation", "estimator", "estimating"],
  operate: ["operation", "operational", "operator"],
  communicate: ["communication", "communicative", "communicator"],
  accommodate: ["accommodation", "accommodating", "accommodated"],
  compensate: ["compensation", "compensatory", "compensating"],
  coordinate: ["coordination", "coordinator", "coordinating"],
  facilitate: ["facilitation", "facilitator", "facilitating"],
  implement: ["implementation", "implementing", "implemented"],
  authorize: ["authorization", "authoritative", "authorizing"],
  terminate: ["termination", "terminal", "terminating"],

  // Tính từ & các biến thể từ loại
  efficient: ["efficiency", "efficiently", "inefficient"],
  reliable: ["reliability", "reliably", "reliance"],
  essential: ["essentially", "essentialness", "nonessential"],
  financial: ["finance", "financially", "financier"],
  confidential: ["confidentiality", "confidentially", "confidence"],
  significant: ["significance", "significantly", "insignificant"],
  convenient: ["convenience", "conveniently", "inconvenient"],
  accurate: ["accuracy", "accurately", "inaccurate"],
  flexible: ["flexibility", "flexibly", "inflexible"],
  successful: ["succeed", "success", "successfully"],
  effective: ["effect", "effectively", "effectiveness"],
  professional: ["profession", "professionally", "professionalism"],
  responsible: ["responsibility", "responsibly", "irresponsible"],
  consistent: ["consistency", "consistently", "inconsistent"],
  potential: ["potentially", "potentiality", "potency"],
  comprehensive: ["comprehensively", "comprehensiveness", "comprehend"],
  substantial: ["substantially", "substantiality", "substance"],
  temporary: ["temporarily", "temporariness", "temporal"],
  available: ["availability", "availably", "unavailable"],
  beneficial: ["benefit", "beneficially", "beneficiary"],
  frequent: ["frequency", "frequently", "infrequent"],
  exceptional: ["exception", "exceptionally", "unexceptional"],
  accessible: ["accessibility", "accessibly", "access"],
  innovative: ["innovation", "innovator", "innovatively"],
  preliminary: ["preliminaries", "preliminarily", "preparatory"],

  // Danh từ & các biến thể từ loại
  deadline: ["deadlines", "timeline", "dateline"],
  contract: ["contractor", "contractual", "contractually"],
  budget: ["budgetary", "budgeting", "budgeted"],
  schedule: ["reschedule", "scheduled", "scheduling"],
  strategy: ["strategic", "strategically", "strategist"],
  facility: ["facilitate", "facilitation", "facilities"],
  policy: ["policies", "policing", "policymaker"],
  revenue: ["revenues", "income", "turnover"],
  priority: ["prioritize", "prioritization", "priorities"],
  warranty: ["guarantee", "warranties", "warranted"]
};

/**
 * Ngân hàng từ vựng TOEIC phân loại theo Part of Speech (POS)
 * Dùng làm distractor có cùng từ loại khi pool không đủ hoặc cần bổ sung.
 */
export const TOEIC_POS_WORDS = {
  v: [
    "collaborate",
    "postpone",
    "negotiate",
    "implement",
    "facilitate",
    "coordinate",
    "accommodate",
    "compensate",
    "authorize",
    "terminate",
    "distribute",
    "participate",
    "supervise",
    "evaluate",
    "accelerate",
    "demonstrate",
    "generate",
    "prioritize",
    "consolidate",
    "reconcile",
    "investigate",
    "advocate",
    "anticipate",
    "designate",
    "eliminate"
  ],
  n: [
    "collaboration",
    "postponement",
    "negotiation",
    "implementation",
    "recommendation",
    "participation",
    "specification",
    "authorization",
    "obligation",
    "transaction",
    "compensation",
    "expenditure",
    "revenue",
    "initiative",
    "procedure",
    "perspective",
    "alternative",
    "appreciation",
    "maintenance",
    "distribution"
  ],
  adj: [
    "efficient",
    "reliable",
    "essential",
    "flexible",
    "consistent",
    "substantial",
    "comprehensive",
    "confidential",
    "significant",
    "convenient",
    "temporary",
    "productive",
    "beneficial",
    "decisive",
    "exceptional",
    "competitive",
    "innovative",
    "accessible",
    "promising",
    "preliminary"
  ],
  adv: [
    "efficiently",
    "reliably",
    "consistently",
    "substantially",
    "comprehensively",
    "confidentially",
    "significantly",
    "temporarily",
    "productively",
    "beneficially",
    "decisively",
    "exceptionally",
    "competitively",
    "promptly",
    "accurately",
    "frequently",
    "approximately",
    "mutually"
  ]
};

/**
 * Ngân hàng các sắc thái nghĩa tiếng Việt gây nhiễu phân loại theo loại từ
 */
export const TOEIC_POS_MEANINGS = {
  v: [
    "hoãn lại, dời lịch",
    "hủy bỏ hoàn toàn",
    "đẩy nhanh tiến độ",
    "sắp xếp lại lịch hẹn",
    "thay đổi địa điểm",
    "thông báo chính thức",
    "xác nhận tham gia",
    "thương lượng hợp đồng",
    "triển khai kế hoạch",
    "điều phối công việc",
    "đánh giá hiệu suất",
    "phân bổ ngân sách",
    "đáp ứng yêu cầu",
    "bồi thường chi phí",
    "ủy quyền phê duyệt"
  ],
  n: [
    "bản đề xuất, kiến nghị",
    "thỏa thuận hợp tác",
    "thời hạn hoàn thành",
    "quy trình thực hiện",
    "ngân sách dự kiến",
    "hướng dẫn chi tiết",
    "báo cáo tổng kết",
    "nghĩa vụ pháp lý",
    "giao dịch thương mại",
    "khoản bồi thường",
    "sáng kiến đổi mới",
    "giải pháp thay thế",
    "quy định nội bộ",
    "sự đánh giá định kỳ",
    "chi phí phát sinh"
  ],
  adj: [
    "có hiệu quả, năng suất",
    "đáng tin cậy, chắc chắn",
    "linh hoạt, dễ điều chỉnh",
    "bảo mật, tuyệt mật",
    "tạm thời, ngắn hạn",
    "toàn diện, bao quát",
    "đáng kể, quan trọng",
    "thuận tiện, tiện lợi",
    "nhất quán, kiên định",
    "chính xác, tỉ mỉ",
    "đầy tiềm năng, hứa hẹn",
    "có lợi, mang lại giá trị",
    "mang tính quyết định",
    "có tính cạnh tranh cao",
    "dễ tiếp cận, thuận lợi"
  ],
  adv: [
    "một cách hiệu quả",
    "một cách đáng tin cậy",
    "hoàn toàn bí mật",
    "ngay lập tức, kịp thời",
    "đáng kể, rõ rệt",
    "tạm thời, nhất thời",
    "nhất quán, đều đặn",
    "toàn diện, thấu đáo",
    "chính xác tuyệt đối",
    "thường xuyên, định kỳ"
  ]
};

/**
 * Tự động tạo các biến thể đuôi hình thái (Morphological Derivations)
 * nếu từ chưa có trong danh mục cố định.
 */
export function generateAlgorithmicDerivations(word: string): string[] {
  const w = word.toLowerCase().trim();
  const results = new Set<string>();

  if (w.endsWith("e")) {
    const root = w.slice(0, -1);
    results.add(`${root}ing`);
    results.add(`${w}d`);
    results.add(`${root}ion`);
    results.add(`${root}ive`);
    results.add(`${root}able`);
    results.add(`${w}ment`);
  } else if (w.endsWith("y")) {
    const root = w.slice(0, -1);
    results.add(`${root}ies`);
    results.add(`${root}ied`);
    results.add(`${w}ing`);
    results.add(`${root}ication`);
    results.add(`${root}iable`);
  } else if (w.endsWith("tion") || w.endsWith("sion")) {
    const root = w.slice(0, -4);
    results.add(`${root}e`);
    results.add(`${w}al`);
    results.add(`${w}ally`);
    results.add(`${root}ing`);
  } else if (w.endsWith("ly")) {
    const root = w.slice(0, -2);
    results.add(root);
    results.add(`${root}ness`);
    results.add(`${root}able`);
  } else {
    results.add(`${w}ing`);
    results.add(`${w}ed`);
    results.add(`${w}s`);
    results.add(`${w}ly`);
    results.add(`${w}ment`);
    results.add(`${w}tion`);
    results.add(`${w}able`);
  }

  // Loại bỏ từ gốc và các từ quá ngắn
  results.delete(w);
  return Array.from(results).filter((item) => item.length >= 3);
}

/**
 * Sinh 3 đáp án tiếng Anh gây nhiễu (distractors) có tính tương đồng cao:
 * 1. Ưu tiên 1: Tra cứu ngân hàng từ nhìn hao hao / dễ gây nhầm lẫn (TOEIC Look-alikes / Confusables).
 * 2. Ưu tiên 2: Ứng dụng Từ điển Core Dictionary, Pool câu hỏi và ngân hàng TOEIC cùng loại từ,
 *               tính điểm khoảng cách Levenshtein và hình thái chữ viết.
 * 3. Hạn chế và LOẠI BỎ hoàn toàn các từ chung họ (word families) để đáp án bẫy tập trung vào ngữ nghĩa.
 */
export function generateEnglishDistractors(
  correctWord: string,
  posHint?: string,
  allPoolOrWords: Question[] | string[] = [],
  allowGenericFallback: boolean = true
): string[] {
  const target = correctWord.trim();
  const lowerTarget = target.toLowerCase();
  const resolvedPos = normalizePos(posHint) !== "other" ? normalizePos(posHint) : inferPosFromWord(target);

  const selectedDistractors = new Set<string>();

  // 1. Ưu tiên 1: Tra cứu ngân hàng từ nhìn hao hao / dễ gây nhầm lẫn (TOEIC Look-alike / Confusable Words)
  if (TOEIC_LOOKALIKE_WORDS[lowerTarget]) {
    for (const lookalike of TOEIC_LOOKALIKE_WORDS[lowerTarget]) {
      const lower = lookalike.toLowerCase().trim();
      if (lower !== lowerTarget && !isSameWordFamily(lowerTarget, lower)) {
        selectedDistractors.add(lookalike);
        if (selectedDistractors.size >= 3) break;
      }
    }
  }

  // 2. Ưu tiên 2: Ứng dụng Từ điển Core Dictionary & Ngân hàng TOEIC để tìm từ dễ gây nhầm lẫn (confusable words)
  if (selectedDistractors.size < 3) {
    const candidateMap = new Map<string, string>(); // word -> pos

    // 2.1 Từ vựng từ Core Dictionary (401 từ vựng kinh doanh Oxford / TOEIC)
    for (const entry of CORE_DICTIONARY_ENTRIES) {
      const w = entry.word.toLowerCase().trim();
      if (w !== lowerTarget && !selectedDistractors.has(w) && !isSameWordFamily(lowerTarget, w)) {
        candidateMap.set(w, entry.senses[0]?.posCode || "other");
      }
    }

    // 2.2 Từ vựng từ allPoolOrWords (pool câu hỏi hoặc danh sách từ trong học phần)
    if (Array.isArray(allPoolOrWords)) {
      for (const item of allPoolOrWords) {
        const raw = typeof item === "string" ? item : (item.word || item.question || "");
        const w = raw.toLowerCase().trim();
        if (w && w !== lowerTarget && !selectedDistractors.has(w) && !isSameWordFamily(lowerTarget, w)) {
          if (!candidateMap.has(w)) {
            const itemPos = typeof item === "object" && item.pos ? normalizePos(item.pos) : inferPosFromWord(w);
            candidateMap.set(w, itemPos);
          }
        }
      }
    }

    // 2.3 Từ vựng từ TOEIC_POS_WORDS cùng loại từ
    if (resolvedPos !== "other" && TOEIC_POS_WORDS[resolvedPos]) {
      for (const w of TOEIC_POS_WORDS[resolvedPos]) {
        const lower = w.toLowerCase().trim();
        if (lower !== lowerTarget && !selectedDistractors.has(lower) && !isSameWordFamily(lowerTarget, lower)) {
          if (!candidateMap.has(lower)) {
            candidateMap.set(lower, resolvedPos);
          }
        }
      }
    }

    // Tính điểm tương đồng / dễ nhầm lẫn (Confusable Score) cho từng ứng viên
    const scoredCandidates = Array.from(candidateMap.entries())
      .map(([cand, candPos]) => {
        let score = 0;
        const lev = levenshteinDistance(lowerTarget, cand);

        // Khoảng cách biên tập Levenshtein (1 ký tự khác biệt: rất dễ gây nhầm lẫn)
        if (lev === 1) score += 60;
        else if (lev === 2) score += 40;
        else if (lev === 3) score += 20;
        else if (lev > 4) score -= 15;

        // Chênh lệch độ dài ký tự
        const lenDiff = Math.abs(lowerTarget.length - cand.length);
        if (lenDiff === 0) score += 25;
        else if (lenDiff === 1) score += 15;
        else if (lenDiff === 2) score += 10;
        else score -= 15;

        // Trùng tiền tố / chữ cái đầu
        if (lowerTarget[0] === cand[0]) score += 25;
        if (lowerTarget.slice(0, 2) === cand.slice(0, 2)) score += 30;
        if (lowerTarget.length >= 3 && cand.length >= 3 && lowerTarget.slice(0, 3) === cand.slice(0, 3)) score += 35;

        // Trùng hậu tố / chữ cái cuối
        if (lowerTarget.slice(-1) === cand.slice(-1)) score += 15;
        if (lowerTarget.slice(-2) === cand.slice(-2)) score += 25;

        // Cùng loại từ (Part of Speech)
        if (resolvedPos !== "other" && candPos === resolvedPos) {
          score += 25;
        }

        return { word: cand, score };
      })
      .filter((item) => item.score > 35)
      .sort((a, b) => b.score - a.score);

    for (const item of scoredCandidates) {
      if (!Array.from(selectedDistractors).some((d) => isSameWordFamily(d, item.word))) {
        selectedDistractors.add(item.word);
        if (selectedDistractors.size >= 3) break;
      }
    }
  }

  // 3. Fallback: Nếu vẫn chưa đủ 3 từ, lấy các từ cùng POS từ Core Dictionary có độ dài gần nhất (đảm bảo KHÔNG cùng họ từ)
  if (allowGenericFallback && selectedDistractors.size < 3) {
    const fallbackCandidates = CORE_DICTIONARY_ENTRIES
      .map((e) => e.word.toLowerCase().trim())
      .filter(
        (w) =>
          w !== lowerTarget &&
          !selectedDistractors.has(w) &&
          !isSameWordFamily(lowerTarget, w)
      )
      .sort((a, b) => Math.abs(a.length - lowerTarget.length) - Math.abs(b.length - lowerTarget.length));

    for (const fb of fallbackCandidates) {
      if (!Array.from(selectedDistractors).some((d) => isSameWordFamily(d, fb))) {
        selectedDistractors.add(fb);
        if (selectedDistractors.size >= 3) break;
      }
    }
  }

  return Array.from(selectedDistractors).slice(0, 3);
}

/**
 * Ngân hàng nghĩa tiếng Việt chuẩn hóa của các từ TOEIC thường gặp và các từ nhìn dễ nhầm lẫn.
 * Dùng để trích xuất nghĩa tiếng Việt của các từ look-alikes làm đáp án gây nhiễu hóc búa.
 */
export const TOEIC_WORD_MEANINGS_VI: Record<string, string> = {
  // Nhóm 1: access / assess / excess / asset / assert
  access: "quyền truy cập, tiếp cận thông tin",
  assess: "đánh giá, thẩm định, ước lượng",
  excess: "sự dư thừa, vượt mức cho phép",
  asset: "tài sản, của cải, nguồn lực",
  assert: "khẳng định, quả quyết lập trường",

  // Nhóm 2: expand / expend / extend / expect / expense
  expand: "mở rộng, phát triển quy mô",
  expend: "tiêu dùng, chi xài ngân sách",
  extend: "kéo dài, gia hạn thời gian",
  expect: "trông chờ, kỳ vọng",
  expense: "chi phí, khoản chi tiêu",

  // Nhóm 3: confirm / conform / perform / inform / reform
  confirm: "xác nhận, chứng thực thông tin",
  conform: "tuân thủ, làm theo quy chuẩn",
  perform: "thực hiện, thi hành công việc",
  inform: "thông báo, báo tin tức",
  reform: "cải cách, đổi mới quy trình",

  // Nhóm 4: adopt / adapt / adept / admit
  adopt: "chấp thuận, thông qua, áp dụng",
  adapt: "thích nghi, điều chỉnh cho phù hợp",
  adept: "thành thạo, tinh thông, khéo léo",
  admit: "thừa nhận, cho phép gia nhập",

  // Nhóm 5: collaborate / corroborate / cooperate / elaborate
  collaborate: "cộng tác, hợp tác làm việc",
  corroborate: "chứng thực, củng cố bằng chứng",
  cooperate: "hợp tác, phối hợp thực hiện",
  elaborate: "giải thích chi tiết, tỉ mỉ",

  // Nhóm 6: affect / effect / afford / effort
  affect: "ảnh hưởng, tác động tiêu cực đến",
  effect: "hiệu lực, kết quả thực tế",
  afford: "có đủ khả năng chi trả",
  effort: "sự nỗ lực, cố gắng hết mình",

  // Nhóm 7: accept / except / aspect
  accept: "chấp nhận, đồng ý tiếp nhận",
  except: "ngoại trừ, không tính đến",
  aspect: "khía cạnh, phương diện xem xét",

  // Nhóm 8: eligible / illegible / negligible / electable
  eligible: "đủ điều kiện, đủ tư cách tham gia",
  illegible: "khó đọc, không thể đọc rõ",
  negligible: "không đáng kể, rất nhỏ",
  electable: "có thể được bầu chọn, tín nhiệm",

  // Nhóm 9: prescribe / subscribe / describe / inscribe
  prescribe: "kê đơn thuốc, quy định hướng dẫn",
  subscribe: "đăng ký, theo dõi dịch vụ định kỳ",
  describe: "miêu tả, mô tả chi tiết",
  inscribe: "khắc chữ, ghi tên lưu niệm",

  // Nhóm 10: proceed / precede / exceed / recede / succeed
  proceed: "tiếp tục, tiến hành làm tiếp",
  precede: "đi trước, diễn ra trước",
  exceed: "vượt quá hạn mức quy định",
  recede: "rút lui, giảm bớt dần",
  succeed: "thành công, kế vị tiếp nối",

  // Nhóm 11: assure / ensure / insure / reassure
  assure: "cam đoan, quả quyết với ai đó",
  ensure: "bảo đảm, chắc chắn rằng",
  insure: "mua bảo hiểm phòng ngừa",
  reassure: "trấn an, làm yên lòng",

  // Nhóm 12: inspire / expire / aspire / conspire
  inspire: "truyền cảm hứng, tạo động lực",
  expire: "hết hạn, mất hiệu lực",
  aspire: "khao khát, thiết tha đạt được",
  conspire: "đồng mưu, thông đồng ngầm",

  // Nhóm 13: respectful / respective / respectable
  respectful: "tôn trọng, lễ phép, kính trọng",
  respective: "tương ứng, riêng từng đối tượng",
  respectable: "đáng kính, đoan trang, đúng đắn",

  // Nhóm 14: sensitive / sensible / sensory
  sensitive: "nhạy cảm, dễ bị tác động",
  sensible: "hợp lý, biết điều, khôn ngoan",
  sensory: "thuộc về cảm giác, giác quan",

  // Nhóm 15: economic / economical / economy
  economic: "thuộc về kinh tế vĩ mô",
  economical: "tiết kiệm, chi tiêu hợp lý",
  economy: "nền kinh tế thị trường",

  // Nhóm 16: considerable / considerate / consistent / consolidate
  considerable: "đáng kể, to lớn về số lượng",
  considerate: "chu đáo, biết quan tâm người khác",
  consistent: "nhất quán, trước sau như một",
  consolidate: "củng cố, hợp nhất các bộ phận",

  // Nhóm 17: complement / compliment / component / complete
  complement: "bổ sung, làm cho trọn vẹn",
  compliment: "khen ngợi, lời ca tụng",
  component: "thành phần, linh kiện cấu tạo",
  complete: "hoàn thành, kết thúc đầy đủ",

  // Nhóm 18: stationary / stationery
  stationary: "đứng yên, bất động tại chỗ",
  stationery: "văn phòng phẩm, đồ dùng giấy bút",

  // Nhóm 19: personal / personnel
  personal: "thuộc về cá nhân, riêng tư",
  personnel: "đội ngũ nhân sự, công nhân viên",

  // Nhóm 20: adverse / averse / adversary
  adverse: "bất lợi, có hại, tiêu cực",
  averse: "không thích, ác cảm, phản đối",
  adversary: "đối thủ, phe đối lập",

  // Nhóm 21: eminent / imminent / prominent / permanent
  eminent: "xuất chúng, lỗi lạc, tài giỏi",
  imminent: "sắp xảy ra, cận kề trước mắt",
  prominent: "nổi bật, đáng chú ý nhất",
  permanent: "vĩnh viễn, lâu dài cố định",

  // Nhóm 22: council / counsel
  council: "hội đồng, ban ủy ban",
  counsel: "lời khuyên, tư vấn pháp lý",

  // Nhóm 23: principal / principle
  principal: "chính, chủ yếu / người đứng đầu",
  principle: "nguyên tắc, đạo lý nền tảng",

  // Nhóm 24: continuous / continual
  continuous: "liên tục không ngừng nghỉ",
  continual: "lặp đi lặp lại nhiều lần",

  // Nhóm 25: postpone / propose / suspend / cancel
  postpone: "hoãn lại, dời lịch hẹn",
  propose: "đề xuất ý kiến, kiến nghị",
  suspend: "tạm đình chỉ, tạm ngưng chức",
  cancel: "hủy bỏ hoàn toàn kế hoạch",

  // Nhóm 26: attract / contract / distract / extract
  attract: "thu hút, lôi cuốn khách hàng",
  contract: "hợp đồng giao kết thương mại",
  distract: "làm xao nhãng, mất tập trung",
  extract: "trích xuất, rút ra thông tin",

  // Nhóm 27: produce / reduce / introduce
  produce: "sản xuất, tạo ra hàng hóa",
  reduce: "cắt giảm, hạ thấp chi phí",
  introduce: "giới thiệu sản phẩm mới",

  // Nhóm 28: require / acquire / inquire
  require: "yêu cầu, đòi hỏi bắt buộc",
  acquire: "mua lại, thâu tóm doanh nghiệp",
  inquire: "hỏi thăm, yêu cầu giải đáp",

  // Nhóm 29: compete / complete / comply
  compete: "cạnh tranh, thi đua trên thị trường",
  comply: "tuân thủ theo quy định pháp luật",

  // Nhóm 30: negotiate / navigate / renovate
  negotiate: "thương lượng, đàm phán các điều khoản",
  navigate: "định vị, điều hướng lộ trình",
  renovate: "cải tạo, nâng cấp văn phòng",

  // Nhóm 31: invest / invent / investigate
  invest: "đầu tư vốn kinh doanh",
  invent: "phát minh, sáng chế kỹ thuật",
  investigate: "điều tra, kiểm tra sai phạm",

  // Nhóm 32: submit / permit / commit
  submit: "nộp tài liệu, trình văn bản",
  permit: "cho phép, cấp giấy phép",
  commit: "cam kết, tận tâm cống hiến",

  // Nhóm 33: coordinate / cooperate / subordinate
  coordinate: "điều phối, sắp xếp công việc",
  subordinate: "cấp dưới, nhân viên thuộc quyền",

  // Nhóm 34: terminate / determine / nominate
  terminate: "chấm dứt hợp đồng lao động",
  determine: "xác định, quyết định dứt khoát",
  nominate: "đề cử, bổ nhiệm nhân sự",

  // Nhóm 35: budget / target
  budget: "ngân sách chi tiêu dự kiến",
  target: "mục tiêu doanh số đề ra",

  // Nhóm 36: revenue / venue
  revenue: "doanh thu, tổng tiền thu được",
  venue: "địa điểm tổ chức sự kiện",

  // Nhóm 37: warranty / guarantee
  warranty: "phiếu bảo hành sửa chữa",
  guarantee: "sự cam đoan, giấy bảo lãnh chất lượng",

  // Nhóm 38: facility / faculty
  facility: "cơ sở vật chất, trang thiết bị máy móc",
  faculty: "ban giảng viên, khoa chuyên môn",

  // Nhóm 39: deadline / timeline / guideline
  deadline: "hạn chót phải hoàn thành",
  timeline: "tiến độ, mốc thời gian công việc",
  guideline: "hướng dẫn, chỉ dẫn quy trình"
};

/**
 * Sinh 3 đáp án tiếng Việt gây nhiễu (distractors) có tính tương đồng cao:
 * 1. Ưu tiên 1: Lấy nghĩa tiếng Việt của các từ nhìn hao hao giống nhau với targetWord (TOEIC Look-alikes).
 * 2. Ưu tiên 2: Tìm các từ nhìn tương đồng trong bài học của học viên và lấy nghĩa của chúng.
 * 3. Ưu tiên 3: Lấy nghĩa tiếng Việt của các từ cùng Part of Speech trong bài học.
 * 4. Ưu tiên 4: Bổ sung từ ngân hàng nghĩa tiếng Việt TOEIC cùng loại từ (hành động vs tính chất vs sự việc).
 */
export function generateVietnameseDistractors(
  correctMeaning: string,
  posHint: string | undefined,
  allPool: Question[],
  targetWord?: string,
  customDistractorWords?: string[]
): string[] {
  const targetMean = correctMeaning.trim();
  const lowerMean = targetMean.toLowerCase();
  const resolvedPos =
    normalizePos(posHint) !== "other"
      ? normalizePos(posHint)
      : inferPosFromWord(targetWord || "");

  const selectedDistractors = new Set<string>();

  // 1. Ưu tiên 1: Tra cứu nghĩa tiếng Việt từ customDistractorWords (do AI Prompt sinh ra hoặc từ vựng có sẵn) nếu có
  if (customDistractorWords && customDistractorWords.length > 0) {
    for (const cdw of customDistractorWords) {
      const clean = (cdw || "").trim();
      if (!clean) continue;
      const vi = TOEIC_WORD_MEANINGS_VI[clean.toLowerCase()] || clean;
      if (vi && vi.toLowerCase() !== lowerMean && !selectedDistractors.has(vi)) {
        selectedDistractors.add(vi);
        if (selectedDistractors.size >= 3) break;
      }
    }
  }

  // 2. Ưu tiên 2: Lấy nghĩa tiếng Việt của các từ nhìn hao hao giống nhau với targetWord (TOEIC Look-alikes)
  if (selectedDistractors.size < 3 && targetWord) {
    const cleanTargetWord = targetWord.toLowerCase().trim();
    const lookalikes = TOEIC_LOOKALIKE_WORDS[cleanTargetWord];
    if (lookalikes && lookalikes.length > 0) {
      for (const lw of lookalikes) {
        const viMeaning = TOEIC_WORD_MEANINGS_VI[lw.toLowerCase()];
        if (
          viMeaning &&
          viMeaning.toLowerCase() !== lowerMean &&
          !selectedDistractors.has(viMeaning)
        ) {
          selectedDistractors.add(viMeaning);
          if (selectedDistractors.size >= 3) break;
        }
      }
    }
  }

  // 3. Ưu tiên 3: Tìm các từ trong allPool có độ tương đồng mặt chữ cao nhất với targetWord và lấy nghĩa tiếng Việt của chúng
  if (selectedDistractors.size < 3 && targetWord) {
    const cleanTargetWord = targetWord.toLowerCase().trim();
    const scoredPoolQuestions = allPool
      .filter((q) => {
        const w = (q.word || q.question || "").toLowerCase().trim();
        const m = getMeaningFromQuestion(q).trim();
        return (
          w &&
          w !== cleanTargetWord &&
          m &&
          m.toLowerCase() !== lowerMean &&
          !selectedDistractors.has(m)
        );
      })
      .map((q) => {
        const w = (q.word || q.question || "").toLowerCase().trim();
        const m = getMeaningFromQuestion(q).trim();
        return {
          meaning: m,
          score: calculateLookAlikeScore(cleanTargetWord, w)
        };
      })
      .filter((item) => item.score > 25)
      .sort((a, b) => b.score - a.score);

    for (const item of scoredPoolQuestions) {
      selectedDistractors.add(item.meaning);
      if (selectedDistractors.size >= 3) break;
    }
  }

  // 4. Ưu tiên 4: Lấy các nghĩa cùng POS từ trong pool của bài học
  if (selectedDistractors.size < 3) {
    const poolMeaningsSamePos = allPool
      .filter((q) => {
        const m = getMeaningFromQuestion(q).trim();
        if (!m || m.toLowerCase() === lowerMean) return false;
        const qPos =
          normalizePos(q.pos) !== "other"
            ? normalizePos(q.pos)
            : inferPosFromWord(q.word || q.question || "");
        return qPos === resolvedPos;
      })
      .map((q) => getMeaningFromQuestion(q).trim());

    // Xáo trộn
    for (let i = poolMeaningsSamePos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [poolMeaningsSamePos[i], poolMeaningsSamePos[j]] = [
        poolMeaningsSamePos[j],
        poolMeaningsSamePos[i]
      ];
    }

    for (const m of poolMeaningsSamePos) {
      if (!selectedDistractors.has(m) && m.toLowerCase() !== lowerMean) {
        selectedDistractors.add(m);
        if (selectedDistractors.size >= 3) break;
      }
    }
  }

  // 5. Ưu tiên 5: Bổ sung từ ngân hàng nghĩa tiếng Việt TOEIC cùng POS
  if (
    selectedDistractors.size < 3 &&
    resolvedPos !== "other" &&
    TOEIC_POS_MEANINGS[resolvedPos]
  ) {
    const bankMeanings = [...TOEIC_POS_MEANINGS[resolvedPos]];
    for (let i = bankMeanings.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bankMeanings[i], bankMeanings[j]] = [bankMeanings[j], bankMeanings[i]];
    }

    for (const bm of bankMeanings) {
      if (bm.toLowerCase() !== lowerMean && !selectedDistractors.has(bm)) {
        selectedDistractors.add(bm);
        if (selectedDistractors.size >= 3) break;
      }
    }
  }

  // 6. Fallback: Lấy các nghĩa khác trong pool bất kể POS
  if (selectedDistractors.size < 3) {
    const otherPoolMeanings = allPool
      .map((q) => getMeaningFromQuestion(q).trim())
      .filter((m) => m && m.toLowerCase() !== lowerMean && !selectedDistractors.has(m));

    for (const m of otherPoolMeanings) {
      selectedDistractors.add(m);
      if (selectedDistractors.size >= 3) break;
    }
  }

  // 7. Fallback ngân hàng tổng quát nếu vẫn chưa đủ 3
  const generalMeanings = [
    "cộng tác, hợp tác làm việc",
    "đáng tin cậy, chắc chắn",
    "hoãn lại, dời lịch hẹn",
    "quy trình, trình tự thực hiện",
    "thương lượng, đàm phán hợp đồng",
    "linh hoạt, dễ điều chỉnh"
  ];
  for (const gm of generalMeanings) {
    if (selectedDistractors.size >= 3) break;
    if (gm.toLowerCase() !== lowerMean && !selectedDistractors.has(gm)) {
      selectedDistractors.add(gm);
    }
  }

  return Array.from(selectedDistractors).slice(0, 3);
}
