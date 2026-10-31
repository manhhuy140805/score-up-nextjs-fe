"use client";

import React, { useEffect, useState } from "react";
import { Volume2, Volume1, CheckCircle2, XCircle } from "lucide-react";

interface ExamDictationInputProps {
  typedAnswer: string;
  expectedAnswer: string;
  audioText: string;
  isAnswerConfirmed: boolean;
  isCurrentCorrect: boolean | null;
  essayInputRef: React.RefObject<HTMLInputElement | null>;
  fontSize?: "sm" | "md" | "lg";
  onChange: (value: string) => void;
  onPlayAudio: (rate?: number) => void;
  onConfirmAnswer?: () => void;
}

interface DiffToken {
  type: "correct" | "missing" | "extra";
  char: string;
}

/**
 * Thuật toán LCS (Longest Common Subsequence) so khớp từng ký tự chính xác.
 * Ngăn chặn lỗi lệch dây chuyền khi người học gõ thừa hoặc thiếu 1 ký tự ở giữa từ/câu.
 */
function computeLCSDiff(typed: string, expected: string): DiffToken[] {
  const m = typed.length;
  const n = expected.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (typed[i - 1].toLowerCase() === expected[j - 1].toLowerCase()) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = m;
  let j = n;
  const tokens: DiffToken[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && typed[i - 1].toLowerCase() === expected[j - 1].toLowerCase()) {
      tokens.push({ type: "correct", char: expected[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tokens.push({ type: "missing", char: expected[j - 1] });
      j--;
    } else if (i > 0) {
      tokens.push({ type: "extra", char: typed[i - 1] });
      i--;
    }
  }

  return tokens.reverse();
}

/**
 * Hiển thị kết quả so khớp ký tự trực quan dựa trên LCS
 */
function renderDiffLetters(typed: string, expected: string) {
  const cleanTyped = typed.trim();
  const cleanExpected = expected.trim();
  const tokens = computeLCSDiff(cleanTyped, cleanExpected);

  return tokens.map((token, idx) => {
    const isSpace = token.char === " ";
    const displayChar = isSpace ? "\u00A0" : token.char;

    if (token.type === "correct") {
      return (
        <span
          key={idx}
          className={`inline-block px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-base sm:text-lg ${
            isSpace ? "w-2 bg-emerald-100/60" : ""
          }`}
        >
          {displayChar}
        </span>
      );
    }

    if (token.type === "missing") {
      return (
        <span
          key={idx}
          className={`inline-block px-1 py-0.5 rounded bg-rose-100 text-rose-700 font-bold underline decoration-wavy text-base sm:text-lg ${
            isSpace ? "w-2 bg-rose-200/80" : ""
          }`}
          title={isSpace ? "Thiếu dấu cách" : `Ký tự thiếu: "${token.char}"`}
        >
          {displayChar}
        </span>
      );
    }

    // type === "extra"
    return (
      <span
        key={idx}
        className={`inline-block px-1 py-0.5 rounded bg-rose-200 text-rose-800 font-bold line-through text-base sm:text-lg ${
          isSpace ? "w-2 bg-rose-300" : ""
        }`}
        title={isSpace ? "Thừa dấu cách" : `Ký tự thừa: "${token.char}"`}
      >
        {displayChar}
      </span>
    );
  });
}

export function ExamDictationInput({
  typedAnswer,
  expectedAnswer,
  audioText,
  isAnswerConfirmed,
  isCurrentCorrect,
  essayInputRef,
  fontSize = "md",
  onChange,
  onPlayAudio,
  onConfirmAnswer,
}: ExamDictationInputProps) {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const playTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const handlePlayWithAnim = (rate: number = 1.0) => {
    setIsPlaying(true);
    onPlayAudio(rate);
    if (playTimerRef.current) clearTimeout(playTimerRef.current);
    playTimerRef.current = setTimeout(() => setIsPlaying(false), 1200);
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === "Space") {
        e.preventDefault();
        handlePlayWithAnim(1.0);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      if (playTimerRef.current) clearTimeout(playTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [audioText]);

  return (
    <div className="my-5 w-full space-y-4">
      {/* 1. AUDIO CONTROLS BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handlePlayWithAnim(1.0)}
            className={`inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-blue-900 transition active:scale-95 ${
              isPlaying ? "animate-pulse ring-2 ring-blue-400" : ""
            }`}
          >
            <Volume2 size={18} className={isPlaying ? "text-cyan-300" : ""} />
            <span>Chuẩn (1.0x)</span>
          </button>

          <button
            type="button"
            onClick={() => handlePlayWithAnim(0.75)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/20 transition active:scale-95 border border-white/10"
            title="Nghe tốc độ chậm để nhận biết âm đuôi và mạo từ"
          >
            <Volume1 size={17} />
            <span>Chậm (0.75x)</span>
          </button>

          <button
            type="button"
            onClick={() => handlePlayWithAnim(1.25)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/20 transition active:scale-95 border border-white/10"
            title="Nghe tốc độ nhanh để tăng phản xạ nghe nhận biết âm"
          >
            <Volume2 size={17} />
            <span>Nhanh (1.25x)</span>
          </button>
        </div>

        <span className="text-[11px] text-slate-400 hidden sm:inline-block">
          Phím tắt: <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200 font-mono">Ctrl + Space</kbd> nghe lại, <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200 font-mono">Enter</kbd> kiểm tra
        </span>
      </div>

      {/* 2. INPUT BOX */}
      <div className="space-y-2">
        <label className="block text-xs sm:text-sm font-bold text-slate-700">
          Gõ chính xác từ / câu tiếng Anh bạn nghe được:
        </label>

        <div className="relative">
          <input
            ref={essayInputRef}
            type="text"
            disabled={isAnswerConfirmed}
            value={typedAnswer}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !isAnswerConfirmed && onConfirmAnswer) {
                e.preventDefault();
                e.stopPropagation();
                onConfirmAnswer();
              }
            }}
            placeholder="Nhập nội dung tiếng Anh nghe được vào đây..."
            className={`w-full py-3.5 px-4 rounded-2xl ${
              fontSize === "sm"
                ? "text-sm sm:text-base"
                : fontSize === "lg"
                ? "text-lg sm:text-xl"
                : "text-base sm:text-lg"
            } font-medium border transition-all outline-none shadow-sm ${
              isAnswerConfirmed
                ? isCurrentCorrect
                  ? "bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold"
                  : "bg-rose-50/70 border-rose-300 text-rose-950 font-semibold"
                : "bg-white border-slate-300 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 text-slate-900"
            }`}
          />
        </div>
      </div>

      {/* 3. VISUAL CHARACTER DIFF SAU KHI NỘP BÀI */}
      {isAnswerConfirmed && (
        <div
          className={`rounded-2xl border p-4 transition-all duration-200 ${
            isCurrentCorrect
              ? "border-emerald-200 bg-emerald-50/40 text-emerald-900"
              : "border-rose-200 bg-rose-50/40 text-rose-900"
          }`}
        >
          <div className="flex items-center gap-2 mb-2 font-bold text-sm">
            {isCurrentCorrect ? (
              <>
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <span>Chính xác tuyệt đối! Bạn đã nghe và viết đúng 100%.</span>
              </>
            ) : (
              <>
                <XCircle size={18} className="text-rose-600 shrink-0" />
                <span>Chi tiết so khớp chính tả (Ký tự sai/thiếu được đánh dấu):</span>
              </>
            )}
          </div>

          {!isCurrentCorrect && (
            <div className="space-y-3 pt-1">
              <div>
                <span className="text-xs font-semibold text-slate-500 block mb-1">
                  Đáp án chuẩn (Tô màu các ký tự tương ứng):
                </span>
                <div className="flex flex-wrap gap-1 p-3 rounded-xl bg-white border border-slate-200/80 font-mono">
                  {renderDiffLetters(typedAnswer, expectedAnswer)}
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-emerald-200 inline-block" /> Đúng
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-rose-100 border border-rose-300 inline-block" /> Thiếu
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-rose-200 inline-block" /> Thừa
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
