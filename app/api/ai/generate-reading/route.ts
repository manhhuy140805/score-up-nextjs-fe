import { NextRequest, NextResponse } from "next/server";

import { buildFallbackPrompt, type VocabPromptItem } from "@/lib/prompts";
import {
  checkAiRateLimit,
  rollbackAiRateLimit,
  getClientIdentifier,
  applyRateLimitHeaders,
} from "@/lib/rateLimit";
import { GROQ_AI_MODELS } from "@/lib/aiModels";
import { checkPromptSafety } from "@/lib/promptGuard";

export const dynamic = "force-dynamic";

export type VocabItemInput = VocabPromptItem;
export { buildFallbackPrompt };

// In-memory cache of the last verified working model on this Groq instance
let lastWorkingModel: string = GROQ_AI_MODELS.TEXT_REASONING.id;

function cleanArticleContent(rawText: string): string {
  if (!rawText) return "";
  let text = rawText.trim();
  // Ensure space after punctuation (periods, commas, semicolons, exclamation marks, question marks) when followed by alphanumeric
  text = text.replace(/([.?!;:])([A-Za-z0-9])/g, "$1 $2");
  // Normalize spaces
  text = text.replace(/[ \t]+/g, " ");
  // Ensure paragraphs are cleanly separated by double newlines
  text = text.replace(/\n\s*\n\s*\n+/g, "\n\n");
  return text.trim();
}

