"use client";

import React from "react";
import { StudyMode } from "@/types";
import {
  Layers,
  Sparkles,
  Headphones,
  PenLine,
  FileText,
  BookOpen,
  ArrowRight,
  Settings2,
} from "lucide-react";

export type StudySectionMode = StudyMode | "reading" | "learn";

export interface StudyModesSectionProps {
  totalItems: number;
  isRealExam?: boolean;
  onSelectMode: (mode: StudySectionMode, limit?: number | null) => void;
  onOpenCustomModal: (initialMode?: StudySectionMode) => void;
  onOpenTestConfigModal?: () => void;
  title?: string;
  itemLabel?: string;
}

export interface ModeCardDef {
  mode: StudySectionMode;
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

export const STANDARDIZED_STUDY_MODES: Array<{
  mode: StudySectionMode;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  route: string;
}> = [
  {
    mode: "flashcard",
    title: "Thẻ ghi nhớ",
    subtitle: "Lật thẻ phản xạ",
    badge: "Cơ bản",
    description: "Lật thẻ 2 chiều ghi nhớ từ vựng, phiên âm IPA và ví dụ.",
    route: "/exam/[id]?mode=flashcard",
  },
  {
    mode: "learn",
    title: "Học & Luyện tập",
    subtitle: "Ghi nhớ thích ứng",
    badge: "Phổ biến",
    description: "Lộ trình ghi nhớ thích ứng từ nhận biết trắc nghiệm đến viết sâu chuẩn Quizlet Learn.",
    route: "/test/[id]/learn",
  },
  {
    mode: "reading",
    title: "Đọc hiểu ngữ cảnh",
    subtitle: "Bài đọc tra từ tức thì",
    badge: "Ngữ cảnh",
    description: "Đọc bài viết chứa toàn bộ từ vựng học phần, tra từ và phân tích câu tức thì.",
    route: "/test/[id]/reading",
  },
  {
    mode: "dictation",
    title: "Luyện chính tả",
    subtitle: "Nghe phát âm & gõ",
    badge: "Luyện nghe",
    description: "Nghe phát âm chuẩn bản xứ và gõ lại chính xác từ vựng TOEIC.",
    route: "/exam/[id]?mode=dictation",
  },
  {
    mode: "meaning_essay_en_vi",
    title: "Tự luận (Viết)",
    subtitle: "Gõ từ nhớ sâu",
    badge: "Ghi nhớ sâu",
    description: "Gõ từ vựng hoặc nghĩa tương ứng giúp khắc sâu trí nhớ dài hạn.",
    route: "/exam/[id]?mode=meaning_essay_en_vi",
  },
  {
    mode: "test",
    title: "Kiểm tra",
    subtitle: "Bài test tổng hợp",
    badge: "Đánh giá",
    description: "Bài test trắc nghiệm & tự luận cuộn dọc nộp bài 1 lần chuẩn Quizlet.",
    route: "/exam/[id]?mode=test",
  },
];

export function getStudyModeRoute(
  id: string,
  mode: StudySectionMode,
  options?: {
    limit?: number | null;
    folderId?: string;
    isCustomModule?: boolean;
  }
): string {
  const cleanId = id.trim();
  const rawId = cleanId.replace(/^custom_module_test_/, "");
  const examId =
    options?.isCustomModule && !cleanId.startsWith("custom_module_test_")
      ? `custom_module_test_${cleanId}`
      : cleanId;

  if (mode === "learn") {
    return `/test/${encodeURIComponent(rawId)}/learn`;
  }
  if (mode === "reading") {
    return `/test/${encodeURIComponent(rawId)}/reading`;
  }
  if (
    mode === "flashcard" ||
    mode === "match" ||
    mode === "test" ||
    mode === "dictation" ||
    mode.startsWith("meaning_essay")
  ) {
    const params = new URLSearchParams();
    params.set("mode", mode);
    if (options?.limit) params.set("limit", String(options.limit));
    if (options?.folderId) params.set("folderId", options.folderId);
    if (options?.isCustomModule) {
      params.set("moduleId", rawId);
    }
    return `/exam/${encodeURIComponent(examId)}?${params.toString()}`;
  }
  return `/test/${encodeURIComponent(rawId)}`;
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
      mode: "learn",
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
        hoverBg: "group-hover:bg-blue-600 group-hover:text-white",
        border: "hover:border-blue-400",
      },
    },
    {
      mode: "dictation",
      title: "Luyện chính tả",
      subtitle: "Nghe phát âm & gõ",
      badge: "Luyện nghe",
      description: "Nghe phát âm chuẩn bản xứ và gõ lại chính xác từ vựng TOEIC.",
      icon: <Headphones size={18} />,
      colorClass: {
        bgLight: "bg-amber-50 text-amber-600",
        text: "text-amber-600",
        hoverBg: "group-hover:bg-amber-600 group-hover:text-white",
        border: "hover:border-amber-400",
      },
    },
    {
      mode: "meaning_essay_en_vi",
      title: "Tự luận (Viết)",
      subtitle: "Gõ từ nhớ sâu",
      badge: "Ghi nhớ sâu",
      description: "Gõ từ vựng hoặc nghĩa tương ứng giúp khắc sâu trí nhớ dài hạn.",
      icon: <PenLine size={18} />,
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

      {/* COMPACT MODERN 6 STUDY CARDS GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {modes.map((item) => (
          <button
            type="button"
            key={item.mode}
            data-testid={`study-mode-card-${item.mode}`}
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
            {/* TOP: ICON + SINGLE-LINE BADGE */}
            <div className="flex items-center justify-between gap-1.5 w-full mb-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-105 shadow-2xs shrink-0 ${item.colorClass.bgLight}`}
              >
                {item.icon}
              </div>

              <span className="text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 group-hover:bg-slate-200/80 transition-colors whitespace-nowrap shrink-0">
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
