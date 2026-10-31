import { NextRequest, NextResponse } from "next/server";
import {
  checkAiRateLimit,
  rollbackAiRateLimit,
  getClientIdentifier,
  applyRateLimitHeaders,
} from "@/lib/rateLimit";
import { GROQ_AI_MODELS } from "@/lib/aiModels";
import { checkPromptSafety } from "@/lib/promptGuard";

export const dynamic = "force-dynamic";

let lastWorkingModel: string = GROQ_AI_MODELS.TEXT_REASONING.id;

export async function POST(request: NextRequest) {
  let body: {
    word?: string;
    pos?: string;
    meaning?: string;
    count?: number;
    existingDistractors?: unknown[];
  } | null = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu yêu cầu không hợp lệ.", distractors: [] },
      { status: 400 }
    );
  }

  const { word, pos, meaning, count = 3, existingDistractors = [] } = body || {};

  const cleanWord = typeof word === "string" ? word.trim() : "";
  if (!cleanWord) {
    return NextResponse.json(
      { success: false, error: "Từ vựng (word) là bắt buộc.", distractors: [] },
      { status: 400 }
    );
  }

  const neededCount = Math.min(Math.max(Number(count) || 3, 1), 3);
  const existingList = Array.isArray(existingDistractors)
    ? existingDistractors.map((d: unknown) => String(d).trim().toLowerCase()).filter(Boolean)
    : [];

  const identifier = getClientIdentifier(request);
  const rateLimitResult = checkAiRateLimit(identifier, {
    limitPerMinute: 10,
    limitPerDay: 100,
  });

  if (!rateLimitResult.allowed) {
    const rateLimitResponse = NextResponse.json(
      {
        success: false,
        error: rateLimitResult.errorMessage,
        distractors: [],
      },
      { status: 429 }
    );
    applyRateLimitHeaders(rateLimitResponse.headers, rateLimitResult);
    return rateLimitResponse;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    rollbackAiRateLimit(identifier);
    return NextResponse.json(
      {
        success: false,
        error: "Chưa cấu hình GROQ_API_KEY trong file .env.local",
        distractors: [],
      },
      { status: 200 }
    );
  }

  // Prompt guard check
  const textToCheck = `${cleanWord} ${typeof pos === "string" ? pos : ""} ${typeof meaning === "string" ? meaning : ""}`.trim();
  const guardResult = await checkPromptSafety(textToCheck, apiKey);
  if (!guardResult.isSafe) {
    rollbackAiRateLimit(identifier);
    return NextResponse.json(
      {
        success: false,
        error: guardResult.reason || "Nội dung từ vựng không hợp lệ.",
        distractors: [],
      },
      { status: 400 }
    );
  }

  const candidateModels = Array.from(
    new Set([
      process.env.GROQ_MODEL?.trim(),
      lastWorkingModel,
      GROQ_AI_MODELS.TEXT_REASONING.id,
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
    ].filter(Boolean) as string[])
  );

  const prompt = `You are an expert TOEIC test creator.
Generate exactly ${neededCount} tricky English distractor words for the target word "${cleanWord}"${pos ? ` (Part of speech: ${pos})` : ""}${meaning ? ` (Meaning: ${meaning})` : ""}.
STRICT RULES:
1. Distractors MUST have the same part of speech (${pos || "matching target word"}).
2. Distractors MUST NOT be in the same word family as "${cleanWord}" (no inflections or derivations like -tion, -ing, -ed, -ly of the same root).
3. Distractors should look or sound similar, or be common confusable words in TOEIC exams.
${existingList.length > 0 ? `4. Do NOT include any of these words: ${existingList.join(", ")}.\n` : ""}
Output strictly valid JSON with this format:
{
  "distractors": ["word1", "word2"]
}`;

  let groqData: {
    choices?: Array<{ message?: { content?: string } }>;
  } | null = null;
  let lastErrorStatus = 500;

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
              content: "You are an expert TOEIC question creator. Output ONLY valid JSON containing an array of distractor words.",
            },
            {
              role: "user",
              content: prompt,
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
      console.warn(`Groq model ${modelName} returned status ${groqResponse.status}`);
    } catch (err) {
      console.warn(`Groq model ${modelName} failed:`, err);
    }
  }

  if (!groqData) {
    rollbackAiRateLimit(identifier);
    return NextResponse.json(
      {
        success: false,
        error: `Groq AI phản hồi lỗi (${lastErrorStatus})`,
        distractors: [],
      },
      { status: 502 }
    );
  }

  let rawContent: string = groqData?.choices?.[0]?.message?.content?.trim() || "";
  if (rawContent.startsWith("```")) {
    rawContent = rawContent.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(rawContent);
  } catch (err) {
    console.error("Failed to parse Groq distractor response:", rawContent, err);
    return NextResponse.json(
      {
        success: false,
        error: "Không thể phân tích phản hồi từ AI",
        distractors: [],
      },
      { status: 500 }
    );
  }

  let words: unknown[] = [];
  if (
    parsed &&
    typeof parsed === "object" &&
    "distractors" in parsed &&
    Array.isArray((parsed as { distractors: unknown[] }).distractors)
  ) {
    words = (parsed as { distractors: unknown[] }).distractors;
  } else if (Array.isArray(parsed)) {
    words = parsed;
  }

  const cleanWords = words
    .map((w: unknown) => (typeof w === "string" ? w.trim() : ""))
    .filter((w) => w && w.toLowerCase() !== cleanWord.toLowerCase() && !existingList.includes(w.toLowerCase()))
    .slice(0, neededCount);

  return NextResponse.json({
    success: true,
    distractors: cleanWords,
    tier: "ai",
  });
}
