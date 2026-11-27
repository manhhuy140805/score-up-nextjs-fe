"use client";

import React, { useState, useMemo } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { ToeicTest, ToeicExamConfig } from "@/types";
import {
  TOEIC_PART_META,
  getPartQuestionCounts,
  computeDefaultToeicMinutes,
} from "@/features/test-detail/utils/toeicExamHelpers";
import {
  X,
  Timer,
  CheckCircle2,
  Layers,
  Clock,
  Shuffle,
  Play,
  AlertCircle,
  Check,
  Target,
  Minus,
  Plus,
} from "lucide-react";

export interface ToeicExamConfigModalProps {
  test: ToeicTest | null;
  isOpen: boolean;
  initialMode?: "simulation" | "standard_mc_practice";
  initialSelectedParts?: number[];
  onClose: () => void;
  onStart: (config: ToeicExamConfig, allAvailableParts: number[]) => void;
}

function ToeicExamConfigModalContent({
  test,
  initialMode = "simulation",
  initialSelectedParts,
  onClose,
  onStart,
}: {
  test: ToeicTest;
  initialMode?: "simulation" | "standard_mc_practice";
  initialSelectedParts?: number[];
  onClose: () => void;
  onStart: (config: ToeicExamConfig, allAvailableParts: number[]) => void;
}) {
  const questions = useMemo(() => test.questions || [], [test]);
  const partCounts = useMemo(() => getPartQuestionCounts(questions), [questions]);
  const availableParts = useMemo(
    () => [1, 2, 3, 4, 5, 6, 7].filter((p) => (partCounts[p] || 0) > 0),
    [partCounts]
  );

  const initialPartsResolved = (() => {
    const filtered =
      initialSelectedParts && initialSelectedParts.length > 0
        ? initialSelectedParts.filter((p) => (partCounts[p] || 0) > 0)
        : availableParts;
    return filtered.length > 0 ? filtered : availableParts;
  })();

  const initialCount = initialPartsResolved.reduce((sum, p) => sum + (partCounts[p] || 0), 0);
  const initialFull =
    availableParts.length > 0 &&
    availableParts.every((p) => initialPartsResolved.includes(p)) &&
    initialPartsResolved.length === availableParts.length;

  const [mode, setMode] = useState<"simulation" | "standard_mc_practice">(initialMode);
  const [selectedParts, setSelectedParts] = useState<number[]>(initialPartsResolved);
  const [questionLimit, setQuestionLimit] = useState<number | null>(null);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number | null>(() =>
    initialMode === "simulation" ? computeDefaultToeicMinutes(test, initialCount, initialFull) : null
  );
  const [isTimeCustomized, setIsTimeCustomized] = useState<boolean>(false);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const selectedPartsTotal = useMemo(() => {
    if (selectedParts.length === 0) return 0;
    return selectedParts.reduce((sum, p) => sum + (partCounts[p] || 0), 0);
  }, [selectedParts, partCounts]);

  const isFullTestSelected =
    availableParts.length > 0 &&
    availableParts.every((p) => selectedParts.includes(p)) &&
    selectedParts.length === availableParts.length;

  const effectiveQuestionCount = useMemo(() => {
    if (selectedPartsTotal === 0) return 0;
    if (questionLimit && questionLimit > 0 && questionLimit < selectedPartsTotal) {
      return questionLimit;
    }
    return selectedPartsTotal;
  }, [selectedPartsTotal, questionLimit]);

  const suggestedMinutes = useMemo(() => {
    return computeDefaultToeicMinutes(
      test,
      effectiveQuestionCount,
      isFullTestSelected && !questionLimit
    );
  }, [test, effectiveQuestionCount, isFullTestSelected, questionLimit]);

  const resolvedTimeLimitMinutes = useMemo(() => {
    if (isTimeCustomized) return timeLimitMinutes;
    return mode === "simulation" ? suggestedMinutes : null;
  }, [isTimeCustomized, timeLimitMinutes, mode, suggestedMinutes]);

  const handleSelectFullTest = () => {
    setErrorMsg("");
    setSelectedParts(availableParts);
    setQuestionLimit(null);
    setIsTimeCustomized(false);
    if (mode === "simulation") {
      setShuffle(false);
    }
  };

  const handleTogglePart = (partNum: number) => {
    if ((partCounts[partNum] || 0) === 0) return;
    setErrorMsg("");
    setSelectedParts((prev) => {
      if (prev.includes(partNum)) {
        if (prev.length === 1) {
          setErrorMsg("Cần chọn ít nhất 1 Part có câu hỏi để bắt đầu.");
          return prev;
        }
        return prev.filter((p) => p !== partNum);
      }
      return [...prev, partNum].sort((a, b) => a - b);
    });
    setQuestionLimit(null);
    setIsTimeCustomized(false);
  };

  const handleModeChange = (nextMode: "simulation" | "standard_mc_practice") => {
    setMode(nextMode);
    setErrorMsg("");
    setIsTimeCustomized(false);
    if (nextMode === "simulation") {
      setTimeLimitMinutes(suggestedMinutes);
    } else {
      setTimeLimitMinutes(null);
    }
  };

  const handleStepQuestionLimit = (delta: number) => {
    setErrorMsg("");
    if (selectedPartsTotal <= 0) return;
    const base = effectiveQuestionCount;
    const next = Math.max(1, Math.min(selectedPartsTotal, base + delta));
    setQuestionLimit(next >= selectedPartsTotal ? null : next);
    setIsTimeCustomized(false);
  };

  const handleStart = () => {
    if (selectedParts.length === 0 || selectedPartsTotal === 0) {
      setErrorMsg("Đề thi chưa có câu hỏi nào trong phạm vi Part đã chọn.");
      return;
    }

    if (mode === "simulation" && (!resolvedTimeLimitMinutes || resolvedTimeLimitMinutes < 1)) {
      setErrorMsg("Vui lòng nhập thời lượng thi thử hợp lệ (ít nhất 1 phút).");
      return;
    }

    onStart(
      {
        mode,
        selectedParts,
        timeLimitMinutes: resolvedTimeLimitMinutes,
        questionLimit:
          questionLimit && questionLimit > 0 && questionLimit < selectedPartsTotal
            ? questionLimit
            : null,
        shuffle,
      },
      availableParts
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden animate-smoothFade flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="toeic-config-modal-title"
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-[#0B2F64] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Target size={18} className="text-[#FFB800]" />
            </div>
            <div className="min-w-0">
              <h2
                id="toeic-config-modal-title"
                className="text-sm sm:text-base font-extrabold tracking-tight leading-tight m-0 text-white"
              >
                Thiết lập bài thi TOEIC thực chiến
              </h2>
              <p className="text-[11px] text-blue-200/90 font-medium truncate m-0 mt-0.5">
                {test.title} &bull; Tổng {questions.length} câu hỏi
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. CHẾ ĐỘ LÀM BÀI */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
              <Timer size={14} className="text-[#0B2F64]" />
              <span>1. Chế độ làm bài</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleModeChange("simulation")}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  mode === "simulation"
                    ? "bg-blue-50/60 border-[#0B2F64] ring-1 ring-[#0B2F64]/20 shadow-xs"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    mode === "simulation"
                      ? "bg-[#0B2F64] text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <Timer size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                    Thi thử chuẩn TOEIC
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug m-0">
                    Tính giờ đếm ngược, giữ thứ tự Part 1 → 7, chấm điểm ETS sau khi nộp bài.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("standard_mc_practice")}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  mode === "standard_mc_practice"
                    ? "bg-emerald-50/50 border-emerald-600 ring-1 ring-emerald-500/20 shadow-xs"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    mode === "standard_mc_practice"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <CheckCircle2 size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                    Luyện tập từng câu
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug m-0">
                    Kiểm tra đáp án & lời giải tức thì sau từng câu, hỗ trợ dịch nghĩa.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* 2. PHẠM VI PART (1–7) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <Layers size={14} className="text-[#0B2F64]" />
                <span>2. Phạm vi Part (Part 1 – 7)</span>
              </label>

              <button
                type="button"
                onClick={handleSelectFullTest}
                disabled={availableParts.length === 0}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                  isFullTestSelected
                    ? "bg-[#0B2F64] text-white border-[#0B2F64] shadow-2xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                Full Test ({questions.length} câu)
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TOEIC_PART_META.map((meta) => {
                const count = partCounts[meta.part] || 0;
                const isAvailable = count > 0;
                const isSelected = selectedParts.includes(meta.part);

                return (
                  <button
                    key={meta.part}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleTogglePart(meta.part)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-1 ${
                      !isAvailable
                        ? "bg-slate-50/70 border-slate-100 text-slate-400 opacity-60 cursor-not-allowed"
                        : isSelected
                          ? "bg-blue-50/60 border-[#0B2F64] text-[#0B2F64] shadow-2xs cursor-pointer"
                          : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-extrabold">Part {meta.part}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          isSelected && isAvailable
                            ? "bg-[#0B2F64] border-[#0B2F64] text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && isAvailable && <Check size={11} strokeWidth={3} />}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium truncate text-slate-600">
                      {meta.name}
                    </div>
                    <div className="text-[11px] font-bold font-numeric text-slate-500">
                      {count} câu
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. THỜI LƯỢNG & SỐ CÂU & XÁO TRỘN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Thời lượng */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Clock size={13} className="text-[#0B2F64]" />
                  <span>Thời lượng</span>
                </span>
                <span className="text-[11px] font-bold text-[#0B2F64]">
                  {resolvedTimeLimitMinutes ? `${resolvedTimeLimitMinutes} phút` : "Không giới hạn"}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsTimeCustomized(true);
                    setTimeLimitMinutes(suggestedMinutes);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                    resolvedTimeLimitMinutes === suggestedMinutes
                      ? "bg-[#0B2F64] text-white border-[#0B2F64]"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Đề xuất ({suggestedMinutes}p)
                </button>
                {[15, 45, 120].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setIsTimeCustomized(true);
                      setTimeLimitMinutes(mins);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                      resolvedTimeLimitMinutes === mins
                        ? "bg-[#0B2F64] text-white border-[#0B2F64]"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {mins}p
                  </button>
                ))}
                {mode === "standard_mc_practice" && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsTimeCustomized(true);
                      setTimeLimitMinutes(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                      resolvedTimeLimitMinutes === null
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Không giới hạn
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500 font-medium">Tùy chỉnh (phút):</span>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={resolvedTimeLimitMinutes ?? ""}
                  placeholder={mode === "standard_mc_practice" ? "∞" : String(suggestedMinutes)}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setIsTimeCustomized(true);
                    setTimeLimitMinutes(isNaN(val) || val <= 0 ? null : Math.min(300, val));
                  }}
                  className="w-20 px-2 py-1 text-center text-xs font-bold font-numeric rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B2F64]"
                />
              </div>
            </div>

            {/* Giới hạn số câu */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Số lượng câu
                </span>
                <span className="text-[11px] font-bold text-[#0B2F64] font-numeric">
                  {effectiveQuestionCount} / {selectedPartsTotal} câu
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setQuestionLimit(null);
                    setIsTimeCustomized(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                    questionLimit === null
                      ? "bg-[#0B2F64] text-white border-[#0B2F64]"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Tất cả ({selectedPartsTotal})
                </button>
                {[10, 30, 50].map(
                  (preset) =>
                    selectedPartsTotal > preset && (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setQuestionLimit(preset);
                          setIsTimeCustomized(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                          questionLimit === preset
                            ? "bg-[#0B2F64] text-white border-[#0B2F64]"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {preset} câu
                      </button>
                    )
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500 font-medium">Điều chỉnh:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleStepQuestionLimit(-5)}
                    disabled={effectiveQuestionCount <= 1}
                    className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label="Giảm 5 câu"
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, selectedPartsTotal)}
                    value={effectiveQuestionCount}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setIsTimeCustomized(false);
                      if (isNaN(val) || val < 1) {
                        setQuestionLimit(1);
                      } else if (val >= selectedPartsTotal) {
                        setQuestionLimit(null);
                      } else {
                        setQuestionLimit(val);
                      }
                    }}
                    className="w-14 px-1 py-1 text-center text-xs font-bold font-numeric rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B2F64]"
                  />
                  <button
                    type="button"
                    onClick={() => handleStepQuestionLimit(5)}
                    disabled={effectiveQuestionCount >= selectedPartsTotal}
                    className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label="Tăng 5 câu"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Xáo trộn thứ tự */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                <Shuffle size={15} />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800">Xáo trộn thứ tự câu hỏi</div>
                <p className="text-[11px] text-slate-500 m-0">
                  Mặc định tắt để giữ đúng thứ tự chuẩn TOEIC Part 1 → Part 7.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={shuffle}
              onClick={() => setShuffle((prev) => !prev)}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                shuffle ? "bg-[#0B2F64]" : "bg-slate-300"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  shuffle ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            Hủy
          </button>

          <button
            type="button"
            onClick={handleStart}
            disabled={selectedPartsTotal === 0}
            className="flex-1 sm:flex-none px-6 py-2.5 rounded-full bg-[#FFB800] hover:bg-[#FFA700] disabled:opacity-50 text-[#071F43] font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play size={15} fill="currentColor" />
            <span>
              {mode === "simulation"
                ? `Bắt đầu thi thử (${effectiveQuestionCount} câu)`
                : `Bắt đầu luyện tập (${effectiveQuestionCount} câu)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToeicExamConfigModal({
  test,
  isOpen,
  initialMode = "simulation",
  initialSelectedParts,
  onClose,
  onStart,
}: ToeicExamConfigModalProps) {
  useBodyScrollLock(isOpen && Boolean(test));

  if (!isOpen || !test) return null;

  return (
    <ToeicExamConfigModalContent
      key={`${test.id}-${initialMode}-${(initialSelectedParts || []).join(",")}`}
      test={test}
      initialMode={initialMode}
      initialSelectedParts={initialSelectedParts}
      onClose={onClose}
      onStart={onStart}
    />
  );
}
