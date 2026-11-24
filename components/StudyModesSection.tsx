"use client";

import React from "react";
import { StudyMode } from "@/types";
import {
  Layers,
  Sparkles,
  Headphones,
  FileText,
  Pencil,
  ArrowRight,
  Settings2,
  BookOpen,
  Zap,
  Gamepad2,
} from "lucide-react";

export interface StudyModesSectionProps {
  totalItems: number;
  isRealExam?: boolean;
  onSelectMode: (mode: StudyMode | "reading", limit?: number | null) => void;
  onOpenCustomModal: (initialMode?: StudyMode) => void;
  onOpenTestConfigModal?: () => void;
  title?: string;
  itemLabel?: string;
}

interface ModeCardDef {
  mode: StudyMode | "reading";
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
  colorClass: {
    bgLight: string;
    text: string;
    hoverBg: string;
    border: string;
  };
}

export default function StudyModesSection({
  totalItems,
  onSelectMode,
  onOpenCustomModal,
  onOpenTestConfigModal,
  title = "Phương Thức Luyện Tập",
  itemLabel = "từ vựng",
}: StudyModesSectionProps) {
  if (totalItems === 0) return null;

  const modes: ModeCardDef[] = [
    {
      mode: "flashcard",
      title: "Thẻ ghi nhớ",
      subtitle: "Lật thẻ phản xạ",
      badge: "Cơ bản",
      description: "Lật thẻ 2 chiều ghi nhớ từ vựng, phiên âm IPA và ví dụ.",
      icon: <Layers size={18} />,
      colorClass: {
        bgLight: "bg-indigo-50 text-indigo-600",
        text: "text-indigo-600",
        hoverBg: "group-hover:bg-indigo-600 group-hover:text-white",
        border: "hover:border-indigo-400",
      },
    },
    {
      mode: "quiz",
      title: "Trắc nghiệm",
      subtitle: "12s/câu ép phản xạ",
      badge: "Tính giờ",
      description: "Trắc nghiệm 4 đáp án tính giờ từng câu, ép phản xạ tức thì.",
      icon: <Zap size={18} />,
      colorClass: {
        bgLight: "bg-amber-50 text-amber-600",
        text: "text-amber-600",
        hoverBg: "group-hover:bg-amber-600 group-hover:text-white",
        border: "hover:border-amber-400",
      },
    },
    {
      mode: "match",
      title: "Ghép thẻ",
      subtitle: "Nối từ với nghĩa",
      badge: "Trò chơi",
      description: "Nối từ vựng với định nghĩa tương ứng chạy đua với thời gian.",
      icon: <Gamepad2 size={18} />,
      colorClass: {
        bgLight: "bg-purple-50 text-purple-600",
        text: "text-purple-600",
        hoverBg: "group-hover:bg-purple-600 group-hover:text-white",
        border: "hover:border-purple-400",
      },
    },
    {
      mode: "meaning_mc_bilingual",
      title: "Học & Luyện tập",
      subtitle: "Ghi nhớ thích ứng",
      badge: "Phổ biến",
      description: "Lộ trình ghi nhớ thích ứng từ nhận biết trắc nghiệm đến viết sâu chuẩn Quizlet Learn.",
      icon: <Sparkles size={18} />,
      colorClass: {
        bgLight: "bg-emerald-50 text-emerald-600",
        text: "text-emerald-600",
        hoverBg: "group-hover:bg-emerald-600 group-hover:text-white",
        border: "hover:border-emerald-400",
      },
    },
    {
      mode: "reading",
      title: "Đọc hiểu ngữ cảnh",
      subtitle: "Bài đọc tra từ tức thì",
      badge: "Ngữ cảnh",
      description: "Đọc bài viết chứa toàn bộ từ vựng học phần, tra từ và phân tích câu tức thì.",
      icon: <BookOpen size={18} />,
      colorClass: {
        bgLight: "bg-blue-50 text-blue-600",
        text: "text-blue-600",
        hoverBg: "group-hover:bg-[#0B2F64] group-hover:text-white",
        border: "hover:border-blue-400",
      },
    },
    {
      mode: "dictation",
      title: "Luyện chính tả",
      subtitle: "Nghe phát âm & gõ",
      badge: "Luyện nghe",
      description: "Nghe phát âm chuẩn và gõ lại đúng chuẩn xác từng ký tự.",
      icon: <Headphones size={18} />,
      colorClass: {
        bgLight: "bg-amber-50 text-amber-700",
        text: "text-amber-700",
        hoverBg: "group-hover:bg-amber-600 group-hover:text-white",
        border: "hover:border-amber-400",
      },
    },
    {
      mode: "meaning_essay_bilingual",
      title: "Tự luận (Viết)",
      subtitle: "Gõ từ nhớ sâu",
      badge: "Ghi nhớ sâu",
      description: "Tự gõ từ vựng hoặc nghĩa không có gợi ý để nhớ lâu.",
      icon: <Pencil size={18} />,
      colorClass: {
        bgLight: "bg-sky-50 text-sky-600",
        text: "text-sky-600",
        hoverBg: "group-hover:bg-sky-600 group-hover:text-white",
        border: "hover:border-sky-400",
      },
    },
    {
      mode: "test",
      title: "Kiểm tra",
      subtitle: "Bài test tổng hợp",
      badge: "Đánh giá",
      description: "Bài test trắc nghiệm & tự luận cuộn dọc nộp bài 1 lần chuẩn Quizlet.",
      icon: <FileText size={18} />,
      colorClass: {
        bgLight: "bg-rose-50 text-rose-600",
        text: "text-rose-600",
        hoverBg: "group-hover:bg-rose-600 group-hover:text-white",
        border: "hover:border-rose-400",
      },
    },
  ];

  return (
    <section id="study-modes" className="mb-8">
      {/* SECTION HEADER */}
      <div className="flex items-center justify-between mb-3 px-1 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-1.5 h-4.5 rounded-full bg-[var(--color-primary)]" />
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
            {title}
          </h2>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
            {totalItems} {itemLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenCustomModal()}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[var(--color-primary)] transition py-1.5 px-3 rounded-xl hover:bg-slate-100 border border-slate-200/80 cursor-pointer shadow-2xs active:scale-95"
          title="Tùy chỉnh số lượng câu hỏi và thời gian học"
        >
          <Settings2 size={13} />
          <span>Tùy chỉnh số câu</span>
        </button>
      </div>

      {/* COMPACT MODERN STUDY CARDS GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
        {modes.map((item) => (
          <button
            type="button"
            key={item.mode}
            onClick={() => {
              if (item.mode === "test" && onOpenTestConfigModal) {
                onOpenTestConfigModal();
              } else {
                onSelectMode(item.mode, null);
              }
            }}
            title={`${item.title}: ${item.description}`}
            className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border border-slate-200/90 bg-white hover:bg-slate-50/80 transition-all duration-200 shadow-2xs hover:shadow-xs cursor-pointer text-left active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${item.colorClass.border}`}
          >
            {/* TOP: ICON + BADGE */}
            <div className="flex items-center justify-between w-full mb-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-105 shadow-2xs shrink-0 ${item.colorClass.bgLight}`}
              >
                {item.icon}
              </div>

              <span className="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 group-hover:bg-slate-200/80 transition-colors">
                {item.badge}
              </span>
            </div>

            {/* BOTTOM: TITLE, SUBTITLE & ARROW */}
            <div className="w-full">
              <div className="flex items-center justify-between gap-1">
                <h3 className="text-xs sm:text-[13px] font-extrabold text-slate-900 group-hover:text-[var(--color-primary)] transition-colors tracking-tight truncate">
                  {item.title}
                </h3>
                <ArrowRight
                  size={13}
                  className="text-slate-300 group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5 line-clamp-1 leading-snug">
                {item.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
