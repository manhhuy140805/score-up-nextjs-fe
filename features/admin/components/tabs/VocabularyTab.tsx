import React, { useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  BookOpen,
  Edit3,
  Settings,
  Trash2,
  Play,
  Folder,
  X,
} from "lucide-react";
import { ToeicTest, CategoryItem } from "@/types";
import { DeleteModalData } from "../../types";

interface VocabularyTabProps {
  vocabSearch: string;
  setVocabSearch: (v: string) => void;
  vocabCategoryFilter: string;
  setVocabCategoryFilter: (v: string) => void;
  vocabularyTests: ToeicTest[];
  categories: CategoryItem[];
  filteredVocabTests: ToeicTest[];
  openCreateVocabModal: () => void;
  openEditTestModal: (t: ToeicTest) => void;
  setDeleteModalData: (data: DeleteModalData) => void;
}

export default function VocabularyTab({
  vocabSearch,
  setVocabSearch,
  vocabCategoryFilter,
  setVocabCategoryFilter,
  vocabularyTests,
  categories,
  filteredVocabTests,
  openCreateVocabModal,
  openEditTestModal,
  setDeleteModalData,
}: VocabularyTabProps) {
  const totalWordsCount = useMemo(() => {
    return vocabularyTests.reduce(
      (acc, t) => acc + (t.questions?.length || t.totalQuestions || 0),
      0
    );
  }, [vocabularyTests]);

  return (
    <div className="space-y-6">
      {/* 1. SECTION HEADER: Title & Quick Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản lý từ vựng
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Thư viện bộ từ vựng hệ thống và Flashcard TOEIC theo chuyên đề
          </p>
        </div>

        {/* Quick Summary Metrics */}
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>
            Tổng số: <strong className="text-slate-900 font-mono font-bold">{vocabularyTests.length}</strong> bộ
          </span>
          <span className="text-slate-300">•</span>
          <span>
            Tổng từ vựng: <strong className="text-slate-900 font-mono font-bold">{totalWordsCount}</strong> từ
          </span>
        </div>
      </div>

      {/* 2. SEARCH & FILTER TOOLBAR */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-2xl">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={vocabSearch}
              onChange={(e) => setVocabSearch(e.target.value)}
              placeholder="Tìm kiếm bộ từ vựng theo tên, mã ID, chuyên đề..."
              className="w-full h-8.5 pl-8.5 pr-7 text-xs bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 transition-colors placeholder:text-slate-400 text-slate-900"
            />
            {vocabSearch && (
              <button
                type="button"
                onClick={() => setVocabSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="relative sm:w-52 shrink-0">
            <select
              value={vocabCategoryFilter}
              onChange={(e) => setVocabCategoryFilter(e.target.value)}
              className="w-full h-8.5 px-2.5 text-xs bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 text-slate-700 font-medium cursor-pointer"
            >
              <option value="all">Tất cả chuyên đề ({vocabularyTests.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right: Counter & Add Button */}
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            {filteredVocabTests.length} / {vocabularyTests.length} bộ
          </span>

          <button
            type="button"
            onClick={openCreateVocabModal}
            className="h-8.5 px-3 rounded-lg bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Thêm Bộ Từ Vựng</span>
          </button>
        </div>
      </div>

      {/* 3. VOCABULARY GRID / EMPTY STATE */}
      {filteredVocabTests.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs py-16 px-4 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 border border-slate-200/80 flex items-center justify-center mx-auto mb-3">
            <BookOpen size={22} strokeWidth={1.75} />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            {vocabSearch || vocabCategoryFilter !== "all"
              ? "Không tìm thấy bộ từ vựng phù hợp"
              : "Chưa có bộ từ vựng nào trong thư viện"}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {vocabSearch || vocabCategoryFilter !== "all"
              ? `Không có bộ từ vựng nào khớp với bộ lọc tìm kiếm.`
              : "Thư viện từ vựng hiện đang trống. Hãy bấm Thêm Bộ Từ Vựng để khởi tạo."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredVocabTests.map((test) => {
            // Endpoint metadata không kèm questions — dùng totalQuestions từ BE
            const wordCount = test.questions?.length || test.totalQuestions || 0;

            return (
              <div
                key={test.id}
                className="bg-white rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between p-4 sm:p-5 group"
              >
                {/* CARD BODY */}
                <div>
                  {/* Category */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate mb-2">
                    <Folder size={13} className="text-slate-400 shrink-0" />
                    <span className="truncate font-medium">{test.category || "Từ vựng"}</span>
                  </div>

                  {/* Title */}
                  <h3
                    className="font-semibold text-slate-900 text-sm group-hover:text-[#0B2F64] transition-colors line-clamp-1"
                    title={test.title}
                  >
                    {test.title}
                  </h3>

                  {/* ID */}
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {test.id}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed min-h-[2rem]">
                    {test.description || "Chưa có mô tả chi tiết cho bộ từ vựng này."}
                  </p>

                  {/* Word Count */}
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <BookOpen size={13} className="text-slate-400" />
                    <span>
                      <strong className="text-slate-800 font-semibold font-mono">
                        {wordCount}
                      </strong>{" "}
                      từ vựng
                    </span>
                  </div>
                </div>

                {/* CARD FOOTER / ACTIONS */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/test/${encodeURIComponent(test.id)}`}
                      className="h-7 px-2.5 rounded-md bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                      title="Biên soạn danh sách từ vựng"
                    >
                      <Edit3 size={12} />
                      <span>Biên soạn</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openEditTestModal(test)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Sửa thông tin bộ từ vựng"
                      aria-label="Sửa thông tin bộ từ vựng"
                    >
                      <Settings size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setDeleteModalData({
                          type: "test",
                          id: test.id,
                          title: test.title,
                        })
                      }
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Xóa bộ từ vựng"
                      aria-label="Xóa bộ từ vựng"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Học từ vựng CTA with white text */}
                  <Link
                    href={`/exam/${encodeURIComponent(test.id)}`}
                    className="h-7 px-3 rounded-md bg-[#0B2F64] hover:bg-[#082249] !text-white text-xs font-semibold flex items-center gap-1 shadow-2xs transition-colors shrink-0"
                    title="Luyện tập bộ từ vựng này"
                    style={{ color: "#FFFFFF" }}
                  >
                    <Play size={10} fill="#FFFFFF" className="text-white shrink-0" />
                    <span className="!text-white font-semibold" style={{ color: "#FFFFFF" }}>
                      Học từ
                    </span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
