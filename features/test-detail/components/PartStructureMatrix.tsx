"use client";

import React, { useMemo } from "react";
import { Headphones, BookOpen, Layers, CheckCircle2 } from "lucide-react";
import { Question } from "@/types";

interface PartStructureMatrixProps {
  questions: Question[];
  activePart: number | null;
  onSelectPart: (part: number) => void;
}

interface PartConfig {
  part: number;
  name: string;
  enName: string;
  section: "listening" | "reading";
}

const TOEIC_PARTS: PartConfig[] = [
  { part: 1, name: "Mô tả tranh", enName: "Photographs", section: "listening" },
  { part: 2, name: "Hỏi & Đáp", enName: "Question-Response", section: "listening" },
  { part: 3, name: "Đoạn hội thoại", enName: "Conversations", section: "listening" },
  { part: 4, name: "Bài nói ngắn", enName: "Short Talks", section: "listening" },
  { part: 5, name: "Điền vào câu", enName: "Incomplete Sentences", section: "reading" },
  { part: 6, name: "Điền đoạn văn", enName: "Text Completion", section: "reading" },
  { part: 7, name: "Đọc hiểu đoạn văn", enName: "Reading Comprehension", section: "reading" },
];

export default function PartStructureMatrix({
  questions,
  activePart,
  onSelectPart,
}: PartStructureMatrixProps) {
  const totalQuestions = questions.length;

  const partStats = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
    questions.forEach((q) => {
      if (q.part && q.part >= 1 && q.part <= 7) {
        counts[q.part] = (counts[q.part] || 0) + 1;
      }
    });

    const listeningCount = counts[1] + counts[2] + counts[3] + counts[4];
    const readingCount = counts[5] + counts[6] + counts[7];

    return {
      counts,
      listeningCount,
      readingCount,
      listeningPct: totalQuestions > 0 ? Math.round((listeningCount / totalQuestions) * 100) : 0,
      readingPct: totalQuestions > 0 ? Math.round((readingCount / totalQuestions) * 100) : 0,
    };
  }, [questions, totalQuestions]);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 mb-6 shadow-xs space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Layers size={18} className="text-[var(--color-primary)]" />
          <h3 className="text-base sm:text-lg font-bold text-slate-900 m-0">
            Khảo Sát Cấu Trúc Đề Thi (Part 1 – 7)
          </h3>
        </div>
        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          Chọn từng Part để xem trước câu hỏi
        </span>
      </div>

      {/* 2 Skill Overview Cards: Listening vs Reading */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Listening Overview */}
        <div className="p-4 rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50/60 to-indigo-50/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <Headphones size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 m-0">Kỹ Năng Nghe (Listening)</h4>
              <p className="text-xs text-slate-500 m-0 mt-0.5">Part 1, 2, 3, 4</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-lg font-black text-sky-700">{partStats.listeningCount}</span>
            <span className="text-xs text-slate-500 font-medium"> câu</span>
            <div className="text-[11px] font-bold text-sky-600">{partStats.listeningPct}%</div>
          </div>
        </div>

        {/* Reading Overview */}
        <div className="p-4 rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-teal-50/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <BookOpen size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 m-0">Kỹ Năng Đọc (Reading)</h4>
              <p className="text-xs text-slate-500 m-0 mt-0.5">Part 5, 6, 7</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-lg font-black text-emerald-800">{partStats.readingCount}</span>
            <span className="text-xs text-slate-500 font-medium"> câu</span>
            <div className="text-[11px] font-bold text-emerald-700">{partStats.readingPct}%</div>
          </div>
        </div>
      </div>

      {/* 7 Parts Interactive Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {TOEIC_PARTS.map((p) => {
          const count = partStats.counts[p.part] || 0;
          const pct = totalQuestions > 0 ? Math.round((count / totalQuestions) * 100) : 0;
          const isSelected = activePart === p.part;

          return (
            <button
              key={p.part}
              type="button"
              onClick={() => onSelectPart(p.part)}
              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? "border-[var(--color-primary)] bg-red-50/30 ring-2 ring-[var(--color-primary)]/20 shadow-xs"
                  : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70"
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`text-[11px] font-black uppercase px-2 py-0.5 rounded-md ${
                    p.section === "listening"
                      ? "bg-sky-100 text-sky-800"
                      : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  Part {p.part}
                </span>
                {isSelected && (
                  <CheckCircle2 size={14} className="text-[var(--color-primary)] shrink-0" />
                )}
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800 m-0 truncate" title={p.name}>
                  {p.name}
                </p>
                <p className="text-[10px] text-slate-400 m-0 truncate">{p.enName}</p>
              </div>

              <div className="w-full pt-1 border-t border-slate-100">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-extrabold text-slate-900">{count}</span>
                  <span className="text-[10px] font-semibold text-slate-500">{pct}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full ${
                      p.section === "listening" ? "bg-sky-500" : "bg-emerald-600"
                    }`}
                    style={{ width: `${Math.min(pct * 2, 100)}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
