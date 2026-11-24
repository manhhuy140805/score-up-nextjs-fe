"use client";

import React, { useEffect } from "react";
import { ScoryAvatar } from "./ScoryAvatar";
import { Sparkles, Flame, Trophy, X, ArrowRight } from "lucide-react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface LevelUpCelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  newLevel: number;
  currentStreak?: number;
  xpGained?: number;
}

export const LevelUpCelebrationModal: React.FC<LevelUpCelebrationModalProps> = ({
  isOpen,
  onClose,
  newLevel,
  currentStreak = 1,
  xpGained,
}) => {
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="levelup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-amber-400/40 text-center overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Background glow effects */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-white/60 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Đóng bảng chúc mừng"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Floating Scory Avatar celebrating */}
        <div className="relative my-2 flex justify-center">
          <div className="relative filter drop-shadow-[0_15px_30px_rgba(255,184,0,0.4)]">
            <ScoryAvatar
              emotion="excited"
              size="lg"
              isFloating={true}
              showThrusterGlow={true}
            />
          </div>
        </div>

        {/* Level Up Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/30 via-amber-400/20 to-amber-500/30 border border-amber-400/50 text-amber-300 text-xs font-black tracking-wider uppercase mb-3">
          <Trophy size={14} className="text-amber-400" />
          <span>Thăng Cấp Linh Vật Scory</span>
          <Sparkles size={14} className="text-amber-400" />
        </div>

        {/* Title */}
        <h3
          id="levelup-title"
          className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent tracking-tight"
        >
          CẤP ĐỘ {newLevel} ĐÃ MỞ KHÓA!
        </h3>

        <p className="text-xs sm:text-sm text-blue-100/90 mt-2 leading-relaxed">
          Thật tuyệt vời! Nỗ lực học tập chăm chỉ đã giúp linh vật Scory nâng cấp năng lượng và mở rộng vốn kiến thức TOEIC.
        </p>

        {/* Gamification Stats Highlight Cards */}
        <div className="grid grid-cols-2 gap-3 my-5 text-left">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-md">
              <Flame className="w-5 h-5 text-white fill-amber-200" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-amber-300/90 tracking-wider block">
                Chuỗi ngày học
              </span>
              <span className="text-sm font-black text-white">
                {currentStreak} ngày 🔥
              </span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-md">
              <Trophy className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-blue-200 tracking-wider block">
                Cấp độ linh vật
              </span>
              <span className="text-sm font-black text-white">
                Cấp {newLevel} ⭐
              </span>
            </div>
          </div>
        </div>

        {xpGained && xpGained > 0 && (
          <div className="mb-4 text-xs font-bold text-emerald-300">
            +{xpGained} XP vừa nhận được!
          </div>
        )}

        {/* CTA Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer flex items-center justify-center gap-2"
        >
          <span>Tiếp Tục Luyện Tập</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};
