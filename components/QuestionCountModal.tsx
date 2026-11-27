"use client";

import { useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { ToeicTest, StudyMode, ToeicExamConfig } from "@/types";
import { ToeicExamConfigModal } from "@/features/exam/components/ToeicExamConfigModal";
import {
  Target,
  X,
  BookOpen,
  Zap,
  Play,
  AlertTriangle,
  List,
  Pencil,
  Layers,
  Check,
  Timer,
  CheckCircle2,
  Minus,
  Plus,
  Headphones,
} from "lucide-react";

export interface ToeicExamConfirmExtra extends ToeicExamConfig {
  allAvailableParts?: number[];
}

interface QuestionCountModalProps {
  test: ToeicTest | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    testId: string,
    limit: number | null,
    studyMode: StudyMode,
    toeicConfig?: ToeicExamConfirmExtra,
  ) => void;
}

function CustomRadio({ checked }: { checked: boolean }) {
  return (
    <div
      className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
        checked
          ? "border-[var(--color-primary)] bg-white"
          : "border-slate-300 bg-white"
      }`}
    >
      {checked && (
        <div className="w-2.5 h-2.5 rounded-full bg-[var(--color-primary)]" />
      )}
    </div>
  );
}

function CustomCheckbox({ checked }: { checked: boolean }) {
  return (
    <div
      className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all shrink-0 ${
        checked
          ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-2xs"
          : "border-slate-300 bg-white hover:border-slate-400"
      }`}
    >
      {checked && <Check size={12} strokeWidth={3} />}
    </div>
  );
}

