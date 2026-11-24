"use client";

import React from "react";
import { Flame } from "lucide-react";
import { ScoryAvatar, ScoryEmotion } from "@/features/mascot";

export interface ScoryStreakBadgeProps {
  consecutiveStreak: number;
  className?: string;
  isCorrectionView?: boolean;
  isCorrect?: boolean | null;
  questionId?: number | string;
}

/**
 * ScoryStreakBadge
 * 
 * Minimalist, jewel-crafted mascot & streak indicator.
 * Displays Scory Avatar with emotional reaction and a dynamic streak badge with fire icon.
 */
export const ScoryStreakBadge: React.FC<ScoryStreakBadgeProps> = ({
  consecutiveStreak = 0,
  className = "",
}) => {
  const isNormal = consecutiveStreak < 3;
  const isHappy = consecutiveStreak >= 3 && consecutiveStreak < 5;
  const isExcited = consecutiveStreak >= 5 && consecutiveStreak < 10;
  const isExplosive = consecutiveStreak >= 10;

  const emotion: ScoryEmotion = isExplosive
    ? "excited"
    : isExcited || isHappy
    ? "happy"
    : "idle";

  return (
    <div
      className={`relative inline-flex items-center gap-2 select-none ${className}`}
      aria-label={`Chuỗi ${consecutiveStreak} câu đúng`}
    >
      {/* Refined streak pill with fire icon (shown from streak 3+) */}
      {!isNormal && (
        <div
          key={`streak-pill-${isExplosive ? "excited" : "happy"}-${consecutiveStreak}`}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shadow-xs transition-all duration-300 ease-out animate-in fade-in-50 zoom-in-95 ${
            consecutiveStreak >= 15
              ? "bg-amber-100/90 text-amber-950 border border-amber-300 shadow-2xs font-bold ring-1 ring-amber-400/40"
              : consecutiveStreak >= 10
              ? "bg-gradient-to-r from-amber-400 to-orange-400 text-white border border-amber-200/80 shadow-xs shadow-orange-500/20 font-bold"
              : consecutiveStreak >= 5
              ? "bg-amber-100/90 text-amber-900 border border-amber-300 font-bold"
              : "bg-amber-50 text-amber-900 border border-amber-200/90 shadow-2xs"
          }`}
          title={`Chuỗi ${consecutiveStreak} câu đúng liên tiếp!`}
        >
          <Flame
            className={`w-3.5 h-3.5 shrink-0 ${
              consecutiveStreak >= 10
                ? "text-white fill-white animate-bounce"
                : "text-amber-500 fill-amber-500"
            }`}
          />
          <span className="font-numeric font-bold tabular-nums">
            🔥 x{consecutiveStreak}
          </span>
          <span className="text-[11px] font-medium opacity-90 hidden xs:inline">
            chuỗi
          </span>
        </div>
      )}

      {/* Scory Mascot Avatar */}
      <div
        className="relative flex items-center justify-center transition-transform duration-300 ease-out scale-95 sm:scale-100"
        title={
          consecutiveStreak >= 10
            ? `Scory bùng nổ! Bạn đang có chuỗi ${consecutiveStreak} câu đúng liên tiếp! 🔥`
            : consecutiveStreak >= 5
            ? `Tuyệt vời! Tiếp tục phát huy nhé! Chuỗi ${consecutiveStreak} câu!`
            : consecutiveStreak >= 3
            ? `Khởi đầu tốt lắm! Chuỗi ${consecutiveStreak} câu!`
            : "Scory đang đồng hành cùng bạn"
        }
      >
        <ScoryAvatar
          size="md"
          emotion={emotion}
          isFloating={true}
          transitionTrigger={consecutiveStreak}
        />
      </div>
    </div>
  );
};

export default ScoryStreakBadge;
