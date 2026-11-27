import React, { useState, useMemo } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { X, Copy, Check, Sparkles, HelpCircle } from "lucide-react";
import { parseBatchVocabText, VocabDelimiter } from "@/features/module-detail/utils/parser";
import { TOEIC_PART_META } from "@/features/test-detail/utils/toeicExamHelpers";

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
  defaultPart?: number;
  onChangeDefaultPart?: (part: number) => void;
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
  defaultPart = 5,
  onChangeDefaultPart,
}: SmartParserModalProps) {
  useBodyScrollLock(isOpen);
  const [delimiter, setDelimiter] = useState<VocabDelimiter>("auto");

  const parsedCount = useMemo(() => {
    if (!isVocabTest || !rawParserText.trim()) return 0;
    const { items } = parseBatchVocabText(rawParserText, delimiter);
    return items.length;
  }, [rawParserText, delimiter, isVocabTest]);

  if (!isOpen) return null;

  const getPlaceholder = () => {
    if (!isVocabTest) {
      return `1. The manager decided to ______ the meeting until Friday.\nA. postpone\nB. postponement\nC. postponing\nD. postponed\nĐáp án: A\nGiải thích: Sau to là động từ nguyên mẫu.`;
    }
    if (delimiter === "tab") {
      return `collaborate\tv\tcộng tác, hợp tác\tWe need to collaborate with the team.\nefficient\tadj\tcó hiệu quả\tThe new software makes work efficient.\ndeadline\tn\thạn chót\tPlease submit before the deadline.`;
    }
    if (delimiter === "colon") {
      return `collaborate : v : cộng tác, hợp tác : We need to collaborate with the team.\nefficient : adj : có hiệu quả : The new software makes work efficient.\ndeadline : n : hạn chót : Please submit before the deadline.`;
    }
    return `collaborate - v - cộng tác, hợp tác - We need to collaborate with the team.\nefficient - adj - có hiệu quả - The new software makes work efficient.\ndeadline - n - hạn chót, kỳ hạn - Please submit before the deadline.`;
  };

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

          {/* DEFAULT PART SELECTOR FOR REAL EXAM */}
          {!isVocabTest && onChangeDefaultPart && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
                padding: "8px 12px",
                backgroundColor: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                marginBottom: "10px",
              }}
            >
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#334155" }}>
                Phần thi mặc định (Part 1–7):
              </span>
              <select
                value={defaultPart}
                onChange={(e) => onChangeDefaultPart(Number(e.target.value))}
                style={{
                  padding: "4px 10px",
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  borderRadius: "6px",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  color: "#0F172A",
                  cursor: "pointer",
                }}
              >
                {TOEIC_PART_META.map((meta) => (
                  <option key={meta.part} value={meta.part}>
                    Part {meta.part}: {meta.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* DELIMITER SELECTOR FOR VOCABULARY */}
          {isVocabTest && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
                padding: "8px 12px",
                backgroundColor: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                marginBottom: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#334155" }}>
                  Phân cách:
                </span>
                <div style={{ display: "inline-flex", gap: "4px" }}>
                  {(["auto", "dash", "tab", "colon"] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDelimiter(d)}
                      style={{
                        padding: "3px 8px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        borderRadius: "6px",
                        border: delimiter === d ? "1px solid #0B2F64" : "1px solid #CBD5E1",
                        backgroundColor: delimiter === d ? "#0B2F64" : "#FFFFFF",
                        color: delimiter === d ? "#FFFFFF" : "#475569",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {d === "auto" ? "Tự động" : d === "dash" ? "Gạch ngang (-)" : d === "tab" ? "Tab" : "Hai chấm (:)"}
                    </button>
                  ))}
                </div>
              </div>

              {parsedCount > 0 && (
                <span
                  style={{
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    color: "#047857",
                    backgroundColor: "#ECFDF5",
                    border: "1px solid #A7F3D0",
                    padding: "2px 8px",
                    borderRadius: "6px",
                  }}
                >
                  ✓ Đã nhận diện {parsedCount} từ
                </span>
              )}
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
              placeholder={getPlaceholder()}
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
