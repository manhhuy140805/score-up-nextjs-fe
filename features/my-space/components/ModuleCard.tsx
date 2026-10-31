import React from "react";
import Link from "next/link";
import { UserStudyModule } from "@/types";
import {
  Languages,
  BookOpen,
  Trash2,
  FileText,
  ArrowUpRight
} from "lucide-react";

interface ModuleCardProps {
  module: UserStudyModule;
  onDeleteModule: (moduleId: string, moduleTitle: string) => void;
  onOpenStudyModal?: (module: UserStudyModule) => void;
}

export function ModuleCard({
  module: m,
  onDeleteModule,
}: ModuleCardProps) {
  const vocabsCount = m.vocabularies?.length || 0;
  const mcCount = m.mcQuestions?.length || 0;
  const isRealExam = m.moduleType === "real_exam" || (mcCount > 0 && vocabsCount === 0);

  return (
    <div className="relative group/wrapper">
      <Link
        href={`/test/${encodeURIComponent(m.id)}`}
        className="group block bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-blue-500/60 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between min-h-[175px] cursor-pointer"
        title={`Xem chi tiết: ${m.title}`}
      >
        {/* Content: Title & Description directly at top */}
        <div className="pr-8">
          <h4 className="text-base font-bold text-[var(--color-primary)] group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug mb-2">
            {m.title}
          </h4>

          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
            {m.description || (isRealExam ? "Bộ câu hỏi đề thi Part 5 thực tế" : "Học phần từ vựng & loại từ TOEIC")}
          </p>
        </div>

        {/* Footer: Author on Left, Type & Count Badge + "Vào học ↗" on Right */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs mt-auto">
          <span className="text-slate-500 truncate text-[11px] min-w-0 max-w-[45%]">
            {m.authorName || "Cá nhân"}
          </span>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                isRealExam
                  ? "bg-blue-50 text-blue-800 border border-blue-200/60"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200/60"
              }`}
            >
              {isRealExam ? (
                <BookOpen size={12} className="text-blue-600 shrink-0" />
              ) : (
                <Languages size={12} className="text-emerald-600 shrink-0" />
              )}
              <span>{isRealExam ? `${mcCount} câu đề thi` : `${vocabsCount} từ vựng`}</span>
            </span>

            <div className="flex items-center gap-0.5 font-bold text-slate-600 group-hover:text-blue-700 transition-colors">
              <span>Vào học</span>
              <ArrowUpRight
                size={13}
                strokeWidth={2.5}
                className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              />
            </div>
          </div>
        </div>
      </Link>

      {/* Delete button positioned absolute top-right */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDeleteModule(m.id, m.title);
        }}
        className="absolute top-4 right-4 text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer z-10"
        title="Xóa học phần"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
