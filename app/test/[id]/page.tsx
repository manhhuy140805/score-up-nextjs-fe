"use client";

import React, { use, Suspense, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuestionCountModal from "@/components/QuestionCountModal";
import ConfirmModal from "@/components/ConfirmModal";
import AuthModal from "@/components/AuthModal";
import StudyModesSection from "@/components/StudyModesSection";
import FlashcardPreview from "@/components/FlashcardPreview";
import { ExamTestConfigModal } from "@/features/exam/components";
import {
  Loader2,
  ArrowLeft,
  BookOpen,
  Sparkles,
  Bookmark,
  Rocket,
  Globe,
  Lock,
  Plus,
  Trash2,
  User,
  Search,
  X,
  Settings,
  LayoutGrid,
  Table,
  List,
} from "lucide-react";
import { useUnifiedTestDetail } from "@/features/test-detail/hooks/useUnifiedTestDetail";
import {
  VocabCard,
  VocabTableView,
  VocabCompactRow,
  McQuestionCard,
  VocabModal,
  McQuestionModal,
} from "@/features/module-detail/components";
import {
  SmartParserModal,
  ModuleSettingsModal,
  ReadingArticleModal,
} from "@/features/test-detail/components";
import { cleanExamTitle } from "@/features/test-library";
import { ToeicTest } from "@/types";

function UnifiedTestDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const detailId = decodeURIComponent(resolvedParams.id);

  const detail = useUnifiedTestDetail(detailId);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table" | "compact">(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("scoreup_vocab_view_mode");
        if (saved === "cards" || saved === "table" || saved === "compact") {
          return saved;
        }
      } catch {}
    }
    return "cards";
  });

  const handleSetViewMode = (mode: "cards" | "table" | "compact") => {
    setViewMode(mode);
    try {
      localStorage.setItem("scoreup_vocab_view_mode", mode);
    } catch {}
  };

  if (detail.loading) {
    return (
      <>
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 py-24 text-center min-h-[75vh] flex flex-col items-center justify-center gap-3">
          <Loader2 size={36} className="animate-spin text-[var(--color-primary)]" />
          <h3 className="text-base font-bold text-[var(--color-primary)]">
            Đang tải dữ liệu học phần...
          </h3>
        </main>
        <Footer />
      </>
    );
  }

  if (!detail.data) {
    return (
      <>
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 py-24 text-center min-h-[75vh] flex flex-col items-center justify-center gap-3">
          <h3 className="text-lg font-bold text-slate-800">
            Không tìm thấy nội dung học phần hoặc đề thi này
          </h3>
          <p className="text-xs text-slate-500">
            Học phần có thể đã bị xóa hoặc bạn không có quyền truy cập.
          </p>
          <button
            type="button"
            onClick={() => detail.router.push("/")}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-xs cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Quay lại thư viện đề</span>
          </button>
        </main>
        <Footer />
      </>
    );
  }

  const item = detail.data;
  const displayTitle = cleanExamTitle(item.title);

  // Search filter
  const filteredVocabs = item.vocabs.filter((v) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase().trim();
    return (
      v.word.toLowerCase().includes(term) ||
      v.meaning.toLowerCase().includes(term) ||
      (v.example && v.example.toLowerCase().includes(term))
    );
  });

  const filteredMcs = item.mcQuestions.filter((q) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase().trim();
    return (
      q.question.toLowerCase().includes(term) ||
      q.options.some((opt) => opt.toLowerCase().includes(term)) ||
      (q.explanation && q.explanation.toLowerCase().includes(term))
    );
  });

  // Modal Mock Test for QuestionCountModal
  const mockTestForModal: ToeicTest = {
    id: item.source === "module" ? `custom_module_test_${item.id}` : item.id,
    title: item.title,
    description: item.description,
    categoryType: item.isRealExam ? "part5-mc" : "vocabulary",
    moduleType: item.isRealExam ? "real_exam" : "vocabulary",
    allowedModes: item.allowedModes,
    questions: item.isRealExam
      ? item.mcQuestions.map((q, idx) => ({
          id: idx + 1,
          part: 5,
          partName: "Part 5",
          question: q.question,
          options: q.options,
          answer: q.answer,
          explanation: q.explanation || "",
        }))
      : item.vocabs.map((v, idx) => ({
          id: idx + 1,
          part: 5,
          partName: "Từ vựng",
          question: v.word,
          word: v.word,
          meaning: v.meaning,
          pos: v.pos,
          ipa: v.ipa || "",
          example: v.example || "",
          exampleVi: v.exampleVi || "",
          distractors: v.distractors || [],
          options: ["A. Noun", "B. Verb", "C. Adjective", "D. Adverb"],
          answer: 0,
          explanation: v.meaning || "",
        })),
  };

  return (
    <>
      <Navbar />

      <main className="min-h-[80vh] bg-[var(--color-bg-white)] py-8 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* HEADER / NAVIGATION BAR */}
          <div className="mb-6 pb-6 border-b border-[rgba(11,47,100,0.08)] space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => detail.router.back()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[var(--color-primary)] text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Trở về</span>
              </button>

              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                {item.isVocab ? (
                  <Sparkles size={13} className="text-amber-500" />
                ) : (
                  <BookOpen size={13} className="text-slate-400" />
                )}
                <span>{item.isVocab ? "Học phần Từ vựng" : "Bộ đề thi Part 5"}</span>
              </span>
            </div>

            {/* Title & Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h1 className="text-xl sm:text-2xl font-black text-[var(--color-primary)] tracking-tight leading-snug">
                  {displayTitle}
                </h1>
                {item.description && (
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {item.description}
                  </p>
                )}
                {item.authorName && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                    <User size={13} className="text-slate-400" />
                    <span>Tạo bởi:</span>
                    <span className="font-semibold text-slate-700">{item.authorName}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
                {/* Công khai / Riêng tư (Owner) */}
                {item.isOwner && item.source === "module" && (
                  <button
                    type="button"
                    onClick={detail.handleTogglePublicStatus}
                    disabled={detail.isUpdatingPublic}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      item.isPublic
                        ? "bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50/50"
                        : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {item.isPublic ? (
                      <Globe size={13} className="text-emerald-600" />
                    ) : (
                      <Lock size={13} className="text-slate-500" />
                    )}
                    <span>{item.isPublic ? "Công Khai" : "Riêng Tư"}</span>
                  </button>
                )}

                {/* Bookmark Button */}
                <button
                  type="button"
                  onClick={detail.handleToggleBookmark}
                  className={`py-2 px-3.5 rounded-xl border text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
                    detail.isSaved
                      ? "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                      : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:text-[var(--color-primary)]"
                  }`}
                >
                  <Bookmark
                    size={14}
                    className={detail.isSaved ? "text-amber-600 fill-amber-500" : "text-slate-400"}
                  />
                  <span>{detail.isSaved ? "Đã lưu" : "Lưu học phần"}</span>
                </button>

                {/* Thiết lập học phần / đề thi (Admin / Owner) */}
                {item.canManage && (
                  <button
                    type="button"
                    onClick={() => detail.setIsSettingsOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[var(--color-primary)] text-xs font-semibold transition-all shadow-xs cursor-pointer"
                    title="Thiết lập học phần"
                  >
                    <Settings size={13} className="text-slate-500" />
                    <span>Thiết lập</span>
                  </button>
                )}

                {/* Primary Start Button (Dành riêng cho Đề thi thực tế) */}
                {item.isRealExam && (
                  <button
                    type="button"
                    onClick={() => detail.handleOpenStudyModal()}
                    className="py-2.5 px-5 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white font-extrabold text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                  >
                    <Rocket size={15} />
                    <span>Bắt Đầu Làm Bài</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 1. CÁC PHƯƠNG THỨC HỌC TẬP TỐI GIẢN (CHỈ CHO BỘ TỪ VỰNG) */}
          {item.isVocab && item.totalItems > 0 && (
            <StudyModesSection
              totalItems={item.totalItems}
              onSelectMode={(mode, limit) => {
                if (mode === "test") {
                  detail.setIsTestConfigModalOpen(true);
                  return;
                }
                if (mode === "reading") {
                  const hasReading = Boolean(
                    (item.readingArticle && item.readingArticle.content) ||
                    (item.readingArticles && Object.values(item.readingArticles).some((a) => a?.content))
                  );
                  if (hasReading || (item.canManage && item.isVocab && item.vocabs.length > 0)) {
                    detail.router.push(`/test/${encodeURIComponent(item.rawId)}/reading`);
                  } else if (item.canManage) {
                    detail.setConfirmModalConfig({
                      isOpen: true,
                      title: "Chưa có bài đọc hiểu",
                      message:
                        "Học phần này chưa có bài đọc hiểu ngữ cảnh. Bạn có muốn biên soạn bài đọc tự động bằng Groq AI ngay bây giờ không?",
                      confirmText: "Biên soạn ngay",
                      cancelText: "Để sau",
                      type: "info",
                      onConfirm: () => {
                        detail.setConfirmModalConfig(null);
                        detail.setIsReadingModalOpen(true);
                      },
                      onClose: () => detail.setConfirmModalConfig(null),
                    });
                  } else {
                    detail.setConfirmModalConfig({
                      isOpen: true,
                      title: "Chưa có bài đọc",
                      message:
                        "Chủ sở hữu học phần này chưa biên soạn bài đọc hiểu ngữ cảnh. Vui lòng quay lại sau!",
                      confirmText: "Đã hiểu",
                      type: "info",
                      isAlertOnly: true,
                      onClose: () => detail.setConfirmModalConfig(null),
                    });
                  }
                } else {
                  detail.handleStartStudyMode(mode, limit);
                }
              }}
              onOpenTestConfigModal={() => detail.setIsTestConfigModalOpen(true)}
              onOpenCustomModal={(initialMode) => detail.handleOpenStudyModalWithMode(initialMode)}
            />
          )}

          {/* 2. QUIZLET FLASHCARD PREVIEW (CHỈ CHO BỘ TỪ VỰNG) */}
          {item.isVocab && item.vocabs.length > 0 && (
            <FlashcardPreview
              cards={item.vocabs}
              onOpenFullFlashcard={() => detail.handleStartStudyMode("flashcard")}
            />
          )}

          {/* ADMIN & OWNER TOOLBAR */}
          {item.canManage && (
            <div className="flex items-center justify-between gap-3 mb-6 p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {item.isRealExam ? (
                  <>
                    <button
                      type="button"
                      onClick={() => detail.setIsAddMcOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
                    >
                      <Plus size={14} />
                      <span>Thêm câu hỏi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        detail.setRawParserText("");
                        detail.setParserError("");
                        detail.setIsSmartParserOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
                    >
                      <Sparkles size={14} className="text-blue-600" />
                      <span>Dán đề AI (Smart Parser)</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => detail.setIsAddWordOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                    >
                      <Plus size={14} />
                      <span>Thêm từ vựng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => detail.setIsBatchWordOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
                    >
                      <Sparkles size={14} className="text-blue-600" />
                      <span>Thêm nhiều từ</span>
                    </button>
                  </>
                )}
              </div>

              {item.totalItems > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={detail.toggleSelectAll}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold transition cursor-pointer shadow-2xs active:scale-95"
                  >
                    {detail.selectedItemIds.size === item.totalItems ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                  </button>

                  {detail.selectedItemIds.size > 0 && (
                    <button
                      type="button"
                      onClick={detail.handleDeleteSelected}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-extrabold hover:bg-rose-100 transition cursor-pointer shadow-2xs active:scale-95"
                    >
                      <Trash2 size={14} />
                      <span>Xóa {detail.selectedItemIds.size} mục đã chọn</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SEARCH & ITEMS SECTION */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="w-1.5 h-4.5 rounded-full bg-[var(--color-primary)]" />
                <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <span>{item.isRealExam ? "Danh Sách Câu Hỏi" : "Danh Sách Thuật Ngữ"}</span>
                  <span className="text-xs font-semibold text-slate-400">
                    ({item.totalItems} {item.isRealExam ? "câu" : "từ"})
                  </span>
                </h2>
                {searchTerm && (
                  <span className="text-xs font-medium text-blue-600">
                    · Khớp {item.isVocab ? filteredVocabs.length : filteredMcs.length} kết quả
                  </span>
                )}
              </div>

              {/* TÌM KIẾM & BỘ CHUYỂN ĐỔI CHẾ ĐỘ XEM */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end flex-wrap sm:flex-nowrap">
                {/* VIEW MODE SWITCHER (Chỉ hiển thị trên máy tính/tablet sm:, mobile luôn dùng dạng Thẻ) */}
                {item.isVocab && item.totalItems > 0 && (
                  <div className="hidden sm:inline-flex items-center p-0.5 rounded-xl bg-slate-100/90 border border-slate-200/80 text-xs font-bold text-slate-500 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSetViewMode("cards")}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === "cards"
                          ? "bg-white text-slate-800 shadow-2xs font-extrabold"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      title="Chế độ xem Thẻ (Cards View)"
                    >
                      <LayoutGrid size={13} />
                      <span className="hidden sm:inline">Thẻ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetViewMode("table")}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === "table"
                          ? "bg-white text-slate-800 shadow-2xs font-extrabold"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      title="Chế độ xem Bảng (Table View) - Gọn gàng"
                    >
                      <Table size={13} />
                      <span className="hidden sm:inline">Bảng</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetViewMode("compact")}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === "compact"
                          ? "bg-white text-slate-800 shadow-2xs font-extrabold"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      title="Chế độ xem Tối giản (Compact List View)"
                    >
                      <List size={13} />
                      <span className="hidden sm:inline">Tối giản</span>
                    </button>
                  </div>
                )}

                {/* Ô TÌM KIẾM */}
                {item.totalItems > 3 && (
                  <div className="relative flex-1 sm:w-64">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={item.isRealExam ? "Tìm kiếm câu hỏi..." : "Tìm từ, nghĩa, ví dụ..."}
                      className="w-full pl-8.5 pr-7 py-1.5 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-blue-100 transition shadow-2xs"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* DANH SÁCH TỪ VỰNG HOẶC CÂU HỎI */}
            {item.isVocab ? (
              filteredVocabs.length === 0 ? (
                <div className="p-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-500 text-xs">
                  {searchTerm ? "Không tìm thấy từ vựng khớp với từ khóa." : "Học phần này chưa có từ vựng nào."}
                </div>
              ) : viewMode === "table" ? (
                <>
                  <div className="hidden sm:block">
                    <VocabTableView
                      vocabs={filteredVocabs}
                      canManage={item.canManage}
                      selectedItemIds={detail.selectedItemIds}
                      onToggleSelect={detail.toggleSelectItem}
                      onEdit={detail.setEditingVocab}
                      onDelete={detail.handleDeleteVocab}
                    />
                  </div>
                  <div className="block sm:hidden space-y-2.5">
                    {filteredVocabs.map((vocab, idx) => (
                      <VocabCard
                        key={vocab.id}
                        vocab={vocab}
                        index={idx}
                        canManage={item.canManage}
                        isSelected={detail.selectedItemIds.has(vocab.id)}
                        onToggleSelect={() => detail.toggleSelectItem(vocab.id)}
                        onEdit={() => detail.setEditingVocab(vocab)}
                        onDelete={() => detail.handleDeleteVocab(vocab.id)}
                      />
                    ))}
                  </div>
                </>
              ) : viewMode === "compact" ? (
                <>
                  <div className="hidden sm:block space-y-1.5">
                    {filteredVocabs.map((vocab, idx) => (
                      <VocabCompactRow
                        key={vocab.id}
                        vocab={vocab}
                        index={idx}
                        canManage={item.canManage}
                        isSelected={detail.selectedItemIds.has(vocab.id)}
                        onToggleSelect={() => detail.toggleSelectItem(vocab.id)}
                        onEdit={() => detail.setEditingVocab(vocab)}
                        onDelete={() => detail.handleDeleteVocab(vocab.id)}
                      />
                    ))}
                  </div>
                  <div className="block sm:hidden space-y-2.5">
                    {filteredVocabs.map((vocab, idx) => (
                      <VocabCard
                        key={vocab.id}
                        vocab={vocab}
                        index={idx}
                        canManage={item.canManage}
                        isSelected={detail.selectedItemIds.has(vocab.id)}
                        onToggleSelect={() => detail.toggleSelectItem(vocab.id)}
                        onEdit={() => detail.setEditingVocab(vocab)}
                        onDelete={() => detail.handleDeleteVocab(vocab.id)}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  {filteredVocabs.map((vocab, idx) => (
                    <VocabCard
                      key={vocab.id}
                      vocab={vocab}
                      index={idx}
                      canManage={item.canManage}
                      isSelected={detail.selectedItemIds.has(vocab.id)}
                      onToggleSelect={() => detail.toggleSelectItem(vocab.id)}
                      onEdit={() => detail.setEditingVocab(vocab)}
                      onDelete={() => detail.handleDeleteVocab(vocab.id)}
                    />
                  ))}
                </div>
              )
            ) : (
              filteredMcs.length === 0 ? (
                <div className="p-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-500 text-xs">
                  {searchTerm ? "Không tìm thấy câu hỏi khớp với từ khóa." : "Bộ đề này chưa có câu hỏi nào."}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMcs.map((mc, idx) => (
                    <McQuestionCard
                      key={mc.id}
                      question={mc}
                      index={idx}
                      canManage={item.canManage}
                      isSelected={detail.selectedItemIds.has(mc.id)}
                      onToggleSelect={() => detail.toggleSelectItem(mc.id)}
                      onEdit={() => detail.setEditingMc(mc)}
                      onDelete={() => detail.handleDeleteMc(mc.id)}
                    />
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </main>

      {/* QUESTION COUNT & MODE SELECTION MODAL */}
      <QuestionCountModal
        test={mockTestForModal}
        isOpen={detail.isCountModalOpen}
        onClose={() => detail.setIsCountModalOpen(false)}
        onConfirm={detail.handleConfirmStudy}
      />

      {/* EXAM TEST CONFIG MODAL (QUIZLET TEST MODE) */}
      <ExamTestConfigModal
        test={mockTestForModal}
        isOpen={detail.isTestConfigModalOpen}
        onClose={() => detail.setIsTestConfigModalOpen(false)}
        onStartTest={detail.handleStartTestMode}
      />

      {/* VOCAB MODAL */}
      <VocabModal
        isOpen={detail.isAddWordOpen || Boolean(detail.editingVocab)}
        editingVocab={detail.editingVocab}
        existingWords={item.vocabs.map((v) => v.word)}
        onClose={() => {
          detail.setIsAddWordOpen(false);
          detail.setEditingVocab(null);
        }}
        onSave={detail.handleSaveVocab}
      />

      {/* MC QUESTION MODAL */}
      {(detail.isAddMcOpen || detail.editingMc) && (
        <McQuestionModal
          editingMc={
            detail.editingMc || {
              id: "new",
              question: "",
              options: ["", "", "", ""],
              answer: 0,
              explanation: "",
              createdAt: new Date().toISOString(),
            }
          }
          onClose={() => {
            detail.setIsAddMcOpen(false);
            detail.setEditingMc(null);
          }}
          onSave={async (data) => {
            await detail.handleSaveMc({
              question: data.question,
              options: [
                data.optA,
                data.optB,
                data.optC,
                data.optD,
              ],
              answer: data.answer,
              explanation: data.explanation,
            });
            detail.setIsAddMcOpen(false);
            detail.setEditingMc(null);
          }}
        />
      )}

      {/* SMART PARSER MODAL */}
      <SmartParserModal
        isOpen={detail.isSmartParserOpen || detail.isBatchWordOpen}
        onClose={() => {
          detail.setIsSmartParserOpen(false);
          detail.setIsBatchWordOpen(false);
        }}
        onSubmit={detail.handleSmartParse}
        isVocabTest={item.isVocab}
        isSubmitting={detail.isSmartParsing}
        copiedPrompt={detail.copiedPrompt}
        onCopyPrompt={detail.handleCopyPrompt}
        parserError={detail.parserError}
        rawParserText={detail.rawParserText}
        setRawParserText={detail.setRawParserText}
        clearError={() => detail.setParserError("")}
      />

      {/* AUTH MODAL */}
      <AuthModal
        isOpen={detail.isAuthModalOpen}
        onClose={() => detail.setIsAuthModalOpen(false)}
        initialMode="login"
      />

      {/* MODULE SETTINGS MODAL */}
      <ModuleSettingsModal
        isOpen={detail.isSettingsOpen}
        onClose={() => detail.setIsSettingsOpen(false)}
        data={item}
        onSave={detail.handleSaveSettings}
        categories={detail.categories}
      />

      {/* READING ARTICLE MODAL */}
      <ReadingArticleModal
        isOpen={detail.isReadingModalOpen}
        onClose={() => detail.setIsReadingModalOpen(false)}
        onSave={detail.handleSaveReadingArticle}
        initialArticle={item.readingArticle}
        articlesByLevel={item.readingArticles}
        vocabs={item.vocabs}
        topicTitle={item.title}
      />

      {/* CONFIRM MODAL */}
      {detail.confirmModalConfig && (
        <ConfirmModal {...detail.confirmModalConfig} />
      )}

      <Footer />
    </>
  );
}

export default function UnifiedTestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-24 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 size={36} className="animate-spin text-[var(--color-primary)]" />
          <h3 className="text-base font-bold text-[var(--color-primary)]">
            Đang tải dữ liệu học phần...
          </h3>
        </div>
      }
    >
      <UnifiedTestDetailContent params={params} />
    </Suspense>
  );
}
