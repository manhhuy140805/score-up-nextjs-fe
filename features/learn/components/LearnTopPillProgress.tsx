"use client";

import React from "react";

export interface LearnTopPillProgressProps {
  masteredCount: number;
  totalCount: number;
  totalRounds?: number;
  className?: string;
}

/**
 * Quizlet-style top segmented pill progress bar with circular badges on both sides.
 * Matching the layout: [ Mastered Badge ] [====] [====] [====] [ Total Badge ]
 */
export function LearnTopPillProgress({
  masteredCount,
  totalCount,
  totalRounds = 6,
  className = "",
}: LearnTopPillProgressProps) {
  // Number of segment pills: use 6 like Quizlet or between 5 and 8 based on totalRounds
  const pillCount = Math.min(8, Math.max(5, totalRounds || 6));
  const safeTotal = Math.max(1, totalCount);
  const totalMasteredPct = Math.min(100, Math.max(0, (masteredCount / safeTotal) * 100));

  const segmentWeight = 100 / pillCount;

  return (
    <div
      translate="no"
      className={`notranslate select-none w-full max-w-4xl mx-auto flex items-center gap-2.5 sm:gap-3 px-1 mb-4 ${className}`}
      aria-label={`Tiến độ học: ${masteredCount} trên ${totalCount} từ`}
    >
      {/* Left circular badge: Mastered count */}
      <div
        className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-full bg-emerald-600 text-white font-bold text-xs sm:text-sm font-numeric flex items-center justify-center shrink-0 shadow-2xs"
        title={`${masteredCount} từ đã làm chủ`}
      >
        {masteredCount}
      </div>

      {/* Segmented capsule pills */}
      <div className="flex-1 flex items-center gap-1.5 sm:gap-2">
        {Array.from({ length: pillCount }).map((_, idx) => {
          const segmentStart = idx * segmentWeight;
          const segmentEnd = (idx + 1) * segmentWeight;

          let fillPct = 0;
          if (totalMasteredPct >= segmentEnd) {
            fillPct = 100;
          } else if (totalMasteredPct > segmentStart) {
            fillPct = ((totalMasteredPct - segmentStart) / segmentWeight) * 100;
          }

          return (
            <div
              key={idx}
              className="flex-1 h-2 sm:h-2.5 rounded-full bg-slate-200 overflow-hidden relative"
            >
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${fillPct}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Right circular badge: Total count */}
      <div
        className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-full bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm font-numeric flex items-center justify-center shrink-0 shadow-2xs"
        title={`Tổng cộng ${totalCount} từ`}
      >
        {totalCount}
      </div>
    </div>
  );
}

export default LearnTopPillProgress;
