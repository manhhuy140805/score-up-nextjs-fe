import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  RotateCcw,
  Layers,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Headphones,
  Pencil,
  BookOpen,
  FileText,
  ArrowRight,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { ToeicTest, FilterType, UserAnswers, StudyMode, ExamResultResponse } from "@/types";
import { TransformedQuestion } from "../types";
import { ResultSummaryCard } from "./ResultSummaryCard";
import { ResultQuestionItem } from "./ResultQuestionItem";
import { cleanExamTitle, isVocabularyTest } from "@/features/test-library";
import { ScoryAvatar } from "@/features/mascot";
import { computeToeicPartResultBreakdown } from "../utils/toeicExamSessionHelpers";

interface ExamResultViewProps {
  testData: ToeicTest;
  originalQuestionsList: TransformedQuestion[];
  originalTotalQuestions: number;
  solvedQuestionIds: Set<number>;
  wrongQuestionIds: Set<number>;
  firstAttemptAnswers: UserAnswers;
  userAnswers: UserAnswers;
  attemptCountByQuestion: Record<number, number>;
  filterType: FilterType;
  activeMode: StudyMode;
  timeSpentSeconds?: number;
  submittedResult?: ExamResultResponse | null;
  isRetakeSession?: boolean;
  onFilterChange: (type: FilterType) => void;
  onRetake: () => void;
  onRetakeWrongOnly: () => void;
}

