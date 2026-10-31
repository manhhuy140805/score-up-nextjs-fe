/**
 * AI Prompts hỗ trợ người dùng chuyển đổi dữ liệu thô (tài liệu, đề thi, danh sách từ vựng)
 * sang định dạng chuẩn hóa để dán vào Smart Parser của ScoreUp TOEIC.
 */

export const AI_SMART_EXAM_PROMPT = `Bạn là một chuyên gia khảo thí và biên soạn đề thi TOEIC. Hãy giúp tôi:
1. Gợi ý 1 Tên bài thi (Title) chuyên nghiệp, hấp dẫn và 1 Mô tả ngắn (Description) 1-2 câu tóm tắt trọng tâm đề thi.
2. Chuyển đổi toàn bộ danh sách câu hỏi / bài tập / ghi chú thô dưới đây thành định dạng chuẩn hóa để tôi có thể dán trực tiếp vào hệ thống học TOEIC.

--- CẤU TRÚC PHẢN HỒI YÊU CẦU ---
[GỢI Ý TÊN VÀ MÔ TẢ ĐỀ THI]
Tên đề thi: [Gợi ý tên ngắn gọn, rõ chủ đề, ví dụ: 30 Câu Trắc Nghiệm Part 5 - Trọng Tâm Liên Từ & Giới Từ TOEIC]
Mô tả: [Gợi ý mô tả 1-2 câu tóm tắt kiến thức, ví dụ: Bộ câu hỏi tổng hợp các bẫy ngữ pháp liên từ và giới từ thường gặp nhất trong đề thi TOEIC thật.]

[NỘI DUNG ĐỀ THI ĐỂ DÁN VÀO SMART PARSER]
(Bắt buộc tuân thủ định dạng cho từng câu dưới đây)
[Số thứ tự]. [Nội dung câu hỏi tiếng Anh có chỗ trống ______]
A. [Lựa chọn A]
B. [Lựa chọn B]
C. [Lựa chọn C]
D. [Lựa chọn D]
Đáp án: [A hoặc B hoặc C hoặc D]
Giải thích: [Giải thích chi tiết ngữ pháp, cấu trúc câu, từ vựng và dịch nghĩa toàn bộ câu sang tiếng Việt]

--- VÍ DỤ MẪU CHUẨN ---
1. The management decided to ______ the annual shareholders meeting until next Friday.
A. postpone
B. postponement
C. postponing
D. postponed
Đáp án: A
Giải thích: Cần một động từ nguyên mẫu theo cấu trúc "decide to + V-inf". "Postpone" có nghĩa là hoãn lại. Dịch: Ban quản lý đã quyết định hoãn cuộc họp cổ đông thường niên cho đến thứ Sáu tuần tới.

2. All department managers must submit their budget proposals ______ the end of the current quarter.
A. by
B. during
C. while
D. until
Đáp án: A
Giải thích: "by + mốc thời gian" mang ý nghĩa hạn chót (trước hoặc muộn nhất là thời điểm đó). Dịch: Tất cả các trưởng bộ phận phải nộp đề xuất ngân sách trước khi kết thúc quý hiện tại.

--- DƯỚI ĐÂY LÀ DỮ LIỆU THÔ CỦA TÔI ---
(Hãy dán nội dung câu hỏi / đề thi thô của bạn vào đây)`;

export const AI_BATCH_VOCAB_PROMPT = `Bạn là một trợ lý ngôn ngữ tiếng Anh chuyên ngành luyện thi TOEIC. Hãy giúp tôi:
1. Gợi ý 1 Tên bộ từ vựng / bài thi (Title) và 1 Mô tả ngắn (Description) 1-2 câu tóm tắt chủ đề từ vựng.
2. Chuyển đổi toàn bộ danh sách từ vựng / ghi chú thô dưới đây thành danh sách từ vựng chuẩn hóa để nhập hàng loạt vào hệ thống ScoreUp TOEIC.
3. QUAN TRỌNG: Với mỗi từ vựng, hãy tạo 3 đáp án gây nhiễu (distractors) bằng tiếng Anh có độ tương đồng cao: Ưu tiên các từ nhìn hao hao giống nhau, dễ gây nhầm lẫn về mặt chính tả/phát âm trong đề thi TOEIC (ví dụ: collaborate/corroborate/cooperate/elaborate, access/assess/excess, expand/expend/extend, adopt/adapt/adept) HOẶC các biến thể cùng họ từ (như postpone/postponement/postponing) để học viên phải phân vân suy nghĩ kỹ.

--- CẤU TRÚC PHẢN HỒI YÊU CẦU ---
[GỢI Ý TÊN VÀ MÔ TẢ BỘ TỪ VỰNG]
Tên bài thi / học phần: [Gợi ý tên ngắn gọn, ví dụ: 50 Từ Vựng TOEIC Chủ Đề Hợp Đồng & Thương Lượng (Contracts & Negotiations)]
Mô tả: [Gợi ý mô tả 1-2 câu, ví dụ: Trọn bộ từ vựng cốt lõi, loại từ và câu ví dụ thực tế về đàm phán hợp đồng thương mại trong môi trường công sở.]

[DANH SÁCH TỪ VỰNG ĐỂ DÁN VÀO SMART PARSER]
(Bắt buộc mỗi dòng một từ theo cấu trúc chuẩn 6 phần phân tách bằng dấu " - ":
[Từ vựng] - [Loại từ: n/v/adj/adv] - [Nghĩa tiếng Việt] - [3 Từ gây nhiễu nhìn giống nhau hoặc cùng họ từ phân cách bằng dấu phẩy] - [Câu ví dụ tiếng Anh] - [Dịch nghĩa câu ví dụ])

--- VÍ DỤ MẪU CHUẨN ---
collaborate - v - cộng tác, hợp tác - corroborate, cooperate, elaborate - We need to collaborate with the marketing team. - Chúng ta cần hợp tác với đội ngũ tiếp thị.
access - n - sự truy cập, quyền tiếp cận - assess, excess, asset - All staff members have access to the resource center. - Mọi nhân viên đều có quyền truy cập vào trung tâm tài nguyên.
expand - v - mở rộng, phát triển - expend, extend, expect - The company plans to expand into international markets. - Công ty dự kiến mở rộng ra các thị trường quốc tế.
postpone - v - hoãn lại, dời lịch - postponement, postponing, postponed - The management decided to postpone the annual meeting. - Ban quản lý đã quyết định hoãn cuộc họp thường niên.
confirm - v - xác nhận, chứng thực - conform, perform, inform - Please confirm your flight reservation before tomorrow. - Vui lòng xác nhận thông tin đặt chỗ chuyến bay trước ngày mai.
eligible - adj - đủ điều kiện, thích hợp - illegible, negligible, electable - Only full-time employees are eligible for the bonus. - Chỉ nhân viên toàn thời gian mới đủ điều kiện nhận tiền thưởng.
efficient - adj - có hiệu quả, năng suất - efficiency, efficiently, ineffective - The new software makes our work more efficient. - Phần mềm mới giúp công việc của chúng ta hiệu quả hơn.

--- DƯỚI ĐÂY LÀ DANH SÁCH TỪ VỰNG THÔ CỦA TÔI ---
(Hãy dán danh sách từ vựng / tài liệu của bạn vào đây)`;

