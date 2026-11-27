import React, { useState } from "react";
import IpaBadge from "@/components/IpaBadge";
import { StudyMode } from "@/types";
import { TransformedQuestion } from "../types";
import {
  getMeaningFromQuestion,
  getQuestionDisplayExample,
  getQuestionDisplayExampleVi
} from "../utils/textHelpers";
import { playSpeechAudio, stopSpeechAudio } from "../utils/speech";
import { Clock, RotateCcw, CheckCircle2, XCircle, ArrowRight, Volume2, FileText, ChevronDown, ChevronUp } from "lucide-react";

interface ResultQuestionItemProps {
  q: TransformedQuestion;
  index: number;
  isAnswered: boolean;
  isSolved: boolean;
  attempts: number;
  userAnswerValue: string | number | undefined | null;
  activeMode: StudyMode;
}

export function ResultQuestionItem({
  q,
  index,
  isAnswered,
  isSolved,
  attempts,
  userAnswerValue,
  activeMode
}: ResultQuestionItemProps) {
  const displayTitle = q.targetWord || q.word || q.question;
  const meaningText = q.meaning || getMeaningFromQuestion(q);

  let statusBadge = {
    bgClass: "bg-slate-50 text-slate-600 border-slate-200",
    text: "Chưa làm",
    icon: <Clock size={13} />,
  };

  if (isAnswered) {
    if (isSolved) {
      if (attempts > 1) {
        statusBadge = {
          bgClass: "bg-amber-50 text-amber-700 border-amber-200",
          text: `Đúng sau ${attempts} lần thử`,
          icon: <RotateCcw size={13} />,
        };
      } else {
        statusBadge = {
          bgClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
          text: "Đúng ngay lần 1",
          icon: <CheckCircle2 size={13} />,
        };
      }
    } else {
      statusBadge = {
        bgClass: "bg-rose-50 text-rose-700 border-rose-200",
        text: `Chưa đúng (${attempts} lần)`,
        icon: <XCircle size={13} />,
      };
    }
  }

  const isVocab =
    activeMode !== "standard_mc" &&
    activeMode !== "simulation" &&
    activeMode !== "standard_mc_practice";
  const exampleSentence = getQuestionDisplayExample(q);
  const exampleViSentence = getQuestionDisplayExampleVi(q);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  const hasAudio =
    Boolean(q.audioUrl) ||
    Boolean(q.audioText) ||
    Boolean(q.part && q.part >= 1 && q.part <= 4) ||
    Boolean(q.partLabel && /part\s*[1-4]/i.test(q.partLabel));

  const handlePlayAudio = () => {
    if (isPlayingAudio) {
      stopSpeechAudio();
      setIsPlayingAudio(false);
      return;
    }

    if (q.audioUrl) {
      const audio = new Audio(q.audioUrl);
      setIsPlayingAudio(true);
      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => setIsPlayingAudio(false);
      audio.play().catch(() => setIsPlayingAudio(false));
    } else {
      const textToSpeak = q.audioText || q.targetWord || q.word || q.question;
      if (textToSpeak) {
        setIsPlayingAudio(true);
        playSpeechAudio(textToSpeak, 1.0);
        setTimeout(() => setIsPlayingAudio(false), 2500);
      }
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 transition-all hover:border-slate-300">
      {/* Top Card Bar */}
      <div className="flex items-center justify-between gap-3 mb-3.5 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusBadge.bgClass}`}
          >
            {statusBadge.icon}
            <span>{statusBadge.text}</span>
          </span>

          <span className="text-xs font-bold text-slate-400 font-numeric">
            Câu {index + 1}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasAudio && (
            <button
              type="button"
              onClick={handlePlayAudio}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer border ${
                isPlayingAudio
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200/80"
              }`}
              title="Nghe lại âm thanh câu hỏi"
            >
              <Volume2 size={13} className={isPlayingAudio ? "animate-pulse" : ""} />
              <span>{isPlayingAudio ? "Đang phát..." : "Nghe audio"}</span>
            </button>
          )}

          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/60">
            {q.partLabel || q.partName || "Từ vựng"}
          </span>
        </div>
      </div>

      {/* Question / Word Title & Audio */}
      <div className="flex items-baseline gap-2.5 flex-wrap mb-3.5">
        <h4 className="text-lg sm:text-xl font-bold text-[#0B2F64] tracking-tight leading-snug">
          {displayTitle}
        </h4>

        {meaningText && displayTitle !== meaningText && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-sm font-bold text-sky-800 bg-sky-50 border border-sky-200/60">
            <ArrowRight size={13} className="text-sky-600" />
            <span>{meaningText}</span>
          </span>
        )}

        {(q.targetWord || q.word) && (
          <IpaBadge
            word={q.targetWord || q.word}
            pos={q.pos}
            fallbackIpa={q.ipa}
            size="sm"
          />
        )}
      </div>

      {/* Image / Passage Preview (Part 1, 6, 7) */}
      {q.imageUrl && (
        <div className="mb-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={q.imageUrl}
            alt={`Câu ${index + 1}`}
            className="max-h-60 w-auto rounded-lg object-contain"
          />
        </div>
      )}

      {q.passage && (
        <div className="mb-3.5 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs sm:text-sm text-slate-700 space-y-1">
          <div className="font-bold text-[#0B2F64]">
            {q.passageTitle || "Đoạn văn đọc hiểu"}
          </div>
          <p className="whitespace-pre-line leading-relaxed m-0">{q.passage}</p>
        </div>
      )}

      {/* Options Breakdown (For Multiple Choice) */}
      {q.options && q.options.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-3.5">
          {q.options.map((opt: string, optIdx: number) => {
            const isCorrectAnswer = optIdx === q.answer;
            const isUserChoice =
              userAnswerValue !== undefined &&
              (userAnswerValue === optIdx || userAnswerValue === opt);

            let containerClass = "bg-slate-50/70 border-slate-200/80 text-slate-700";
            let badgeNode = null;

            if (isCorrectAnswer) {
              containerClass = "bg-emerald-50/90 border-emerald-300 text-emerald-950 font-semibold";
              badgeNode = (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md ml-auto flex-shrink-0">
                  <CheckCircle2 size={12} />
                  <span>Đáp án đúng</span>
                </span>
              );
            } else if (isUserChoice && !isCorrectAnswer) {
              containerClass = "bg-rose-50/90 border-rose-300 text-rose-950 font-semibold";
              badgeNode = (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded-md ml-auto flex-shrink-0">
                  <XCircle size={12} />
                  <span>Bạn đã chọn</span>
                </span>
              );
            }

            return (
              <div
                key={optIdx}
                className={`flex items-center justify-between p-3 rounded-xl border text-sm gap-2 transition-colors ${containerClass}`}
              >
                <span className="truncate">{opt}</span>
                {badgeNode}
              </div>
            );
          })}
        </div>
      )}

      {/* Essay / Typing Comparison (If no options) */}
      {(!q.options || q.options.length === 0) && (
        <div className="flex flex-col gap-2 p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl my-3.5 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold text-emerald-700 flex items-center gap-1 flex-shrink-0">
              <CheckCircle2 size={14} /> Đáp án chuẩn:
            </span>
            <span className="font-bold text-slate-900">
              {q.expectedAnswer || displayTitle}
            </span>
          </div>
          {isAnswered && (
            <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60">
              <span
                className={`font-bold flex items-center gap-1 flex-shrink-0 ${
                  isSolved ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {isSolved ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                {isSolved ? "Bạn đã gõ:" : "Bạn đã gõ:"}
              </span>
              <span
                className={`font-semibold ${
                  isSolved ? "text-emerald-900" : "text-rose-900"
                }`}
              >
                {String(userAnswerValue || "(Chưa nhập)")}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Example or Explanation Box */}
      {isVocab && (exampleSentence || exampleViSentence) ? (
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-slate-700 leading-relaxed mt-3.5">
          <div className="font-bold text-[#0B2F64] mb-1.5 flex items-center gap-1.5">
            <span>Ví dụ:</span>
          </div>
          {exampleSentence && (
            <div className="italic text-slate-800 mb-1">
              &quot;{exampleSentence}&quot;
            </div>
          )}
          {exampleViSentence && (
            <div className="text-xs text-slate-500 italic">
              <span className="font-semibold text-slate-600 not-italic mr-1.5">Dịch nghĩa:</span>
              {exampleViSentence}
            </div>
          )}
        </div>
      ) : !isVocab && q.explanation ? (
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-slate-700 leading-relaxed mt-3.5">
          <div className="font-bold text-[#0B2F64] mb-1 flex items-center gap-1.5">
            <span>Giải thích:</span>
          </div>
          <div className="text-slate-700 leading-relaxed">
            {q.explanation}
          </div>
        </div>
      ) : null}

      {/* Transcript Box */}
      {q.transcript && (
        <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-slate-700 leading-relaxed mt-3.5">
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="w-full flex items-center justify-between text-left cursor-pointer group"
          >
            <div className="font-bold text-[#0B2F64] flex items-center gap-1.5">
              <FileText size={14} className="text-blue-600 shrink-0" />
              <span>Lời thoại bài nghe (Transcript):</span>
            </div>
            <span className="text-xs text-blue-600 font-semibold group-hover:underline flex items-center gap-1">
              {showTranscript ? "Thu gọn" : "Xem lời thoại"}
              {showTranscript ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </span>
          </button>
          {showTranscript && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-200/60 text-slate-800 italic bg-white p-3 rounded-lg border border-slate-200/50 leading-relaxed font-sans">
              {q.transcript}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
