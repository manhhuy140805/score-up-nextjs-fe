"use client";

import React, { useState, useEffect, useRef } from "react";
import { ScoryAvatar } from "./ScoryAvatar";
import { ScoryEmotion, ScorySize } from "../types";
import { Sparkles, Play, Volume2, VolumeX, Zap, Flame, Trophy } from "lucide-react";
import {
  MASCOT_STATS_DEFAULT_TTL_MS,
  applyMascotUpdateToStats,
  getMascotStats,
  addMascotXp,
  subscribeMascotUpdates,
  MascotStatsResponse,
} from "@/services/mascot.service";
import { LevelUpCelebrationModal } from "./LevelUpCelebrationModal";

function playWebAudioChime(type: ScoryEmotion) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === "happy") {
      // 2 warm sweet notes (E5 -> G5)
      [659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.12, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.35);
      });
    } else if (type === "excited") {
      // 4 triumphant ascending fanfare notes (C5 -> E5 -> G5 -> C6)
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.15, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.38);
      });
    } else if (type === "encouraging") {
      // Warm comforting gentle chord (F4 -> A4)
      [349.23, 440.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.1, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.45);
      });
    } else if (type === "thinking") {
      // Tech curiosity blip (A5 -> D6)
      [880.0, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.08, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.25);
      });
    } else if (type === "waving") {
      // Friendly greeting melody (G5 -> C6)
      [783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.1, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.3);
      });
    } else if (type === "idle") {
      // Relaxing soft breath tone (D5)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch {
    // Graceful fallback if audio blocked
  }
}

