import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { X, Copy, Check, Sparkles } from "lucide-react";

interface SmartParserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isVocabTest: boolean;
  copiedPrompt: boolean;
  onCopyPrompt: () => void;
  parserError: string;
  rawParserText: string;
  setRawParserText: (v: string) => void;
  clearError: () => void;
  isSubmitting?: boolean;
}

export default function SmartParserModal({
  isOpen,
  onClose,
  onSubmit,
  isVocabTest,
  copiedPrompt,
  onCopyPrompt,
  parserError,
  rawParserText,
  setRawParserText,
  clearError,
  isSubmitting = false,
}: SmartParserModalProps) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div className="positivus-modal-backdrop">
      <div className="positivus-modal-card" style={{ maxWidth: "580px", width: "95%" }}>
        {/* HEADER */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "16px",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#0F172A" }}>
              {isVocabTest ? "Thêm nhiều từ vựng" : "Dán đề thi thông minh"}
            </h3>
            <p style={{ margin: "3px 0 0", fontSize: "0.8rem", color: "#64748B" }}>
              {isVocabTest
                ? "Định dạng mỗi dòng: [từ] - [loại từ] - [nghĩa] - [ví dụ]"
                : "Dán câu hỏi trắc nghiệm kèm 4 lựa chọn A, B, C, D"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              border: "1px solid #E2E8F0",
              backgroundColor: "#FFFFFF",
              color: "#64748B",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          {/* AI PROMPT SHORTCUT */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 12px",
              backgroundColor: "#F8FAFC",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              marginBottom: "12px",
            }}
          >
            <span style={{ fontSize: "0.78rem", color: "#475569" }}>
              Tạo dữ liệu nhanh bằng ChatGPT / Gemini?
            </span>
            <button
              type="button"
              onClick={onCopyPrompt}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                fontSize: "0.75rem",
                fontWeight: 600,
                color: copiedPrompt ? "#059669" : "#2563EB",
                backgroundColor: copiedPrompt ? "#ECFDF5" : "#EFF6FF",
                border: copiedPrompt ? "1px solid #A7F3D0" : "1px solid #BFDBFE",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedPrompt ? "Đã sao chép!" : "Sao chép Prompt AI"}</span>
            </button>
          </div>

          {/* PARSER ERROR ALERT */}
          {parserError && (
            <div
              style={{
                padding: "8px 12px",
                backgroundColor: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: "8px",
                color: "#DC2626",
                fontSize: "0.8rem",
                marginBottom: "10px",
                fontWeight: 600,
              }}
            >
              {parserError}
            </div>
          )}

          {/* TEXTAREA */}
          <div style={{ marginBottom: "16px" }}>
            <textarea
              rows={8}
              required
              value={rawParserText}
              onChange={(e) => {
                setRawParserText(e.target.value);
                clearError();
              }}
              placeholder={
                isVocabTest
                  ? `collaborate - v - cộng tác, hợp tác - We need to collaborate with the team.\nefficient - adj - có hiệu quả - The new software makes work efficient.\ndeadline - n - hạn chót, kỳ hạn - Please submit before the deadline.`
                  : `1. The manager decided to ______ the meeting until Friday.\nA. postpone\nB. postponement\nC. postponing\nD. postponed\nĐáp án: A\nGiải thích: Sau to là động từ nguyên mẫu.`
              }
              className="w-full text-xs sm:text-sm font-mono text-slate-800 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all resize-y"
              style={{
                width: "100%",
                padding: "12px 14px",
                lineHeight: "1.55",
                boxSizing: "border-box",
                minHeight: "180px",
              }}
            />
          </div>

          {/* FOOTER ACTIONS */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "10px",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "8px 16px",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: "#64748B",
                backgroundColor: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              Hủy
            </button>

            <button
              type="submit"
              disabled={!rawParserText.trim() || isSubmitting}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 18px",
                fontSize: "0.82rem",
                fontWeight: 700,
                backgroundColor: rawParserText.trim() && !isSubmitting ? "var(--color-primary)" : "#94A3B8",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "8px",
                cursor: rawParserText.trim() && !isSubmitting ? "pointer" : "not-allowed",
                boxShadow: "0 1px 2px rgba(0, 0, 0, 0.08)",
                transition: "all 0.15s ease",
              }}
            >
              <Sparkles size={14} className={isSubmitting ? "animate-pulse" : ""} />
              <span>
                {isSubmitting
                  ? "Đang nạp từ & lấy IPA..."
                  : isVocabTest
                  ? "Thêm vào học phần"
                  : "Thêm vào đề thi"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