export function ExamResultView({
  testData,
  originalQuestionsList,
  originalTotalQuestions,
  solvedQuestionIds,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  wrongQuestionIds,
  firstAttemptAnswers,
  userAnswers,
  attemptCountByQuestion,
  filterType,
  activeMode,
  timeSpentSeconds = 0,
  submittedResult,
  isRetakeSession = false,
  onFilterChange,
  onRetake,
  onRetakeWrongOnly,
}: ExamResultViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const modeMenuRef = useRef<HTMLDivElement>(null);

  // Close mode menu on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(event.target as Node)) {
        setIsModeMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const total = originalTotalQuestions;
  const solvedCount = solvedQuestionIds.size;
  const uncorrectedWrongCount = originalQuestionsList.filter(
    (q) =>
      firstAttemptAnswers[q.id] !== undefined &&
      !solvedQuestionIds.has(q.id)
  ).length;
  const unlearnedCount = originalQuestionsList.filter(
    (q) => firstAttemptAnswers[q.id] === undefined
  ).length;

  const accuracyPct = total > 0 ? Math.round((solvedCount / total) * 100) : 0;
  const totalNeedingPractice = Math.max(0, total - solvedCount);

  const getGradeInfo = () => {
    if (accuracyPct >= 90) {
      return {
        badge: "Xuất sắc",
        color: "#059669",
        bg: "#ECFDF5",
        ringColor: "#10B981",
      };
    }
    if (accuracyPct >= 75) {
      return {
        badge: "Rất tốt",
        color: "#2563EB",
        bg: "#EFF6FF",
        ringColor: "#3B82F6",
      };
    }
    if (accuracyPct >= 50) {
      return {
        badge: "Khá",
        color: "#D97706",
        bg: "#FFFBEB",
        ringColor: "#F59E0B",
      };
    }
    return {
      badge: "Cần cố gắng",
      color: "#DC2626",
      bg: "#FEF2F2",
      ringColor: "#EF4444",
    };
  };

  const grade = getGradeInfo();

  // Target detail ID for the module / test detail page
  const targetDetailId =
    testData?.moduleSetId ||
    testData?.id?.replace(/^custom_module_test_/, "") ||
    testData?.id;

  // Navigate directly back to the module/test detail page
  const handleBackToDetail = () => {
    const folderId = searchParams.get("folderId") || testData?.folderId;
    const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : "";
    router.push(`/test/${encodeURIComponent(targetDetailId)}${query}`);
  };

  // Switch to another study mode directly
  const handleSwitchMode = (targetMode: StudyMode | "reading") => {
    if (targetMode === "reading") {
      router.push(`/test/${encodeURIComponent(targetDetailId)}/reading`);
      return;
    }

    const queryParts: string[] = [`mode=${targetMode}`];
    const folderId = searchParams.get("folderId") || testData?.folderId;
    const moduleId = searchParams.get("moduleId") || testData?.moduleSetId;
    if (folderId) queryParts.push(`folderId=${encodeURIComponent(folderId)}`);
    if (moduleId) queryParts.push(`moduleId=${encodeURIComponent(moduleId)}`);

    router.push(`/exam/${encodeURIComponent(testData.id)}?${queryParts.join("&")}`);
  };

  const handleScrollToQuestions = () => {
    const el = document.getElementById("questions-detail-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const filteredQuestions = originalQuestionsList.filter((q) => {
    const isAnswered = firstAttemptAnswers[q.id] !== undefined;
    const isSolved = solvedQuestionIds.has(q.id);
    if (filterType === "correct") return isSolved;
    if (filterType === "wrong") return isAnswered && !isSolved;
    if (filterType === "unlearned") return !isAnswered;
    return true;
  });

  const displayTitle = cleanExamTitle(testData.title);
  const isFlashcardMode = activeMode === "flashcard";

  // Check if this is a vocabulary module or exam test
  const isVocab = isVocabularyTest(testData) && activeMode !== "simulation" && activeMode !== "standard_mc" && activeMode !== "standard_mc_practice";

  const partBreakdown = React.useMemo(
    () =>
      !isVocab && !isFlashcardMode
        ? computeToeicPartResultBreakdown(
            originalQuestionsList,
            solvedQuestionIds,
            firstAttemptAnswers
          )
        : [],
    [isVocab, isFlashcardMode, originalQuestionsList, solvedQuestionIds, firstAttemptAnswers]
  );

  interface OtherModeItem {
    mode: StudyMode | "reading";
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    bgClass: string;
  }

  const vocabModes: OtherModeItem[] = [
    {
      mode: "flashcard",
      title: "Thẻ ghi nhớ",
      subtitle: "Lật thẻ phản xạ",
      icon: <Layers size={17} className="text-indigo-600" />,
      bgClass: "bg-indigo-50",
    },
    {
      mode: "meaning_mc_bilingual",
      title: "Trắc nghiệm",
      subtitle: "Luyện phản xạ 2 chiều",
      icon: <Sparkles size={17} className="text-emerald-600" />,
      bgClass: "bg-emerald-50",
    },
    {
      mode: "dictation",
      title: "Chính tả",
      subtitle: "Nghe phát âm & gõ từ",
      icon: <Headphones size={17} className="text-amber-600" />,
      bgClass: "bg-amber-50",
    },
    {
      mode: "meaning_essay_bilingual",
      title: "Tự luận",
      subtitle: "Tự gõ từ nhớ sâu",
      icon: <Pencil size={17} className="text-sky-600" />,
      bgClass: "bg-sky-50",
    },
    {
      mode: "reading",
      title: "Đọc hiểu",
      subtitle: "Luyện đọc theo ngữ cảnh",
      icon: <BookOpen size={17} className="text-blue-600" />,
      bgClass: "bg-blue-50",
    },
  ];

  const testModes: OtherModeItem[] = [
    {
      mode: "simulation",
      title: "Thi thử TOEIC chuẩn",
      subtitle: "Tính giờ toàn bài theo Part 1–7",
      icon: <Clock size={17} className="text-blue-600" />,
      bgClass: "bg-blue-50",
    },
    {
      mode: "standard_mc_practice",
      title: "Luyện tập từng câu",
      subtitle: "Giải thích chi tiết từng câu",
      icon: <FileText size={17} className="text-emerald-600" />,
      bgClass: "bg-emerald-50",
    },
  ];

  const availableModes = isVocab ? vocabModes : testModes;
  const otherModes = availableModes.filter(
    (m) =>
      m.mode !== activeMode &&
      !(activeMode === "standard_mc" && m.mode === "simulation")
  );

  const getModeShortLabel = () => {
    if (activeMode === "flashcard") return "Thẻ ghi nhớ";
    if (activeMode === "simulation" || activeMode === "standard_mc") return "Thi thử TOEIC";
    if (activeMode === "standard_mc_practice") return "Luyện tập";
    if (activeMode === "meaning_essay" || activeMode === "meaning_essay_bilingual") return "Tự luận";
    if (activeMode === "meaning_mc" || activeMode === "meaning_mc_bilingual") return "Trắc nghiệm";
    if (activeMode === "dictation") return "Chính tả";
    if ((activeMode as string) === "reading") return "Đọc hiểu";
    return "Học tập";
  };

  const getModeIcon = () => {
    if (activeMode === "flashcard") {
      return <Layers size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "meaning_essay" || activeMode === "meaning_essay_bilingual") {
      return <Pencil size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "dictation") {
      return <Headphones size={13} strokeWidth={2.5} />;
    }
    if ((activeMode as string) === "reading") {
      return <BookOpen size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "meaning_mc" || activeMode === "meaning_mc_bilingual") {
      return <Sparkles size={13} strokeWidth={2.5} />;
    }
    if (activeMode === "standard_mc" || activeMode === "simulation") {
      return <Clock size={13} strokeWidth={2.5} />;
    }
    return <FileText size={13} strokeWidth={2.5} />;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* STICKY TOP RESULT HEADER (ĐỒNG BỘ 100% VỚI HEADER TRANG HỌC) */}
      <header
        translate="no"
        className="notranslate select-none sticky top-0 z-30 bg-[#0B2F64]/98 backdrop-blur-md border-b border-white/10 shadow-sm transition-colors text-white"
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2">
          {/* LEFT CLUSTER: QUIZLET-STYLE MODE DROPDOWN */}
          <div className="flex items-center gap-2 shrink-0" ref={modeMenuRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsModeMenuOpen((v) => !v)}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white border border-white/10 flex items-center gap-2 cursor-pointer shadow-xs transition-all"
                title="Chuyển chế độ học tập"
                aria-label="Chuyển chế độ học tập"
              >
                <div className="w-6 h-6 rounded-md bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  {getModeIcon()}
                </div>
                <span className="text-xs sm:text-sm font-bold text-white tracking-tight">
                  {getModeShortLabel()}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-slate-300 transition-transform duration-200 ${
                    isModeMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Mode Switcher Popover */}
              {isModeMenuOpen && (
                <div className="absolute left-0 top-11 z-50 w-64 rounded-2xl bg-white border border-slate-200/90 shadow-2xl p-2 text-slate-800 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Chế độ học tập
                  </div>

                  {availableModes.map((item) => {
                    const isCurrent = item.mode === activeMode;
                    return (
                      <button
                        key={item.mode}
                        type="button"
                        onClick={() => {
                          setIsModeMenuOpen(false);
                          handleSwitchMode(item.mode);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          isCurrent
                            ? "bg-blue-50 text-[var(--color-primary)] font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="shrink-0">{item.icon}</span>
                          <span className="truncate">{item.title}</span>
                        </div>
                        {isCurrent && <Check size={14} className="text-blue-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* CENTER CLUSTER: VERTICALLY STACKED COUNTER & TITLE (QUIZLET STYLE) */}
          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0 px-1 sm:px-2 overflow-hidden">
            <span className="text-xs sm:text-base font-extrabold text-white font-numeric tracking-wide leading-tight whitespace-nowrap">
              {solvedCount} / {total}
            </span>
            <span
              className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate max-w-full mt-0.5 leading-tight whitespace-nowrap"
              title={displayTitle}
            >
              {displayTitle}
            </span>
          </div>

          {/* RIGHT CLUSTER: RETAKE ACTION & EXIT CLOSE BUTTON */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onRetake}
              className="h-9 px-3 sm:px-4 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white border border-white/10 text-xs sm:text-sm font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              title={isFlashcardMode ? "Học lại toàn bộ thẻ" : "Luyện lại bài này"}
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">
                {isFlashcardMode ? "Học lại toàn bộ" : "Luyện lại"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBackToDetail}
              className="h-9 w-9 rounded-xl bg-white/10 hover:bg-rose-500/25 hover:border-rose-400/40 text-white/80 hover:text-rose-200 border border-white/10 flex items-center justify-center transition-all shadow-xs cursor-pointer shrink-0"
              title="Đóng / Trở về chi tiết học phần"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* SLEEK RESULT PROGRESS BAR */}
        <div className="w-full h-1 bg-[#071F43] overflow-hidden">
          <div
            className="h-full bg-emerald-400 transition-all duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, accuracyPct))}%` }}
          />
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 lg:pt-10 pb-16 space-y-8 sm:space-y-10 lg:space-y-12">
        {/* SCORY ENCOURAGING MESSAGE (Khi hoàn thành phiên Ôn luyện câu sai - FE-54) */}
        {isRetakeSession && (
          <div
            data-testid="scory-retake-encouragement"
            className="bg-gradient-to-r from-blue-50/90 via-indigo-50/80 to-amber-50/80 border border-blue-200/90 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-center gap-4 sm:gap-6 animate-in fade-in duration-500"
          >
            <div className="shrink-0 flex items-center justify-center">
              <ScoryAvatar
                emotion={accuracyPct === 100 ? "excited" : accuracyPct >= 70 ? "happy" : "encouraging"}
                size="lg"
                isFloating
              />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#0B2F64] text-white tracking-wide uppercase mb-2 shadow-2xs">
                <span>✨ Hoàn thành ôn luyện câu sai</span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#0B2F64] tracking-tight">
                {accuracyPct === 100
                  ? "Xuất sắc! Bạn đã khắc phục trọn vẹn 100% các câu sai!"
                  : "Scory rất tự hào về tinh thần học hỏi và kiên trì của bạn!"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {accuracyPct === 100
                  ? "Tất cả các câu hỏi làm sai trước đó đã được bạn chinh phục thành công. Lỗ hổng kiến thức đã được lấp đầy hoàn hảo!"
                  : `Bạn vừa hoàn thành lượt ôn tập và đúng được ${solvedCount}/${total} câu. Mỗi lần ôn lại là một bước tiến gần hơn tới mục tiêu điểm số!`}
              </p>
            </div>
          </div>
        )}

        {/* TOP: SUMMARY CARD */}
        <section>
          <ResultSummaryCard
            accuracyPct={accuracyPct}
            grade={grade}
            solvedCount={solvedCount}
            total={total}
            timeSpentSeconds={timeSpentSeconds}
            totalNeedingPractice={totalNeedingPractice}
            activeMode={activeMode}
            submittedResult={submittedResult}
            questions={originalQuestionsList}
            solvedQuestionIds={solvedQuestionIds}
            onRetakeWrongOnly={onRetakeWrongOnly}
            onRetake={onRetake}
            onBackToDetail={handleBackToDetail}
            onViewQuestionsTab={!isFlashcardMode ? handleScrollToQuestions : undefined}
          />
        </section>

        {/* PART 1-7 BREAKDOWN TABLE FOR REAL EXAM */}
        {partBreakdown.length > 0 && (
          <section
            data-testid="toeic-part-breakdown"
            className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0B2F64] flex items-center justify-center shrink-0">
                  <Layers size={17} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 m-0">
                    Phân tích kết quả theo từng Part (Part 1 – 7)
                  </h3>
                  <p className="text-xs text-slate-500 m-0">
                    Theo dõi độ chính xác theo từng kỹ năng để luyện lại đúng Part còn yếu
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-500 font-numeric">
                {partBreakdown.length} Part đã làm
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Phần thi</th>
                    <th className="py-2.5 px-3">Kỹ năng</th>
                    <th className="py-2.5 px-3 text-center">Đúng / Tổng</th>
                    <th className="py-2.5 px-3 w-44">Tỷ lệ %</th>
                    <th className="py-2.5 px-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partBreakdown.map((item) => (
                    <tr key={item.part} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{item.partName}</div>
                        <div className="text-[11px] text-slate-400">{item.enName}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            item.section === "listening"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-emerald-100 text-emerald-900"
                          }`}
                        >
                          {item.section === "listening" ? "Listening" : "Reading"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-numeric font-bold text-slate-800">
                        <span className="text-emerald-700">{item.correct}</span>
                        <span className="text-slate-400 font-normal"> / {item.total}</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                item.accuracyPct >= 75
                                  ? "bg-emerald-500"
                                  : item.accuracyPct >= 50
                                    ? "bg-amber-500"
                                    : "bg-rose-500"
                              }`}
                              style={{ width: `${item.accuracyPct}%` }}
                            />
                          </div>
                          <span className="w-10 text-right font-bold font-numeric text-slate-700 text-xs">
                            {item.accuracyPct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/exam/${encodeURIComponent(testData.id)}?mode=standard_mc_practice&part=${item.part}&shuffle=false`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#0B2F64] text-xs font-bold transition cursor-pointer"
                        >
                          <span>Luyện Part {item.part}</span>
                          <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* OTHER STUDY MODES SECTION */}
        {otherModes.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-4.5 rounded-full bg-[#0B2F64]" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  {isVocab ? "Phương thức học khác" : "Chế độ thi khác"}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleBackToDetail}
                className="text-xs font-semibold text-[#0B2F64] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Về trang chi tiết học phần</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className={`grid grid-cols-2 ${isFlashcardMode ? "sm:grid-cols-4" : isVocab ? "sm:grid-cols-3 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-2"} gap-2.5 sm:gap-3`}>
              {otherModes.map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => handleSwitchMode(item.mode)}
                  className="group relative flex flex-col justify-between p-3.5 rounded-2xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-blue-300 transition-all text-left shadow-2xs hover:shadow-xs cursor-pointer active:scale-[0.98]"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mb-3 ${item.bgClass}`}>
                    {item.icon}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-[#0B2F64] transition-colors truncate">
                        {item.title}
                      </span>
                      <ArrowRight size={12} className="text-slate-300 group-hover:text-[#0B2F64] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* BOTTOM: DETAILED QUESTIONS LIST (Không hiển thị đối với chế độ Flashcard) */}
        {!isFlashcardMode && (
          <section id="questions-detail-section" className="space-y-4 scroll-mt-18">
            {/* Filter Pills & Section Header */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0B2F64] flex items-center justify-center">
                    <Layers size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                      Chi tiết bài làm
                    </h3>
                    <p className="text-xs text-slate-500">
                      Đáp án, phiên âm IPA, câu ví dụ và giải thích từng câu
                    </p>
                  </div>
                </div>

                <span className="text-xs font-semibold text-slate-500 self-start sm:self-auto font-numeric">
                  Hiển thị {filteredQuestions.length} / {total} câu
                </span>
              </div>

              {/* Filter Pills List */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => onFilterChange("all")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 cursor-pointer ${
                    filterType === "all"
                      ? "bg-[#0B2F64] text-white shadow-xs font-bold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <span>Tất cả</span>
                  <span className="font-numeric">({total})</span>
                </button>

                <button
                  type="button"
                  onClick={() => onFilterChange("correct")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 cursor-pointer ${
                    filterType === "correct"
                      ? "bg-emerald-600 text-white shadow-xs font-bold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <CheckCircle2 size={13} />
                  <span>Đã làm đúng</span>
                  <span className="font-numeric">({solvedCount})</span>
                </button>

                {uncorrectedWrongCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onFilterChange("wrong")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 cursor-pointer ${
                      filterType === "wrong"
                        ? "bg-rose-600 text-white shadow-xs font-bold"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <XCircle size={13} />
                    <span>Cần ôn lại</span>
                    <span className="font-numeric">({uncorrectedWrongCount})</span>
                  </button>
                )}

                {unlearnedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onFilterChange("unlearned")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 cursor-pointer ${
                      filterType === "unlearned"
                        ? "bg-slate-700 text-white shadow-xs font-bold"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Clock size={13} />
                    <span>Chưa làm</span>
                    <span className="font-numeric">({unlearnedCount})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-4">
              {filteredQuestions.map((q, index) => {
                const isAnswered = firstAttemptAnswers[q.id] !== undefined;
                const isSolved = solvedQuestionIds.has(q.id);
                const attempts = attemptCountByQuestion[q.id] || 0;
                const userAnswerValue = userAnswers[q.id] ?? firstAttemptAnswers[q.id];

                return (
                  <ResultQuestionItem
                    key={q.id}
                    q={q}
                    index={index}
                    isAnswered={isAnswered}
                    isSolved={isSolved}
                    attempts={attempts}
                    userAnswerValue={userAnswerValue}
                    activeMode={activeMode}
                  />
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
