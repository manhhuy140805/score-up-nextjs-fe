"use client";

import React, { useRef, useEffect } from "react";

export interface ScoryEmberCanvasProps {
  streak: number;
  className?: string;
  onComplete?: () => void;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
  color: string;
  glowColor: string;
  seed: number;
}

// Bảng màu nhiệt của than hồng: từ lõi trắng nhiệt -> vàng kim -> cam lửa -> đỏ thẫm
const PALETTES = {
  // Chuỗi 3 - 4: Ánh lửa nhen nhóm
  tier3: [
    { color: "#FEF08A", glow: "#FDE047" },
    { color: "#FBBF24", glow: "#F59E0B" },
    { color: "#F59E0B", glow: "#D97706" },
  ],
  // Chuỗi 5 - 9: Than hồng hổ phách ấm áp
  tier5: [
    { color: "#FFFFFF", glow: "#FDE047" },
    { color: "#FEF08A", glow: "#F59E0B" },
    { color: "#FBBF24", glow: "#D97706" },
    { color: "#F59E0B", glow: "#B45309" },
    { color: "#EA580C", glow: "#9A3412" },
  ],
  // Chuỗi 10 - 14: Lửa cam vàng bừng sáng, nhiệt lượng rực rỡ
  tier10: [
    { color: "#FFFFFF", glow: "#FFFBEB" },
    { color: "#FEF08A", glow: "#FDE047" },
    { color: "#FDE047", glow: "#F59E0B" },
    { color: "#FBBF24", glow: "#F97316" },
    { color: "#FB923C", glow: "#EA580C" },
    { color: "#F97316", glow: "#FF8C42" },
  ],
  // Chuỗi 15+: Siêu bão than hồng mặt trời
  tier15: [
    { color: "#FFFFFF", glow: "#FFFFFF" },
    { color: "#FEF08A", glow: "#FBBF24" },
    { color: "#FB923C", glow: "#F97316" },
    { color: "#F43F5E", glow: "#E11D48" },
    { color: "#A855F7", glow: "#7C3AED" },
  ],
};

/**
 * ScoryEmberCanvas
 * 
 * Hiệu ứng tàn lửa than hồng bung tỏa (Canvas Ember Particles):
 * - Bắn ra các tia lửa & hạt than hồng rực rỡ từ vị trí Scory/Huy hiệu góc phải
 * - Bung tỏa tự nhiên qua mặt thẻ với vật lý hạt mượt mà (vận tốc, ma sát không khí, nhiệt thăng hoa)
 * - Tự động tắt và giải phóng bộ nhớ sau 1.2s - 1.5s
 */
export const ScoryEmberCanvas: React.FC<ScoryEmberCanvasProps> = ({
  streak = 0,
  className = "",
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || streak < 3) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas dimensions theo kích thước thực của thẻ (hỗ trợ màn hình Retina HD)
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Tọa độ gốc bắn tia lửa: Vị trí Scory ở góc trên bên phải thẻ
    const originX = width - 56;
    const originY = 46;

    // Số lượng hạt và thời lượng theo cấp độ chuỗi
    const isLevel15 = streak >= 15;
    const isLevel10 = streak >= 10 && streak < 15;
    const isLevel5 = streak >= 5 && streak < 10;
    const particleCount = isLevel15 ? 95 : isLevel10 ? 60 : isLevel5 ? 35 : 22;
    const palette = isLevel15
      ? PALETTES.tier15
      : isLevel10
      ? PALETTES.tier10
      : isLevel5
      ? PALETTES.tier5
      : PALETTES.tier3;

    // Khởi tạo các hạt than hồng
    const particles: EmberParticle[] = [];

    for (let i = 0; i < particleCount; i++) {
      // 70% tia lửa bung tỏa chéo xuống phía trái (quét qua mặt thẻ học)
      // 30% tia lửa nổ bung tròn xung quanh Scory
      const isCardSweep = Math.random() < 0.7;
      let angle: number;

      if (isCardSweep) {
        // Góc từ 100 độ đến 220 độ (hướng vào giữa và bên trái thẻ)
        angle = Math.PI * 0.55 + Math.random() * (Math.PI * 0.65);
      } else {
        // Vòng tròn 360 độ quanh Scory
        angle = Math.random() * Math.PI * 2;
      }

      const speed = isLevel15
        ? 2.5 + Math.random() * 6.5
        : isLevel10
        ? 2.0 + Math.random() * 5.5
        : isLevel5
        ? 1.8 + Math.random() * 4.2
        : 1.5 + Math.random() * 3.5;

      const pColor = palette[Math.floor(Math.random() * palette.length)];

      particles.push({
        x: originX + (Math.random() - 0.5) * 20,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: isLevel15
          ? 1.5 + Math.random() * 3.5
          : 1.2 + Math.random() * 2.8,
        life: 1.0,
        // Tốc độ tàn của than hồng (khoảng 1.1s - 1.5s ở 60fps)
        decay: 0.012 + Math.random() * 0.014,
        color: pColor.color,
        glowColor: pColor.glow,
        seed: Math.random() * 100,
      });
    }

    let animationFrameId: number;
    let isRunning = true;

    const render = () => {
      if (!isRunning) return;

      ctx.clearRect(0, 0, width, height);

      let activeCount = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.life <= 0) continue;

        activeCount++;

        // Vật lý hạt than hồng:
        // - Ma sát không khí (drag)
        p.vx *= 0.955;
        p.vy *= 0.955;

        // - Trọng lực nhẹ kết hợp khí nóng bốc lên
        p.vy += 0.045;

        // - Gió dao động hữu cơ nhẹ nhàng (organic turbulence)
        p.x += p.vx + Math.sin(p.seed + Date.now() * 0.006) * 0.35;
        p.y += p.vy;

        p.life -= p.decay;

        // Vẽ hạt than hồng với quầng sáng nhiệt (glow)
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.shadowBlur = p.size * 2.5;
        ctx.shadowColor = p.glowColor;
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + p.life * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (activeCount > 0) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        // Khi tất cả hạt đã lụi tàn -> dừng hoàn toàn và gọi callback
        isRunning = false;
        ctx.clearRect(0, 0, width, height);
        onComplete?.();
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      isRunning = false;
      cancelAnimationFrame(animationFrameId);
    };
  }, [streak, onComplete]);

  if (streak < 3) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-30 w-full h-full rounded-2xl sm:rounded-3xl ${className}`}
    />
  );
};

export default ScoryEmberCanvas;
