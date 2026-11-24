import { Question } from "@/types";
import { TransformedQuestion } from "../types";

export interface MatchCard {
  id: string; // `${q.id}_term` | `${q.id}_def`
  questionId: number;
  type: "term" | "def";
  text: string;
  isMatched: boolean;
}

export function generateMatchCards(
  questions: (Question | TransformedQuestion)[],
  maxPairs = 6
): MatchCard[] {
  const count = Math.min(maxPairs, questions.length);
  const selected = questions.slice(0, count);
  const cards: MatchCard[] = [];

  selected.forEach((q) => {
    const term = (q as any).targetWord || q.word || q.question;
    const def = (q as any).targetMeaning || q.meaning || q.explanation || "";
    cards.push({
      id: `${q.id}_term`,
      questionId: q.id,
      type: "term",
      text: term,
      isMatched: false,
    });
    cards.push({
      id: `${q.id}_def`,
      questionId: q.id,
      type: "def",
      text: def,
      isMatched: false,
    });
  });

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return cards;
}

export function checkMatchPair(cardA: MatchCard, cardB: MatchCard): boolean {
  if (!cardA || !cardB || cardA.id === cardB.id) return false;
  return cardA.questionId === cardB.questionId && cardA.type !== cardB.type;
}
