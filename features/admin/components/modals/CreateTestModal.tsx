"use client";

import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  X,
  Sparkles,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Loader2,
  PlusCircle,
} from "lucide-react";
import { Question, CategoryItem } from "@/types";
import { parseCurrentRawText } from "../../utils/examParser";

interface CreateTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  categories: CategoryItem[];
  newTestTitle: string;
  setNewTestTitle: (v: string) => void;
  newTestDesc: string;
  setNewTestDesc: (v: string) => void;
  newTestCategory: string;
  setNewTestCategory: (v: string) => void;
  newTestType: "vocabulary" | "real_exam";
  setNewTestType: (v: "vocabulary" | "real_exam") => void;
  newTestRawText: string;
  setNewTestRawText: (v: string) => void;
  parsedPreviewQuestions: Question[];
  setParsedPreviewQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
  parserError: string;
  isCreatingTest: boolean;
  copiedExamPrompt: boolean;
  handleCopyExamPrompt: () => void;
  handleTestParsePreview: () => void;
}

export default function CreateTestModal({
  isOpen,
  onClose,
  onSubmit,
  categories,
  newTestTitle,
  setNewTestTitle,
  newTestDesc,
  setNewTestDesc,
  newTestCategory,
  setNewTestCategory,
  newTestType,
  setNewTestType,
  newTestRawText,
  setNewTestRawText,
  parsedPreviewQuestions,
  setParsedPreviewQuestions,
  parserError,
  isCreatingTest,
  copiedExamPrompt,
  handleCopyExamPrompt,
  handleTestParsePreview,
}: CreateTestModalProps) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-7 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
              <PlusCircle size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">
                {newTestType === "vocabulary"
                  ? "Tạo Bộ Từ Vựng Mới"
                  : "Tạo Đề Thi Mới Cho Thư Viện"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {newTestType === "vocabulary"
                  ? "Soạn thảo danh mục từ vựng hệ thống & Flashcard TOEIC"
                  : "Thiết lập bài thi TOEIC trắc nghiệm và câu hỏi luyện tập"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Đóng modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="space-y-4">
            {/* Tên bài thi / Tên bộ từ vựng */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                {newTestType === "vocabulary" ? "Tên bộ từ vựng" : "Tên bài thi"} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={newTestTitle}
                onChange={(e) => setNewTestTitle(e.target.value)}
                placeholder={
                  newTestType === "vocabulary"
                    ? "VD: Từ vựng TOEIC Công sở & Hợp đồng Thương mại"
                    : "VD: TOEIC Practice Test 2026 - Test 01 (Part 5)"
                }
                className="w-full h-10 px-3.5 text-xs bg-white border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] font-semibold text-slate-800 transition-all placeholder:text-slate-400 placeholder:font-normal"
                required
              />
            </div>

            {/* Grid 2 Cột: Danh mục & Phân loại */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Danh mục */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Danh mục
                </label>
                <select
                  value={newTestCategory}
                  onChange={(e) => setNewTestCategory(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] font-semibold text-slate-800 cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Loại bài thi / phân loại */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Phân loại
                </label>
                <select
                  value={newTestType}
                  onChange={(e) => {
                    const selectedType = e.target.value as "vocabulary" | "real_exam";
                    setNewTestType(selectedType);
                    if (newTestRawText.trim()) {
                      const res = parseCurrentRawText(newTestRawText, selectedType);
                      setParsedPreviewQuestions(res.questions);
                    }
                  }}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] font-semibold text-slate-800 cursor-pointer"
                >
                  <option value="real_exam">Đề thi TOEIC thực chiến</option>
                  <option value="vocabulary">Bộ từ vựng hệ thống</option>
                </select>
              </div>
            </div>

            {/* Mô tả */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                {newTestType === "vocabulary" ? "Mô tả bộ từ vựng" : "Mô tả đề thi"}
              </label>
              <textarea
                rows={2}
                value={newTestDesc}
                onChange={(e) => setNewTestDesc(e.target.value)}
                placeholder={
                  newTestType === "vocabulary"
                    ? "Mô tả chủ đề, ngữ cảnh sử dụng từ vựng..."
                    : "Mô tả mục tiêu, kiến thức trọng tâm bài thi..."
                }
                className="w-full p-3 text-xs bg-white border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-slate-800 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* SMART PARSER INPUT SECTION */}
            <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 sm:p-5 pt-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#0B2F64]" />
                  <span>
                    {newTestType === "vocabulary"
                      ? "Nhập từ vựng thông minh (Smart Parser)"
                      : "Nhập đề thi thông minh (Smart Parser)"}
                  </span>
                  <span className="text-rose-500">*</span>
                </label>

                <button
                  type="button"
                  onClick={handleTestParsePreview}
                  className="h-8 px-3 rounded-lg bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  <Sparkles size={12} className="text-amber-300" />
                  <span>
                    {newTestType === "vocabulary" ? "Phân tích từ vựng" : "Phân tích câu hỏi"}
                  </span>
                </button>
              </div>

              {/* AI PROMPT HELPER BANNER */}
              <div className="bg-white border border-slate-200/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles size={14} className="text-blue-600 shrink-0" />
                  <span className="text-xs text-slate-600 font-medium truncate">
                    {newTestType === "vocabulary"
                      ? "Chưa đúng định dạng? Sử dụng Prompt AI để chuyển đổi danh sách:"
                      : "Chưa có định dạng chuẩn? Sử dụng Prompt AI để chuyển đổi câu hỏi:"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyExamPrompt}
                  className={`h-8 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-2xs cursor-pointer ${
                    copiedExamPrompt
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80"
                  }`}
                  title="Sao chép Prompt mẫu để gửi cho ChatGPT / Claude / Gemini"
                >
                  {copiedExamPrompt ? (
                    <>
                      <Check size={13} className="text-emerald-600" />
                      <span>Đã chép Prompt!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Sao chép Prompt AI</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">
                {newTestType === "vocabulary"
                  ? "Dán danh sách từ vựng theo định dạng: [từ] - [loại từ: n/v/adj/adv] - [nghĩa tiếng Việt] - [câu ví dụ] - [dịch nghĩa ví dụ]"
                  : "Dán nội dung các câu hỏi theo định dạng chuẩn (hỗ trợ A. B. C. D. và Đáp án / Giải thích):"}
              </p>

              <textarea
                rows={6}
                value={newTestRawText}
                onChange={(e) => setNewTestRawText(e.target.value)}
                placeholder={
                  newTestType === "vocabulary"
                    ? `collaborate - v - cộng tác, hợp tác - We need to collaborate with the marketing team. - Chúng ta cần hợp tác với đội ngũ tiếp thị.\nefficient - adj - có hiệu quả, năng suất - The new software makes our work more efficient. - Phần mềm mới giúp công việc hiệu quả hơn.`
                    : `1. The committee decided to ______ the meeting until tomorrow.\nA. postpone\nB. postponement\nC. postponing\nD. postponed\nĐáp án: A\nGiải thích: Cần động từ nguyên mẫu sau to.`
                }
                className="w-full p-3.5 text-xs font-mono bg-white border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-slate-800 leading-relaxed transition-all placeholder:text-slate-400"
              />

              {/* PARSER ERROR MESSAGE */}
              {parserError && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{parserError}</span>
                </div>
              )}

              {/* PREVIEW QUESTIONS CONTAINER */}
              {parsedPreviewQuestions.length > 0 && (
                <div className="mt-3.5 rounded-xl border border-emerald-200 bg-white overflow-hidden shadow-2xs">
                  {/* Status Bar */}
                  <div className="flex items-center justify-between p-2.5 px-3 bg-emerald-50/80 border-b border-emerald-100">
                    <span className="inline-flex items-center gap-1.5 font-bold text-xs text-emerald-800">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                      <span>
                        {newTestType === "vocabulary"
                          ? `Đã nhận diện thành công ${parsedPreviewQuestions.length} từ vựng`
                          : `Đã nhận diện thành công ${parsedPreviewQuestions.length} câu hỏi`}
                      </span>
                    </span>
                    <span className="text-[11px] text-emerald-700 font-medium">
                      Kiểm tra danh sách bên dưới
                    </span>
                  </div>

                  {/* Scrollable Items */}
                  <div className="max-h-56 overflow-y-auto p-2 space-y-1.5 bg-slate-50/40">
                    {newTestType === "vocabulary"
                      ? parsedPreviewQuestions.map((q, idx) => {
                          const posBadgeStyle: Record<string, { bg: string; color: string; label: string }> = {
                            n: { bg: "bg-blue-50 text-blue-700 border-blue-200", color: "#1D4ED8", label: "Noun" },
                            v: { bg: "bg-emerald-50 text-emerald-700 border-emerald-200", color: "#15803D", label: "Verb" },
                            adj: { bg: "bg-amber-50 text-amber-800 border-amber-200", color: "#B45309", label: "Adj" },
                            adv: { bg: "bg-purple-50 text-purple-700 border-purple-200", color: "#7E22CE", label: "Adv" },
                          };
                          const posInfo = posBadgeStyle[q.pos || "n"] || {
                            bg: "bg-slate-100 text-slate-700 border-slate-200",
                            color: "#475569",
                            label: q.pos || "Word",
                          };

                          return (
                            <div
                              key={idx}
                              className="flex items-center justify-between bg-white border border-slate-200/80 rounded-lg p-2 px-3 text-xs gap-2.5 shadow-2xs"
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="text-[11px] font-bold text-slate-400 w-6 shrink-0">
                                  #{idx + 1}
                                </span>
                                <span className="font-bold text-slate-900 truncate">
                                  {q.word || q.question}
                                </span>
                                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border shrink-0 ${posInfo.bg}`}>
                                  {posInfo.label}
                                </span>
                                {q.ipa && (
                                  <span className="text-[11px] text-slate-500 font-mono bg-slate-100 px-1.5 py-0.2 rounded shrink-0">
                                    /{q.ipa}/
                                  </span>
                                )}
                                <span className="text-slate-600 truncate">
                                  : {q.meaning || q.explanation}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  const updated = parsedPreviewQuestions.filter((_, i) => i !== idx);
                                  setParsedPreviewQuestions(updated);
                                }}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                                title="Xóa từ này khỏi danh sách xem trước"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          );
                        })
                      : parsedPreviewQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            className="bg-white border border-slate-200/80 rounded-lg p-2.5 text-xs shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <div className="font-semibold text-slate-800">
                                <strong className="text-blue-700 font-bold">Câu {idx + 1}:</strong> {q.question}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = parsedPreviewQuestions.filter((_, i) => i !== idx);
                                  setParsedPreviewQuestions(updated);
                                }}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                                title="Xóa câu này khỏi danh sách xem trước"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5 p-2 bg-slate-50 rounded-md text-[11px] text-slate-600 mb-1.5">
                              {q.options.map((opt, optIdx) => {
                                const isCorrect = optIdx === q.answer;
                                return (
                                  <div
                                    key={optIdx}
                                    className={`truncate ${isCorrect ? "font-bold text-emerald-700" : "text-slate-600"}`}
                                  >
                                    {opt} {isCorrect && "✓"}
                                  </div>
                                );
                              })}
                            </div>

                            {q.explanation && (
                              <div className="text-[11px] text-slate-500 italic">
                                💡 {q.explanation}
                              </div>
                            )}
                          </div>
                        ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* MODAL ACTIONS */}
          <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isCreatingTest}
              className="h-10 px-5 rounded-xl bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isCreatingTest ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check size={15} />
                  <span>
                    {newTestType === "vocabulary" ? "Tạo và Lưu Bộ Từ Vựng" : "Tạo và Lưu Đề Thi"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
