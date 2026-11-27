"use client";

import Link from "next/link";
import { ToeicTest } from "@/types";
import { ArrowUpRight, GitFork, Loader2 } from "lucide-react";
import { isVocabularyTest, cleanExamTitle } from "@/features/test-library";

interface TestCardProps {
  test: ToeicTest;
  index?: number;
  onStartClick?: (test: ToeicTest) => void;
  categoryBadge?: string;
  onCloneClick?: (test: ToeicTest, e: React.MouseEvent) => void;
  isCloning?: boolean;
}

export default function TestCard({
  test,
  index: _index = 0,
  categoryBadge,
  onCloneClick,
  isCloning = false,
}: TestCardProps) {
  const isVocab = isVocabularyTest(test);

  const displayTitle = cleanExamTitle(test.title);
  const questionCount = test.totalQuestions ?? test.questions?.length ?? 0;
  const subtopic = test.subtopic?.trim() || "";
  const lowerTitle = test.title.toLowerCase();

  // Định danh Part / Danh mục chuyên môn chuẩn TOEIC
  const partCategory = categoryBadge || (() => {
    if (isVocab) {
      const catType = (test.categoryType || "").toLowerCase();
      const cat = (test.category || "").toLowerCase();
      if (catType === "giao-tiep" || cat === "giao tiếp") {
        return "TỪ VỰNG • GIAO TIẾP";
      }
      if (catType === "cong-so" || cat.includes("công sở")) {
        return "TỪ VỰNG • CÔNG SỞ";
      }
      if (catType === "du-lich" || cat.includes("du lịch")) {
        return "TỪ VỰNG • DU LỊCH";
      }
      if (catType === "toeic" || cat.includes("toeic")) {
        return "TỪ VỰNG • TOEIC";
      }
      if (test.category && cat !== "vocabulary" && cat !== "từ vựng") {
        return `TỪ VỰNG • ${test.category.toUpperCase()}`;
      }
      if (subtopic) {
        return `TỪ VỰNG • ${subtopic.toUpperCase()}`;
      }
      return "TỪ VỰNG TOEIC";
    }

    const catLower = (test.category || "").toLowerCase();
    if (lowerTitle.includes("word form") || catLower.includes("word form")) {
      return "PART 5 • WORD FORM";
    }
    if (lowerTitle.includes("từ loại") || lowerTitle.includes("đuôi") || catLower.includes("đuôi")) {
      return "PART 5 • TỪ LOẠI";
    }
    if (lowerTitle.includes("passive") || lowerTitle.includes("bị động") || catLower.includes("bị động")) {
      return "PART 5 • CÂU BỊ ĐỘNG";
    }
    if (lowerTitle.includes("part 5") || lowerTitle.includes("ngữ pháp") || catLower.includes("ngữ pháp")) {
      return "PART 5 • NGỮ PHÁP";
    }
    if (lowerTitle.includes("part 6")) return "PART 6 • ĐIỀN ĐOẠN VĂN";
    if (lowerTitle.includes("part 7")) return "PART 7 • ĐỌC HIỂU";
    if (questionCount >= 100 || lowerTitle.includes("full")) return "FULL ETS TEST";
    if (subtopic) return subtopic.toUpperCase();
    return "CHUYÊN ĐỀ TOEIC";
  })();

  const descriptionText =
    test.description?.trim() ||
    (isVocab
      ? "Học phần từ vựng, giải nghĩa ngữ cảnh và ví dụ song ngữ."
      : "Bộ câu hỏi đề thi trắc nghiệm TOEIC bám sát cấu trúc đề thi chính thức.");

  return (
    <Link
      href={`/test/${encodeURIComponent(test.id)}`}
      className="group bg-white rounded-2xl p-6 border border-slate-200/90 hover:border-slate-300 hover:shadow-xs transition-colors duration-150 flex flex-col justify-between min-h-[185px] relative cursor-pointer"
      title={displayTitle}
    >
      <div>
        {/* TOP METADATA: Category Label */}
        <div className="mb-2.5">
          <span className="text-[11px] font-extrabold tracking-wider text-blue-800">
            {partCategory}
          </span>
        </div>

        {/* TITLE */}
        <h3 className="text-base font-extrabold text-[var(--color-primary)] group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
          {displayTitle}
        </h3>

        {/* DESCRIPTION */}
        <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed mt-2">
          {descriptionText}
        </p>
      </div>

      {/* FOOTER: Question Metric & Quiet Action */}
      <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-extrabold text-slate-800 font-numeric tracking-tight">
            {questionCount}
          </span>
          <span className="text-slate-500 font-medium text-xs">
            {isVocab ? "từ vựng" : "câu trắc nghiệm"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onCloneClick && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onCloneClick(test, e);
              }}
              disabled={isCloning}
              title="Sao chép về học phần của tôi"
              className="px-2.5 py-1 rounded-lg bg-blue-50/80 hover:bg-blue-100 text-blue-700 font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer border border-blue-200/60 disabled:opacity-50"
            >
              {isCloning ? (
                <Loader2 size={12} className="animate-spin text-blue-600" />
              ) : (
                <GitFork size={12} className="text-blue-600" />
              )}
              <span>Sao chép</span>
            </button>
          )}

          <div className="flex items-center gap-1 font-bold text-xs text-slate-600 group-hover:text-blue-700 transition-colors shrink-0">
            <span>{isVocab ? "Học từ vựng" : "Làm bài"}</span>
            <ArrowUpRight size={14} className="text-slate-400 group-hover:text-blue-700 transition-colors" />
          </div>
        </div>
      </div>
    </Link>
  );
}
