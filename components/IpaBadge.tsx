"use client";

import React from "react";
import { useWordIPA, speakWord } from "@/lib/ipa";
import { Volume2 } from "lucide-react";

interface IpaBadgeProps {
  word?: string;
  pos?: string;
  fallbackIpa?: string | null;
  size?: "sm" | "md" | "lg";
  showAudio?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export default function IpaBadge({
  word,
  pos,
  fallbackIpa,
  size = "md",
  showAudio = true,
  style,
  className = ""
}: IpaBadgeProps) {
  const { ipa } = useWordIPA(word, fallbackIpa);

  if (!word || !ipa) return null;

  const fontSizes = {
    sm: "0.78rem",
    md: "0.88rem",
    lg: "1.1rem"
  };

  const paddings = {
    sm: "1px 7px",
    md: "2px 10px",
    lg: "4px 14px"
  };

  const iconSizes = {
    sm: 13,
    md: 15,
    lg: 18
  };

  const formatPos = (p?: string) => {
    if (!p) return null;
    const clean = p.toLowerCase().trim();
    if (clean === "noun" || clean === "n") return "n";
    if (clean === "verb" || clean === "v") return "v";
    if (clean === "adjective" || clean === "adj") return "adj";
    if (clean === "adverb" || clean === "adv") return "adv";
    return clean;
  };

  const posDisplay = formatPos(pos);

  return (
    <span
      className={`ipa-badge-container ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        background: "#F2F3F7",
        color: "#2C3E50",
        border: "1px solid #D0D4DC",
        borderRadius: "999px",
        padding: paddings[size],
        fontSize: fontSizes[size],
        fontWeight: 600,
        fontFamily: "'Segoe UI', Roboto, 'Lucida Grande', sans-serif",
        letterSpacing: "0.2px",
        verticalAlign: "middle",
        userSelect: "none",
        ...style
      }}
      title={`Phiên âm chuẩn quốc tế: ${posDisplay ? `(${posDisplay}) ` : ""}/${ipa}/`}
    >
      {posDisplay && (
        <span
          style={{
            fontWeight: 800,
            fontSize: "0.85em",
            color: "#4F46E5",
            marginRight: "2px",
            fontStyle: "italic"
          }}
          title={`Loại từ: (${posDisplay})`}
        >
          ({posDisplay})
        </span>
      )}
      <span style={{ color: "#777", fontWeight: 500 }}>/</span>
      <span style={{ fontWeight: 700, color: "#191A23" }}>{ipa}</span>
      <span style={{ color: "#777", fontWeight: 500 }}>/</span>

      {showAudio && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            speakWord(word);
          }}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            marginLeft: "2px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            color: "#191A23",
            opacity: 0.85,
            transition: "transform 0.1s ease, opacity 0.1s ease"
          }}
          title={`Bấm để nghe phát âm: ${word}`}
          aria-label={`Nghe phát âm từ ${word}`}
        >
          <Volume2 size={iconSizes[size]} />
        </button>
      )}
    </span>
  );
}