function QuestionCountModalContent({
  test,
  onClose,
  onConfirm,
}: {
  test: ToeicTest;
  onClose: () => void;
  onConfirm: (
    testId: string,
    limit: number | null,
    studyMode: StudyMode,
  ) => void;
}) {
  const totalQuestions = test.questions ? test.questions.length : 0;
  const isExplicitVocab = test.moduleType === "vocabulary";
  const isRealExam =
    !isExplicitVocab &&
    (test.moduleType === "real_exam" ||
      test.categoryType === "part5-mc" ||
      test.categoryType === "full-test" ||
      test.testType === "multiple_choice" ||
      Boolean(
        test.allowedModes &&
          (test.allowedModes.includes("standard_mc") ||
            test.allowedModes.includes("standard_mc_practice"))
      ) ||
      Boolean(
        test.questions &&
          test.questions.length > 0 &&
          test.questions.some(
            (q) => q.options && q.options.length > 0 && !q.word
          )
      ));

  const allowsStandardExam =
    !test.allowedModes ||
    test.allowedModes.length === 0 ||
    test.allowedModes.includes("standard_mc");

  const allowsPractice =
    !test.allowedModes ||
    test.allowedModes.length === 0 ||
    test.allowedModes.includes("standard_mc_practice");

  const initialRealExamMode: "standard_mc" | "standard_mc_practice" =
    allowsStandardExam ? "standard_mc" : "standard_mc_practice";

  const initialCount = totalQuestions <= 30 ? totalQuestions : 30;
  const initialPreset = totalQuestions <= 30 ? "all" : 30;

  const [selectedPreset, setSelectedPreset] = useState<string | number>(initialPreset);
  const [customValue, setCustomValue] = useState<number>(initialCount);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Đối với Đề thi thực tế: 2 options (standard_mc hoặc standard_mc_practice)
  const [realExamMode, setRealExamMode] = useState<"standard_mc" | "standard_mc_practice">(initialRealExamMode);

  // Đối với Từ vựng: Loại câu hỏi ("flashcard" | "mc" | "essay" | "dictation")
  const [questionType, setQuestionType] = useState<"flashcard" | "mc" | "essay" | "dictation">("flashcard");

  // Trả lời bằng: Tiếng Anh / Tiếng Việt
  const [ansEnglish, setAnsEnglish] = useState<boolean>(true);
  const [ansVietnamese, setAnsVietnamese] = useState<boolean>(true);

  const handleSelectPreset = (val: string | number) => {
    setSelectedPreset(val);
    setErrorMsg("");
    if (val === "all") {
      setCustomValue(totalQuestions);
    } else {
      setCustomValue(Number(val));
    }
  };

  const handleStepCount = (delta: number) => {
    setErrorMsg("");
    const minVal = totalQuestions < 5 ? 1 : 5;
    const current = isNaN(customValue) || customValue < minVal ? minVal : customValue;
    let next = current + delta;
    if (next > totalQuestions) next = totalQuestions;
    if (next < minVal) next = minVal;

    setCustomValue(next);
    if (next === totalQuestions) {
      setSelectedPreset("all");
    } else if (next === 10 || next === 30 || next === 50) {
      setSelectedPreset(next);
    } else {
      setSelectedPreset("custom");
    }
  };

  const handleStart = () => {
    let limit = Number(customValue);
    if (isNaN(limit) || limit < 1) {
      setErrorMsg("Số lượng câu không hợp lệ!");
      return;
    }
    if (limit > totalQuestions) {
      limit = totalQuestions;
    }

    let resolvedMode: StudyMode = "meaning_mc_en_vi";
    if (isRealExam) {
      resolvedMode = realExamMode;
    } else if (questionType === "flashcard") {
      resolvedMode = "flashcard";
    } else if (questionType === "dictation") {
      resolvedMode = "dictation";
    } else if (questionType === "mc") {
      if (ansEnglish && ansVietnamese) {
        resolvedMode = "meaning_mc_bilingual";
      } else if (ansEnglish && !ansVietnamese) {
        resolvedMode = "meaning_mc_vi_en";
      } else {
        resolvedMode = "meaning_mc_en_vi";
      }
    } else if (questionType === "essay") {
      if (ansEnglish && ansVietnamese) {
        resolvedMode = "meaning_essay_bilingual";
      } else if (ansEnglish && !ansVietnamese) {
        resolvedMode = "meaning_essay_vi_en";
      } else {
        resolvedMode = "meaning_essay_en_vi";
      }
    }

    onConfirm(test.id, selectedPreset === "all" ? null : limit, resolvedMode);
  };

  return (
    <div className="positivus-modal-backdrop">
      <div
        className="positivus-modal-card"
        style={{ maxWidth: "520px", padding: "20px" }}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between w-full mb-3 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
            <Target size={15} className="text-[var(--color-primary)]" />
            <span>Tùy chọn luyện tập</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body p-0">
          {/* TIÊU ĐỀ ĐỀ THI */}
          <div className="mb-3">
            <h3 className="text-base font-extrabold text-[var(--color-primary)] m-0 leading-tight">
              {test.title}
            </h3>
            <p className="text-xs text-slate-500 mt-1 m-0">
              Bộ đề gồm tổng cộng: <strong className="text-slate-700">{totalQuestions}</strong> câu hỏi.
            </p>
          </div>

          {/* 1. TÙY CHỌN HỌC TẬP */}
          <div className="mb-3.5">
            <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
              <BookOpen size={14} />
              <span>1. Chế độ làm bài:</span>
            </label>

            {isRealExam ? (
              <div className="space-y-2">
                {/* Option A: Thi thử tính giờ */}
                {allowsStandardExam && (
                  <div
                    onClick={() => setRealExamMode("standard_mc")}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      realExamMode === "standard_mc"
                        ? "bg-blue-50/50 border-[var(--color-primary)] shadow-2xs ring-1 ring-[var(--color-primary)]/20"
                        : "bg-slate-50 border-slate-200 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shrink-0 mt-0.5">
                        <Timer size={16} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          Thi thử tính giờ (Exam Mode)
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 m-0 leading-tight">
                          Có đồng hồ bấm giờ, nhảy câu tự do qua bảng câu hỏi, nộp bài tính điểm sau cùng.
                        </p>
                      </div>
                    </div>
                    <CustomRadio checked={realExamMode === "standard_mc"} />
                  </div>
                )}

                {/* Option B: Luyện đề từng câu */}
                {allowsPractice && (
                  <div
                    onClick={() => setRealExamMode("standard_mc_practice")}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      realExamMode === "standard_mc_practice"
                        ? "bg-blue-50/50 border-[var(--color-primary)] shadow-2xs ring-1 ring-[var(--color-primary)]/20"
                        : "bg-slate-50 border-slate-200 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shrink-0 mt-0.5">
                        <CheckCircle2 size={16} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          Luyện đề từng câu (Practice Mode)
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 m-0 leading-tight">
                          Kiểm tra đáp án tức thì sau mỗi câu, xem ngay câu dịch và lời giải chi tiết.
                        </p>
                      </div>
                    </div>
                    <CustomRadio checked={realExamMode === "standard_mc_practice"} />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* KHỐI 1: LOẠI CÂU HỎI */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 shadow-2xs">
                  <div className="font-extrabold text-xs text-[var(--color-primary)] mb-2">
                    Hình thức học
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {/* Thẻ ghi nhớ */}
                    <div
                      onClick={() => setQuestionType("flashcard")}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer transition-all border text-center ${
                        questionType === "flashcard"
                          ? "bg-white border-[var(--color-primary)] shadow-2xs font-bold text-[var(--color-primary)]"
                          : "border-transparent text-slate-600 hover:bg-white/80 font-medium"
                      }`}
                    >
                      <Layers
                        size={18}
                        className={questionType === "flashcard" ? "text-[var(--color-primary)] mb-1" : "text-slate-400 mb-1"}
                      />
                      <span className="text-xs">Thẻ ghi nhớ</span>
                    </div>

                    {/* Trắc nghiệm */}
                    <div
                      onClick={() => setQuestionType("mc")}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer transition-all border text-center ${
                        questionType === "mc"
                          ? "bg-white border-[var(--color-primary)] shadow-2xs font-bold text-[var(--color-primary)]"
                          : "border-transparent text-slate-600 hover:bg-white/80 font-medium"
                      }`}
                    >
                      <List
                        size={18}
                        className={questionType === "mc" ? "text-[var(--color-primary)] mb-1" : "text-slate-400 mb-1"}
                      />
                      <span className="text-xs">Trắc nghiệm</span>
                    </div>

                    {/* Tự luận */}
                    <div
                      onClick={() => setQuestionType("essay")}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer transition-all border text-center ${
                        questionType === "essay"
                          ? "bg-white border-[var(--color-primary)] shadow-2xs font-bold text-[var(--color-primary)]"
                          : "border-transparent text-slate-600 hover:bg-white/80 font-medium"
                      }`}
                    >
                      <Pencil
                        size={18}
                        className={questionType === "essay" ? "text-[var(--color-primary)] mb-1" : "text-slate-400 mb-1"}
                      />
                      <span className="text-xs">Tự luận</span>
                    </div>

                    {/* Chính tả */}
                    <div
                      onClick={() => setQuestionType("dictation")}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer transition-all border text-center ${
                        questionType === "dictation"
                          ? "bg-white border-[var(--color-primary)] shadow-2xs font-bold text-[var(--color-primary)]"
                          : "border-transparent text-slate-600 hover:bg-white/80 font-medium"
                      }`}
                    >
                      <Headphones
                        size={18}
                        className={questionType === "dictation" ? "text-[var(--color-primary)] mb-1" : "text-slate-400 mb-1"}
                      />
                      <span className="text-xs">Chính tả</span>
                    </div>
                  </div>
                </div>

                {/* KHỐI 2: TRẢ LỜI BẰNG (CHỈ HIỆN KHI CHỌN MC HOẶC ESSAY) */}
                {(questionType === "mc" || questionType === "essay") ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 shadow-2xs">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-extrabold text-xs text-[var(--color-primary)]">
                        Ngôn ngữ trả lời
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {ansEnglish && ansVietnamese
                          ? "Song ngữ ngẫu nhiên"
                          : ansEnglish
                          ? "Trả lời bằng Tiếng Anh"
                          : "Trả lời bằng Tiếng Việt"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {/* Tiếng Anh */}
                      <div
                        onClick={() => {
                          if (ansEnglish && !ansVietnamese) return;
                          setAnsEnglish(!ansEnglish);
                        }}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all border ${
                          ansEnglish
                            ? "bg-white border-[var(--color-primary)]/40 shadow-2xs font-bold text-[var(--color-primary)]"
                            : "border-transparent text-slate-600 hover:bg-white/80 font-medium"
                        }`}
                      >
                        <span className="text-xs">Tiếng Anh</span>
                        <CustomCheckbox checked={ansEnglish} />
                      </div>

                      {/* Tiếng Việt */}
                      <div
                        onClick={() => {
                          if (ansVietnamese && !ansEnglish) return;
                          setAnsVietnamese(!ansVietnamese);
                        }}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all border ${
                          ansVietnamese
                            ? "bg-white border-[var(--color-primary)]/40 shadow-2xs font-bold text-[var(--color-primary)]"
                            : "border-transparent text-slate-600 hover:bg-white/80 font-medium"
                        }`}
                      >
                        <span className="text-xs">Tiếng Việt</span>
                        <CustomCheckbox checked={ansVietnamese} />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2 m-0 leading-tight">
                      Tick cả hai để luyện tập song ngữ ngẫu nhiên cả Anh và Việt
                    </p>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed flex items-center gap-2">
                    <Layers size={14} className="shrink-0 text-slate-500" />
                    <span>Thẻ ghi nhớ hiển thị dạng Flashcard 3D với phiên âm IPA, audio phát âm và câu ví dụ minh họa.</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. CHỌN SỐ LƯỢNG CÂU */}
          <div className="mb-3.5">
            <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
              <Target size={14} />
              <span>2. Chọn số lượng câu muốn làm:</span>
            </label>

            <div className="flex items-center gap-2 flex-wrap mb-2">
              {totalQuestions > 10 && (
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedPreset === 10
                      ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-2xs"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                  onClick={() => handleSelectPreset(10)}
                >
                  <Zap size={13} />
                  <span>10 câu</span>
                </button>
              )}
              {totalQuestions > 30 && (
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedPreset === 30
                      ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-2xs"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                  onClick={() => handleSelectPreset(30)}
                >
                  <Zap size={13} />
                  <span>30 câu</span>
                </button>
              )}
              {totalQuestions > 50 && (
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedPreset === 50
                      ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-2xs"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                  onClick={() => handleSelectPreset(50)}
                >
                  <Zap size={13} />
                  <span>50 câu</span>
                </button>
              )}
              <button
                type="button"
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedPreset === "all"
                    ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-2xs"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
                onClick={() => handleSelectPreset("all")}
              >
                <Zap size={13} />
                <span>Full đề ({totalQuestions} câu)</span>
              </button>
            </div>

            {/* Ô điều chỉnh số lượng câu */}
            <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold">
              <span className="text-slate-600">Tùy chỉnh số lượng:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepCount(-5)}
                  disabled={customValue <= (totalQuestions < 5 ? 1 : 5)}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center font-bold text-slate-700 transition-colors cursor-pointer"
                  title="Giảm 5 câu"
                  aria-label="Giảm 5 câu"
                >
                  <Minus size={13} strokeWidth={2.5} />
                </button>

                <input
                  type="number"
                  min={totalQuestions < 5 ? 1 : 5}
                  max={totalQuestions}
                  step={5}
                  value={customValue}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setCustomValue(isNaN(val) ? 0 : val);
                    setSelectedPreset("custom");
                    setErrorMsg("");
                  }}
                  className="w-14 px-1 py-1 text-center font-bold text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[var(--color-primary)] bg-white"
                />

                <button
                  type="button"
                  onClick={() => handleStepCount(5)}
                  disabled={customValue >= totalQuestions}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center font-bold text-slate-700 transition-colors cursor-pointer"
                  title="Tăng 5 câu"
                  aria-label="Tăng 5 câu"
                >
                  <Plus size={13} strokeWidth={2.5} />
                </button>
                <span className="text-slate-500 text-xs ml-0.5">câu</span>
              </div>
            </div>

            {errorMsg && (
              <p className="flex items-center gap-1.5 text-red-600 text-xs font-semibold mt-2 m-0">
                <AlertTriangle size={13} />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={handleStart}
            className="w-full py-2.5 px-4 rounded-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-primary)] font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play size={15} fill="currentColor" />
            <span>
              {isRealExam && realExamMode === "standard_mc"
                ? "BẮT ĐẦU THI THỬ NGAY"
                : "BẮT ĐẦU LUYỆN TẬP NGAY"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function isRealExamTest(test: ToeicTest): boolean {
  const isExplicitVocab = test.moduleType === "vocabulary";
  return (
    !isExplicitVocab &&
    (test.moduleType === "real_exam" ||
      test.categoryType === "part5-mc" ||
      test.categoryType === "full-test" ||
      test.testType === "multiple_choice" ||
      Boolean(
        test.allowedModes &&
          (test.allowedModes.includes("standard_mc") ||
            test.allowedModes.includes("standard_mc_practice"))
      ) ||
      Boolean(
        test.questions &&
          test.questions.length > 0 &&
          test.questions.some(
            (q) => q.options && q.options.length > 0 && !q.word
          )
      ))
  );
}

export default function QuestionCountModal({
  test,
  isOpen,
  onClose,
  onConfirm,
}: QuestionCountModalProps) {
  const isReal = Boolean(isOpen && test && isRealExamTest(test));
  useBodyScrollLock(isOpen && Boolean(test) && !isReal);

  if (!isOpen || !test) return null;

  if (isReal) {
    return (
      <ToeicExamConfigModal
        test={test}
        isOpen={isOpen}
        initialMode={
          test.allowedModes?.includes("standard_mc") === false
            ? "standard_mc_practice"
            : "simulation"
        }
        onClose={onClose}
        onStart={(config, allAvailableParts) =>
          onConfirm(test.id, config.questionLimit, config.mode, {
            ...config,
            allAvailableParts,
          })
        }
      />
    );
  }

  return (
    <QuestionCountModalContent
      test={test}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
