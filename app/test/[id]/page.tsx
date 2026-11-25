"use client";

import React, { use, Suspense, useState, useMemo } from "react";
import Link from "next/link";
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
  GitFork,
  Plus,
  Trash2,
  User,
  Search,
  X,
  Settings,
  LayoutGrid,
  Table,
  List,
  Play,
  Clock,
  HelpCircle,
  Layers,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  Headphones,
  AlertCircle,
  CheckCircle2,
  Award,
  Share2,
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
  PartStructureMatrix,
  TestDetailQuestionList,
  SaveModuleModal,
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
  const [activePart, setActivePart] = useState<number | null>(1);
  const [isAccordionOpen, setIsAccordionOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"structure" | "simulation" | "guide">("structure");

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

  const item = detail.data;
  const displayTitle = item ? cleanExamTitle(item.title) : "";

  // Check if current item represents a vocabulary study module
  const isVocab = useMemo(() => {
    if (!item) return false;
    const moduleType =
      item.rawModuleData?.moduleType ||
      item.rawTestData?.moduleType ||
      (item as { moduleType?: string }).moduleType;
    return Boolean(item.isVocab || moduleType === "vocabulary");
  }, [item]);

  // Check if current item represents a multi-part TOEIC test
  const isToeicExam = useMemo(() => {
    if (!item) return false;
    const hasRawToeicQs =
      item.rawTestData &&
      Array.isArray(item.rawTestData.questions) &&
      item.rawTestData.questions.length > 0 &&
      item.rawTestData.questions.some((q) => (q.part || 0) > 0);
    return Boolean(item.source === "test" && (hasRawToeicQs || item.isRealExam));
  }, [item]);

  // Layout discriminator: Real Exam (TOEIC standard) vs Study Module (Vocabulary)
  const isExamLayout = useMemo(() => {
    if (!item) return false;
    if (isVocab) return false;
    return Boolean(isToeicExam || item.isRealExam);
  }, [item, isVocab, isToeicExam]);

  const [isCopiedShare, setIsCopiedShare] = useState(false);

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareData = {
      title: item?.title || "ScoreUp Học phần Từ vựng",
      text: item?.description || "Học từ vựng tiếng Anh trên ScoreUp",
      url: window.location.href,
    };
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setIsCopiedShare(true);
        setTimeout(() => setIsCopiedShare(false), 2500);
      } catch {}
    }
  };

  const toeicQuestions = useMemo(() => {
    if (!item?.rawTestData?.questions) return [];
    return item.rawTestData.questions;
  }, [item]);

  const partQuestions = useMemo(() => {
    if (!activePart) return [];
    return toeicQuestions.filter((q) => q.part === activePart);
  }, [toeicQuestions, activePart]);

  const handleSelectPart = (partNum: number) => {
    if (activePart === partNum && isAccordionOpen) {
      setIsAccordionOpen(false);
    } else {
      setActivePart(partNum);
      setIsAccordionOpen(true);
    }
  };

  // Search filter
  const filteredVocabs = useMemo(() => {
    if (!item?.vocabs) return [];
    if (!searchTerm.trim()) return item.vocabs;
    const term = searchTerm.toLowerCase().trim();
    return item.vocabs.filter(
      (v) =>
        v.word.toLowerCase().includes(term) ||
        v.meaning.toLowerCase().includes(term) ||
        (v.example && v.example.toLowerCase().includes(term))
    );
  }, [item, searchTerm]);

  const filteredMcs = useMemo(() => {
    if (!item?.mcQuestions) return [];
    if (!searchTerm.trim()) return item.mcQuestions;
    const term = searchTerm.toLowerCase().trim();
    return item.mcQuestions.filter(
      (q) =>
        q.question.toLowerCase().includes(term) ||
        q.options.some((opt) => opt.toLowerCase().includes(term)) ||
        (q.explanation && q.explanation.toLowerCase().includes(term))
    );
  }, [item, searchTerm]);

  // Modal Mock Test for QuestionCountModal / ExamTestConfigModal / SaveModuleModal
  const mockTestForModal: ToeicTest = useMemo(() => {
    if (!item) {
      return {
        id: detailId,
        title: "",
        categoryType: "vocabulary",
        questions: [],
      };
    }
    if (item.rawTestData) {
      return item.rawTestData;
    }
    return {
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
  }, [item, detailId]);

  if (detail.loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 py-24 text-center min-h-[75vh] flex flex-col items-center justify-center gap-3">
          <Loader2 size={36} className="animate-spin text-[var(--color-primary)]" />
          <h3 className="text-base font-bold text-[var(--color-primary)]">
            Đang tải dữ liệu bài thi / học phần...
          </h3>
          <p className="text-xs text-slate-500">
            Hệ thống đang chuẩn bị cấu trúc câu hỏi và thông tin chi tiết.
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="max-w-md mx-auto w-full px-4 py-24 text-center min-h-[75vh] flex flex-col items-center justify-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
            <AlertCircle size={28} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Không tìm thấy nội dung bài thi hoặc học phần này
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Mã đề thi hoặc học phần không tồn tại, đã bị xóa hoặc bạn không có quyền truy cập. Vui lòng quay lại thư viện.
            </p>
          </div>
          <Link
            href="/community-tests"
            className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
          >
            <ArrowLeft size={14} />
            <span>Quay lại thư viện đề thi</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8]">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* TOP BREADCRUMB / BACK LINK */}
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
            {isVocab ? (
              <>
                <Sparkles size={13} className="text-amber-500" />
                <span>Học phần Từ vựng</span>
              </>
            ) : isExamLayout ? (
              <>
                <BookOpen size={13} className="text-[var(--color-primary)]" />
                <span>Đề thi TOEIC Chuẩn</span>
              </>
            ) : (
              <>
                <BookOpen size={13} className="text-slate-400" />
                <span>Bộ đề trắc nghiệm</span>
              </>
            )}
          </span>
        </div>

        {/* HERO BANNER SECTION */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 rounded-full blur-3xl -z-10 pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                {isExamLayout ? (
                  <>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-[var(--color-primary)]">
                      {item.rawTestData?.category || "TOEIC Full Test"}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      {item.rawTestData?.difficulty || "Tiêu chuẩn"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200/60">
                      <Sparkles size={12} className="text-amber-500" />
                      Chuẩn TOEIC format
                    </span>
                  </>
                ) : (
                  <>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                      {isVocab ? "Học phần Từ vựng" : "Bộ đề trắc nghiệm"}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      {item.isPublic ? "Cộng đồng" : "Cá nhân"}
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight m-0 tracking-tight">
                {displayTitle}
              </h1>

              {item.description && (
                <p className="text-xs sm:text-sm text-slate-600 m-0 leading-relaxed">
                  {item.description}
                </p>
              )}

              <div className="flex items-center gap-4 sm:gap-6 flex-wrap text-xs sm:text-sm text-slate-600 font-medium pt-1">
                {item.authorName && (
                  <span className="inline-flex items-center gap-1.5">
                    <User size={14} className="text-slate-400" />
                    <span>
                      Tác giả: <strong className="text-slate-900 font-bold">{item.authorName}</strong>
                    </span>
                  </span>
                )}
                {isExamLayout ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={14} className="text-slate-400" />
                      <span>
                        Thời lượng: <strong className="text-slate-900 font-bold">{item.rawTestData?.timeLimit || 120}</strong> phút
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <HelpCircle size={14} className="text-slate-400" />
                      <span>
                        Tổng số: <strong className="text-[var(--color-primary)] font-bold">{toeicQuestions.length || item.totalItems}</strong> câu
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <HelpCircle size={14} className="text-slate-400" />
                    <span>
                      Số lượng mục: <strong className="text-[var(--color-primary)] font-bold">{item.totalItems}</strong> {isVocab ? "thuật ngữ" : "câu hỏi"}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="shrink-0 flex flex-wrap sm:flex-nowrap lg:flex-col gap-2.5 items-stretch">
              {isExamLayout ? (
                <>
                  <Link
                    href={`/exam/${encodeURIComponent(item.id)}`}
                    className="px-6 py-3 rounded-xl bg-[var(--color-primary)] hover:opacity-95 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
                  >
                    <Play size={16} className="fill-white" />
                    <span>Luyện tập ngay</span>
                  </Link>

                  <Link
                    href={`/exam/${encodeURIComponent(item.id)}?mode=simulation`}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all shadow-xs active:scale-98"
                  >
                    <Rocket size={15} />
                    <span>Làm bài thi thử</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => detail.setIsSaveModalOpen(true)}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all border border-slate-200/90 shadow-2xs active:scale-98 cursor-pointer"
                  >
                    <FolderPlus size={16} className="text-amber-500" />
                    <span>Lưu thành học phần</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {/* Công khai / Riêng tư (Owner) */}
                    {item.isOwner && item.source === "module" && (
                      <button
                        type="button"
                        onClick={detail.handleTogglePublicStatus}
                        disabled={detail.isUpdatingPublic}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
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

                    {/* Sao chép về học phần của tôi (FE-60 Fork/Clone - Non-owner) */}
                    {!item.isOwner && (
                      <button
                        type="button"
                        onClick={() => detail.handleCloneModule()}
                        disabled={detail.isCloning}
                        className="flex-1 py-2 px-3.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        title="Sao chép học phần này về không gian cá nhân của bạn để chỉnh sửa và học riêng"
                      >
                        {detail.isCloning ? (
                          <Loader2 size={14} className="animate-spin text-blue-600" />
                        ) : (
                          <GitFork size={14} className="text-blue-600" />
                        )}
                        <span>{detail.isCloning ? "Đang sao chép..." : "Sao chép về của tôi"}</span>
                      </button>
                    )}

                    {/* Bookmark Button */}
                    <button
                      type="button"
                      onClick={detail.handleToggleBookmark}
                      className={`flex-1 py-2 px-3.5 rounded-xl border text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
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

                    {/* Settings Button */}
                    {item.canManage && (
                      <button
                        type="button"
                        onClick={() => detail.setIsSettingsOpen(true)}
                        className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[var(--color-primary)] text-xs font-semibold transition-all shadow-xs cursor-pointer"
                        title="Thiết lập học phần"
                      >
                        <Settings size={15} className="text-slate-500" />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                /* VOCABULARY STUDY MODULE ACTION BUTTONS */
                <>
                  <button
                    type="button"
                    onClick={() => detail.handleOpenStudyModal()}
                    className="px-6 py-3 rounded-xl bg-[var(--color-primary)] hover:opacity-95 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer"
                  >
                    <Rocket size={16} />
                    <span>Bắt đầu làm bài</span>
                  </button>

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Lưu học phần */}
                    <button
                      type="button"
                      onClick={detail.handleToggleBookmark}
                      className={`flex-1 min-w-[120px] py-2 px-3.5 rounded-xl border text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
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

                    {/* Chia sẻ */}
                    <button
                      type="button"
                      onClick={handleShare}
                      className="flex-1 min-w-[100px] py-2 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[var(--color-primary)] text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                      title="Chia sẻ học phần"
                    >
                      {isCopiedShare ? (
                        <>
                          <CheckCircle2 size={14} className="text-emerald-600" />
                          <span className="text-emerald-700">Đã chép link</span>
                        </>
                      ) : (
                        <>
                          <Share2 size={14} className="text-slate-400" />
                          <span>Chia sẻ</span>
                        </>
                      )}
                    </button>

                    {/* Sao chép học phần */}
                    <button
                      type="button"
                      onClick={() => detail.handleCloneModule()}
                      disabled={detail.isCloning}
                      className="flex-1 min-w-[130px] py-2 px-3.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      title="Sao chép học phần này về không gian cá nhân của bạn"
                    >
                      {detail.isCloning ? (
                        <Loader2 size={14} className="animate-spin text-blue-600" />
                      ) : (
                        <GitFork size={14} className="text-blue-600" />
                      )}
                      <span>{detail.isCloning ? "Đang sao chép..." : "Sao chép học phần"}</span>
                    </button>

                    {/* Công khai / Riêng tư (Owner) */}
                    {item.isOwner && item.source === "module" && (
                      <button
                        type="button"
                        onClick={detail.handleTogglePublicStatus}
                        disabled={detail.isUpdatingPublic}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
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

                    {/* Settings Button (if canManage) */}
                    {item.canManage && (
                      <button
                        type="button"
                        onClick={() => detail.setIsSettingsOpen(true)}
                        className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-[var(--color-primary)] text-xs font-semibold transition-all shadow-xs cursor-pointer"
                        title="Thiết lập học phần"
                      >
                        <Settings size={15} className="text-slate-500" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* CONDITIONAL LAYOUT: TOEIC REAL EXAM vs STUDY MODULE */}
        {isExamLayout ? (
          /* =======================================================
             TOEIC EXAM SPECIFIC VIEW: TABS, MATRIX & SIMULATION
             ======================================================= */
          <div className="space-y-6">
            {/* TABS HEADER */}
            <div className="flex items-center gap-2 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("structure")}
                className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === "structure"
                    ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Layers size={16} />
                <span>Cấu trúc đề & Part 1–7</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("simulation")}
                className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === "simulation"
                    ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Clock size={16} />
                <span>Thi thử mô phỏng</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("guide")}
                className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === "guide"
                    ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Award size={16} />
                <span>Thông tin & Hướng dẫn</span>
              </button>
            </div>

            {/* TAB 1: CẤU TRÚC ĐỀ & PART 1–7 */}
            {activeTab === "structure" && (
              <div className="space-y-6">
                {/* 7-Part Structure Matrix */}
                <section>
                  <PartStructureMatrix
                    questions={toeicQuestions}
                    activePart={activePart}
                    onSelectPart={handleSelectPart}
                  />
                </section>

                {/* Collapsible Question Preview by Part */}
                <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setIsAccordionOpen((prev) => !prev)}
                      className="flex items-center gap-2.5 text-left cursor-pointer flex-1"
                    >
                      <div className="w-8 h-8 rounded-lg bg-red-50 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                        <BookOpen size={17} />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 m-0">
                          Khảo sát câu hỏi Part {activePart ?? 1}
                        </h3>
                        <p className="text-xs text-slate-500 m-0 mt-0.5">
                          {partQuestions.length > 0
                            ? `Hiển thị ${partQuestions.length} câu hỏi thuộc Part ${activePart}`
                            : "Chọn một Part ở bảng trên để khảo sát câu hỏi"}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/exam/${encodeURIComponent(item.id)}?part=${activePart || 1}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-[var(--color-primary)] text-xs font-bold transition"
                      >
                        <Play size={13} className="fill-[var(--color-primary)]" />
                        <span>Luyện riêng Part {activePart || 1}</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setIsAccordionOpen((prev) => !prev)}
                        className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                        title={isAccordionOpen ? "Thu gọn" : "Mở rộng"}
                      >
                        {isAccordionOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {isAccordionOpen && (
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                      {partQuestions.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs sm:text-sm">
                          Chưa có câu hỏi nào được gán cho Part {activePart}.
                        </div>
                      ) : (
                        <TestDetailQuestionList
                          questions={partQuestions}
                          testData={item.rawTestData || mockTestForModal}
                          canManage={false}
                          selectedQIds={new Set()}
                          toggleSelectQ={() => {}}
                          openEditQ={() => {}}
                          handleDeleteQuestion={() => {}}
                        />
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 2: THI THỬ MÔ PHỎNG */}
            {activeTab === "simulation" && (
              <section className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
                <div className="max-w-xl space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-bold">
                    <Clock size={13} className="text-amber-600" />
                    <span>Mô phỏng 100% thời gian thực</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                    Thi thử TOEIC Full Test (120 Phút)
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Trải nghiệm điều kiện thi thực tế với 200 câu hỏi (Listening 45 phút, Reading 75 phút). Đồng hồ bấm giờ tự động thu bài khi hết giờ và hệ thống sẽ xuất thang điểm TOEIC quy đổi kèm phân tích chi tiết từng Part.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <Headphones size={15} className="text-blue-600" />
                      <span>Listening Section (Part 1–4)</span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      100 câu hỏi nghe phát qua audio tự động, không tua ngược, mô phỏng đúng áp lực phòng thi.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <BookOpen size={15} className="text-emerald-600" />
                      <span>Reading Section (Part 5–7)</span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      100 câu hỏi đọc hiểu văn bản, chủ động phân bổ 75 phút cho từng Part 5, 6 và 7.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <Link
                    href={`/exam/${encodeURIComponent(item.id)}?mode=simulation`}
                    className="px-6 py-3 rounded-xl bg-[var(--color-primary)] hover:opacity-95 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition shadow-md active:scale-98"
                  >
                    <Rocket size={16} />
                    <span>Bắt đầu thi thử ngay</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => detail.setIsTestConfigModalOpen(true)}
                    className="px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer"
                  >
                    <Settings size={15} />
                    <span>Tùy chỉnh thời gian & số câu</span>
                  </button>
                </div>
              </section>
            )}

            {/* TAB 3: THÔNG TIN & HƯỚNG DẪN */}
            {activeTab === "guide" && (
              <section className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
                <div className="space-y-2">
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">
                    Cấu trúc Bài thi TOEIC Chuẩn Format ETS
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bài thi TOEIC (Test of English for International Communication) gồm 2 phần thi bắt buộc:
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <h4 className="font-bold text-slate-800 text-sm">Phần 1: Nghe hiểu (Listening Comprehension)</h4>
                    <ul className="list-disc list-inside space-y-1 text-slate-600">
                      <li><strong>Part 1:</strong> Mô tả tranh (Photographs) - 6 câu</li>
                      <li><strong>Part 2:</strong> Hỏi & Đáp (Question-Response) - 25 câu</li>
                      <li><strong>Part 3:</strong> Đoạn hội thoại (Conversations) - 39 câu</li>
                      <li><strong>Part 4:</strong> Bài nói ngắn (Short Talks) - 30 câu</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <h4 className="font-bold text-slate-800 text-sm">Phần 2: Đọc hiểu (Reading Comprehension)</h4>
                    <ul className="list-disc list-inside space-y-1 text-slate-600">
                      <li><strong>Part 5:</strong> Điền vào câu (Incomplete Sentences) - 30 câu</li>
                      <li><strong>Part 6:</strong> Điền đoạn văn (Text Completion) - 16 câu</li>
                      <li><strong>Part 7:</strong> Đọc hiểu đơn & kép (Reading Comprehension) - 54 câu</li>
                    </ul>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/60 text-xs text-blue-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-blue-800">
                    <CheckCircle2 size={14} className="text-blue-600" />
                    <span>Lưu ý khi làm bài trên ScoreUp:</span>
                  </div>
                  <p className="leading-relaxed">
                    Bạn có thể gắn cờ các câu hỏi khó để xem lại, chọn kích thước chữ hiển thị phù hợp với thiết bị và xem giải thích chi tiết cho từng đáp án sau khi nộp bài.
                  </p>
                </div>
              </section>
            )}
          </div>
        ) : (
          /* =======================================================
             STUDY MODULE / VOCABULARY VIEW
             ======================================================= */
          <div className="space-y-6">
            {/* 1. STUDY MODES SECTION */}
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
                          "Học phần này chưa có bài đọc hiểu ngữ cảnh. Bạn có muốn biên soạn bài đọc tự động bằng AI ngay bây giờ không?",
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

            {/* 2. FLASHCARD PREVIEW 3D */}
            {item.isVocab && item.vocabs.length > 0 && (
              <FlashcardPreview
                cards={item.vocabs}
                onOpenFullFlashcard={() => detail.handleStartStudyMode("flashcard")}
              />
            )}

            {/* ADMIN & OWNER TOOLBAR */}
            {item.canManage && (
              <div className="flex items-center justify-between gap-3 p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs flex-wrap">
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:opacity-95 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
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

                {/* SEARCH & VIEW MODE SWITCHER */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end flex-wrap sm:flex-nowrap">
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
                        title="Chế độ xem Bảng (Table View)"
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

                  {/* SEARCH INPUT */}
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
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* LIST OF VOCABULARIES OR QUESTIONS */}
              {item.isVocab ? (
                filteredVocabs.length === 0 ? (
                  <div className="p-12 text-center bg-white border border-dashed border-slate-200 rounded-2xl text-slate-500 text-xs">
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
              ) : filteredMcs.length === 0 ? (
                <div className="p-12 text-center bg-white border border-dashed border-slate-200 rounded-2xl text-slate-500 text-xs">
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
              )}
            </div>
          </div>
        )}
      </main>

      {/* ALL INTERACTION MODALS */}
      <QuestionCountModal
        test={mockTestForModal}
        isOpen={detail.isCountModalOpen}
        onClose={() => detail.setIsCountModalOpen(false)}
        onConfirm={detail.handleConfirmStudy}
      />

      <ExamTestConfigModal
        test={mockTestForModal}
        isOpen={detail.isTestConfigModalOpen}
        onClose={() => detail.setIsTestConfigModalOpen(false)}
        onStartTest={detail.handleStartTestMode}
      />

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
              options: [data.optA, data.optB, data.optC, data.optD],
              answer: data.answer,
              explanation: data.explanation,
            });
            detail.setIsAddMcOpen(false);
            detail.setEditingMc(null);
          }}
        />
      )}

      <SmartParserModal
        isOpen={detail.isSmartParserOpen || detail.isBatchWordOpen}
        onClose={() => {
          detail.setIsSmartParserOpen(false);
          detail.setIsBatchWordOpen(false);
        }}
        onSubmit={detail.handleSmartParse}
        isVocabTest={item.isVocab}
        copiedPrompt={detail.copiedPrompt}
        onCopyPrompt={detail.handleCopyPrompt}
        parserError={detail.parserError}
        rawParserText={detail.rawParserText}
        setRawParserText={detail.setRawParserText}
        clearError={() => detail.setParserError("")}
      />

      <AuthModal
        isOpen={detail.isAuthModalOpen}
        onClose={() => detail.setIsAuthModalOpen(false)}
        initialMode="login"
      />

      <ModuleSettingsModal
        isOpen={detail.isSettingsOpen}
        onClose={() => detail.setIsSettingsOpen(false)}
        data={item}
        onSave={detail.handleSaveSettings}
        categories={detail.categories}
      />

      <ReadingArticleModal
        isOpen={detail.isReadingModalOpen}
        onClose={() => detail.setIsReadingModalOpen(false)}
        onSave={detail.handleSaveReadingArticle}
        initialArticle={item.readingArticle}
        articlesByLevel={item.readingArticles}
        vocabs={item.vocabs}
        topicTitle={item.title}
      />

      <SaveModuleModal
        isOpen={detail.isSaveModalOpen}
        onClose={() => detail.setIsSaveModalOpen(false)}
        test={mockTestForModal}
        onSuccess={() => detail.setIsSaveModalOpen(false)}
      />

      {detail.confirmModalConfig && <ConfirmModal {...detail.confirmModalConfig} />}

      <Footer />
    </div>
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
        <div className="min-h-screen flex flex-col bg-slate-50 items-center justify-center p-6 text-center">
          <Loader2 size={36} className="animate-spin text-[var(--color-primary)]" />
          <h3 className="text-base font-bold text-slate-800 mt-3">
            Đang tải dữ liệu học phần / đề thi...
          </h3>
        </div>
      }
    >
      <UnifiedTestDetailContent params={params} />
    </Suspense>
  );
}
