"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Trophy, RefreshCw, ArrowLeft, Clock, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import { Question, ToeicTest } from "@/types";
import { TransformedQuestion } from "../types";
import {
  MatchCard,
  generateMatchCards,
  checkMatchPair,
} from "../utils/matchGameHelpers";
import { saveExamProgress } from "@/services/exam-progress.service";
import { playSpeechAudio } from "../utils/speech";

export interface ExamMatchGameProps {
  questions: (Question | TransformedQuestion)[];
  testId: string;
  testData?: ToeicTest | null;
  onBack: () => void;
}

export function ExamMatchGame({
  questions,
  testId,
  testData,
  onBack,
}: ExamMatchGameProps) {
  const [deckOffset, setDeckOffset] = useState<number>(0);
  const [cards, setCards] = useState<MatchCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<MatchCard | null>(null);
  const [wrongPair, setWrongPair] = useState<[string, string] | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [mistakes, setMistakes] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isVictory, setIsVictory] = useState<boolean>(false);

  const startTimeRef = useRef<number>(Date.now());
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize or re-shuffle deck
  const initGame = useCallback((offset: number) => {
    if (!questions || questions.length === 0) return;
    const pool = questions.slice(offset).concat(questions.slice(0, offset));
    const newCards = generateMatchCards(pool, 6);
    setCards(newCards);
    setSelectedCard(null);
    setWrongPair(null);
    setMatchedIds(new Set());
    setIsLocked(false);
    setMistakes(0);
    setElapsedMs(0);
    setIsVictory(false);
    startTimeRef.current = Date.now();
  }, [questions]);

  useEffect(() => {
    initGame(deckOffset);
  }, [initGame, deckOffset]);

  // Stopwatch timer loop (50ms interval for smooth millisecond precision)
  useEffect(() => {
    if (isVictory) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current);
    }, 50);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isVictory]);

  // Card click handler
  const handleCardClick = (card: MatchCard) => {
    if (isLocked || card.isMatched || matchedIds.has(card.id)) return;
    if (selectedCard?.id === card.id) {
      setSelectedCard(null);
      return;
    }

    if (!selectedCard) {
      setSelectedCard(card);
      if (card.type === "term") {
        playSpeechAudio(card.text);
      }
      return;
    }

    // Second card chosen -> evaluate
    if (checkMatchPair(selectedCard, card)) {
      // MATCH SUCCESS
      const nextMatched = new Set(matchedIds);
      nextMatched.add(selectedCard.id);
      nextMatched.add(card.id);
      setMatchedIds(nextMatched);
      setSelectedCard(null);

      if (card.type === "term") playSpeechAudio(card.text);
      else if (selectedCard.type === "term") playSpeechAudio(selectedCard.text);

      // Check if board fully cleared
      if (nextMatched.size === cards.length && cards.length > 0) {
        setIsVictory(true);
        const finalTimeSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

        // Format userAnswers payload
        const userAnswers: Record<number, number> = {};
        cards.forEach((c) => {
          userAnswers[c.questionId] = 1;
        });

        void saveExamProgress(testId, {
          userAnswers,
          flaggedQuestions: {},
          currentQuestionIndex: cards.length / 2,
          timeLeft: 0,
          timeSpentSeconds: finalTimeSec,
          studyMode: "match",
        });
      }
    } else {
      // MISMATCH
      setWrongPair([selectedCard.id, card.id]);
      setMistakes((prev) => prev + 1);
      setIsLocked(true);

      setTimeout(() => {
        setWrongPair(null);
        setSelectedCard(null);
        setIsLocked(false);
      }, 500);
    }
  };

  const handleReplay = () => {
    const nextOffset = (deckOffset + 6) % Math.max(1, questions.length);
    setDeckOffset(nextOffset);
    initGame(nextOffset);
  };

  const totalPairs = cards.length / 2;
  const matchedPairsCount = matchedIds.size / 2;
  const formattedSeconds = (elapsedMs / 1000).toFixed(1);

  if (!questions || questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Không tìm thấy từ vựng</h3>
        <p className="text-sm text-slate-500 mt-1">Học phần này chưa có câu hỏi để bắt đầu ghép thẻ.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-semibold cursor-pointer"
        >
          Quay lại
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* TOP BAR */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
              title="Quay lại học phần"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wide">
                  Trò chơi Ghép thẻ
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {matchedPairsCount}/{totalPairs} cặp
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
                {testData?.title || "Ghép thẻ từ vựng"}
              </h1>
            </div>
          </div>

          {/* STATS CLUSTER */}
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 font-mono font-bold text-sm sm:text-base border border-purple-200/60 shadow-2xs">
              <Clock size={16} />
              <span>{formattedSeconds}s</span>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-slate-500">
              <span>Lỗi:</span>
              <span className={`font-bold ${mistakes > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                {mistakes}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* GAME BOARD CANVAS */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 md:p-8 flex flex-col justify-center">
        {/* CARDS GRID */}
        <div
          className={`grid gap-3 sm:gap-4 ${
            cards.length <= 8
              ? "grid-cols-2 sm:grid-cols-4"
              : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
          }`}
        >
          {cards.map((card) => {
            const isMatched = matchedIds.has(card.id);
            const isSelected = selectedCard?.id === card.id;
            const isWrong = wrongPair && wrongPair.includes(card.id);

            return (
              <button
                key={card.id}
                type="button"
                disabled={isMatched || isLocked}
                onClick={() => handleCardClick(card)}
                className={`relative min-h-[96px] sm:min-h-[112px] p-3.5 sm:p-4 rounded-2xl border text-center flex items-center justify-center transition-all duration-200 cursor-pointer select-none active:scale-95 shadow-2xs ${
                  isMatched
                    ? "opacity-0 scale-90 pointer-events-none transition-all duration-300"
                    : isWrong
                    ? "bg-rose-50 border-rose-500 text-rose-700 ring-2 ring-rose-300 animate-pulse"
                    : isSelected
                    ? "bg-purple-50/90 border-purple-500 ring-2 ring-purple-400 text-purple-900 font-bold scale-[1.02] shadow-xs"
                    : "bg-white border-slate-200/90 hover:border-purple-300 hover:shadow-xs text-slate-800"
                }`}
              >
                <span className="text-xs sm:text-sm font-semibold leading-relaxed line-clamp-3">
                  {card.text}
                </span>
              </button>
            );
          })}
        </div>
      </main>

      {/* VICTORY OVERLAY MODAL */}
      {isVictory && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 text-center shadow-2xl border border-slate-100 flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4 shadow-sm">
              <Trophy size={36} className="animate-bounce" />
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Xuất sắc hoàn thành!
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Bạn đã ghép thành công tất cả {totalPairs} cặp thẻ từ vựng.
            </p>

            {/* METRICS ROW */}
            <div className="grid grid-cols-2 gap-3 w-full my-6">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Thời gian
                </span>
                <p className="text-lg sm:text-xl font-black text-purple-600 font-mono mt-0.5">
                  {formattedSeconds}s
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Lỗi ghép sai
                </span>
                <p
                  className={`text-lg sm:text-xl font-black font-mono mt-0.5 ${
                    mistakes === 0 ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  {mistakes}
                </p>
              </div>
            </div>

            {/* BUTTONS */}
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                type="button"
                onClick={handleReplay}
                className="flex-1 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-xs active:scale-95"
              >
                <RefreshCw size={15} />
                <span>Chơi lại</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition cursor-pointer active:scale-95"
              >
                Quay lại học phần
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default ExamMatchGame;
