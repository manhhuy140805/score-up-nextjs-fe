import { Question, StudyMode } from "@/types";
import { TransformedQuestion } from "../types";
import {
  getMeaningFromQuestion,
  getCompletedQuestion,
  getOptionText
} from "./textHelpers";
import {
  generateEnglishDistractors,
  generateVietnameseDistractors,
} from "./distractorGenerator";

function buildViEnMcQuestion(
  q: Question,
  allPool: Question[],
): TransformedQuestion {
  const correctWord = q.word || q.question;
  const vietnameseMeaning = getMeaningFromQuestion(q);

  let pickedDistractors: string[] = [];
  if (q.distractors && q.distractors.length >= 3) {
    pickedDistractors = q.distractors.slice(0, 3);
  } else {
    pickedDistractors = generateEnglishDistractors(
      correctWord,
      q.pos,
      allPool,
    );
  }

  const optionsArray = [correctWord, ...pickedDistractors];
  for (let i = optionsArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [optionsArray[i], optionsArray[j]] = [optionsArray[j], optionsArray[i]];
  }

  const answerIndex = optionsArray.findIndex(
    (opt) => opt.toLowerCase() === correctWord.toLowerCase(),
  );
  const letters = ["A", "B", "C", "D"];

  return {
    ...q,
    displayPrompt: vietnameseMeaning,
    targetWord: correctWord,
    targetMeaning: vietnameseMeaning,
    partLabel: "Trắc nghiệm: Việt - Anh",
    modeDirection: "vi_en",
    options: optionsArray.map((opt, idx) => `${letters[idx]}. ${opt}`),
    rawOptionWords: optionsArray,
    answer: answerIndex >= 0 ? answerIndex : 0,
    explanation: `Từ đúng: "${correctWord}" mang nghĩa "${vietnameseMeaning}".`,
  };
}

function buildEnViMcQuestion(
  q: Question,
  allPool: Question[],
): TransformedQuestion {
  const correctWord = q.word || q.question;
  const correctMeaning = getMeaningFromQuestion(q);

  const pickedDistractors = generateVietnameseDistractors(
    correctMeaning,
    q.pos,
    allPool,
    correctWord,
    q.distractors
  );

  const optionsArray = [correctMeaning, ...pickedDistractors];
  for (let i = optionsArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [optionsArray[i], optionsArray[j]] = [optionsArray[j], optionsArray[i]];
  }

  const answerIndex = optionsArray.findIndex(
    (opt) => opt.toLowerCase() === correctMeaning.toLowerCase(),
  );
  const letters = ["A", "B", "C", "D"];

  return {
    ...q,
    displayPrompt: correctWord,
    targetWord: correctWord,
    targetMeaning: correctMeaning,
    partLabel: "Trắc nghiệm: Anh - Việt",
    modeDirection: "en_vi",
    options: optionsArray.map((opt, idx) => `${letters[idx]}. ${opt}`),
    rawOptionWords: optionsArray,
    answer: answerIndex >= 0 ? answerIndex : 0,
    explanation: `Từ "${correctWord}" mang nghĩa: "${correctMeaning}".`,
  };
}

function buildViEnEssayQuestion(q: Question): TransformedQuestion {
  const correctWord = q.word || q.question;
  const vietnameseMeaning = getMeaningFromQuestion(q);

  return {
    ...q,
    displayPrompt: vietnameseMeaning,
    targetWord: correctWord,
    targetMeaning: vietnameseMeaning,
    expectedAnswer: correctWord,
    partLabel: "Tự luận: Việt - Anh",
    modeDirection: "vi_en",
    options: [],
    answer: 0,
    explanation: `Từ vựng chính xác: "${correctWord}" mang nghĩa "${vietnameseMeaning}".`,
  };
}

function buildEnViEssayQuestion(q: Question): TransformedQuestion {
  const correctWord = q.word || q.question;
  const correctMeaning = getMeaningFromQuestion(q);

  return {
    ...q,
    displayPrompt: correctWord,
    targetWord: correctWord,
    targetMeaning: correctMeaning,
    expectedAnswer: correctMeaning,
    partLabel: "Tự luận: Anh - Việt",
    modeDirection: "en_vi",
    options: [],
    answer: 0,
    explanation: `Từ "${correctWord}" mang nghĩa chính xác: "${correctMeaning}".`,
  };
}

/**
 * Chuyển đổi định dạng câu hỏi tùy theo chế độ học
 */