export interface VocabPromptItem {
  word: string;
  meaning: string;
  pos?: string;
}

/**
 * Helper to build a clean, structured prompt for generating a reading passage
 * incorporating all target vocabulary words. Useful both as Groq prompt and as
 * fallback for external AI tools (ChatGPT, Claude, Gemini).
 */
export function buildFallbackPrompt(vocabs: VocabPromptItem[], topic?: string, level: string = "A1-B2"): string {
  const vocabLines = vocabs
    .map((v, i) => `${i + 1}. **${v.word}**${v.pos ? ` (${v.pos})` : ""}: ${v.meaning}`)
    .join("\n");

  const topicSection = topic?.trim()
    ? `Topic / Context: ${topic.trim()}\n`
    : "Topic / Context: Workplace, Office Life, or Everyday Communication\n";

  return `You are an expert English teacher who creates reading passages for English learners at CEFR level ${level}. Generate an engaging, clear reading passage of 200-350 words that smoothly incorporates ALL of the provided vocabulary words.

${topicSection}
Target Vocabulary words to incorporate:
${vocabLines}

CRITICAL LANGUAGE LEVEL & PEDAGOGICAL RULES:
1. 100% COMPLETE VOCABULARY INCLUSION MANDATE:
   - You MUST explicitly incorporate EVERY SINGLE target vocabulary word and phrase from the list into the passage.
   - Do NOT skip, omit, or replace ANY word or phrase. If there are N words in the list, all N words must appear naturally in the story.
2. TARGET CEFR LEVEL: ${level} (Accessible English).
   - NOTE: CEFR levels (A1, A2, B1, B2) regulate VOCABULARY ACCESSIBILITY and sentence length. They DO NOT permit relaxed, simplified, or incomplete grammar.
3. UNIVERSAL GRAMMAR COMPLETENESS MANDATE (STRICTLY REQUIRED FOR ALL LEVELS):
   - REGARDLESS OF THE CEFR LEVEL (A1, A2, B1, or B2), EVERY SINGLE SENTENCE MUST BE 100% GRAMMATICALLY COMPLETE AND FLAWLESS.
   - Absolutely NO sentence fragments, NO telegraphic English, NO missing auxiliary verbs, and NO broken phrasing.
   - Complete Clause Structure: Every sentence must contain a clear subject and fully conjugated predicate with proper objects/complements.
   - Subject-Verb Agreement: In the present simple tense, third-person singular subjects ('he', 'she', 'it', 'Anna', 'the manager', singular nouns) MUST ALWAYS conjugate verbs with '-s' or '-es' (e.g., 'Anna comes to work and sits', 'She opens her computer and starts', 'The manager hands out papers', 'She takes notes').
   - Coordinated Verbs: When two verbs share a singular subject via 'and', BOTH verbs must carry proper inflection (e.g., 'she arrives and greets', 'he reads and explains').
   - Consistency: Maintain clear and consistent verb tenses throughout the narrative.
   - Complete Articles & Prepositions: Always use proper articles ('a', 'an', 'the') and prepositions ('at', 'in', 'on', 'with', 'for').
   - Punctuation & Spacing: Strict adherence to standard punctuation spacing (always a space after period/comma: 'window. She', NEVER 'window.She').
4. Keep ALL background and surrounding words strictly at CEFR A1 to B2 level. Use common, everyday English words and straightforward sentence structures.
5. DO NOT use overly complex, rare, or academic C1/C2 words.
6. The ONLY words that should challenge the learner are the target vocabulary items provided in the list above.
7. Create 3 to 4 clear paragraphs separated by \\n\\n.
8. Return ONLY valid JSON (without markdown fences or surrounding text) in the following format:
{
  "title": "Clear, engaging title for the passage",
  "content": "Full reading passage with paragraphs separated by \\n\\n",
  "summary": "2-3 sentences summarizing the main points of the passage",
  "targetWords": ["word1", "word2"]
}`;
}

