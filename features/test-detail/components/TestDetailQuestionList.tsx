"use client";

import React from "react";
import { Edit, Trash2, Check, Lightbulb, BookOpen, Headphones, Image as ImageIcon } from "lucide-react";
import IpaBadge from "@/components/IpaBadge";
import { Question, ToeicTest } from "@/types";

interface TestDetailQuestionListProps {
  questions: Question[];
  testData: ToeicTest;
  canManage: boolean;
  selectedQIds: Set<number>;
  toggleSelectQ: (id: number) => void;
  openEditQ: (q: Question) => void;
  handleDeleteQuestion: (id?: number) => void;
}

export default function TestDetailQuestionList({
  questions,
  testData,
  canManage,
  selectedQIds,
  toggleSelectQ,
  openEditQ,
  handleDeleteQuestion,
}: TestDetailQuestionListProps) {
  return (
    <div className="space-y-6">
      {questions.map((q, idx) => {
        const isVocab =
          Boolean(q.word && q.meaning) ||
          testData.categoryType === "word-form" ||
          testData.moduleType === "vocabulary";
        const displayWord = q.word || q.question;
        const displayMeaning =
          q.meaning ||
          (q.explanation
            ? q.explanation.replace(
                /^Từ "[^"]+" (có nghĩa là|mang nghĩa) "([^"]+)".*$/i,
                "$2"
              )
            : "");

        let exampleText = q.example ? q.example.trim() : null;
        let exampleViText = q.exampleVi ? q.exampleVi.trim() : null;
        if (!exampleText && q.explanation) {
          const match = q.explanation.match(
            /(?:Ví dụ|Example):\s*([^(\.]+[(\.]?)/i
          );
          if (match && match[1]) exampleText = match[1].trim();
        }
        if (!exampleViText && q.explanation) {
          const matchVi = q.explanation.match(
            /(?:\(Dịch|\(Nghĩa|Dịch):\s*([^)]+)\)?/i
          );
          if (matchVi && matchVi[1]) exampleViText = matchVi[1].trim();
        }

        // ==========================================
        // 1. GIAO DIỆN HỌC PHẦN TỪ VỰNG
        // ==========================================
        if (isVocab) {
          return (
            <div
              key={q.id || idx}
              className={`bg-white rounded-2xl p-6 border transition-all duration-200 shadow-sm space-y-3 ${
                selectedQIds.has(q.id)
                  ? "border-rose-400 bg-rose-50/20 ring-2 ring-rose-200"
                  : "border-slate-200/90 hover:border-slate-300"
              }`}
            >
              {/* TOP ROW: Checkbox + Word + IPA on left, Edit / Delete on right */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {canManage && (
                    <input
                      type="checkbox"
                      checked={selectedQIds.has(q.id)}
                      onChange={() => toggleSelectQ(q.id)}
                      className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600"
                    />
                  )}
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-100 text-slate-600">
                    #{idx + 1}
                  </span>
                  <span className="text-lg sm:text-xl font-extrabold text-[var(--color-primary)] tracking-tight">
                    {displayWord}
                  </span>
                  <IpaBadge
                    word={displayWord}
                    pos={q.pos}
                    fallbackIpa={q.ipa}
                    size="sm"
                  />
                </div>

                {/* NÚT QUẢN TRỊ TỪ VỰNG: SỬA / XÓA */}
                {canManage && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditQ(q)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[var(--color-primary)] text-slate-700 hover:text-[var(--color-primary)] bg-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                      title="Sửa từ vựng"
                    >
                      <Edit size={13} />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-1.5 rounded-lg border border-rose-200 hover:border-rose-400 text-rose-600 hover:bg-rose-50 bg-white text-xs font-bold inline-flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                      title="Xóa từ vựng"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              {/* NGHĨA TỪ VỰNG */}
              {displayMeaning && (
                <p className="text-sm sm:text-base font-semibold text-slate-800 m-0 leading-relaxed">
                  {displayMeaning}
                </p>
              )}

              {/* VÍ DỤ CÂU & BẢN DỊCH */}
              {exampleText && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-xs sm:text-sm text-slate-700 space-y-1.5">
                  <div className="italic leading-relaxed">
                    <span className="font-bold not-italic text-teal-700 mr-2">
                      Ví dụ:
                    </span>
                    &quot;{exampleText}&quot;
                  </div>
                  {exampleViText && (
                    <div className="text-slate-500 text-xs leading-relaxed">
                      <span className="font-bold text-slate-700 mr-1.5">
                        ➔ Dịch:
                      </span>
                      {exampleViText}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        }

        // ==========================================
        // 2. GIAO DIỆN CÂU HỎI TRẮC NGHIỆM ĐỀ THI
        // ==========================================
        return (
          <div
            key={q.id || idx}
            className={`bg-white rounded-2xl p-6 border transition-all duration-200 shadow-sm space-y-4 ${
              selectedQIds.has(q.id)
                ? "border-rose-400 bg-rose-50/20 ring-2 ring-rose-200"
                : "border-slate-200/90 hover:border-slate-300"
            }`}
          >
            {/* HEADER CÂU HỎI: Số câu + Nút quản trị (ĐÃ BỎ BADGE MÔ TẢ ĐÁP ÁN ĐÚNG PHÍA TRÊN) */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {canManage && (
                  <input
                    type="checkbox"
                    checked={selectedQIds.has(q.id)}
                    onChange={() => toggleSelectQ(q.id)}
                    className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600 shrink-0"
                  />
                )}
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--color-primary)] text-white shadow-xs">
                  CÂU HỎI {idx + 1}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    (q.part || 5) <= 4
                      ? "bg-sky-100 text-sky-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {q.partName || `Part ${q.part || 5}`}
                </span>
              </div>

              {/* NÚT SỬA / XÓA DÀNH CHO ADMIN */}
              {canManage && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditQ(q)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[var(--color-primary)] text-slate-700 hover:text-[var(--color-primary)] bg-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                    title="Chỉnh sửa câu hỏi"
                  >
                    <Edit size={13} />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 rounded-lg border border-rose-200 hover:border-rose-400 text-rose-600 hover:bg-rose-50 bg-white text-xs font-bold inline-flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                    title="Xóa câu hỏi"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>

            {/* MEDIA / PASSAGE PREVIEW NẾU CÓ (PART 1-4, 6, 7) */}
            {q.audioUrl && (
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/70 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 shrink-0">
                  <Headphones size={14} />
                  <span>Audio:</span>
                </div>
                <audio controls className="w-full h-9" src={q.audioUrl} preload="metadata" />
              </div>
            )}

            {q.imageUrl && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col items-center gap-2">
                <div className="self-start inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                  <ImageIcon size={13} />
                  <span>Hình ảnh đính kèm</span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={q.imageUrl}
                  alt={`Question ${idx + 1}`}
                  className="max-h-64 w-auto rounded-lg object-contain"
                />
              </div>
            )}

            {q.passage && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-700 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[#0B2F64]">
                  <BookOpen size={14} />
                  <span>{q.passageTitle || "Đoạn văn đọc hiểu"}</span>
                </div>
                <p className="whitespace-pre-line leading-relaxed m-0 text-slate-700">
                  {q.passage}
                </p>
              </div>
            )}

            {/* NỘI DUNG CÂU HỎI */}
            <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-relaxed m-0">
              {q.question}
            </h3>

            {/* DANH SÁCH LỰA CHỌN (A, B, C, D) - ĐÁP ÁN ĐÚNG NỔI BẬT MÀU XANH LÁ NHƯ CŨ */}
            {q.options && q.options.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {q.options.map((opt, oIdx) => {
                  const isCorrect = oIdx === q.answer;

                  return (
                    <div
                      key={oIdx}
                      className={`px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-sm transition-all ${
                        isCorrect
                          ? "border-emerald-500 bg-emerald-50/80 text-emerald-950 font-bold shadow-xs"
                          : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100/60"
                      }`}
                    >
                      <span className="truncate">{opt}</span>
                      {isCorrect && (
                        <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                          <Check size={13} className="text-emerald-700 stroke-[2.5]" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* GIẢI THÍCH / LỜI GIẢI NẾU CÓ */}
            {q.explanation && (
              <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                <Lightbulb size={17} className="text-amber-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-slate-900 font-bold mr-1.5">
                    Lời giải:
                  </strong>
                  <span>{q.explanation}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