const EMOTION_CONFIG: {
  key: ScoryEmotion;
  label: string;
  badge: string;
  speech: string;
  color: string;
}[] = [
  {
    key: "idle",
    label: "Thư giãn (Idle)",
    badge: "Lơ lửng & chớp mắt",
    speech: "Chào bạn! Scory đã sẵn sàng đồng hành cùng bạn học từ vựng hôm nay rồi đấy!",
    color: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    key: "happy",
    label: "Vui vẻ (Happy)",
    badge: "Vỗ tay tán thưởng & Mắt cười",
    speech: "Chính xác rồi! Bạn nhớ nghĩa của từ vựng này rất chuẩn đấy!",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    key: "excited",
    label: "Hào hứng (Excited)",
    badge: "Mắt sao vàng & nhún nảy",
    speech: "ĐỈNH QUÁ! 🔥 Chuỗi streak đúng liên tiếp! Năng lượng học tập hôm nay quá tuyệt vời!",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    key: "encouraging",
    label: "Động viên (Encouraging)",
    badge: "Nghiêng đầu & thấu hiểu",
    speech: "Đừng nản lòng nhé! Từ này hơi hóc búa một xíu, cùng xem lại giải thích nào!",
    color: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    key: "thinking",
    label: "Suy tư (Thinking)",
    badge: "Mắt ngước & dấu hỏi LED",
    speech: "Hmm... Để Scory suy nghĩ xem có mẹo ghi nhớ nào thú vị cho từ này không nhé...",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    key: "waving",
    label: "Vẫy tay (Waving)",
    badge: "Vẫy tay chào & nháy mắt",
    speech: "Chào mừng bạn bước vào buổi học! Cố gắng hoàn thành trọn vẹn hôm nay nhé!",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
];

const SIZES: { key: ScorySize; label: string }[] = [
  { key: "sm", label: "SM (48px)" },
  { key: "md", label: "MD (72px)" },
  { key: "lg", label: "LG (96px)" },
  { key: "xl", label: "XL (128px)" },
  { key: "2xl", label: "2XL (160px)" },
];

export const ScoryShowcase: React.FC = () => {
  const [selectedEmotion, setSelectedEmotion] = useState<ScoryEmotion>("idle");
  const [selectedSize, setSelectedSize] = useState<ScorySize>("xl");
  const [isFloating, setIsFloating] = useState<boolean>(true);
  const [showThruster, setShowThruster] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [isPlayingDemo, setIsPlayingDemo] = useState<boolean>(false);
  const [transitionBadge, setTransitionBadge] = useState<string | null>(null);
  const [customSpeech, setCustomSpeech] = useState<string | null>(null);

  // Gamification states (FE-56)
  const [stats, setStats] = useState<MascotStatsResponse | null>(null);
  const [isAddingXp, setIsAddingXp] = useState<boolean>(false);
  const [isLevelUpModalOpen, setIsLevelUpModalOpen] = useState<boolean>(false);
  const [levelUpData, setLevelUpData] = useState<{
    newLevel: number;
    streak: number;
    xpGained?: number;
  }>({ newLevel: 1, streak: 1 });

  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    let isMounted = true;

    getMascotStats({ maxAgeMs: MASCOT_STATS_DEFAULT_TTL_MS }).then((data) => {
      if (!isMounted) return;
      setStats(data);
      if (data.companionMood && data.companionMood !== "idle") {
        setSelectedEmotion(data.companionMood as ScoryEmotion);
      }
    });

    const unsubscribe = subscribeMascotUpdates((updateData) => {
      if (!isMounted) return;

      if ("leveledUp" in updateData && updateData.leveledUp) {
        setLevelUpData((prev) => ({
          newLevel: updateData.companionLevel,
          streak: prev.streak,
          xpGained: updateData.addedXp,
        }));
        setIsLevelUpModalOpen(true);
        if (soundEnabledRef.current) playWebAudioChime("excited");
        setSelectedEmotion("excited");
      }

      setStats((prev) => applyMascotUpdateToStats(prev, updateData));
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleEarnXp = async (amount: number, action: string) => {
    if (isAddingXp) return;
    setIsAddingXp(true);
    try {
      const res = await addMascotXp(amount, action);
      if (res.leveledUp) {
        setLevelUpData({
          newLevel: res.companionLevel,
          streak: stats?.currentStreak || 1,
          xpGained: amount,
        });
        setIsLevelUpModalOpen(true);
        if (soundEnabled) playWebAudioChime("excited");
        setSelectedEmotion("excited");
      } else {
        handleSwitchEmotion("happy", `+${amount} XP: Tích lũy kinh nghiệm thành công!`);
      }
    } catch (err) {
      console.error("Failed to earn XP:", err);
    } finally {
      setIsAddingXp(false);
    }
  };

  const activeConfig =
    EMOTION_CONFIG.find((e) => e.key === selectedEmotion) || EMOTION_CONFIG[0];

  const handleSwitchEmotion = (target: ScoryEmotion, badgeText?: string) => {
    setSelectedEmotion(target);
    setCustomSpeech(null);
    if (badgeText) {
      setTransitionBadge(badgeText);
      setTimeout(() => setTransitionBadge(null), 2500);
    }
    if (soundEnabled) {
      playWebAudioChime(target);
    }
  };

  const runProgressionDemo = () => {
    if (isPlayingDemo) return;
    setIsPlayingDemo(true);

    // Bước 1: Thư giãn
    setSelectedEmotion("idle");
    setTransitionBadge("1️⃣ Thư giãn: Chờ bạn làm bài ôn tập...");
    setCustomSpeech("Scory đang thư giãn và chờ bạn trả lời câu hỏi ôn tập...");
    if (soundEnabled) playWebAudioChime("idle");

    // Bước 2: Chuyển sang Vui vẻ sau 1.8s
    setTimeout(() => {
      setSelectedEmotion("happy");
      setTransitionBadge("⚡ Chuyển cảnh 1: Bật nảy vui vẻ & Sóng năng lượng vàng!");
      setCustomSpeech("Chính xác rồi! Bạn làm đúng câu đầu tiên, tuyệt vời! 🎉");
      if (soundEnabled) playWebAudioChime("happy");

      // Bước 3: Chuyển sang Hào hứng sau 2.2s tiếp theo
      setTimeout(() => {
        setSelectedEmotion("excited");
        setTransitionBadge("🚀 Chuyển cảnh 2: Phóng tên lửa, Bão sao vàng & Reo hò!");
        setCustomSpeech("STREAK 5 CÂU LIÊN TIẾP! 🔥 Bùng nổ năng lượng học tập!");
        if (soundEnabled) playWebAudioChime("excited");

        setTimeout(() => {
          setIsPlayingDemo(false);
          setTransitionBadge(null);
        }, 3200);
      }, 2200);
    }, 1800);
  };

  const runMistakeComfortDemo = () => {
    if (isPlayingDemo) return;
    setIsPlayingDemo(true);

    // Bước 1: Suy tư
    setSelectedEmotion("thinking");
    setTransitionBadge("💡 Suy tư: Nghiêng người & Dấu hỏi LED tìm mẹo ghi nhớ...");
    setCustomSpeech("Hmm... Từ vựng này hơi khó nhớ một xíu, để Scory suy nghĩ mẹo nhé...");
    if (soundEnabled) playWebAudioChime("thinking");

    // Bước 2: Động viên sau 2s
    setTimeout(() => {
      setSelectedEmotion("encouraging");
      setTransitionBadge("💙 Động viên: Nghiêng đầu cảm thông & Trái tim ấm áp!");
      setCustomSpeech("Đừng lo lắng nhé! Ai cũng có lúc nhầm lẫn, cùng xem lại giải thích nào!");
      if (soundEnabled) playWebAudioChime("encouraging");

      // Bước 3: Vui vẻ sau 2.4s khi sửa đúng
      setTimeout(() => {
        setSelectedEmotion("happy");
        setTransitionBadge("⚡ Vui vẻ: Bật nảy ăn mừng khi bạn đã hiểu bài!");
        setCustomSpeech("Hay lắm! Bạn đã nắm vững từ này rồi đấy! Tiếp tục nào! 👏");
        if (soundEnabled) playWebAudioChime("happy");

        setTimeout(() => {
          setIsPlayingDemo(false);
          setTransitionBadge(null);
        }, 3000);
      }, 2400);
    }, 2000);
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6 bg-white rounded-3xl shadow-xl border border-slate-100 space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[var(--color-primary)] text-xs font-bold mb-1">
            <Sparkles size={14} />
            <span>Linh vật ScoreUp Scory • Visual Showcase</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Tạo hình & Hoạt họa Robot Scory
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            100% Vector SVG, ánh sáng LED công nghệ, CSS Keyframes thuần túy không phụ thuộc thư viện ngoài.
          </p>
        </div>

        {/* CONTROLS SWITCH */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFloating(!isFloating)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              isFloating
                ? "bg-blue-50 border-blue-200 text-[var(--color-primary)] shadow-2xs"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            Lơ lửng: {isFloating ? "BẬT" : "TẮT"}
          </button>
          <button
            type="button"
            onClick={() => setShowThruster(!showThruster)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              showThruster
                ? "bg-blue-50 border-blue-200 text-[var(--color-primary)] shadow-2xs"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            Lửa phản lực: {showThruster ? "BẬT" : "TẮT"}
          </button>
          <button
            type="button"
            onClick={() => {
              const nextVal = !soundEnabled;
              setSoundEnabled(nextVal);
              if (nextVal) playWebAudioChime("happy");
            }}
            title="Âm thanh Web Audio tổng hợp"
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
              soundEnabled
                ? "bg-amber-50 border-amber-300 text-amber-700 shadow-2xs"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>Âm thanh: {soundEnabled ? "BẬT" : "TẮT"}</span>
          </button>
        </div>
      </div>

      {/* GAMIFICATION STATS (FE-56): STREAK FLAME, LEVEL & XP */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-800/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20 shrink-0">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white tracking-tight">
                  Trạng Thái Linh Vật & Chuỗi Học Tập
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                  FE-56 Real-time
                </span>
              </div>
              <p className="text-xs text-blue-200">
                Dữ liệu đồng bộ trực tiếp từ Backend: chuỗi Streak Flame, cấp bậc và điểm kinh nghiệm XP.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* STREAK BADGE */}
            <div
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-xs shadow-md border border-amber-300/40"
              title={`Kỷ lục học liên tục: ${stats?.maxStreak || 1} ngày`}
            >
              <Flame size={16} className="fill-amber-200 text-amber-100 animate-pulse" />
              <span>{stats?.currentStreak || 1} NGÀY LIÊN TIẾP</span>
            </div>
          </div>
        </div>

        {/* 3 STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-black text-base shrink-0 font-numeric">
              {stats?.companionLevel || 1}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-blue-300 tracking-wider block">
                Cấp Độ Linh Vật
              </span>
              <span className="text-sm font-black text-white">
                Level {stats?.companionLevel || 1}
              </span>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Zap size={20} className="fill-amber-400 text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] uppercase font-bold text-amber-300 tracking-wider block">
                Tiến Độ Lên Cấp (XP)
              </span>
              <span className="text-sm font-black text-white font-numeric">
                {stats?.currentXp || 0} / {stats?.nextLevelXp || 100} XP
              </span>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles size={20} className="text-emerald-400" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider block">
                Tâm Trạng Scory
              </span>
              <span className="text-sm font-black text-white capitalize">
                {stats?.companionMood === "happy"
                  ? "Vui vẻ 😊"
                  : stats?.companionMood === "excited"
                  ? "Hào hứng 🚀"
                  : stats?.companionMood === "encouraging"
                  ? "Động viên 💙"
                  : stats?.companionMood === "thinking"
                  ? "Suy tư 💡"
                  : "Thư giãn 🌿"}
              </span>
            </div>
          </div>
        </div>

        {/* PROGRESS BAR */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-bold text-blue-200">
            <span>Tiến trình đến Level {(stats?.companionLevel || 1) + 1}</span>
            <span className="font-numeric">
              {Math.min(
                100,
                Math.round(
                  ((stats?.currentXp || 0) / Math.max(1, stats?.nextLevelXp || 100)) * 100
                )
              )}%
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden p-0.5 border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 transition-all duration-700 shadow-md shadow-amber-500/50"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(
                    5,
                    Math.round(
                      ((stats?.currentXp || 0) / Math.max(1, stats?.nextLevelXp || 100)) * 100
                    )
                  )
                )}%`,
              }}
            />
          </div>
        </div>

        {/* INTERACTIVE XP ACTION BUTTONS */}
        <div className="pt-2 border-t border-white/10">
          <span className="text-xs font-bold text-amber-300 block mb-2">
            Thử nghiệm nhận XP & thăng cấp (gọi POST /api/v1/users/me/mascot-xp):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleEarnXp(15, "quick_practice")}
              disabled={isAddingXp}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <Zap size={13} className="text-amber-400 fill-amber-400" />
              <span>+15 XP (Luyện 5 câu TOEIC)</span>
            </button>

            <button
              type="button"
              onClick={() => handleEarnXp(30, "complete_vocab_round")}
              disabled={isAddingXp}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <Sparkles size={13} className="text-yellow-400" />
              <span>+30 XP (Học 10 từ vựng)</span>
            </button>

            <button
              type="button"
              onClick={() => handleEarnXp(60, "finish_mock_exam")}
              disabled={isAddingXp}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs transition-all hover:scale-[1.02] active:scale-98 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-md shadow-orange-500/20"
            >
              <Trophy size={13} className="fill-slate-950" />
              <span>+60 XP (Nộp bài thi thử)</span>
            </button>
          </div>
        </div>
      </div>

      {/* TRANSITION DEMO HIGHLIGHT BANNER */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-md border border-blue-800/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-[#FFB800] text-slate-950 text-[10px] font-black uppercase tracking-wider">
              Nâng cấp toàn diện
            </span>
            <span className="font-extrabold text-sm sm:text-base text-yellow-300">
              Hiệu ứng chuyển cảnh cho toàn bộ 6 cảm xúc
            </span>
          </div>
          <p className="text-xs text-blue-200 max-w-xl">
            Tất cả mọi chuyển đổi đều có hiệu ứng biểu cảm riêng: Bật nảy vui vẻ, Phóng tên lửa & Bão sao vàng, Nghiêng đầu & Trái tim ấm áp, Dấu hỏi LED suy tư, Sóng tay vẫy chào và Hạ cánh thở êm đềm!
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={runProgressionDemo}
            disabled={isPlayingDemo}
            className={`flex-1 md:flex-none px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg ${
              isPlayingDemo
                ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                : "bg-gradient-to-r from-amber-400 to-[#FFB800] hover:from-amber-300 hover:to-amber-400 text-slate-950 hover:shadow-amber-500/25 active:scale-95"
            }`}
          >
            <Play size={13} className={isPlayingDemo ? "animate-spin" : "fill-current"} />
            <span>Kịch bản 1: Chuỗi Streak</span>
          </button>

          <button
            type="button"
            onClick={runMistakeComfortDemo}
            disabled={isPlayingDemo}
            className={`flex-1 md:flex-none px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg ${
              isPlayingDemo
                ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                : "bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-slate-950 hover:shadow-sky-500/25 active:scale-95"
            }`}
          >
            <Play size={13} className={isPlayingDemo ? "animate-spin" : "fill-current"} />
            <span>Kịch bản 2: Từ khó & An ủi</span>
          </button>
        </div>
      </div>

      {/* STAGE & SPEECH BUBBLE PREVIEW */}
      <div className="relative rounded-3xl bg-radial from-slate-50 to-slate-100/90 border border-slate-200/80 p-8 flex flex-col items-center justify-center min-h-[320px] overflow-hidden">
        {/* BACKGROUND GLOW */}
        <div className="absolute w-72 h-72 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />

        {/* TRANSITION NOTIFICATION PILL */}
        {transitionBadge && (
          <div className="absolute top-4 z-20 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-sm border border-amber-300 shadow-md text-slate-800 text-xs font-bold flex items-center gap-2 animate-bounce">
            <span>{transitionBadge}</span>
          </div>
        )}

        {/* SPEECH BUBBLE */}
        <div className="relative z-10 max-w-md mb-6 animate-fadeIn mt-4">
          <div className="relative bg-white px-5 py-3.5 rounded-2xl shadow-lg border border-slate-100 text-slate-800 text-sm font-semibold text-center leading-relaxed">
            <span className="mr-1.5">💬</span>
            <span>&ldquo;{customSpeech || activeConfig.speech}&rdquo;</span>
            {/* Bubble arrow pointing down to Scory */}
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-b border-r border-slate-100 transform rotate-45" />
          </div>
        </div>

        {/* SCORY AVATAR */}
        <div className="relative z-10 py-2">
          <ScoryAvatar
            emotion={selectedEmotion}
            size={selectedSize}
            isFloating={isFloating}
            showThrusterGlow={showThruster}
            onClick={() => {
              // Click cycles through emotions
              const nextIndex =
                (EMOTION_CONFIG.findIndex((e) => e.key === selectedEmotion) + 1) %
                EMOTION_CONFIG.length;
              handleSwitchEmotion(EMOTION_CONFIG[nextIndex].key);
            }}
          />
        </div>

        {/* ALL 6 EMOTIONS QUICK TRANSITION BUTTONS */}
        <div className="relative z-10 mt-5 w-full">
          <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider text-center mb-2">
            Thử nghiệm trực tiếp hiệu ứng chuyển cảnh (Bấm bất kỳ nút nào):
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchEmotion("idle", "🌿 Chuyển cảnh: Hạ cánh thở nhẹ & Đôi mắt định vị!")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                selectedEmotion === "idle"
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span>🌿 Thư giãn (Hạ cánh thở)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSwitchEmotion("happy", "⚡ Chuyển cảnh: Bật nảy vui vẻ & Vỗ tay chúc mừng!")
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                selectedEmotion === "happy"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              <Zap size={12} className="text-emerald-500 fill-emerald-500" />
              <span>⚡ Vui vẻ (Vỗ tay 👏)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSwitchEmotion("excited", "🚀 Chuyển cảnh: Phóng tên lửa, Bão sao vàng & Reo hò!")
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                selectedEmotion === "excited"
                  ? "bg-amber-500 text-slate-950 font-black border-amber-500 shadow-xs"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <Flame size={12} className="text-amber-500 fill-amber-500" />
              <span>🚀 Hào hứng (Tên lửa & Bão sao)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSwitchEmotion("encouraging", "💙 Chuyển cảnh: Nghiêng đầu cảm thông & Trái tim ấm áp!")
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                selectedEmotion === "encouraging"
                  ? "bg-sky-600 text-white border-sky-600 shadow-xs"
                  : "bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100"
              }`}
            >
              <span>💙 Động viên (Trái tim LED)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSwitchEmotion("thinking", "💡 Chuyển cảnh: Nghiêng người & Dấu hỏi LED pop nảy!")
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                selectedEmotion === "thinking"
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                  : "bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100"
              }`}
            >
              <span>💡 Suy tư (Dấu hỏi LED)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSwitchEmotion("waving", "👋 Chuyển cảnh: Nghiêng chào, Vung tay & Sóng tay vẫy!")
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                selectedEmotion === "waving"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100"
              }`}
            >
              <span>👋 Vẫy tay (Sóng vẫy)</span>
            </button>
          </div>
        </div>

        {/* INTERACTION HINT */}
        <p className="relative z-10 text-[11px] font-bold text-slate-400 mt-4 flex items-center gap-1.5">
          <span>💡 Mẹo: Nhấp vào các nút chuyển cảnh ở trên hoặc nhấp thẳng vào Scory để kiểm tra hiệu ứng chuyển cảnh tương ứng!</span>
        </p>
      </div>

      {/* EMOTION SWITCHER */}
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-2.5">
          Chọn biểu cảm trực tiếp (6 trạng thái LED):
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {EMOTION_CONFIG.map((item) => {
            const isSelected = selectedEmotion === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSwitchEmotion(item.key)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? "bg-white border-[var(--color-primary)] ring-2 ring-blue-500/20 shadow-sm"
                    : "bg-slate-50 border-slate-200/80 hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="text-xs font-bold text-slate-800">{item.label}</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight">
                  {item.badge}
                </div>
                <div
                  className={`mt-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded text-center border ${item.color}`}
                >
                  {item.key.toUpperCase()}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SIZE SWITCHER */}
      <div>
        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-2.5">
          Kích thước hiển thị (Responsive Scales):
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {SIZES.map((sz) => (
            <button
              key={sz.key}
              type="button"
              onClick={() => setSelectedSize(sz.key)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                selectedSize === sz.key
                  ? "bg-blue-50 border-[var(--color-primary)] text-[var(--color-primary)] shadow-2xs"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {sz.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODAL CHÚC MỪNG THĂNG CẤP (FE-56) */}
      <LevelUpCelebrationModal
        isOpen={isLevelUpModalOpen}
        onClose={() => setIsLevelUpModalOpen(false)}
        newLevel={levelUpData.newLevel}
        currentStreak={levelUpData.streak}
        xpGained={levelUpData.xpGained}
      />
    </div>
  );
};