export function transformQuestionsForMode(
  rawQuestions: Question[],
  mode: StudyMode,
  allPool: Question[],
): TransformedQuestion[] {
  // 1. THẺ GHI NHỚ (FLASHCARD)
  if (mode === "flashcard") {
    return rawQuestions.map((q) => {
      const correctWord = q.word || q.question;
      const correctMeaning = getMeaningFromQuestion(q);
      return {
        ...q,
        displayPrompt: correctWord,
        targetWord: correctWord,
        targetMeaning: correctMeaning,
        partLabel: "Flashcard",
        modeDirection: "en_vi",
        options: [],
        answer: 0,
        explanation: `"${correctWord}": ${correctMeaning}`,
      };
    });
  }

  // 2. NHẬN BIẾT LOẠI TỪ (POS)
  if (mode === "pos") {
    return rawQuestions.map((q) => ({
      ...q,
      displayPrompt: q.question,
      targetWord: q.word || q.question,
      partLabel: "Loại từ",
    }));
  }

  // 3. TRẮC NGHIỆM: VIỆT - ANH
  if (mode === "meaning_mc" || mode === "meaning_mc_vi_en") {
    return rawQuestions.map((q) => buildViEnMcQuestion(q, allPool));
  }

  // 4. TRẮC NGHIỆM: ANH - VIỆT
  if (mode === "meaning_mc_en_vi") {
    return rawQuestions.map((q) => buildEnViMcQuestion(q, allPool));
  }

  // 5. TRẮC NGHIỆM: SONG NGỮ NGẪU NHIÊN
  if (mode === "meaning_mc_bilingual") {
    return rawQuestions.map((q, idx) => {
      return idx % 2 === 0
        ? buildEnViMcQuestion(q, allPool)
        : buildViEnMcQuestion(q, allPool);
    });
  }

  // 6. TỰ LUẬN: VIỆT - ANH
  if (mode === "meaning_essay" || mode === "meaning_essay_vi_en") {
    return rawQuestions.map((q) => buildViEnEssayQuestion(q));
  }

  // 7. TỰ LUẬN: ANH - VIỆT
  if (mode === "meaning_essay_en_vi") {
    return rawQuestions.map((q) => buildEnViEssayQuestion(q));
  }

  // 8. TỰ LUẬN: SONG NGỮ NGẪU NHIÊN
  if (mode === "meaning_essay_bilingual") {
    return rawQuestions.map((q, idx) => {
      return idx % 2 === 0
        ? buildEnViEssayQuestion(q)
        : buildViEnEssayQuestion(q);
    });
  }

  // 9. TRẮC NGHIỆM TOEIC TIÊU CHUẨN (THI THỬ / MÔ PHỎNG / LUYỆN TẬP PART 1-7)
  if (mode === "standard_mc" || mode === "standard_mc_practice" || mode === "simulation") {
    return rawQuestions.map((q) => {
      const resolvedPart = typeof q.part === "number" && q.part >= 1 && q.part <= 7 ? q.part : 5;
      return {
        ...q,
        part: resolvedPart,
        partName: q.partName || `Part ${resolvedPart}`,
        displayPrompt: q.question,
        targetWord: q.word || q.question,
        partLabel: q.partName || `Part ${resolvedPart}`,
        options: q.options || [],
        answer: q.answer !== undefined ? q.answer : 0,
        explanation:
          q.explanation ||
          `Đáp án đúng là ${["A", "B", "C", "D"][q.answer || 0]}.`,
      };
    });
  }

  // 10. NGHE CHÉP CHÍNH TẢ (DICTATION)
  if (mode === "dictation") {
    return rawQuestions.map((q) => {
      const isVocab = Boolean(q.word);
      const correctWord = isVocab
        ? q.word!
        : (getOptionText(q.options?.[q.answer]) || q.question);
      const vietnameseMeaning = getMeaningFromQuestion(q);
      const audioToSpeak = isVocab
        ? q.word!
        : (getCompletedQuestion(q) || q.question);

      return {
        ...q,
        displayPrompt: isVocab
          ? (vietnameseMeaning
              ? `Gợi ý nghĩa: ${vietnameseMeaning}`
              : "Hãy nghe phát âm và gõ lại chính xác từ vựng:")
          : `Nghe câu và điền từ thích hợp vào chỗ trống: "${q.question}"`,
        targetWord: correctWord,
        expectedAnswer: correctWord,
        targetMeaning: vietnameseMeaning,
        audioText: audioToSpeak,
        partLabel: "Nghe chép chính tả (Dictation)",
        explanation: `Đáp án chính xác: "${correctWord}" ${vietnameseMeaning ? `(${vietnameseMeaning})` : ""}${q.explanation ? `. ${q.explanation}` : ""}`,
      };
    });
  }

  // 11. QUIZ TRẮC NGHIỆM PHẢN XẠ NHANH (12s/câu)
  if (mode === "quiz") {
    return rawQuestions.map((q, idx) => {
      const transformed =
        idx % 2 === 0
          ? buildEnViMcQuestion(q, allPool)
          : buildViEnMcQuestion(q, allPool);
      return {
        ...transformed,
        partLabel: "Quiz Trắc nghiệm (12s)",
      };
    });
  }

  // Fallback mặc định
  return rawQuestions.map((q) => ({
    ...q,
    displayPrompt: q.question,
    targetWord: q.word || q.question,
    partLabel: q.partName || "Trắc nghiệm",
    options: q.options || [],
    answer: q.answer !== undefined ? q.answer : 0,
    explanation: q.explanation || "",
  }));
}
