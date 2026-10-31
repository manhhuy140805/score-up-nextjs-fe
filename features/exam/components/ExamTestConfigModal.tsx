"use client";

import React, { useState, useEffect } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { ToeicTest, TestConfig } from "@/types";
import {
  FileText,
  X,
  BookOpen,
  Check,
  Minus,
  Plus,
  Shuffle,
  Rocket,
  CheckCircle2,
  Pencil,
  Sparkles,
  AlertCircle,
} from "lucide-react";

export interface ExamTestConfigModalProps {
  test: ToeicTest | null;
  isOpen: boolean;
  onClose: () => void;
  onStartTest: (config: TestConfig) => void;
}

export function ExamTestConfigModal({
  test,
  isOpen,
  onClose,
  onStartTest,
}: ExamTestConfigModalProps) {
  useBodyScrollLock(isOpen);

  const totalVocabs = test?.questions?.length || 0;
  const defaultCount = totalVocabs > 0 ? Math.min(totalVocabs, 20) : 0;
  const stepDelta = totalVocabs <= 20 ? 1 : 5;

  const [enableMc, setEnableMc] = useState<boolean>(false);
  const [mcCount, setMcCount] = useState<number>(defaultCount);

  const [enableEssay, setEnableEssay] = useState<boolean>(true);
  const [essayCount, setEssayCount] = useState<number>(defaultCount);

  const [ansLang, setAnsLang] = useState<"en" | "vi" | "both">("en");
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (isOpen && test?.questions) {
      const count = Math.min(test.questions.length, 20);
      setEnableMc(false);
      setEnableEssay(true);
      setMcCount(count);
      setEssayCount(count);
      setAnsLang("en");
      setErrorMsg("");
    }
  }, [isOpen, test]);

  if (!isOpen || !test) return null;

  const totalQuestions =
    (enableMc ? Number(mcCount) || 0 : 0) +
    (enableEssay ? Number(essayCount) || 0 : 0);

  const handleToggleMc = () => {
    if (enableMc && !enableEssay) {
      setErrorMsg("Bạn phải chọn ít nhất một dạng bài thi!");
      return;
    }
    setErrorMsg("");
    setEnableMc(!enableMc);
  };

  const handleToggleEssay = () => {
    if (enableEssay && !enableMc) {
      setErrorMsg("Bạn phải chọn ít nhất một dạng bài thi!");
      return;
    }
    setErrorMsg("");
    setEnableEssay(!enableEssay);
  };

  const handleStepMc = (delta: number) => {
    setErrorMsg("");
    setMcCount((prev) => {
      const current = isNaN(prev) ? 1 : prev;
      const next = current + delta;
      if (next < 1) return 1;
      if (next > totalVocabs) return totalVocabs;
      return next;
    });
  };

  const handleStepEssay = (delta: number) => {
    setErrorMsg("");
    setEssayCount((prev) => {
      const current = isNaN(prev) ? 1 : prev;
      const next = current + delta;
      if (next < 1) return 1;
      if (next > totalVocabs) return totalVocabs;
      return next;
    });
  };

  const handleStart = () => {
    if (!enableMc && !enableEssay) {
      setErrorMsg("Vui lòng chọn ít nhất một dạng bài!");
      return;
    }
    if (totalQuestions <= 0) {
      setErrorMsg("Tổng số lượng câu hỏi phải lớn hơn 0!");
      return;
    }

    onStartTest({
      mcCount: enableMc ? mcCount : 0,
      essayCount: enableEssay ? essayCount : 0,
      ansLang,
      shuffle,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-smoothFade flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight leading-tight">
                Thiết lập bài kiểm tra
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Học phần có{" "}
                <strong className="text-slate-700 font-bold">
                  {totalVocabs}
                </strong>{" "}
                từ vựng (tối đa {totalVocabs * 2} câu)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X size={17} />
          </button>
        </div>

        {/* BODY */}
        <div className="p-5 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* KHỐI 1: LOẠI CÂU HỎI & SỐ LƯỢNG */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <BookOpen size={14} className="text-[var(--color-primary)]" />
                <span>1. Dạng câu hỏi & Số lượng</span>
              </label>

              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[var(--color-primary)] border border-blue-100">
                Tổng cộng: {totalQuestions} câu
              </span>
            </div>

            <div className="space-y-3">
              {/* TRẮC NGHIỆM */}
              <div
                className={`p-3.5 rounded-2xl border transition-all ${
                  enableMc
                    ? "bg-white border-blue-200/80 shadow-xs ring-1 ring-blue-500/10"
                    : "bg-white border-slate-200/90 hover:border-blue-300 hover:shadow-2xs"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    onClick={handleToggleMc}
                    className="group flex items-center gap-2.5 cursor-pointer select-none min-w-0 flex-1"
                  >
                    <div
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                        enableMc
                          ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-2xs"
                          : "border-slate-300 bg-white shadow-2xs group-hover:border-[var(--color-primary)] group-hover:ring-3 group-hover:ring-blue-100/80"
                      }`}
                    >
                      {enableMc && <Check size={13} strokeWidth={3} />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-[var(--color-primary)] transition-colors flex items-center gap-1.5 whitespace-nowrap">
                        <Sparkles size={14} className="text-emerald-500 shrink-0" />
                        <span>Trắc nghiệm (Multiple Choice)</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap truncate">
                        Chọn 1 trong 4 phương án A, B, C, D
                      </p>
                    </div>
                  </div>

                  {enableMc ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStepMc(-stepDelta)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer"
                        title={`Giảm ${stepDelta} câu`}
                      >
                        <Minus size={13} />
                      </button>

                      <input
                        type="number"
                        min={1}
                        max={totalVocabs}
                        value={mcCount}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) {
                            setMcCount(Math.max(1, Math.min(val, totalVocabs)));
                          }
                        }}
                        className="w-11 h-7 rounded-lg border border-slate-200 text-center text-xs font-bold font-numeric text-slate-800 focus:outline-none focus:border-[var(--color-primary)]"
                      />

                      <button
                        type="button"
                        onClick={() => handleStepMc(stepDelta)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer"
                        title={`Tăng ${stepDelta} câu`}
                      >
                        <Plus size={13} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setMcCount(totalVocabs)}
                        className="text-[10px] font-bold px-1.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition whitespace-nowrap"
                      >
                        Max ({totalVocabs})
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleToggleMc}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-50/80 hover:bg-blue-100 text-[var(--color-primary)] border border-blue-200/60 transition cursor-pointer select-none shrink-0 whitespace-nowrap flex items-center gap-1 active:scale-95"
                    >
                      <Plus size={12} strokeWidth={2.5} />
                      <span>Chọn thêm</span>
                    </button>
                  )}
                </div>
              </div>

              {/* TỰ LUẬN (VIẾT) */}
              <div
                className={`p-3.5 rounded-2xl border transition-all ${
                  enableEssay
                    ? "bg-white border-blue-200/80 shadow-xs ring-1 ring-blue-500/10"
                    : "bg-white border-slate-200/90 hover:border-blue-300 hover:shadow-2xs"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    onClick={handleToggleEssay}
                    className="group flex items-center gap-2.5 cursor-pointer select-none min-w-0 flex-1"
                  >
                    <div
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                        enableEssay
                          ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-2xs"
                          : "border-slate-300 bg-white shadow-2xs group-hover:border-[var(--color-primary)] group-hover:ring-3 group-hover:ring-blue-100/80"
                      }`}
                    >
                      {enableEssay && <Check size={13} strokeWidth={3} />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-[var(--color-primary)] transition-colors flex items-center gap-1.5 whitespace-nowrap">
                        <Pencil size={13} className="text-sky-500 shrink-0" />
                        <span>Tự luận (Written / Essay)</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap truncate">
                        Tự gõ từ vựng hoặc nghĩa chính xác
                      </p>
                    </div>
                  </div>

                  {enableEssay ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStepEssay(-stepDelta)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer"
                        title={`Giảm ${stepDelta} câu`}
                      >
                        <Minus size={13} />
                      </button>

                      <input
                        type="number"
                        min={1}
                        max={totalVocabs}
                        value={essayCount}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) {
                            setEssayCount(
                              Math.max(1, Math.min(val, totalVocabs))
                            );
                          }
                        }}
                        className="w-11 h-7 rounded-lg border border-slate-200 text-center text-xs font-bold font-numeric text-slate-800 focus:outline-none focus:border-[var(--color-primary)]"
                      />

                      <button
                        type="button"
                        onClick={() => handleStepEssay(stepDelta)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer"
                        title={`Tăng ${stepDelta} câu`}
                      >
                        <Plus size={13} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEssayCount(totalVocabs)}
                        className="text-[10px] font-bold px-1.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition whitespace-nowrap"
                      >
                        Max ({totalVocabs})
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleToggleEssay}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-50/80 hover:bg-blue-100 text-[var(--color-primary)] border border-blue-200/60 transition cursor-pointer select-none shrink-0 whitespace-nowrap flex items-center gap-1 active:scale-95"
                    >
                      <Plus size={12} strokeWidth={2.5} />
                      <span>Chọn thêm</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* KHỐI 2: TRẢ LỜI BẰNG */}
          <div>
            <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-2">
              2. Trả lời bằng (Ngôn ngữ đáp án):
            </label>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAnsLang("en")}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center text-center ${
                  ansLang === "en"
                    ? "bg-blue-50 border-[var(--color-primary)] text-[var(--color-primary)] shadow-2xs"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span className="whitespace-nowrap">Tiếng Anh</span>
                <span className="text-[10px] font-medium opacity-75 mt-0.5 whitespace-nowrap">
                  Nhìn nghĩa Việt
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAnsLang("vi")}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center text-center ${
                  ansLang === "vi"
                    ? "bg-blue-50 border-[var(--color-primary)] text-[var(--color-primary)] shadow-2xs"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span className="whitespace-nowrap">Tiếng Việt</span>
                <span className="text-[10px] font-medium opacity-75 mt-0.5 whitespace-nowrap">
                  Nhìn từ Anh
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAnsLang("both")}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center text-center ${
                  ansLang === "both"
                    ? "bg-blue-50 border-[var(--color-primary)] text-[var(--color-primary)] shadow-2xs"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span className="whitespace-nowrap">Cả hai</span>
                <span className="text-[10px] font-medium opacity-75 mt-0.5 whitespace-nowrap">
                  Song ngữ ngẫu nhiên
                </span>
              </button>
            </div>
          </div>

          {/* KHỐI 3: TÙY CHỌN HIỂN THỊ */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Shuffle size={15} className="text-slate-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 whitespace-nowrap">
                    Xáo trộn thứ tự câu hỏi
                  </div>
                  <p className="text-[11px] text-slate-500 whitespace-nowrap truncate">
                    {shuffle
                      ? "Đan xen ngẫu nhiên Trắc nghiệm & Tự luận"
                      : "Gom theo từng phần (Trắc nghiệm -> Tự luận)"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShuffle(!shuffle)}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors shrink-0 ${
                  shuffle ? "bg-[var(--color-primary)]" : "bg-slate-300"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    shuffle ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold transition cursor-pointer"
          >
            Hủy
          </button>

          <button
            type="button"
            onClick={handleStart}
            disabled={totalQuestions <= 0}
            className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold transition shadow-xs flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Rocket size={15} />
            <span>Bắt đầu làm bài ({totalQuestions} câu)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
