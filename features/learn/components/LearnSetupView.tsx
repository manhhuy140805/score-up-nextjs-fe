"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  ListChecks,
  Keyboard,
  Volume2,
  VolumeX,
  ArrowRight,
  ArrowLeft,
  Flame,
  Check,
  Languages,
  SlidersHorizontal,
  Bot,
} from "lucide-react";
import { LearnConfig, LearnQuestionFormat, DEFAULT_LEARN_CONFIG } from "../types";
import { ScoryAvatar } from "@/features/mascot";
import {
  MASCOT_STATS_DEFAULT_TTL_MS,
  fetchMascotStats,
  getLocalMascotStats,
  normalizeMascotStats,
  MascotStatsResponse,
} from "@/services/mascot.service";

export interface LearnSetupViewProps {
  testTitle?: string;
  totalTerms: number;
  initialConfig?: LearnConfig;
  onStart: (config: LearnConfig) => void;
  onBack?: () => void;
  className?: string;
}

export function LearnSetupView({
  testTitle,
  totalTerms,
  initialConfig = DEFAULT_LEARN_CONFIG,
  onStart,
  onBack,
  className = "",
}: LearnSetupViewProps) {
  const [config, setConfig] = useState<LearnConfig>(initialConfig);
  const [mascotStats, setMascotStats] = useState<MascotStatsResponse>(() => {
    return getLocalMascotStats() || normalizeMascotStats();
  });

  // Load latest mascot stats on mount (with shared TTL cache & dedupe)
  useEffect(() => {
    let isMounted = true;
    fetchMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS })
      .then((res) => {
        if (isMounted && res?.data) {
          const raw = res.data;
          setMascotStats(
            normalizeMascotStats({
              currentStreak: raw.currentStreak,
              maxStreak: raw.maxStreak,
              lastActiveDate: raw.lastActiveDate ? String(raw.lastActiveDate) : null,
              companionLevel: raw.companionLevel,
              currentXp: raw.currentXp,
              nextLevelXp: raw.nextLevelXp,
              companionMood: raw.companionMood as MascotStatsResponse["companionMood"],
            })
          );
        }
      })
      .catch(() => {
        // Fallback to local stats if offline or unauthenticated
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Keyboard shortcut: Press Enter to start session
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        onStart(config);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [config, onStart]);

  const questionFormatOptions: {
    value: LearnQuestionFormat;
    title: string;
    desc: string;
    badge?: string;
    icon: React.ReactNode;
  }[] = [
    {
      value: "smart_hybrid",
      title: "Học thích ứng",
      desc: "Trắc nghiệm nhận diện kết hợp tự luận nhớ sâu, chia nhỏ theo vòng",
      badge: "Khuyên dùng",
      icon: <Sparkles className="w-5 h-5 text-[#0B2F64]" />,
    },
    {
      value: "mc_only",
      title: "Chỉ trắc nghiệm",
      desc: "Chọn 1 trong 4 phương án nhanh, tập trung tăng tốc độ phản xạ",
      icon: <ListChecks className="w-5 h-5 text-sky-600" />,
    },
    {
      value: "written_only",
      title: "Chỉ tự luận",
      desc: "Tự tay gõ từ vựng chính xác, tối ưu khả năng nhớ mặt chữ và viết",
      icon: <Keyboard className="w-5 h-5 text-amber-600" />,
    },
  ];

  const directionOptions: {
    value: "vi_to_en" | "en_to_vi" | "bilingual";
    label: string;
    sublabel: string;
    badge?: string;
  }[] = [
    {
      value: "vi_to_en",
      label: "Nghĩa tiếng Việt → Tiếng Anh",
      sublabel: "Nhìn nghĩa tiếng Việt, nhớ và chọn/gõ từ vựng tiếng Anh",
      badge: "Phổ biến",
    },
    {
      value: "en_to_vi",
      label: "Tiếng Anh → Nghĩa tiếng Việt",
      sublabel: "Nhìn từ tiếng Anh, nhớ và chọn nghĩa tiếng Việt chính xác",
    },
    {
      value: "bilingual",
      label: "Song ngữ kết hợp",
      sublabel: "Đan xen linh hoạt cả hai chiều, tối ưu phản xạ đa chiều",
    },
  ];

  const roundSizeOptions = [5, 7, 10];

  return (
    <div
      className={`w-full max-w-4xl mx-auto bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-sm p-6 sm:p-8 animate-in fade-in-50 duration-300 ${className}`}
    >
      {/* 1. Header with Scory mascot celebration */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-center gap-3.5">
          <div className="shrink-0">
            <ScoryAvatar emotion="happy" size="md" isFloating={true} />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-[#0B2F64] border border-blue-200/60 uppercase tracking-wide">
                <SlidersHorizontal className="w-3 h-3 text-[#0B2F64]" />
                <span>Cấu hình Onboarding</span>
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {totalTerms} thuật ngữ
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight mt-1">
              {testTitle || "Thiết lập chế độ Học thích ứng"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Tùy biến hình thức và phương pháp phản xạ trước khi bắt đầu bài học
            </p>
          </div>
        </div>

        {/* Mascot Gamification Badge */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 shrink-0 self-stretch sm:self-auto justify-between sm:justify-start">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
            </div>
            <div className="text-left">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Linh vật Scory
              </div>
              <div className="text-xs font-black text-slate-800 flex items-center gap-1.5 font-numeric">
                <span>Cấp {mascotStats.companionLevel}</span>
                <span className="text-slate-300">·</span>
                <span className="text-amber-600 flex items-center gap-0.5">
                  🔥 {mascotStats.currentStreak} ngày
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gamification tip alert */}
      <div className="mt-4 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 flex items-center gap-3 text-xs text-amber-900">
        <div className="w-7 h-7 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
          <Bot className="w-4 h-4" />
        </div>
        <p className="flex-1 leading-relaxed">
          <strong className="font-bold text-amber-950">Mẹo từ Scory:</strong> Trả lời đúng liên tiếp từ <strong>3 câu</strong> trở lên để bung nở <strong>hiệu ứng hạt lửa Streak</strong> và nhận điểm kinh nghiệm XP nâng cấp linh vật!
        </p>
      </div>

      {/* 2. Main Setup Options */}
      <div className="mt-6 space-y-6">
        {/* Section A: Question Format (Hình thức câu hỏi) */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              1. Hình thức câu hỏi
            </label>
            <span className="text-[11px] text-slate-400">Chọn 1 hình thức</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {questionFormatOptions.map((opt) => {
              const isSelected = config.questionFormat === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      questionFormat: opt.value,
                    }))
                  }
                  className={`text-left p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 cursor-pointer relative ${
                    isSelected
                      ? "border-[#0B2F64] bg-blue-50/50 ring-2 ring-[#0B2F64]/15 shadow-2xs"
                      : "border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/60 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-center shrink-0">
                      {opt.icon}
                    </div>
                    {opt.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0B2F64] text-white tracking-wide">
                        {opt.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-tight">
                      {opt.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                      {opt.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100/80 text-[11px]">
                    <span
                      className={`font-semibold ${
                        isSelected ? "text-[#0B2F64]" : "text-slate-400"
                      }`}
                    >
                      {isSelected ? "Đang chọn" : "Nhấn để chọn"}
                    </span>
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? "bg-[#0B2F64] border-[#0B2F64] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section B: Prompt Direction (Chiều câu hỏi) */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[#0B2F64]" />
              <span>2. Chiều câu hỏi & Trả lời bằng</span>
            </label>
            <span className="text-[11px] text-slate-400">Định hướng ngôn ngữ</span>
          </div>

          <div className="space-y-2">
            {directionOptions.map((opt) => {
              const isSelected = config.promptDirection === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      promptDirection: opt.value,
                    }))
                  }
                  className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? "border-[#0B2F64] bg-blue-50/50 ring-1 ring-[#0B2F64]/20 shadow-2xs"
                      : "border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/60 bg-white"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {opt.label}
                      </span>
                      {opt.badge && (
                        <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {opt.sublabel}
                    </p>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? "bg-[#0B2F64] border-[#0B2F64] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section C: Additional Options (Audio autoplay & Round size) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Audio Autoplay Switch */}
          <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                  config.audioAutoplay
                    ? "bg-blue-50 border-blue-200 text-[#0B2F64]"
                    : "bg-slate-100 border-slate-200 text-slate-400"
                }`}
              >
                {config.audioAutoplay ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900 leading-tight">
                  Tự động phát âm
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Phát âm tiếng Anh ngay khi hiển thị câu hỏi
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={config.audioAutoplay}
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  audioAutoplay: !prev.audioAutoplay,
                }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                config.audioAutoplay ? "bg-[#0B2F64]" : "bg-slate-300"
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform shadow-xs absolute top-1 left-1 ${
                  config.audioAutoplay ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Round Size (Active for smart_hybrid) */}
          <div
            className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-2 ${
              config.questionFormat === "smart_hybrid"
                ? "border-slate-200/90 bg-slate-50/50"
                : "border-slate-100 bg-slate-50/20 opacity-60"
            }`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-slate-900">
                Số từ mỗi vòng học
              </h4>
              <span className="text-[11px] text-slate-500">
                {config.questionFormat === "smart_hybrid"
                  ? `${config.roundSize} từ/vòng`
                  : "Chế độ toàn bộ từ"}
              </span>
            </div>

            {config.questionFormat === "smart_hybrid" ? (
              <div className="grid grid-cols-3 gap-2 mt-1">
                {roundSizeOptions.map((size) => {
                  const isSelected = config.roundSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({ ...prev, roundSize: size }))
                      }
                      className={`py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer font-numeric ${
                        isSelected
                          ? "bg-[#0B2F64] text-white border-[#0B2F64] shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {size} từ
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-1">
                Áp dụng cho toàn bộ {totalTerms} câu trong 1 vòng duy nhất
              </p>
            )}
          </div>
        </section>
      </div>

      {/* 3. Bottom Action Footer */}
      <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:bg-slate-100 font-bold text-sm transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại học phần</span>
          </button>
        ) : (
          <div />
        )}

        <div className="w-full sm:w-auto flex items-center gap-3">
          <span className="hidden sm:inline text-xs text-slate-400">
            Mẹo: Nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-semibold text-slate-600 border border-slate-200">Enter</kbd> để bắt đầu ngay
          </span>

          <button
            type="button"
            onClick={() => onStart(config)}
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl font-bold text-base text-white bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] shadow-sm hover:shadow transition-all cursor-pointer active:scale-98"
          >
            <span>Bắt đầu học ngay ({totalTerms} từ)</span>
            <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default LearnSetupView;
