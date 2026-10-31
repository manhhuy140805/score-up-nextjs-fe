"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Sparkles,
  ListChecks,
  Keyboard,
  Volume2,
  VolumeX,
  ArrowRight,
  Check,
  Languages,
  SlidersHorizontal,
} from "lucide-react";
import { LearnConfig, LearnQuestionFormat } from "../types";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

export interface LearnConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: LearnConfig;
  onSaveConfig: (newConfig: LearnConfig) => void;
  isInitialConfig?: boolean;
  totalQuestions?: number;
}

export function LearnConfigModal({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  isInitialConfig = false,
  totalQuestions,
}: LearnConfigModalProps) {
  useBodyScrollLock(isOpen);

  // Local state for draft configuration
  const [draftConfig, setDraftConfig] = useState<LearnConfig>(config);
  const [prevConfig, setPrevConfig] = useState<LearnConfig>(config);
  const [prevIsOpen, setPrevIsOpen] = useState<boolean>(isOpen);

  // Synchronize draft when modal opens or external config changes (React recommended pattern)
  if (isOpen && (!prevIsOpen || prevConfig !== config)) {
    setPrevIsOpen(isOpen);
    setPrevConfig(config);
    setDraftConfig(config);
  } else if (!isOpen && prevIsOpen) {
    setPrevIsOpen(false);
  }

  // Handle ESC key to dismiss
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveConfig(draftConfig);
    onClose();
  };

  const questionFormatOptions: {
    value: LearnQuestionFormat;
    title: string;
    desc: string;
    badge?: string;
    icon: React.ReactNode;
  }[] = [
    {
      value: "smart_hybrid",
      title: "Học thích ứng",
      desc: "Trắc nghiệm & tự luận kết hợp",
      badge: "Khuyên dùng",
      icon: <Sparkles className="w-5 h-5 text-[#0B2F64]" />,
    },
    {
      value: "mc_only",
      title: "Chỉ trắc nghiệm",
      desc: "Chọn 1 trong 4 đáp án",
      icon: <ListChecks className="w-5 h-5 text-sky-600" />,
    },
    {
      value: "written_only",
      title: "Chỉ tự luận",
      desc: "Luyện gõ từ vựng",
      icon: <Keyboard className="w-5 h-5 text-amber-600" />,
    },
  ];

  const roundSizeOptions = [5, 7, 10];

  const directionOptions: {
    value: "vi_to_en" | "en_to_vi" | "bilingual";
    label: string;
    sublabel: string;
  }[] = [
    {
      value: "vi_to_en",
      label: "Nghĩa tiếng Việt → Tiếng Anh",
      sublabel: "Nhìn nghĩa Việt, nhớ từ tiếng Anh",
    },
    {
      value: "en_to_vi",
      label: "Tiếng Anh → Nghĩa tiếng Việt",
      sublabel: "Nhìn từ tiếng Anh, chọn/gõ nghĩa Việt",
    },
    {
      value: "bilingual",
      label: "Song ngữ kết hợp",
      sublabel: "Đan xen linh hoạt cả hai chiều",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Card (Pure Light Bright Mode) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="learn-config-title"
        className="relative w-full max-w-xl bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden z-10 my-8 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B2F64] border border-blue-100/90 flex items-center justify-center shadow-2xs">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="learn-config-title"
                className="text-base sm:text-lg font-bold text-slate-900 leading-tight"
              >
                {isInitialConfig ? "Thiết lập phiên học" : "Tùy chọn học thông minh"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tùy biến phương pháp học phù hợp với mục tiêu của bạn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Scrollable Content */}
        <div className="px-6 py-5 overflow-y-auto space-y-6 flex-1 text-slate-800 bg-white">
          {/* Question Format */}
          <section>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Định dạng câu hỏi
            </label>
            <div className="space-y-2.5">
              {questionFormatOptions.map((opt) => {
                const isSelected = draftConfig.questionFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        questionFormat: opt.value,
                      }))
                    }
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 cursor-pointer shadow-2xs ${
                      isSelected
                        ? "border-[#0B2F64] bg-blue-50/60 ring-2 ring-[#0B2F64]/15"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white"
                    }`}
                  >
                    <div className="shrink-0">{opt.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {opt.title}
                        </span>
                        {opt.badge && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {opt.desc}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                          isSelected
                            ? "border-[#0B2F64] bg-[#0B2F64]"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Round Size Selector (Only shown for smart_hybrid; hidden when selecting a single format) */}
          {draftConfig.questionFormat === "smart_hybrid" && (
            <section className="animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Số từ mỗi vòng học
                </label>
                {totalQuestions && totalQuestions > 0 && (
                  <span className="text-xs text-slate-500 font-medium">
                    Dự kiến ~{Math.ceil(totalQuestions / draftConfig.roundSize)} vòng (tổng {totalQuestions} từ)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mb-3">
                Chia nhỏ từ vựng thành từng vòng ngắn giúp não bộ tiếp thu và ghi nhớ từ sâu hơn.
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {roundSizeOptions.map((size) => {
                  const isSelected = draftConfig.roundSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          roundSize: size,
                        }))
                      }
                      className={`py-3 px-3 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                        isSelected
                          ? "border-[#0B2F64] bg-blue-50/70 text-[#0B2F64] font-bold ring-2 ring-[#0B2F64]/15"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white text-slate-700"
                      }`}
                    >
                      <span className="text-base font-bold block">{size} từ</span>
                      <span className="text-[11px] font-normal text-slate-500 mt-0.5 block">
                        {size === 5 ? "Tập trung nhất" : size === 7 ? "Tiêu chuẩn" : "Thử thách dài"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Direction Selector */}
          <section>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
              <Languages className="w-4 h-4 text-slate-500" />
              Chiều câu hỏi
            </label>
            <div className="space-y-2">
              {directionOptions.map((dir) => {
                const isSelected = draftConfig.promptDirection === dir.value;
                return (
                  <button
                    key={dir.value}
                    type="button"
                    onClick={() =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        promptDirection: dir.value,
                      }))
                    }
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer shadow-2xs ${
                      isSelected
                        ? "border-[#0B2F64] bg-blue-50/60 text-slate-900 ring-2 ring-[#0B2F64]/15"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white text-slate-700"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{dir.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {dir.sublabel}
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? "border-[#0B2F64] bg-[#0B2F64]"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Audio Switch */}
          <section className="pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B2F64] border border-blue-100/70 flex items-center justify-center shrink-0 mt-0.5">
                  {draftConfig.audioAutoplay ? (
                    <Volume2 className="w-5 h-5 text-[#0B2F64]" />
                  ) : (
                    <VolumeX className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div>
                  <label
                    htmlFor="learn-audio-toggle"
                    className="text-sm font-bold text-slate-900 cursor-pointer block"
                  >
                    Tự động phát âm thanh
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tự động phát âm giọng bản xứ khi chuyển sang từ mới
                  </p>
                </div>
              </div>

              {/* Accessible Switch */}
              <button
                id="learn-audio-toggle"
                type="button"
                role="switch"
                aria-checked={draftConfig.audioAutoplay}
                onClick={() =>
                  setDraftConfig((prev) => ({
                    ...prev,
                    audioAutoplay: !prev.audioAutoplay,
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0B2F64] focus:ring-offset-2 ${
                  draftConfig.audioAutoplay ? "bg-[#0B2F64]" : "bg-slate-200"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    draftConfig.audioAutoplay ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            {isInitialConfig ? "Mặc định" : "Hủy"}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#0B2F64] hover:bg-[#164282] active:bg-[#082247] text-white shadow-xs hover:shadow transition-all flex items-center gap-2 cursor-pointer"
          >
            {isInitialConfig ? (
              <>
                <span>Bắt đầu học</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LearnConfigModal;
