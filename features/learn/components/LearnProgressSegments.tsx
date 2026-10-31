"use client";

import React, { useState } from "react";

export interface LearnProgressSegmentsProps {
  notStudiedCount: number;
  familiarCount: number;
  masteredCount: number;
  totalCount?: number;
  className?: string;
  heightClassName?: string;
  showLabels?: boolean;
  compact?: boolean;
  variant?: "default" | "onNavy";
}

export function LearnProgressSegments({
  notStudiedCount,
  familiarCount,
  masteredCount,
  totalCount,
  className = "",
  heightClassName = "h-2.5",
  showLabels = false,
  compact = false,
  variant = "default",
}: LearnProgressSegmentsProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [activeSegment, setActiveSegment] = useState<"mastered" | "familiar" | "not_studied" | null>(null);

  const safeMastered = Math.max(0, masteredCount || 0);
  const safeFamiliar = Math.max(0, familiarCount || 0);
  const safeNotStudied = Math.max(0, notStudiedCount || 0);

  const computedTotal = safeMastered + safeFamiliar + safeNotStudied;
  const total = totalCount !== undefined && totalCount >= computedTotal ? totalCount : computedTotal;

  const masteredPercent = total > 0 ? (safeMastered / total) * 100 : 0;
  const familiarPercent = total > 0 ? (safeFamiliar / total) * 100 : 0;
  const notStudiedPercent = total > 0 ? Math.max(0, 100 - masteredPercent - familiarPercent) : 100;

  return (
    <div
      className={`relative w-full select-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setActiveSegment(null);
      }}
    >
      {/* Segmented Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={safeMastered + safeFamiliar}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={`Tiến độ học: ${safeMastered} đã thành thạo, ${safeFamiliar} đang học, ${safeNotStudied} chưa học`}
        className={`group relative flex w-full overflow-hidden rounded-full shadow-inner cursor-pointer ${
          variant === "onNavy"
            ? "bg-white/15 border border-white/10"
            : "bg-slate-200"
        } ${heightClassName}`}
      >
        {/* Mastered Segment (Emerald) */}
        {masteredPercent > 0 && (
          <div
            style={{ width: `${masteredPercent}%` }}
            className={`h-full transition-all duration-500 ease-out hover:brightness-110 ${
              variant === "onNavy" ? "bg-emerald-400" : "bg-emerald-500"
            }`}
            onMouseEnter={() => setActiveSegment("mastered")}
          />
        )}

        {/* Familiar Segment (Amber) */}
        {familiarPercent > 0 && (
          <div
            style={{ width: `${familiarPercent}%` }}
            className={`h-full transition-all duration-500 ease-out hover:brightness-110 ${
              variant === "onNavy" ? "bg-amber-400" : "bg-amber-500"
            }`}
            onMouseEnter={() => setActiveSegment("familiar")}
          />
        )}

        {/* Not Studied Segment (Slate / onNavy) */}
        {notStudiedPercent > 0 && (
          <div
            style={{ width: `${notStudiedPercent}%` }}
            className={`h-full transition-all duration-500 ease-out ${
              variant === "onNavy"
                ? "bg-white/20"
                : "bg-slate-200"
            }`}
            onMouseEnter={() => setActiveSegment("not_studied")}
          />
        )}
      </div>

      {/* Floating Tooltip on Hover */}
      {isHovered && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900/95 text-white text-xs shadow-xl border border-slate-700/50 backdrop-blur whitespace-nowrap">
            <span
              className={`inline-flex items-center gap-1.5 transition-opacity ${
                activeSegment && activeSegment !== "mastered" ? "opacity-40" : "opacity-100 font-medium"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Thành thạo: <span className="font-semibold text-emerald-400">{safeMastered}</span>
            </span>

            <span className="text-slate-500">|</span>

            <span
              className={`inline-flex items-center gap-1.5 transition-opacity ${
                activeSegment && activeSegment !== "familiar" ? "opacity-40" : "opacity-100 font-medium"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              Đang học: <span className="font-semibold text-amber-400">{safeFamiliar}</span>
            </span>

            <span className="text-slate-500">|</span>

            <span
              className={`inline-flex items-center gap-1.5 transition-opacity ${
                activeSegment && activeSegment !== "not_studied" ? "opacity-40" : "opacity-100 font-medium"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              Chưa học: <span className="font-semibold text-slate-300">{safeNotStudied}</span>
            </span>
          </div>
        </div>
      )}

      {/* Optional Persistent Labels / Count Badges */}
      {showLabels && (
        <div
          className={`flex items-center justify-between text-xs text-slate-600 mt-2 ${
            compact ? "text-[11px]" : "text-xs"
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Thành thạo:</span>
            <strong className="text-emerald-600">{safeMastered}</strong>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Đang học:</span>
            <strong className="text-amber-600">{safeFamiliar}</strong>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            <span>Chưa học:</span>
            <strong className="text-slate-500">{safeNotStudied}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export default LearnProgressSegments;