function buildUserPrompt(vocabs: VocabItemInput[], topic?: string, level: string = "A1-B2"): string {
  const vocabLines = vocabs
    .map((v, i) => `${i + 1}. ${v.word}${v.pos ? ` (${v.pos})` : ""}: ${v.meaning}`)
    .join("\n");

  const topicSection = topic?.trim() ? `Topic / Situation: ${topic.trim()}\n` : "";

  return `Write an engaging, clear reading passage of 200-350 words incorporating ALL of the target vocabulary words listed below.

${topicSection}Target Vocabulary Words (MUST be included naturally):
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
4. SURROUNDING VOCABULARY RESTRICTION: Keep ALL surrounding/background words and context strictly at CEFR A1 to B2 level. Use common, everyday English words and straightforward sentence structures.
5. DO NOT use overly dense, rare, or complex academic C1/C2 words (avoid words like 'paradigm', 'bottleneck', 'screening', 'governance', 'plagued', 'hyper-connected', 'diversification', 'contingency').
6. The ONLY vocabulary words that should challenge the learner are the target vocabulary items provided in the list above.
7. Create 3 to 4 clear paragraphs separated by \\n\\n.

Output strictly valid JSON with the following structure:
{
  "title": string,
  "content": string,
  "summary": string,
  "targetWords": string[]
}`;
}

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  const { topic, vocabs, level, userId } = body || {};
  const targetLevel = typeof level === "string" && level.trim() ? level.trim() : "A1-B2";

  if (!Array.isArray(vocabs) || vocabs.length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: "Danh sách từ vựng không được để trống.",
      },
      { status: 400 }
    );
  }

  const cleanedVocabs: VocabItemInput[] = vocabs
    .filter((item: any) => item && typeof item.word === "string" && item.word.trim().length > 0)
    .map((item: any) => ({
      word: String(item.word).trim(),
      meaning: String(item.meaning || "").trim(),
      pos: item.pos ? String(item.pos).trim() : undefined,
    }));

  if (cleanedVocabs.length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: "Danh sách từ vựng không chứa từ hợp lệ.",
      },
      { status: 400 }
    );
  }

  const promptFallback = buildFallbackPrompt(cleanedVocabs, topic, targetLevel);

  // 1. RATE LIMIT CHECK: 3 requests / minute, 30 requests / day
  const identifier = getClientIdentifier(request, userId);
  const rateLimitResult = checkAiRateLimit(identifier, {
    limitPerMinute: 3,
    limitPerDay: 30,
  });

  if (!rateLimitResult.allowed) {
    const rateLimitResponse = NextResponse.json(
      {
        success: false,
        error: rateLimitResult.errorMessage,
        promptFallback,
        rateLimit: {
          limitMinute: rateLimitResult.limitMinute,
          remainingMinute: rateLimitResult.remainingMinute,
          limitDay: rateLimitResult.limitDay,
          remainingDay: rateLimitResult.remainingDay,
          retryAfterSeconds: rateLimitResult.retryAfterSeconds,
          period: rateLimitResult.period,
        },
      },
      { status: 429 }
    );
    applyRateLimitHeaders(rateLimitResponse.headers, rateLimitResult);
    return rateLimitResponse;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();

  // If GROQ_API_KEY is not configured, roll back rate limit and return status 400 with fallback prompt
  if (!apiKey) {
    rollbackAiRateLimit(identifier);
    return NextResponse.json(
      {
        success: false,
        error:
          "Chưa cấu hình GROQ_API_KEY trong file .env.local. Bạn có thể sao chép prompt dưới đây để tạo bài đọc trên ChatGPT/Gemini.",
        promptFallback,
      },
      { status: 400 }
    );
  }

  // 2. PROMPT GUARD CHECK: Llama Prompt Guard 2 (86M) & Heuristic filtering
  // Aggregate user-provided free-text inputs: topic and vocabs
  const textToCheck = [
    typeof topic === "string" ? topic.trim() : "",
    ...cleanedVocabs.slice(0, 20).map((v) => `${v.word}: ${v.meaning}`),
  ]
    .filter(Boolean)
    .join("\n");

  const guardResult = await checkPromptSafety(textToCheck, apiKey);
  if (!guardResult.isSafe) {
    rollbackAiRateLimit(identifier);
    return NextResponse.json(
      {
        success: false,
        error:
          guardResult.reason ||
          "Chủ đề hoặc nội dung bạn nhập chứa các chỉ dẫn không hợp lệ. Vui lòng nhập chủ đề tiếng Anh hoặc ngữ cảnh TOEIC thông thường.",
        promptFallback,
      },
      { status: 400 }
    );
  }

  const envModel = process.env.GROQ_MODEL?.trim();
  const rawCandidateModels = [
    envModel,
    lastWorkingModel,
    GROQ_AI_MODELS.TEXT_REASONING.id,
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
  ].filter(Boolean) as string[];

  // Deduplicate while preserving order
  const candidateModels = Array.from(new Set(rawCandidateModels));

  try {
    let lastErrorStatus = 500;
    let lastErrorBody = "";
    let groqData: any = null;

    for (const modelName of candidateModels) {
      try {
        const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              {
                role: "system",
                content:
                  "You are an expert English language educator and senior copy editor. An absolute universal rule for all reading texts you write is 100% full grammatical completeness and flawless syntax, regardless of the learner level (A1, A2, B1, or B2). Lower levels use simpler vocabulary and shorter sentences, but EVERY sentence must have complete grammatical structure, full clauses, pristine subject-verb agreement (especially third-person singular -s/-es), complete articles/prepositions, and standard punctuation. Never produce broken, telegraphic, or grammatically incomplete English.",
              },
              {
                role: "user",
                content: buildUserPrompt(cleanedVocabs, topic, targetLevel),
              },
            ],
            response_format: { type: "json_object" },
            temperature: 0.3,
          }),
        });

        if (groqResponse.ok) {
          groqData = await groqResponse.json();
          lastWorkingModel = modelName;
          break;
        }

        lastErrorStatus = groqResponse.status;
        lastErrorBody = await groqResponse.text();
        console.warn(`Groq model ${modelName} returned status ${groqResponse.status}, trying next model if available...`);
      } catch (callErr) {
        console.warn(`Groq model ${modelName} failed with error:`, callErr);
      }
    }

    if (!groqData) {
      console.error("All Groq models failed. Last status:", lastErrorStatus, lastErrorBody);
      // Roll back user quota on upstream provider failure
      rollbackAiRateLimit(identifier);
      return NextResponse.json(
        {
          success: false,
          error: `Groq AI phản hồi lỗi (${lastErrorStatus}). Bạn có thể sao chép prompt dưới đây để tự tạo bài đọc.`,
          promptFallback,
        },
        { status: 502 }
      );
    }

    let rawContent: string = groqData?.choices?.[0]?.message?.content?.trim() || "";

    // Strip markdown code fences if present
    if (rawContent.startsWith("```")) {
      rawContent = rawContent.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }

    let parsed: any;
    try {
      parsed = JSON.parse(rawContent);
    } catch (parseError) {
      console.error("Failed to parse Groq response as JSON:", rawContent, parseError);
      rollbackAiRateLimit(identifier);
      return NextResponse.json(
        {
          success: false,
          error: "Không thể phân tích cú pháp phản hồi từ Groq AI.",
          promptFallback,
        },
        { status: 500 }
      );
    }

    if (!parsed || typeof parsed.title !== "string" || typeof parsed.content !== "string") {
      rollbackAiRateLimit(identifier);
      return NextResponse.json(
        {
          success: false,
          error: "Phản hồi từ Groq AI thiếu tiêu đề hoặc nội dung bài viết.",
          promptFallback,
        },
        { status: 500 }
      );
    }

    const targetWords: string[] =
      Array.isArray(parsed.targetWords) && parsed.targetWords.length > 0
        ? parsed.targetWords.map((w: any) => String(w).trim()).filter(Boolean)
        : cleanedVocabs.map((v) => v.word);

    const successResponse = NextResponse.json({
      success: true,
      article: {
        title: parsed.title.trim(),
        content: cleanArticleContent(parsed.content),
        summary: typeof parsed.summary === "string" ? cleanArticleContent(parsed.summary) : "",
        targetWords,
        generatedBy: "groq",
      },
      rateLimit: {
        limitMinute: rateLimitResult.limitMinute,
        remainingMinute: rateLimitResult.remainingMinute,
        limitDay: rateLimitResult.limitDay,
        remainingDay: rateLimitResult.remainingDay,
      },
    });

    applyRateLimitHeaders(successResponse.headers, rateLimitResult);
    return successResponse;
  } catch (error: any) {
    console.error("Error generating reading article via Groq:", error);
    rollbackAiRateLimit(identifier);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Đã xảy ra lỗi khi tạo bài đọc với AI.",
        promptFallback,
      },
      { status: 500 }
    );
  }
}
