import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Zap, X, Sparkles, Check, Copy, Rocket } from "lucide-react";

interface BatchVocabModalProps {
  isOpen: boolean;
  batchText: string;
  batchError: string;
  copiedVocabPrompt: boolean;
  onClose: () => void;
  onChangeText: (text: string) => void;
  onCopyPrompt: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting?: boolean;
}

export function BatchVocabModal({
  isOpen,
  batchText,
  batchError,
  copiedVocabPrompt,
  onClose,
  onChangeText,
  onCopyPrompt,
  onSubmit,
  isSubmitting = false,
}: BatchVocabModalProps) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div className="positivus-modal-backdrop">
      <div className="positivus-modal-card" style={{ maxWidth: "480px" }}>
        <div className="modal-header">
          <span className="badge-title" style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.8rem" }}>
            <Zap size={14} />
            <span>Nhập Nhiều Từ Vựng</span>
          </span>
          <button
            className="modal-close-btn"
            onClick={onClose}
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "4px" }}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="modal-body">
          {/* AI PROMPT HELPER BANNER */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#FFFFFF",
              border: "1.5px solid #E2E8F0",
              borderRadius: "8px",
              padding: "8px 12px",
              marginBottom: "12px",
              gap: "10px",
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
              <Sparkles size={15} color="#4F46E5" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: "0.78rem", color: "#475569", fontWeight: 600 }}>
                Chưa đúng định dạng? Dùng Prompt AI để lọc từ:
              </span>
            </div>

            <button
              type="button"
              onClick={onCopyPrompt}
              style={{
                padding: "5px 12px",
                fontSize: "0.76rem",
                fontWeight: 800,
                backgroundColor: copiedVocabPrompt ? "var(--color-lime)" : "#F8FAFC",
                color: "var(--color-dark)",
                border: "1.5px solid var(--color-dark)",
                borderRadius: "6px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "5px",
                minWidth: "140px",
                height: "30px",
                boxShadow: "0 1px 0 var(--color-dark)",
                transition: "all 0.15s ease",
                flexShrink: 0,
                boxSizing: "border-box",
              }}
              title="Sao chép Prompt mẫu để gửi cho ChatGPT / Gemini / Claude chuyển đổi danh sách từ vựng sang định dạng chuẩn"
            >
              {copiedVocabPrompt ? (
                <Check size={13} color="var(--color-dark)" />
              ) : (
                <Copy size={13} />
              )}
              <span>
                {copiedVocabPrompt ? "Đã chép Prompt!" : "Sao chép Prompt AI"}
              </span>
            </button>
          </div>
          <textarea
            rows={7}
            value={batchText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={`collaborate - v - cộng tác, hợp tác - We need to collaborate with the marketing team. - Chúng ta cần hợp tác với đội ngũ tiếp thị.\nefficient - adj - có hiệu quả - The new software makes our work more efficient. - Phần mềm mới giúp công việc hiệu quả hơn.\ndeadline - n - hạn chót - Please submit before the deadline. - Vui lòng nộp trước thời hạn.`}
            className="w-full text-xs sm:text-sm font-mono text-slate-800 bg-slate-50/60 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all resize-y"
            style={{ width: "100%", padding: "12px 14px", lineHeight: "1.5", boxSizing: "border-box" }}
          />
          {batchError && <p style={{ color: "#C00", fontSize: "0.78rem", margin: "4px 0 0" }}>{batchError}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-lime btn-modal-action"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              width: "100%",
              marginTop: "12px",
              padding: "8px",
              opacity: isSubmitting ? 0.7 : 1,
              cursor: isSubmitting ? "not-allowed" : "pointer",
            }}
          >
            <Rocket size={16} className={isSubmitting ? "animate-pulse" : ""} />
            <span>{isSubmitting ? "Đang nạp từ & lấy IPA..." : "Lưu Vào Học Phần"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
