"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Phone,
  MessageCircle,
  Mail,
  AlertCircle,
  MessageSquarePlus,
  Keyboard,
  Check,
  Star,
  Send,
  Clock,
  VolumeX,
  FileQuestion,
  Layout,
  HelpCircle,
} from "lucide-react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useAuth } from "@/context/AuthContext";

export type ScoryModalType = "contact" | "report" | "feedback" | "shortcuts" | null;

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// -------------------------------------------------------------
// 1. MODAL: LIÊN HỆ HỖ TRỢ
// -------------------------------------------------------------
export function ContactModal({ isOpen, onClose }: BaseModalProps) {
  useBodyScrollLock(isOpen);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsSubmitted(false);
      setPhoneNumber("");
      setNote("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRequestCallback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) return;
    setIsSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-[#0B2F64]">Liên hệ hỗ trợ</h3>
            <p className="text-xs text-slate-500 mt-0.5">Đội ngũ ScoreUp sẵn sàng hỗ trợ bạn</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Quick Channels */}
          <div className="grid grid-cols-3 gap-2.5">
            {/* Zalo */}
            <a
              href="https://zalo.me"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center text-center p-3 rounded-xl border border-slate-200/90 hover:border-blue-500 hover:bg-blue-50/40 transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                <MessageCircle className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs text-slate-800">Zalo OA</span>
              <span className="text-[10px] text-slate-400 mt-0.5">Hỗ trợ 24/7</span>
            </a>

            {/* Hotline */}
            <a
              href="tel:0987654321"
              className="flex flex-col items-center text-center p-3 rounded-xl border border-slate-200/90 hover:border-amber-500 hover:bg-amber-50/40 transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                <Phone className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs text-slate-800">Hotline</span>
              <span className="text-[10px] text-slate-400 mt-0.5">0987.654.321</span>
            </a>

            {/* Email */}
            <a
              href="mailto:support@scoreup.vn"
              className="flex flex-col items-center text-center p-3 rounded-xl border border-slate-200/90 hover:border-sky-500 hover:bg-sky-50/40 transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                <Mail className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs text-slate-800">Email</span>
              <span className="text-[10px] text-slate-400 mt-0.5">support@...</span>
            </a>
          </div>

          {/* Form tư vấn */}
          <div className="pt-2 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-800 mb-1">
              Yêu cầu tư vấn lộ trình học
            </h4>
            <p className="text-xs text-slate-500 mb-3">
              Để lại số điện thoại để nhận tư vấn chi tiết từ cố vấn học thuật.
            </p>

            {isSubmitted ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <Check className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                <p className="text-xs font-semibold text-slate-800">Đã tiếp nhận yêu cầu</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Chúng tôi sẽ liên hệ tới số {phoneNumber} sớm nhất.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRequestCallback} className="space-y-2.5">
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Số điện thoại của bạn"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0B2F64] transition-colors"
                />
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Mục tiêu điểm số hoặc câu hỏi (không bắt buộc)"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0B2F64] transition-colors"
                />
                <button
                  type="submit"
                  className="w-full py-2 bg-[#0B2F64] hover:bg-[#082247] text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Gửi yêu cầu
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. MODAL: BÁO CÁO SỰ CỐ / LỖI ĐỀ THI
// -------------------------------------------------------------
export function ReportModal({ isOpen, onClose }: BaseModalProps) {
  useBodyScrollLock(isOpen);
  const [reportType, setReportType] = useState<string>("audio");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsSubmitted(false);
      setDescription("");
      setReference("");
      setReportType("audio");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    setIsSubmitted(true);
  };

  const types = [
    { id: "audio", label: "Lỗi âm thanh", icon: VolumeX },
    { id: "answer", label: "Sai sót đáp án", icon: FileQuestion },
    { id: "ui", label: "Lỗi hiển thị", icon: Layout },
    { id: "other", label: "Vấn đề khác", icon: HelpCircle },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-[#0B2F64]">Báo cáo sự cố</h3>
            <p className="text-xs text-slate-500 mt-0.5">Phản ánh lỗi đề thi hoặc sự cố kỹ thuật</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {isSubmitted ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800">Đã gửi phản ánh thành công</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Ban học thuật sẽ đối soát và cập nhật sửa lỗi trong thời gian sớm nhất.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Category tabs */}
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">
                  Phân loại sự cố:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {types.map((t) => {
                    const Icon = t.icon;
                    const isSelected = reportType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setReportType(t.id)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition-all text-left ${
                          isSelected
                            ? "border-[#0B2F64] bg-slate-50 text-[#0B2F64]"
                            : "border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-[#0B2F64]" : "text-slate-400"}`} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reference */}
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">
                  Đề thi / Câu hỏi gặp lỗi (không bắt buộc):
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ví dụ: Đề ETS 2024 Test 1 - Câu 102"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0B2F64] transition-colors"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">
                  Mô tả lỗi gặp phải:
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả cụ thể sự cố để ScoreUp đối soát..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0B2F64] transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#0B2F64] hover:bg-[#082247] text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Gửi phản ánh
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. MODAL: GÓP Ý CẢI TIẾN SCOREUP
// -------------------------------------------------------------
export function FeedbackModal({ isOpen, onClose }: BaseModalProps) {
  useBodyScrollLock(isOpen);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackCategory, setFeedbackCategory] = useState("feature");
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsSubmitted(false);
      setRating(5);
      setFeedbackText("");
      setFeedbackCategory("feature");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setIsSubmitted(true);
  };

  const categories = [
    { id: "feature", label: "Tính năng mới" },
    { id: "tests", label: "Đề thi & Nội dung" },
    { id: "ui", label: "Giao diện & Tiện ích" },
    { id: "general", label: "Ý kiến khác" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-[#0B2F64]">Đóng góp ý kiến</h3>
            <p className="text-xs text-slate-500 mt-0.5">Chia sẻ phản hồi để ScoreUp ngày một tốt hơn</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {isSubmitted ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800">Cảm ơn đóng góp của bạn</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Mỗi ý kiến phản hồi đều giúp ScoreUp hoàn thiện trải nghiệm luyện thi tốt hơn.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Star Rating */}
              <div className="text-center py-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-slate-300 hover:scale-115 transition-transform"
                        aria-label={`${star} sao`}
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-slate-500">
                  {rating === 5 && "Rất hài lòng"}
                  {rating === 4 && "Hài lòng"}
                  {rating === 3 && "Bình thường"}
                  {rating === 2 && "Cần cải thiện"}
                  {rating === 1 && "Chưa hài lòng"}
                </span>
              </div>

              {/* Category */}
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">
                  Chủ đề góp ý:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setFeedbackCategory(c.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        feedbackCategory === c.id
                          ? "bg-[#0B2F64] text-white"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea */}
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">
                  Nội dung góp ý:
                </label>
                <textarea
                  required
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Chia sẻ suy nghĩ hoặc tính năng bạn mong muốn có trên ScoreUp..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0B2F64] transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#0B2F64] hover:bg-[#082247] text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Gửi đóng góp
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. MODAL: HƯỚNG DẪN & PHÍM TẮT THI THỬ
// -------------------------------------------------------------
export function ShortcutsModal({ isOpen, onClose }: BaseModalProps) {
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shortcuts = [
    { keys: ["A", "B", "C", "D"], label: "Chọn đáp án tương ứng" },
    { keys: ["←", "→"], label: "Chuyển câu trước / câu kế tiếp" },
    { keys: ["F"], label: "Gắn cờ (Flag) câu hỏi cần xem lại" },
    { keys: ["Space"], label: "Tạm dừng / Phát tiếp âm thanh bài nghe" },
  ];

  const timeStrategy = [
    { part: "Part 5 (30 câu)", time: "10 - 12 phút", tip: "Tối đa 25 - 30 giây/câu" },
    { part: "Part 6 (16 câu)", time: "8 - 10 phút", tip: "Đọc theo ngữ cảnh để chọn từ nối" },
    { part: "Part 7 (54 câu)", time: "50 - 55 phút", tip: "Ưu tiên thời gian cho đoạn kép và đoạn ba" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm text-[#0B2F64]">Phím tắt & Mẹo làm bài</h3>
            <p className="text-xs text-slate-500 mt-0.5">Thao tác nhanh và phân bổ thời gian hợp lý</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Shortcuts */}
          <div>
            <h4 className="text-xs font-semibold text-slate-800 mb-2">Phím tắt khi làm đề:</h4>
            <div className="space-y-1.5">
              {shortcuts.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-50 text-xs"
                >
                  <span className="text-slate-600">{item.label}</span>
                  <div className="flex items-center gap-1 shrink-0 ml-3">
                    {item.keys.map((k, kIdx) => (
                      <kbd
                        key={kIdx}
                        className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-medium text-[11px] text-slate-700 shadow-2xs"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Time allocation */}
          <div>
            <h4 className="text-xs font-semibold text-slate-800 mb-2">
              Phân bổ thời gian Reading (75 phút):
            </h4>
            <div className="space-y-1.5">
              {timeStrategy.map((s, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-slate-100 text-xs flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-slate-800">{s.part}</span>
                    <p className="text-[11px] text-slate-400 mt-0.5">{s.tip}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-medium rounded text-[11px] shrink-0 ml-2">
                    {s.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#0B2F64] hover:bg-[#082247] text-white text-xs font-semibold rounded-xl transition-colors"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
