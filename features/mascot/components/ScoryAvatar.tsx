"use client";

import React, { useState, useEffect, useRef } from "react";
import { ScoryAvatarProps, ScorySize, ScoryTransition } from "../types";

const SIZE_MAP: Record<ScorySize, { width: number; height: number; className: string }> = {
  sm: { width: 48, height: 52, className: "w-12 h-[52px]" },
  md: { width: 72, height: 78, className: "w-[72px] h-[78px]" },
  lg: { width: 96, height: 104, className: "w-24 h-[104px]" },
  xl: { width: 128, height: 138, className: "w-32 h-[138px]" },
  "2xl": { width: 160, height: 172, className: "w-40 h-[172px]" },
};

export const ScoryAvatar: React.FC<ScoryAvatarProps> = ({
  emotion = "idle",
  size = "md",
  isFloating = true,
  className = "",
  onClick,
  showThrusterGlow = true,
  transitionTrigger = 0,
}) => {
  const currentSize = SIZE_MAP[size] || SIZE_MAP.md;
  const prevEmotionRef = useRef<string>(emotion);
  const isFirstMountRef = useRef<boolean>(true);
  const [activeTransition, setActiveTransition] = useState<ScoryTransition>(null);

  useEffect(() => {
    // Avoid running transition on initial render unless triggered explicitly
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    const prev = prevEmotionRef.current;
    let nextTrans: ScoryTransition = null;

    if (prev !== emotion || transitionTrigger > 0) {
      switch (emotion) {
        case "happy":
          nextTrans = "to-happy";
          break;
        case "excited":
          nextTrans = "to-excited";
          break;
        case "encouraging":
          nextTrans = "to-encouraging";
          break;
        case "thinking":
          nextTrans = "to-thinking";
          break;
        case "waving":
          nextTrans = "to-waving";
          break;
        case "idle":
          nextTrans = "to-idle";
          break;
        default:
          nextTrans = "generic";
          break;
      }
    }

    if (nextTrans) {
      setActiveTransition(nextTrans);
      const timer = setTimeout(() => {
        setActiveTransition(null);
      }, 850);
      prevEmotionRef.current = emotion;
      return () => clearTimeout(timer);
    }

    prevEmotionRef.current = emotion;
  }, [emotion, transitionTrigger]);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        onClick ? "cursor-pointer group" : ""
      } ${className}`}
      onClick={onClick}
      role={onClick ? "button" : "img"}
      aria-label={`ScoreUp Mascot Scory (${emotion})`}
    >
      <div
        className={`relative transition-transform duration-300 ${
          isFloating && !activeTransition ? "animate-scory-float" : ""
        } ${
          activeTransition === "to-happy" || activeTransition === "idle-to-happy"
            ? "scory-trans-happy-active"
            : ""
        } ${
          activeTransition === "to-excited" || activeTransition === "happy-to-excited"
            ? "scory-trans-excited-active"
            : ""
        } ${
          activeTransition === "to-encouraging"
            ? "scory-trans-encouraging-active"
            : ""
        } ${
          activeTransition === "to-thinking"
            ? "scory-trans-thinking-active"
            : ""
        } ${
          activeTransition === "to-waving"
            ? "scory-trans-waving-active"
            : ""
        } ${
          activeTransition === "to-idle"
            ? "scory-trans-idle-active"
            : ""
        } ${
          activeTransition === "generic"
            ? "scory-trans-generic-active"
            : ""
        } ${onClick ? "group-hover:scale-105 active:scale-95" : ""}`}
        style={{
          width: currentSize.width,
          height: currentSize.height,
        }}
      >
        <svg
          viewBox="0 0 120 130"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-md overflow-visible"
        >
          <defs>
            {/* INLINE CSS STYLES & DYNAMIC KEYFRAMES */}
            <style>{`
              @keyframes scory-float {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-6px); }
              }
              @keyframes scory-celebrate {
                0%, 100% { transform: translateY(0px); }
                35% { transform: translateY(-10px); }
                65% { transform: translateY(0px); }
                80% { transform: translateY(-3px); }
              }
              @keyframes scory-pulse-glow {
                0%, 100% { opacity: 0.85; filter: drop-shadow(0 0 4px #FFB800); }
                50% { opacity: 1; filter: drop-shadow(0 0 8px #FFB800); }
              }
              @keyframes scory-thruster-pulse {
                0%, 100% {
                  transform: scaleY(1) scaleX(1);
                  opacity: 0.9;
                }
                50% {
                  transform: scaleY(1.15) scaleX(0.95);
                  opacity: 1;
                  filter: drop-shadow(0 3px 8px rgba(255, 184, 0, 0.65));
                }
              }
              @keyframes scory-sparkle {
                0%, 100% { transform: scale(0.8) rotate(0deg); opacity: 0.6; }
                50% { transform: scale(1.2) rotate(45deg); opacity: 1; }
              }

              /* --- HỆ THỐNG CHUYỂN CẢNH TOÀN DIỆN CHO TẤT CẢ 6 CẢM XÚC (TRANSITIONS) --- */
              /* 1. Sang Vui vẻ: Bật nảy vui sướng (Squash, Stretch & Hop) */
              @keyframes scory-trans-bounce-happy {
                0% { transform: translateY(0) scale(1, 1); }
                18% { transform: translateY(3px) scale(1.06, 0.94); }
                45% { transform: translateY(-13px) scale(0.95, 1.07); }
                68% { transform: translateY(2px) scale(1.02, 0.98); }
                84% { transform: translateY(-3px) scale(0.99, 1.01); }
                100% { transform: translateY(0) scale(1, 1); }
              }

              /* 2. Sang Hào hứng: Phóng vút phản lực tên lửa ScoreUp (Super Booster Launch) */
              @keyframes scory-trans-launch-excited {
                0% { transform: translateY(0) scale(1, 1) rotate(0deg); }
                14% { transform: translateY(4px) scale(1.08, 0.92) rotate(0deg); }
                38% { transform: translateY(-20px) scale(0.9, 1.12) rotate(-4deg); }
                58% { transform: translateY(-13px) scale(1.04, 0.96) rotate(3deg); }
                78% { transform: translateY(-4px) scale(0.98, 1.02) rotate(-1deg); }
                100% { transform: translateY(0) scale(1, 1) rotate(0deg); }
              }

              /* 3. Sang Động viên: Nghiêng đầu nhẹ nhàng & hạ người êm dịu (Comforting Nod) */
              @keyframes scory-trans-comfort-nod {
                0% { transform: translateY(0) rotate(0deg); }
                28% { transform: translateY(3px) rotate(-4deg); }
                65% { transform: translateY(1.5px) rotate(-2.5deg); }
                100% { transform: translateY(0) rotate(-1.5deg); }
              }

              /* 4. Sang Suy tư: Nghiêng người ngước lên tò mò & nâng người (Inquisitive Tilt) */
              @keyframes scory-trans-think-tilt {
                0% { transform: translateY(0) rotate(0deg); }
                32% { transform: translateY(-5px) rotate(3.5deg); }
                68% { transform: translateY(-2px) rotate(2.5deg); }
                100% { transform: translateY(0) rotate(1.5deg); }
              }

              /* 5. Sang Vẫy tay: Nghiêng chào thân thiện & nảy đón chào (Welcoming Greet) */
              @keyframes scory-trans-wave-greet {
                0% { transform: translateY(0) rotate(0deg); }
                25% { transform: translateY(-6px) rotate(-3.5deg); }
                58% { transform: translateY(2px) rotate(2deg); }
                82% { transform: translateY(-2px) rotate(-1deg); }
                100% { transform: translateY(0) rotate(0deg); }
              }

              /* 6. Về Thư giãn: Thở êm dịu, hạ cánh ổn định (Breathing Settle) */
              @keyframes scory-trans-settle-idle {
                0% { transform: translateY(-5px) scale(1.03); }
                42% { transform: translateY(3px) scale(0.97); }
                75% { transform: translateY(-1px) scale(1.01); }
                100% { transform: translateY(0) scale(1); }
              }

              /* Chuyển cảnh chung nhẹ nhàng */
              @keyframes scory-trans-generic-pop {
                0% { transform: scale(0.95); }
                50% { transform: scale(1.04); }
                100% { transform: scale(1); }
              }

              /* Class mapping chuyển cảnh cho thân robot */
              .scory-trans-happy-active {
                animation: scory-trans-bounce-happy 0.75s cubic-bezier(0.34, 1.56, 0.64, 1);
              }
              .scory-trans-excited-active {
                animation: scory-trans-launch-excited 0.85s cubic-bezier(0.22, 1, 0.36, 1);
              }
              .scory-trans-encouraging-active {
                animation: scory-trans-comfort-nod 0.75s ease-out;
              }
              .scory-trans-thinking-active {
                animation: scory-trans-think-tilt 0.75s ease-out;
              }
              .scory-trans-waving-active {
                animation: scory-trans-wave-greet 0.75s cubic-bezier(0.34, 1.56, 0.64, 1);
              }
              .scory-trans-idle-active {
                animation: scory-trans-settle-idle 0.7s ease-out;
              }
              .scory-trans-generic-active {
                animation: scory-trans-generic-pop 0.35s ease-out;
              }

              /* --- HIỆU ỨNG SVG VISUAL FX ĐA DẠNG CHO TỪNG CẢM XÚC --- */
              /* FX Vui vẻ: Sóng năng lượng tỏa tròn (Gold & Cyan Ripple) */
              @keyframes scory-ring-expand-happy {
                0% { r: 12px; opacity: 0.95; stroke-width: 3.5px; }
                100% { r: 54px; opacity: 0; stroke-width: 0.5px; }
              }
              @keyframes scory-ring-expand-cyan {
                0% { r: 8px; opacity: 0; stroke-width: 3px; }
                20% { opacity: 0.9; }
                100% { r: 46px; opacity: 0; stroke-width: 0.5px; }
              }
              .scory-anim-ring-happy-gold {
                animation: scory-ring-expand-happy 0.7s ease-out forwards;
              }
              .scory-anim-ring-happy-cyan {
                animation: scory-ring-expand-cyan 0.7s ease-out forwards;
              }

              /* FX Hào hứng: Sóng xung kích kép cực mạnh & Bão sao vàng */
              @keyframes scory-shockwave-excited-gold {
                0% { r: 14px; opacity: 1; stroke-width: 4.5px; }
                100% { r: 68px; opacity: 0; stroke-width: 0.5px; }
              }
              @keyframes scory-shockwave-excited-cyan {
                0% { r: 10px; opacity: 0; stroke-width: 3.5px; }
                18% { opacity: 1; }
                100% { r: 60px; opacity: 0; stroke-width: 0.5px; }
              }
              .scory-anim-ring-excited-gold {
                animation: scory-shockwave-excited-gold 0.85s cubic-bezier(0.16, 1, 0.3, 1) forwards;
              }
              .scory-anim-ring-excited-cyan {
                animation: scory-shockwave-excited-cyan 0.85s cubic-bezier(0.16, 1, 0.3, 1) forwards;
              }

              @keyframes scory-burst-p1 {
                0% { transform: translate(60px, 60px) scale(0.2); opacity: 1; }
                100% { transform: translate(22px, 20px) scale(1.1) rotate(-45deg); opacity: 0; }
              }
              @keyframes scory-burst-p2 {
                0% { transform: translate(60px, 60px) scale(0.2); opacity: 1; }
                100% { transform: translate(98px, 20px) scale(1.1) rotate(45deg); opacity: 0; }
              }
              @keyframes scory-burst-p3 {
                0% { transform: translate(60px, 60px) scale(0.2); opacity: 1; }
                100% { transform: translate(14px, 62px) scale(0.9) rotate(-30deg); opacity: 0; }
              }
              @keyframes scory-burst-p4 {
                0% { transform: translate(60px, 60px) scale(0.2); opacity: 1; }
                100% { transform: translate(106px, 62px) scale(0.9) rotate(30deg); opacity: 0; }
              }
              @keyframes scory-burst-p5 {
                0% { transform: translate(60px, 60px) scale(0.2); opacity: 1; }
                100% { transform: translate(60px, 6px) scale(1.2) rotate(60deg); opacity: 0; }
              }
              .scory-burst-p1-anim { animation: scory-burst-p1 0.75s ease-out forwards; }
              .scory-burst-p2-anim { animation: scory-burst-p2 0.75s ease-out forwards; }
              .scory-burst-p3-anim { animation: scory-burst-p3 0.75s ease-out forwards; }
              .scory-burst-p4-anim { animation: scory-burst-p4 0.75s ease-out forwards; }
              .scory-burst-p5-anim { animation: scory-burst-p5 0.75s ease-out forwards; }

              /* Phản lực bùng cháy mạnh mẽ lúc phóng tên lửa (Booster Surge) */
              @keyframes scory-flame-burst {
                0% { transform: scaleY(1) scaleX(1); }
                30% { transform: scaleY(1.45) scaleX(1.3); filter: drop-shadow(0 4px 14px rgba(255,184,0,0.95)); }
                65% { transform: scaleY(1.2) scaleX(1.1); }
                100% { transform: scaleY(1) scaleX(1); }
              }
              .scory-flame-burst-active {
                transform-box: fill-box;
                transform-origin: top center;
                animation: scory-flame-burst 0.85s ease-out forwards !important;
              }

              /* FX Động viên: Trái tim ấm áp & Vầng hào quang cảm thông */
              @keyframes scory-heart-rise-anim {
                0% { transform: translate(60px, 76px) scale(0.2); opacity: 0; }
                30% { transform: translate(60px, 50px) scale(1.25); opacity: 1; }
                70% { transform: translate(60px, 32px) scale(1); opacity: 0.9; }
                100% { transform: translate(60px, 16px) scale(0.7); opacity: 0; }
              }
              .scory-anim-heart-rise {
                animation: scory-heart-rise-anim 0.8s ease-out forwards;
              }
              @keyframes scory-encourage-aura-expand {
                0% { r: 14px; opacity: 0.9; stroke-width: 3px; }
                100% { r: 50px; opacity: 0; stroke-width: 0.5px; }
              }
              .scory-anim-encourage-aura {
                animation: scory-encourage-aura-expand 0.75s ease-out forwards;
              }

              /* FX Suy tư: Dấu hỏi LED công nghệ pop & Sóng radar quét */
              @keyframes scory-idea-bubble-pop {
                0% { transform: translate(84px, 34px) scale(0); opacity: 0; }
                45% { transform: translate(84px, 19px) scale(1.25); opacity: 1; }
                70% { transform: translate(84px, 23px) scale(0.95); opacity: 1; }
                100% { transform: translate(84px, 21px) scale(1); opacity: 0.92; }
              }
              .scory-anim-idea-pop {
                animation: scory-idea-bubble-pop 0.75s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
              }
              @keyframes scory-think-radar-pulse {
                0% { r: 5px; opacity: 1; stroke-width: 2.2px; }
                100% { r: 18px; opacity: 0; stroke-width: 0.5px; }
              }
              .scory-anim-think-pulse {
                animation: scory-think-radar-pulse 0.75s ease-out forwards;
              }

              /* FX Vẫy tay: Sóng tay vẫy chào phát ra từ bàn tay phải */
              @keyframes scory-wave-hand-ripple-1 {
                0% { r: 4px; opacity: 1; stroke-width: 2.2px; }
                100% { r: 24px; opacity: 0; stroke-width: 0.5px; }
              }
              @keyframes scory-wave-hand-ripple-2 {
                0% { r: 3px; opacity: 0; stroke-width: 2px; }
                20% { opacity: 0.9; }
                100% { r: 18px; opacity: 0; stroke-width: 0.5px; }
              }
              .scory-anim-wave-ring-1 {
                animation: scory-wave-hand-ripple-1 0.75s ease-out forwards;
              }
              .scory-anim-wave-ring-2 {
                animation: scory-wave-hand-ripple-2 0.75s ease-out forwards;
              }

              /* FX Về Thư giãn: Sóng thở hạ cánh êm đềm */
              @keyframes scory-relax-halo-dissipate {
                0% { r: 42px; opacity: 0.85; stroke-width: 2.5px; }
                100% { r: 20px; opacity: 0; stroke-width: 0.5px; }
              }
              .scory-anim-relax-halo {
                animation: scory-relax-halo-dissipate 0.7s ease-out forwards;
              }

              /* --- MICRO-TRANSITIONS KHI CÁC YẾU TỐ MẶT & TAY ĐƯỢC MOUNT --- */
              /* 1. Mặt & Mắt chuyển cảnh */
              @keyframes scory-face-pop-happy {
                0% { transform: scale(0.65); opacity: 0; filter: brightness(2) drop-shadow(0 0 10px #FFB800); }
                50% { transform: scale(1.15); opacity: 1; filter: brightness(1.3); }
                100% { transform: scale(1); opacity: 1; filter: brightness(1); }
              }
              @keyframes scory-face-pop-excited {
                0% { transform: scale(0.2) rotate(-60deg); opacity: 0; filter: brightness(2.8) drop-shadow(0 0 18px #FFB800); }
                60% { transform: scale(1.25) rotate(15deg); opacity: 1; filter: brightness(1.4); }
                85% { transform: scale(0.95) rotate(-6deg); }
                100% { transform: scale(1) rotate(0deg); opacity: 1; filter: brightness(1); }
              }
              @keyframes scory-face-enter-encourage {
                0% { opacity: 0.4; transform: scale(0.85); filter: brightness(1.6); }
                60% { opacity: 1; transform: scale(1.08); }
                100% { opacity: 1; transform: scale(1); }
              }
              @keyframes scory-face-enter-think {
                0% { transform: translate(0, 0) scale(0.85); }
                55% { transform: translate(2.5px, -2.5px) scale(1.06); }
                100% { transform: translate(0, 0) scale(1); }
              }
              @keyframes scory-face-enter-wink {
                0% { transform: scale(0.9); }
                35% { transform: scaleY(0.1); }
                60% { transform: scaleY(1); }
                100% { transform: scale(1); }
              }
              @keyframes scory-face-enter-idle {
                0% { transform: scale(0.9); opacity: 0.6; }
                45% { transform: scaleY(0.2); }
                75% { transform: scaleY(1); }
                100% { transform: scale(1); opacity: 1; }
              }

              /* 2. Cánh tay chuyển cảnh */
              @keyframes scory-arm-raise-l {
                0% { transform: rotate(55deg); opacity: 0.5; }
                60% { transform: rotate(-16deg); opacity: 1; }
                85% { transform: rotate(4deg); }
                100% { transform: rotate(0deg); }
              }
              @keyframes scory-arm-raise-r {
                0% { transform: rotate(-55deg); opacity: 0.5; }
                60% { transform: rotate(16deg); opacity: 1; }
                85% { transform: rotate(-4deg); }
                100% { transform: rotate(0deg); }
              }
              @keyframes scory-arm-to-clap-l {
                0% { transform: translateY(6px) rotate(-15deg); opacity: 0.6; }
                100% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
              }
              @keyframes scory-arm-to-clap-r {
                0% { transform: translateY(6px) rotate(15deg); opacity: 0.6; }
                100% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
              }
              @keyframes scory-arm-to-heart {
                0% { transform: translateY(8px) rotate(20deg); opacity: 0.5; }
                100% { transform: translateY(0) rotate(0deg); opacity: 1; }
              }
              @keyframes scory-arm-to-chin {
                0% { transform: translateY(10px) rotate(18deg); opacity: 0.5; }
                100% { transform: translateY(0) rotate(0deg); opacity: 1; }
              }
              @keyframes scory-arm-whip-wave {
                0% { transform: rotate(45deg) scale(0.7); opacity: 0.5; }
                55% { transform: rotate(-28deg) scale(1.1); opacity: 1; }
                100% { transform: rotate(0deg) scale(1); }
              }
              @keyframes scory-arm-settle-down-l {
                0% { transform: translateY(-8px) rotate(-12deg); }
                100% { transform: translateY(0) rotate(0deg); }
              }
              @keyframes scory-arm-settle-down-r {
                0% { transform: translateY(-8px) rotate(12deg); }
                100% { transform: translateY(0) rotate(0deg); }
              }

              /* --- DYNAMIC EYE ANIMATIONS (CHỈ CHỚP MẮT, KHÔNG CHỚP MIỆNG) --- */
              /* Idle: Eye scanning left, right, and blinking naturally */
              @keyframes scory-idle-glance {
                0%, 55%, 100% { transform: translate(0, 0) scaleY(1); }
                22% { transform: scaleY(0.1); }
                25% { transform: scaleY(1); }
                65% { transform: translate(-2.5px, 0); }
                72% { transform: translate(-2.5px, 0); }
                80% { transform: translate(2.5px, 0); }
                87% { transform: translate(2.5px, 0); }
                94% { transform: translate(0, 0); }
              }

              /* Thinking: Eyes scanning left-right looking up */
              @keyframes scory-eyes-scan {
                0%, 100% { transform: translate(0, 0); }
                25% { transform: translate(-3.5px, -1.5px); }
                50% { transform: translate(3.5px, -1.5px); }
                75% { transform: translate(0, 0); }
                85% { transform: scaleY(0.2); }
                90% { transform: scaleY(1); }
              }

              /* Happy: Eyes squinting with laughter (chỉ tác động mắt) */
              @keyframes scory-happy-squint {
                0%, 100% { transform: scaleY(1); }
                35% { transform: scaleY(0.45) scaleX(1.08); }
                65% { transform: scaleY(1.05) scaleX(0.98); }
              }

              /* Excited: Star eyes spin & twinkle (độc lập, không bị mất vị trí) */
              @keyframes scory-star-spin-l {
                0%, 100% { transform: scale(1) rotate(0deg); }
                40% { transform: scale(1.25) rotate(22deg); }
                70% { transform: scale(0.92) rotate(-12deg); }
              }
              @keyframes scory-star-spin-r {
                0%, 100% { transform: scale(1) rotate(0deg); }
                40% { transform: scale(1.25) rotate(-22deg); }
                70% { transform: scale(0.92) rotate(12deg); }
              }

              /* Encouraging: Kind slow blink */
              @keyframes scory-encourage-eyes {
                0%, 88%, 100% { transform: scaleY(1); }
                93% { transform: scaleY(0.15); }
              }

              /* Waving: Dynamic Wink (Bình thường 2 mắt mở tròn xoe đều đặn, nháy mắt định kỳ tinh nghịch) */
              @keyframes scory-wink-open-loop {
                0%, 18%, 32%, 100% {
                  opacity: 1;
                  transform: scaleY(1);
                }
                21%, 29% {
                  opacity: 0;
                  transform: scaleY(0.15);
                }
              }
              @keyframes scory-wink-closed-loop {
                0%, 18%, 32%, 100% {
                  opacity: 0;
                  transform: scale(0.6);
                }
                21%, 29% {
                  opacity: 1;
                  transform: scale(1);
                }
              }
              @keyframes scory-wink-sparkle-loop {
                0%, 18%, 32%, 100% {
                  opacity: 0;
                  transform: scale(0) rotate(0deg);
                }
                21% {
                  opacity: 1;
                  transform: scale(1.3) rotate(20deg);
                }
                27% {
                  opacity: 0.9;
                  transform: scale(1) rotate(-10deg);
                }
                30% {
                  opacity: 0;
                  transform: scale(0.2) rotate(35deg);
                }
              }

              /* --- DYNAMIC ARM ANIMATIONS (TO RÕ, RÕ RÀNG BÊN NGOÀI THÂN) --- */
              /* Idle arms breathing */
              @keyframes scory-arm-breathe-l {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-7deg); }
              }
              @keyframes scory-arm-breathe-r {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(7deg); }
              }

              /* Happy clapping arms */
              @keyframes scory-happy-clap-l {
                0%, 100% { transform: translate(0, 0); }
                50% { transform: translate(3px, -3px) rotate(8deg); }
              }
              @keyframes scory-happy-clap-r {
                0%, 100% { transform: translate(0, 0); }
                50% { transform: translate(-3px, -3px) rotate(-8deg); }
              }

              /* Victory cheering arms (Giơ cao ăn mừng rõ nét) */
              @keyframes scory-cheer-wave-l {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-12deg) translateY(-3px); }
              }
              @keyframes scory-cheer-wave-r {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(12deg) translateY(-3px); }
              }

              /* Encouraging heart pat */
              @keyframes scory-pat-heart {
                0%, 100% { transform: scale(1) translateY(0); }
                50% { transform: scale(1.06) translateY(-2px); }
              }

              /* Thinking chin tap */
              @keyframes scory-chin-tap {
                0%, 100% { transform: translateY(0) rotate(0deg); }
                50% { transform: translateY(-3px) rotate(5deg); }
              }

              /* Waving arm */
              @keyframes scory-wave-arm {
                0%, 100% { transform: rotate(0deg); }
                25% { transform: rotate(-24deg); }
                50% { transform: rotate(8deg); }
                75% { transform: rotate(-20deg); }
              }

              /* --- CLASS MAPPINGS CHO MẮT & TAY (KẾT HỢP ENTRY TRANSIITION & INFINITE LOOP) --- */
              .animate-scory-float {
                animation: scory-float 3.2s ease-in-out infinite;
              }
              .scory-pulse {
                animation: scory-pulse-glow 2.4s ease-in-out infinite;
              }
              .scory-thruster-flame-group {
                transform-box: fill-box;
                transform-origin: top center;
                animation: scory-thruster-pulse 1.3s ease-in-out infinite;
              }
              .scory-body-celebrate {
                transform-origin: bottom center;
                animation: scory-celebrate 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
              }
              .scory-sparkle-anim {
                transform-origin: center;
                animation: scory-sparkle 1.8s ease-in-out infinite;
              }

              /* Mắt: Chuyển cảnh mượt mà khi đổi cảm xúc */
              .scory-idle-eyes-anim {
                transform-origin: 60px 56px;
                animation: scory-face-enter-idle 0.5s ease-out forwards,
                           scory-idle-glance 4.5s ease-in-out 0.5s infinite;
              }
              .scory-eyes-scan-anim {
                transform-origin: 60px 53px;
                animation: scory-face-enter-think 0.5s ease-out forwards,
                           scory-eyes-scan 3.8s ease-in-out 0.5s infinite;
              }
              .scory-happy-squint-anim {
                transform-origin: 60px 56px;
                animation: scory-face-pop-happy 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
                           scory-happy-squint 2.6s ease-in-out 0.45s infinite;
              }
              .scory-excited-eyes-anim,
              .scory-excited-face-anim {
                transform-origin: 60px 56px;
                animation: scory-face-pop-excited 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
              }
              .scory-star-spin-left {
                transform-box: fill-box;
                transform-origin: center;
                animation: scory-star-spin-l 2s ease-in-out infinite;
              }
              .scory-star-spin-right {
                transform-box: fill-box;
                transform-origin: center;
                animation: scory-star-spin-r 2s ease-in-out infinite;
              }
              .scory-encourage-eyes-anim {
                transform-origin: 60px 56px;
                animation: scory-face-enter-encourage 0.5s ease-out forwards,
                           scory-encourage-eyes 3.6s ease-in-out 0.5s infinite;
              }
              .scory-wink-open-anim {
                transform-origin: 46px 56px;
                animation: scory-wink-open-loop 3.2s ease-in-out infinite;
              }
              .scory-wink-closed-anim {
                transform-origin: 46px 55px;
                animation: scory-wink-closed-loop 3.2s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
              }
              .scory-wink-sparkle-anim {
                transform-origin: 38px 48px;
                animation: scory-wink-sparkle-loop 3.2s ease-out infinite;
              }

              /* Cánh tay: Chuyển động mượt mà khi vào tư thế mới */
              .scory-arm-float-l {
                transform-origin: 16px 70px;
                animation: scory-arm-settle-down-l 0.5s ease-out forwards,
                           scory-arm-breathe-l 3.2s ease-in-out 0.5s infinite;
              }
              .scory-arm-float-r {
                transform-origin: 104px 70px;
                animation: scory-arm-settle-down-r 0.5s ease-out forwards,
                           scory-arm-breathe-r 3.2s ease-in-out 0.5s infinite;
              }
              /* Cánh tay vỗ tay chúc mừng (Clapping Hands & Sparkles) */
              @keyframes scory-clap-left {
                0%, 100% { transform: translate(0, 0) rotate(0deg); }
                50% { transform: translate(5px, -1px) rotate(6deg); }
              }
              @keyframes scory-clap-right {
                0%, 100% { transform: translate(0, 0) rotate(0deg); }
                50% { transform: translate(-5px, -1px) rotate(-6deg); }
              }
              .scory-clap-l {
                transform-origin: 18px 72px;
                animation: scory-arm-to-clap-l 0.4s ease-out forwards,
                           scory-clap-left 0.7s ease-in-out 0.4s infinite;
              }
              .scory-clap-r {
                transform-origin: 102px 72px;
                animation: scory-arm-to-clap-r 0.4s ease-out forwards,
                           scory-clap-right 0.7s ease-in-out 0.4s infinite;
              }

              /* Tia sao vàng & sóng âm thanh phát ra khi 2 tay vỗ vào nhau */
              @keyframes scory-clap-star-pop {
                0%, 25%, 85%, 100% { transform: scale(0); opacity: 0; }
                50% { transform: scale(1.3) rotate(15deg); opacity: 1; filter: drop-shadow(0 0 4px #FFD000); }
                70% { transform: scale(0.85) rotate(-5deg); opacity: 0.8; }
              }
              @keyframes scory-clap-spark-l {
                0%, 28%, 85%, 100% { transform: translate(0, 0) scale(0); opacity: 0; }
                50% { transform: translate(-3.5px, -3.5px) scale(1.2); opacity: 1; }
              }
              @keyframes scory-clap-spark-r {
                0%, 28%, 85%, 100% { transform: translate(0, 0) scale(0); opacity: 0; }
                50% { transform: translate(3.5px, -3.5px) scale(1.2); opacity: 1; }
              }
              @keyframes scory-clap-sound-arc {
                0%, 30%, 85%, 100% { opacity: 0; transform: scale(0.7); }
                50% { opacity: 0.95; transform: scale(1.15); }
              }

              .scory-anim-clap-sparkle-top {
                transform-origin: 60px 71px;
                animation: scory-clap-star-pop 0.7s ease-in-out 0.4s infinite;
              }
              .scory-anim-clap-sparkle-left {
                transform-origin: 53px 69px;
                animation: scory-clap-spark-l 0.7s ease-in-out 0.4s infinite;
              }
              .scory-anim-clap-sparkle-right {
                transform-origin: 67px 69px;
                animation: scory-clap-spark-r 0.7s ease-in-out 0.4s infinite;
              }
              .scory-anim-clap-wave-l {
                transform-origin: 54px 75px;
                animation: scory-clap-sound-arc 0.7s ease-in-out 0.4s infinite;
              }
              .scory-anim-clap-wave-r {
                transform-origin: 66px 75px;
                animation: scory-clap-sound-arc 0.7s ease-in-out 0.4s infinite;
              }
              .scory-cheer-l {
                transform-origin: 16px 68px;
                animation: scory-arm-raise-l 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
                           scory-cheer-wave-l 1.3s ease-in-out 0.5s infinite;
              }
              .scory-cheer-r {
                transform-origin: 104px 68px;
                animation: scory-arm-raise-r 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
                           scory-cheer-wave-r 1.3s ease-in-out 0.5s infinite;
              }
              .scory-pat-heart {
                transform-origin: 104px 70px;
                animation: scory-arm-to-heart 0.5s ease-out forwards,
                           scory-pat-heart 1.8s ease-in-out 0.5s infinite;
              }
              .scory-chin-tap-arm {
                transform-origin: 104px 70px;
                animation: scory-arm-to-chin 0.5s ease-out forwards,
                           scory-chin-tap 2.2s ease-in-out 0.5s infinite;
              }
              .scory-arm-waving {
                transform-origin: 104px 66px;
                animation: scory-arm-whip-wave 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
                           scory-wave-arm 1.2s ease-in-out 0.5s infinite;
              }
            `}</style>

            {/* GRADIENTS */}
            <linearGradient id="scory-body-grad" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
              <stop stopColor="#ffffff" />
              <stop offset="0.75" stopColor="#f8fafc" />
              <stop offset="1" stopColor="#e2e8f0" />
            </linearGradient>

            <linearGradient id="scory-visor-grad" x1="30" y1="36" x2="90" y2="76" gradientUnits="userSpaceOnUse">
              <stop stopColor="#071f43" />
              <stop offset="0.7" stopColor="#0B2F64" />
              <stop offset="1" stopColor="#164282" />
            </linearGradient>

            {/* ScoreUp Primary Deep Navy Gradient */}
            <linearGradient id="scory-primary-grad" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#164282" />
              <stop offset="1" stopColor="#0B2F64" />
            </linearGradient>

            {/* ScoreUp Accent Vibrant Gold Gradient */}
            <linearGradient id="scory-accent-gold" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#FFD000" />
              <stop offset="0.7" stopColor="#FFB800" />
              <stop offset="1" stopColor="#E5A600" />
            </linearGradient>

            {/* Dual Energy Thruster Flame (Electric Cyan Core -> ScoreUp Gold Tail) */}
            <linearGradient id="scory-thruster-outer-glow" x1="60" y1="98" x2="60" y2="133" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" stopOpacity="0.9" />
              <stop offset="0.45" stopColor="#0084FF" stopOpacity="0.8" />
              <stop offset="0.8" stopColor="#FFB800" stopOpacity="0.85" />
              <stop offset="1" stopColor="#FFB800" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="scory-thruster-mid-flame" x1="60" y1="98" x2="60" y2="126" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E0F2FE" />
              <stop offset="0.3" stopColor="#38BDF8" />
              <stop offset="0.7" stopColor="#0284C7" />
              <stop offset="0.95" stopColor="#FFB800" />
            </linearGradient>

            <linearGradient id="scory-thruster-core" x1="60" y1="98" x2="60" y2="119" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" />
              <stop offset="0.6" stopColor="#BAE6FD" />
              <stop offset="1" stopColor="#38BDF8" stopOpacity="0.3" />
            </linearGradient>

            <linearGradient id="scory-nozzle-bell" x1="48" y1="95" x2="72" y2="102" gradientUnits="userSpaceOnUse">
              <stop stopColor="#1E293B" />
              <stop offset="0.5" stopColor="#0B2F64" />
              <stop offset="1" stopColor="#071F43" />
            </linearGradient>

            {/* FILTERS */}
            <filter id="scory-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>

            <filter id="scory-soft-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0B2F64" floodOpacity="0.16" />
            </filter>
          </defs>

          {/* HIỆU ỨNG VÒNG SÓNG NĂNG LƯỢNG & BÃO SAO CHUYỂN CẢNH (TRANSITION BURST EFFECTS) */}
          {(activeTransition === "to-happy" || activeTransition === "idle-to-happy") && (
            <g pointerEvents="none">
              {/* Vòng sóng năng lượng vàng ScoreUp bung nở */}
              <circle cx="60" cy="62" fill="none" stroke="#FFB800" className="scory-anim-ring-happy-gold" />
              {/* Vòng sóng năng lượng Cyan điện tử bung nở */}
              <circle cx="60" cy="62" fill="none" stroke="#38BDF8" className="scory-anim-ring-happy-cyan" />
            </g>
          )}

          {(activeTransition === "to-excited" || activeTransition === "happy-to-excited") && (
            <g pointerEvents="none">
              {/* Sóng xung kích vàng siêu cấp ScoreUp */}
              <circle cx="60" cy="60" fill="none" stroke="#FFB800" className="scory-anim-ring-excited-gold" />
              {/* Sóng xung kích Cyan điện tử tiếp nối */}
              <circle cx="60" cy="60" fill="none" stroke="#38BDF8" className="scory-anim-ring-excited-cyan" />

              {/* Bão hạt sao vàng & tia sáng ScoreUp bắn tung 5 hướng */}
              <g className="scory-burst-p1-anim">
                <path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="#FFB800" filter="url(#scory-glow)" />
              </g>
              <g className="scory-burst-p2-anim">
                <path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="#FFD000" filter="url(#scory-glow)" />
              </g>
              <g className="scory-burst-p3-anim">
                <circle cx="0" cy="0" r="2.5" fill="#38BDF8" filter="url(#scory-glow)" />
              </g>
              <g className="scory-burst-p4-anim">
                <path d="M0 -3.5 L0.9 -0.9 L3.5 0 L0.9 0.9 L0 3.5 L-0.9 0.9 L-3.5 0 L-0.9 -0.9 Z" fill="#FFB800" />
              </g>
              <g className="scory-burst-p5-anim">
                <path d="M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2 Z" fill="#FFD000" filter="url(#scory-glow)" />
              </g>
            </g>
          )}

          {activeTransition === "to-encouraging" && (
            <g pointerEvents="none">
              {/* Vầng hào quang cảm thông, êm dịu */}
              <circle cx="60" cy="60" fill="none" stroke="#38BDF8" className="scory-anim-encourage-aura" />
              {/* Trái tim LED ấm áp bay lên từ ngực */}
              <g className="scory-anim-heart-rise">
                <path
                  d="M0 -3.5 C-2.5 -6.5 -7 -3.5 -7 0 C-7 5 0 9 0 10.5 C0 9 7 5 7 0 C7 -3.5 2.5 -6.5 0 -3.5 Z"
                  fill="#F472B6"
                  filter="url(#scory-glow)"
                />
              </g>
            </g>
          )}

          {activeTransition === "to-thinking" && (
            <g pointerEvents="none">
              {/* Sóng radar quét tư duy */}
              <circle cx="84" cy="21" fill="none" stroke="#FFB800" className="scory-anim-think-pulse" />
              {/* Dấu hỏi chấm LED công nghệ pop nảy lên */}
              <g className="scory-anim-idea-pop">
                <circle cx="0" cy="0" r="7.5" fill="#071F43" stroke="#FFB800" strokeWidth="1.3" filter="url(#scory-glow)" />
                <text x="0" y="3.5" textAnchor="middle" fill="#FFD000" fontSize="10" fontWeight="900" fontFamily="sans-serif">
                  ?
                </text>
              </g>
            </g>
          )}

          {activeTransition === "to-waving" && (
            <g pointerEvents="none">
              {/* Sóng tay vẫy chào phát ra từ bàn tay phải */}
              <circle cx="108" cy="28" fill="none" stroke="#FFB800" className="scory-anim-wave-ring-1" />
              <circle cx="108" cy="28" fill="none" stroke="#38BDF8" className="scory-anim-wave-ring-2" />
              <circle cx="108" cy="24" r="2.2" fill="#FFD000" className="scory-sparkle-anim" />
            </g>
          )}

          {activeTransition === "to-idle" && (
            <g pointerEvents="none">
              {/* Sóng thở thư giãn, hạ cánh êm ái */}
              <circle cx="60" cy="65" fill="none" stroke="#38BDF8" className="scory-anim-relax-halo" />
            </g>
          )}

          {/* MAIN GROUP (Allows celebration jump when excited) */}
          <g className={emotion === "excited" ? "scory-body-celebrate" : ""}>
            {/* 1. SCOREUP DUAL-ENERGY ROCKET JET FLAME (Flows from behind the nozzle) */}
            {showThrusterGlow && (
              <g
                className={
                  activeTransition === "to-excited" || activeTransition === "happy-to-excited"
                    ? "scory-flame-burst-active"
                    : "scory-thruster-flame-group"
                }
              >
                {/* Layer 1: Outer Plasma Glow Aura (Blurs with ScoreUp Gold & Cyan) */}
                <path
                  d="M51 98 Q43 108 52 119 Q57 127 60 133 Q63 127 68 119 Q77 108 69 98 Z"
                  fill="url(#scory-thruster-outer-glow)"
                  filter="url(#scory-glow)"
                />

                {/* Layer 2: Main Aerodynamic Thrust Flame */}
                <path
                  d="M52 98 Q46 107 53 116 Q58 123 60 128 Q62 123 67 116 Q74 107 68 98 Z"
                  fill="url(#scory-thruster-mid-flame)"
                />

                {/* Layer 3: White-Hot Plasma Core (Hot Jet Center) */}
                <path
                  d="M55 98 Q52 105 56 112 Q59 117 60 120 Q61 117 64 112 Q68 105 65 98 Z"
                  fill="url(#scory-thruster-core)"
                />

                {/* Layer 4: Supersonic Mach Shock Diamonds (Iconic Rocket Feature) */}
                <polygon
                  points="60,103.5 62.5,106.5 60,109.5 57.5,106.5"
                  fill="#FFD000"
                  filter="url(#scory-glow)"
                />
                <polygon
                  points="60,111 61.8,113.5 60,116 58.2,113.5"
                  fill="#FFB800"
                  opacity="0.9"
                />

                {/* Layer 5: ScoreUp Gold & Cyan Trailing Sparks */}
                <circle cx="58" cy="127" r="1.3" fill="#FFB800" className="scory-sparkle-anim" />
                <circle cx="63" cy="124" r="1.1" fill="#FFD000" className="scory-sparkle-anim" />
                <circle cx="60" cy="132" r="0.9" fill="#38BDF8" className="scory-sparkle-anim" />
              </g>
            )}

            {/* 2. HEADPHONE ARCH (Behind the head with ScoreUp Gold & Navy stripes) */}
            <path
              d="M21 52 C21 27, 99 27, 99 52"
              stroke="#0B2F64"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d="M25 50 C25 31, 95 31, 95 50"
              stroke="url(#scory-accent-gold)"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* 3. ROBOT HEAD & BODY (Unified aerodynamic shape) */}
            <g filter="url(#scory-soft-shadow)">
              {/* Outer Head Chassis */}
              <rect
                x="22"
                y="24"
                width="76"
                height="74"
                rx="37"
                fill="url(#scory-body-grad)"
                stroke="#94A3B8"
                strokeWidth="1.5"
              />

              {/* Antenna on top with ScoreUp Golden Star Crest */}
              <rect x="58.5" y="14" width="3" height="11" rx="1.5" fill="#0B2F64" />
              <circle
                cx="60"
                cy="13"
                r="5.5"
                fill="url(#scory-primary-grad)"
                stroke="#FFB800"
                strokeWidth="1.2"
                className="scory-pulse"
              />
              {/* Mini 4-point gold star */}
              <path
                d="M60 9.5 L61 12 L63.5 13 L61 14 L60 16.5 L59 14 L56.5 13 L59 12 Z"
                fill="#FFD000"
              />

              {/* Shoulder Decals (Deep Navy) */}
              <path d="M28 80 C26 76, 26 70, 28 66" stroke="#0B2F64" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M92 80 C94 76, 94 70, 92 66" stroke="#0B2F64" strokeWidth="2.5" strokeLinecap="round" />

              {/* 4. VISOR (Dark curved LED screen) */}
              <rect
                x="27"
                y="34"
                width="66"
                height="46"
                rx="23"
                fill="url(#scory-visor-grad)"
                stroke="#0B2F64"
                strokeWidth="2.5"
              />

              {/* ScoreUp Gold Accent Trim Line on top of visor */}
              <path
                d="M33 42 C41 36, 79 36, 87 42"
                stroke="#FFB800"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.8"
              />

              {/* Visor glass reflection shine */}
              <path
                d="M34 45 C42 39, 78 39, 86 45 C82 42, 40 42, 34 45 Z"
                fill="#ffffff"
                opacity="0.18"
              />
            </g>

            {/* 5. MECHANICAL ROCKET NOZZLE BELL (Seamlessly mounted to bottom of chassis) */}
            {showThrusterGlow && (
              <g>
                {/* Upper Mount Bracket embedded cleanly on robot body bottom */}
                <path
                  d="M51 94 L69 94 L71 97 L49 97 Z"
                  fill="#071F43"
                  stroke="#0B2F64"
                  strokeWidth="1"
                />
                {/* Flared Metallic Nozzle Bell */}
                <path
                  d="M50 96 C50 98, 47 100, 47 101 C52 103, 68 103, 73 101 C73 100, 70 98, 70 96 Z"
                  fill="url(#scory-nozzle-bell)"
                  stroke="#0B2F64"
                  strokeWidth="1"
                />
                {/* ScoreUp Gold Bottom Accent Trim Line (Viền vàng thanh lịch phía dưới, không dùng vòng elip) */}
                <path
                  d="M47 101 C52 103.2, 68 103.2, 73 101"
                  stroke="#FFB800"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            )}

            {/* 6. SCOREUP BRAND CHEST EMBLEM (Positioned with clear breathing room) */}
            <g transform="translate(60, 84)">
              {/* Outer Glow Shield with Gold Border */}
              <circle cx="0" cy="0" r="7" fill="#071F43" stroke="#FFB800" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="5.5" fill="url(#scory-primary-grad)" />
              {/* ScoreUp "S" & Upward Lightning Bolt */}
              <path
                d="M-2 -3.2 L1.8 -3.2 L-0.6 -0.4 L2.4 -0.4 L-2 3.6 L-0.6 0.4 L-2.6 0.4 Z"
                fill="url(#scory-accent-gold)"
                filter="url(#scory-glow)"
              />
            </g>

            {/* 7. HEADPHONE EARCUPS (Foreground, left & right with ScoreUp Brand) */}
            {/* Left Earcup */}
            <g transform="translate(13, 45)">
              <rect x="0" y="0" width="13" height="28" rx="6.5" fill="#071F43" stroke="#0B2F64" strokeWidth="1" />
              <rect x="2" y="3" width="9" height="22" rx="4.5" fill="url(#scory-primary-grad)" />
              {/* ScoreUp Gold Pulsing Ring */}
              <circle cx="6.5" cy="14" r="4.5" fill="none" stroke="#FFB800" strokeWidth="1.2" className="scory-pulse" />
              <circle cx="6.5" cy="14" r="2.2" fill="#38bdf8" />
            </g>

            {/* Right Earcup */}
            <g transform="translate(94, 45)">
              <rect x="0" y="0" width="13" height="28" rx="6.5" fill="#071F43" stroke="#0B2F64" strokeWidth="1" />
              <rect x="2" y="3" width="9" height="22" rx="4.5" fill="url(#scory-primary-grad)" />
              {/* ScoreUp Gold Pulsing Ring */}
              <circle cx="6.5" cy="14" r="4.5" fill="none" stroke="#FFB800" strokeWidth="1.2" className="scory-pulse" />
              <circle cx="6.5" cy="14" r="2.2" fill="#38bdf8" />
            </g>

            {/* 8. DYNAMIC ARMS PER EMOTION (To rõ nét, chìa ra ngoài thân và trên tai nghe) */}
            {emotion === "idle" && (
              <g>
                {/* Left Arm (Relaxed floating, clearly visible on the side) */}
                <g className="scory-arm-float-l">
                  <path d="M16 70 C7 78, 7 86, 12 92" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M16 70 C7 78, 7 86, 12 92" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="12" cy="92" r="4.5" fill="#FFB800" />
                </g>
                {/* Right Arm (Relaxed floating, clearly visible on the side) */}
                <g className="scory-arm-float-r">
                  <path d="M104 70 C113 78, 113 86, 108 92" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M104 70 C113 78, 113 86, 108 92" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="108" cy="92" r="4.5" fill="#FFB800" />
                </g>
              </g>
            )}

            {emotion === "happy" && (
              <g>
                {/* Left Arm: Vỗ tay từ vai trái (18, 72) vào giữa ngực (53, 76) */}
                <g className="scory-clap-l">
                  <path
                    d="M18 72 C28 82, 40 82, 53 76"
                    stroke="#0B2F64"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M18 72 C28 82, 40 82, 53 76"
                    stroke="#F8FAFC"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Bàn tay trái tròn vàng ScoreUp */}
                  <circle cx="53" cy="76" r="4.8" fill="#FFB800" stroke="#0B2F64" strokeWidth="1.2" />
                  <circle cx="51.5" cy="74.5" r="1.3" fill="#FFFFFF" />
                </g>

                {/* Right Arm: Vỗ tay từ vai phải (102, 72) vào giữa ngực (67, 76) */}
                <g className="scory-clap-r">
                  <path
                    d="M102 72 C92 82, 80 82, 67 76"
                    stroke="#0B2F64"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M102 72 C92 82, 80 82, 67 76"
                    stroke="#F8FAFC"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Bàn tay phải tròn vàng ScoreUp */}
                  <circle cx="67" cy="76" r="4.8" fill="#FFB800" stroke="#0B2F64" strokeWidth="1.2" />
                  <circle cx="68.5" cy="74.5" r="1.3" fill="#FFFFFF" />
                </g>

                {/* TIA SAO VÀNG VÀ SÓNG ÂM THANH BẬT RA KHI VỖ TAY (CLAP IMPACT FX) */}
                <g pointerEvents="none">
                  {/* Ngôi sao vàng ScoreUp bật sáng rực rỡ tại điểm vỗ tay */}
                  <polygon
                    points="60,67 61.2,70 64,71 61.2,72 60,75 58.8,72 56,71 58.8,70"
                    fill="#FFD000"
                    className="scory-anim-clap-sparkle-top"
                  />
                  {/* Hạt tia sáng vàng bên trái */}
                  <circle cx="53" cy="69" r="1.6" fill="#FFB800" className="scory-anim-clap-sparkle-left" />
                  {/* Hạt tia sáng xanh Cyan bên phải */}
                  <circle cx="67" cy="69" r="1.6" fill="#38BDF8" className="scory-anim-clap-sparkle-right" />
                  {/* Vòng cung sóng âm vỗ tay bép bép */}
                  <path
                    d="M54 72 Q52 75 54 78"
                    stroke="#FFB800"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    fill="none"
                    className="scory-anim-clap-wave-l"
                  />
                  <path
                    d="M66 72 Q68 75 66 78"
                    stroke="#FFB800"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    fill="none"
                    className="scory-anim-clap-wave-r"
                  />
                </g>
              </g>
            )}

            {emotion === "excited" && (
              <g>
                {/* Left Arm High Victory Cheer (Vươn cao vượt qua tai nghe) */}
                <g className="scory-cheer-l">
                  <path
                    d="M16 68 C6 58, 6 42, 10 32"
                    stroke="#0B2F64"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16 68 C6 58, 6 42, 10 32"
                    stroke="#F8FAFC"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="30" r="5.5" fill="#FFB800" stroke="#FFD000" strokeWidth="1.5" filter="url(#scory-glow)" />
                  <circle cx="8" cy="22" r="1.8" fill="#FFD000" className="scory-sparkle-anim" />
                </g>
                {/* Right Arm High Victory Cheer (Vươn cao vượt qua tai nghe) */}
                <g className="scory-cheer-r">
                  <path
                    d="M104 68 C114 58, 114 42, 110 32"
                    stroke="#0B2F64"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M104 68 C114 58, 114 42, 110 32"
                    stroke="#F8FAFC"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <circle cx="110" cy="30" r="5.5" fill="#FFB800" stroke="#FFD000" strokeWidth="1.5" filter="url(#scory-glow)" />
                  <circle cx="112" cy="22" r="1.8" fill="#FFD000" className="scory-sparkle-anim" />
                </g>
              </g>
            )}

            {emotion === "encouraging" && (
              <g>
                {/* Left Arm Resting */}
                <path d="M16 70 C7 78, 7 86, 12 92" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M16 70 C7 78, 7 86, 12 92" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                <circle cx="12" cy="92" r="4.5" fill="#FFB800" />
                {/* Right Arm Reassuring Heart Pat */}
                <g className="scory-pat-heart">
                  <path d="M104 70 C106 82, 92 86, 75 84" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M104 70 C106 82, 92 86, 75 84" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="73" cy="84" r="5" fill="#FFB800" filter="url(#scory-glow)" />
                  <circle cx="73" cy="84" r="7" fill="#FFB800" opacity="0.35" className="scory-pulse" />
                </g>
              </g>
            )}

            {emotion === "thinking" && (
              <g>
                {/* Left Arm on hip */}
                <path d="M16 70 C8 74, 12 85, 24 84" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M16 70 C8 74, 12 85, 24 84" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                <circle cx="24" cy="84" r="4.5" fill="#FFB800" />
                {/* Right Arm Tapping Visor */}
                <g className="scory-chin-tap-arm">
                  <path d="M104 70 C110 64, 102 54, 88 58" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M104 70 C110 64, 102 54, 88 58" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="86" cy="58" r="5" fill="#FFB800" filter="url(#scory-glow)" />
                  <circle cx="91" cy="54" r="1.5" fill="#38BDF8" className="scory-sparkle-anim" />
                </g>
              </g>
            )}

            {emotion === "waving" && (
              <g>
                {/* Left Arm Resting */}
                <path d="M16 70 C7 78, 7 86, 12 92" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M16 70 C7 78, 7 86, 12 92" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                <circle cx="12" cy="92" r="4.5" fill="#FFB800" />
                {/* Right Arm Waving High */}
                <g className="scory-arm-waving">
                  <path d="M104 66 C114 60, 118 46, 114 36" stroke="#0B2F64" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M104 66 C114 60, 118 46, 114 36" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="114" cy="34" r="5.5" fill="#FFB800" filter="url(#scory-glow)" />
                  {/* Breeze trails */}
                  <path d="M120 28 C122 32, 122 38, 120 42" stroke="#FFB800" strokeWidth="2" strokeLinecap="round" />
                </g>
              </g>
            )}

            {/* 9. DYNAMIC EMOTIONAL FACIAL EXPRESSIONS (Inside the Visor) */}
            {/* --- IDLE EMOTION (Chỉ chớp mắt & đảo mắt, miệng giữ nguyên) --- */}
            {emotion === "idle" && (
              <g>
                {/* Eyes (Chỉ mắt chớp & liếc) */}
                <g className="scory-idle-eyes-anim">
                  {/* Left Eye */}
                  <rect x="42" y="49" width="9" height="14" rx="4.5" fill="#38bdf8" filter="url(#scory-glow)" />
                  <circle cx="44.5" cy="52" r="1.5" fill="#ffffff" />
                  {/* Right Eye */}
                  <rect x="69" y="49" width="9" height="14" rx="4.5" fill="#38bdf8" filter="url(#scory-glow)" />
                  <circle cx="71.5" cy="52" r="1.5" fill="#ffffff" />
                </g>
                {/* Friendly mini mouth (Tách rời, không bị chớp theo mắt!) */}
                <path d="M57 66 C59 67.5, 61 67.5, 63 66" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" />
              </g>
            )}

            {/* --- HAPPY EMOTION (Mắt cười cong nheo tít & má hồng, miệng cố định) --- */}
            {emotion === "happy" && (
              <g>
                {/* Eyes (Chỉ mắt cười nheo lại) */}
                <g className="scory-happy-squint-anim">
                  <path
                    d="M40 58 C42 49, 50 49, 52 58"
                    stroke="#38bdf8"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    filter="url(#scory-glow)"
                  />
                  <path
                    d="M68 58 C70 49, 78 49, 80 58"
                    stroke="#38bdf8"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    filter="url(#scory-glow)"
                  />
                </g>
                {/* Smiling open mouth (Độc lập, không bị co giật) */}
                <path
                  d="M55 64 Q60 70 65 64 Z"
                  fill="#FFB800"
                  filter="url(#scory-glow)"
                />
                {/* Rosy blush cheeks */}
                <ellipse cx="37" cy="62" rx="3.5" ry="2" fill="#f472b6" opacity="0.85" className="scory-pulse" />
                <ellipse cx="83" cy="62" rx="3.5" ry="2" fill="#f472b6" opacity="0.85" className="scory-pulse" />
              </g>
            )}

            {/* --- EXCITED EMOTION (Mắt sao vàng lấp lánh xoay nhẹ, không bị mất) --- */}
            {emotion === "excited" && (
              <g>
                {/* Eyes: Chỉ đôi mắt sao bung sáng & xoay lấp lánh */}
                <g className="scory-excited-eyes-anim">
                  {/* Left Star Eye (Tọa độ cố định 46, 56) */}
                  <g transform="translate(46, 56)">
                    <g className="scory-star-spin-left">
                      <path
                        d="M0 -8.5 C0 -2.5, 2.5 0, 8.5 0 C2.5 0, 0 2.5, 0 8.5 C0 2.5, -2.5 0, -8.5 0 C-2.5 0, 0 -2.5, 0 -8.5 Z"
                        fill="url(#scory-accent-gold)"
                        filter="url(#scory-glow)"
                      />
                      <circle cx="0" cy="0" r="2" fill="#ffffff" />
                    </g>
                  </g>
                  {/* Right Star Eye (Tọa độ cố định 74, 56) */}
                  <g transform="translate(74, 56)">
                    <g className="scory-star-spin-right">
                      <path
                        d="M0 -8.5 C0 -2.5, 2.5 0, 8.5 0 C2.5 0, 0 2.5, 0 8.5 C0 2.5, -2.5 0, -8.5 0 C-2.5 0, 0 -2.5, 0 -8.5 Z"
                        fill="url(#scory-accent-gold)"
                        filter="url(#scory-glow)"
                      />
                      <circle cx="0" cy="0" r="2" fill="#ffffff" />
                    </g>
                  </g>
                </g>
                {/* Big happy mouth (Cố định độc lập, tuyệt đối không bị chớp hay xoay theo mắt) */}
                <path
                  d="M53 64 Q60 72 67 64 Z"
                  fill="#FFD000"
                  filter="url(#scory-glow)"
                />
                {/* Floating gold & cyan sparkles */}
                <circle cx="32" cy="38" r="1.8" fill="#FFB800" className="scory-sparkle-anim" />
                <circle cx="88" cy="36" r="2.2" fill="#FFD000" className="scory-sparkle-anim" />
                <circle cx="92" cy="74" r="1.6" fill="#38bdf8" className="scory-sparkle-anim" />
              </g>
            )}

            {/* --- ENCOURAGING EMOTION (Mắt to tròn ấm áp, cân đối 100% hai bên) --- */}
            {emotion === "encouraging" && (
              <g>
                {/* Eyes (Chỉ mắt chớp chậm ân cần, hai mắt kích thước đồng đều hoàn hảo) */}
                <g className="scory-encourage-eyes-anim">
                  {/* Mắt trái */}
                  <circle cx="46" cy="56" r="5.5" fill="#38bdf8" filter="url(#scory-glow)" />
                  <circle cx="48" cy="54" r="1.8" fill="#ffffff" />
                  {/* Mắt phải (đồng bộ r=5.5 và highlight r=1.8, cx=74 đối xứng qua trục tâm 60) */}
                  <circle cx="74" cy="56" r="5.5" fill="#38bdf8" filter="url(#scory-glow)" />
                  <circle cx="76" cy="54" r="1.8" fill="#ffffff" />
                </g>
                {/* Reassuring gentle smile (Miệng giữ cố định độc lập) */}
                <path
                  d="M55 66 C58 68, 62 68, 65 66"
                  stroke="#FFB800"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* --- THINKING EMOTION (Mắt liếc đảo qua lại & dấu hỏi LED) --- */}
            {emotion === "thinking" && (
              <g>
                {/* Eyes scanning left and right */}
                <g className="scory-eyes-scan-anim">
                  <ellipse cx="46" cy="53" rx="5" ry="6" fill="#38bdf8" filter="url(#scory-glow)" />
                  <circle cx="48" cy="50" r="1.8" fill="#ffffff" />
                  <ellipse cx="74" cy="53" rx="5" ry="6" fill="#38bdf8" filter="url(#scory-glow)" />
                  <circle cx="76" cy="50" r="1.8" fill="#ffffff" />
                </g>
                {/* Pensive mouth (Miệng giữ cố định) */}
                <path d="M56 66 L64 66" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
                {/* Pulsing question mark above eye */}
                <g transform="translate(80, 42)" className="scory-sparkle-anim">
                  <path
                    d="M-2 -3 C-2 -5, 2 -5, 2 -3 C2 -1.5, 0 -1, 0 0"
                    stroke="#FFD000"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle cx="0" cy="2" r="0.8" fill="#FFB800" />
                </g>
              </g>
            )}

            {/* --- WAVING EMOTION (Nháy mắt động tự nhiên - Dynamic Wink) --- */}
            {emotion === "waving" && (
              <g>
                {/* Left Eye: Dynamic Wink (Bình thường mở to tròn xoe, nháy mắt tinh nghịch định kỳ) */}
                <g>
                  {/* Mắt trái khi mở (Đồng đều 100% với mắt phải) */}
                  <g className="scory-wink-open-anim">
                    <circle cx="46" cy="56" r="5.5" fill="#38bdf8" filter="url(#scory-glow)" />
                    <circle cx="48" cy="54" r="1.8" fill="#ffffff" />
                  </g>
                  {/* Nét mi cười cong vút khi nháy mắt */}
                  <g className="scory-wink-closed-anim">
                    <path
                      d="M41 57 Q46 51 51 57"
                      stroke="#38bdf8"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      fill="none"
                      filter="url(#scory-glow)"
                    />
                  </g>
                  {/* Tia sao vàng lóe sáng khi nháy mắt */}
                  <g className="scory-wink-sparkle-anim">
                    <path
                      d="M38 44 Q38 48 42 48 Q38 48 38 52 Q38 48 34 48 Q38 48 38 44 Z"
                      fill="#FFD000"
                      filter="url(#scory-glow)"
                    />
                  </g>
                </g>
                {/* Right Eye: Large round eye with sparkle (Đồng bộ đối xứng với mắt trái) */}
                <circle cx="74" cy="56" r="5.5" fill="#38bdf8" filter="url(#scory-glow)" />
                <circle cx="76" cy="54" r="1.8" fill="#ffffff" />
                {/* Big happy smile (Miệng giữ cố định) */}
                <path
                  d="M55 65 Q60 70 65 65"
                  stroke="#FFB800"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                {/* Rosy blush */}
                <ellipse cx="38" cy="62" rx="3" ry="1.5" fill="#f472b6" opacity="0.85" />
                <ellipse cx="82" cy="62" rx="3" ry="1.5" fill="#f472b6" opacity="0.85" />
              </g>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
};
