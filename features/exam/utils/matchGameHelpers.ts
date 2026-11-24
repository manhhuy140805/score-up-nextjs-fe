import { Question } from "@/types";
import { TransformedQuestion } from "../types";

export interface MatchCard {
  id: string;
  questionId: number;
  type: "term" | "def";
  text: string;
  isMatched: boolean;
}

export function generateMatchCards(questions: (Question | TransformedQuestion)[], maxPairs = 6): MatchCard[] {
  const selected = questions.slice(0, Math.min(maxPairs, questions.length));
  const cards: MatchCard[] = [];

  selected.forEach((q) => {
    const term = (q as any).targetWord || q.word || q.question;
    const def = (q as any).targetMeaning || q.meaning || q.explanation || "";
    cards.push({ id: `${q.id}_term`, questionId: q.id, type: "term", text: term, isMatched: false });
    cards.push({ id: `${q.id}_def`, questionId: q.id, type: "def", text: def, isMatched: false });
  });

  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function checkMatchPair(cardA: MatchCard, cardB: MatchCard): boolean {
  return Boolean(cardA && cardB && cardA.id !== cardB.id && cardA.questionId === cardB.questionId && cardA.type !== cardB.type);
}
