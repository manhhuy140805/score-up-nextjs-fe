import React, { useState, useMemo } from "react";
import { UserStudyModule, VocabularyItem, McQuestionItem } from "@/types";
import { BookOpen, Sparkles, Plus, Search, X } from "lucide-react";
import { VocabCard } from "./VocabCard";
import { McQuestionCard } from "./McQuestionCard";

interface ModuleContentListProps {
  studyModule: UserStudyModule;
  canManage: boolean;
  vocabs: VocabularyItem[];
  mcQuestions: McQuestionItem[];
  totalItems: number;
  isRealExam: boolean;
  selectedVocabIds: Set<string>;
  selectedMcIds: Set<string>;
  onToggleSelectVocab: (id: string) => void;
  onToggleSelectMc: (id: string) => void;
  onEditVocab: (v: VocabularyItem) => void;
  onDeleteVocab: (id: string, word?: string) => void;
  onEditMc: (q: McQuestionItem) => void;
  onDeleteMc: (id: string) => void;
  onOpenAddWord: () => void;
  onOpenBatchWord: () => void;
  onOpenAddMc: () => void;
  onOpenMcParser: () => void;
}

export function ModuleContentList({
  studyModule,
  canManage,
  vocabs,
  mcQuestions,
  totalItems,
  isRealExam,
  selectedVocabIds,
  selectedMcIds,
  onToggleSelectVocab,
  onToggleSelectMc,
  onEditVocab,
  onDeleteVocab,
  onEditMc,
  onDeleteMc,
  onOpenAddWord,
  onOpenBatchWord,
  onOpenAddMc,
  onOpenMcParser
}: ModuleContentListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredVocabs = useMemo(() => {
    if (!searchTerm.trim()) return vocabs;
    const term = searchTerm.toLowerCase().trim();
    return vocabs.filter(
      (v) =>
        v.word.toLowerCase().includes(term) ||
        v.meaning.toLowerCase().includes(term) ||
        (v.example && v.example.toLowerCase().includes(term))
    );
  }, [vocabs, searchTerm]);

  const filteredMcs = useMemo(() => {
    if (!searchTerm.trim()) return mcQuestions;
    const term = searchTerm.toLowerCase().trim();
    return mcQuestions.filter(
      (q) =>
        q.question.toLowerCase().includes(term) ||
        q.options.some((opt) => opt.toLowerCase().includes(term)) ||
        (q.explanation && q.explanation.toLowerCase().includes(term))
    );
  }, [mcQuestions, searchTerm]);

  const filteredCount = filteredVocabs.length + filteredMcs.length;

  if (totalItems === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-12 text-center flex flex-col items-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
          <BookOpen size={24} />
        </div>
        <h4 className="text-base font-bold text-slate-900 mb-1.5">
          Học phần chưa có nội dung
        </h4>
        <p className="text-xs text-slate-500 max-w-sm mb-5 leading-relaxed">
          {canManage
            ? `Học phần "${studyModule?.title}" đang trống. Bạn có thể sử dụng Nhập liệu thông minh hoặc Thêm thủ công.`
            : "Chủ sở hữu chưa cập nhật nội dung cho học phần này."}
        </p>

        {canManage && (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {isRealExam ? (
              <>
                <button
                  type="button"
                  onClick={onOpenMcParser}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all cursor-pointer active:scale-95"
                >
                  <Sparkles size={14} className="text-amber-300" />
                  <span>Dán đề (Smart Parser)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAddMc}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                >
                  <Plus size={14} />
                  <span>Thêm câu hỏi</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenBatchWord}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all cursor-pointer active:scale-95"
                >
                  <Sparkles size={14} className="text-amber-300" />
                  <span>Nhập nhiều từ</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAddWord}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                >
                  <Plus size={14} />
                  <span>Thêm từ</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Thanh tìm kiếm nội dung nếu có nhiều hơn 3 mục */}
      {totalItems > 3 && (
        <div className="relative mb-2">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Tìm nhanh trong ${totalItems} ${isRealExam ? "câu hỏi" : "từ vựng"}...`}
            className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-white border border-slate-200/80 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* Thông báo kết quả tìm kiếm */}
      {searchTerm && (
        <div className="text-xs text-slate-500 px-1">
          Tìm thấy {filteredCount} kết quả
        </div>
      )}


      {/* 1. Danh sách câu hỏi trắc nghiệm */}
      {filteredMcs.map((q, idx) => (
        <McQuestionCard
          key={q.id}
          question={q}
          index={idx}
          canManage={canManage}
          isSelected={selectedMcIds.has(q.id)}
          onToggleSelect={() => onToggleSelectMc(q.id)}
          onEdit={() => onEditMc(q)}
          onDelete={() => onDeleteMc(q.id)}
        />
      ))}

      {/* 2. Danh sách từ vựng */}
      {filteredVocabs.map((v, idx) => (
        <VocabCard
          key={v.id}
          vocab={v}
          index={idx}
          canManage={canManage}
          isSelected={selectedVocabIds.has(v.id)}
          onToggleSelect={() => onToggleSelectVocab(v.id)}
          onEdit={() => onEditVocab(v)}
          onDelete={() => onDeleteVocab(v.id, v.word)}
        />
      ))}

      {/* Khi tìm kiếm không có kết quả */}
      {searchTerm && filteredCount === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-xs sm:text-sm">
          Không tìm thấy nội dung nào khớp với từ khóa &quot;{searchTerm}&quot;.
        </div>
      )}
    </div>
  );
}

