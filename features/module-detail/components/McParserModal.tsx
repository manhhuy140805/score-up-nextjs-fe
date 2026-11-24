import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { FileText, X, Sparkles, Check, Copy, Rocket, FileSpreadsheet, Download, Upload } from "lucide-react";
import { parseExamExcelFile, downloadExamExcelTemplate } from "@/features/my-space/utils/excelParser";
import { ParsedExamItem } from "../types";

interface McParserModalProps {
  isOpen: boolean;
  rawExamText: string;
  parsedPreview: ParsedExamItem[];
  parserError: string;
  copiedExamPrompt: boolean;
  onClose: () => void;
  onChangeText: (text: string) => void;
  onCopyPrompt: () => void;
  onSave: () => void;
}

export function McParserModal({
  isOpen,
  rawExamText,
  parsedPreview,
  parserError,
  copiedExamPrompt,
  onClose,
  onChangeText,
  onCopyPrompt,
  onSave
}: McParserModalProps) {
  useBodyScrollLock(isOpen);

  const [isParsingFile, setIsParsingFile] = React.useState(false);
  const [fileMsg, setFileMsg] = React.useState<string | null>(null);
  const [isFileError, setIsFileError] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsingFile(true);
    setFileMsg(null);
    setIsFileError(false);
    try {
      const items = await parseExamExcelFile(file);
      if (!items || items.length === 0) {
        setIsFileError(true);
        setFileMsg("Không tìm thấy câu hỏi trắc nghiệm hợp lệ trong file!");
      } else {
        const formattedText = items
          .map((it, idx) => {
            const opts = it.options
              .map((opt, oIdx) => `(${["A", "B", "C", "D"][oIdx]}) ${opt}`)
              .join("\n");
            const ans = ["A", "B", "C", "D"][it.answer] || "A";
            const exp = it.explanation ? `\nExplanation: ${it.explanation}` : "";
            return `${idx + 1}. ${it.question}\n${opts}\nAnswer: ${ans}${exp}`;
          })
          .join("\n\n");
        onChangeText(rawExamText ? `${rawExamText.trim()}\n\n${formattedText}` : formattedText);
        setFileMsg(`Đã nhập thành công ${items.length} câu từ file!`);
      }
    } catch (err: any) {
      setIsFileError(true);
      setFileMsg(err?.message || "Lỗi khi đọc file Excel/CSV");
    } finally {
      setIsParsingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!isOpen) return null;

  return (
    <div className="positivus-modal-backdrop">
      <div className="positivus-modal-card" style={{ maxWidth: "580px" }}>
        <div className="modal-header">
          <span className="badge-title" style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.8rem" }}>
            <FileText size={14} />
            <span>Dán Đề Trắc Nghiệm TOEIC</span>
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
        <div className="modal-body">
          {/* EXCEL / CSV IMPORT BAR */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#F8FAFC",
              border: "1.5px solid #E2E8F0",
              borderRadius: "8px",
              padding: "8px 12px",
              marginBottom: "10px",
              gap: "10px",
              flexWrap: "wrap",
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <FileSpreadsheet size={16} color="#0D9488" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#334155" }}>
                Nhập từ Excel / CSV (.xlsx, .csv):
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                onClick={downloadExamExcelTemplate}
                style={{
                  padding: "4px 10px",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  backgroundColor: "#FFFFFF",
                  color: "#0F172A",
                  border: "1.5px solid #CBD5E1",
                  borderRadius: "6px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  transition: "all 0.15s ease",
                }}
                title="Tải file Excel mẫu câu hỏi trắc nghiệm"
              >
                <Download size={13} />
                <span>Mẫu .xlsx</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                style={{ display: "none" }}
                onChange={handleFileSelect}
              />

              <button
                type="button"
                disabled={isParsingFile}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  padding: "4px 10px",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  backgroundColor: "var(--color-lime)",
                  color: "var(--color-dark)",
                  border: "1.5px solid var(--color-dark)",
                  borderRadius: "6px",
                  cursor: isParsingFile ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  boxShadow: "0 1px 0 var(--color-dark)",
                  opacity: isParsingFile ? 0.7 : 1,
                }}
              >
                <Upload size={13} />
                <span>{isParsingFile ? "Đang đọc file..." : "Chọn file"}</span>
              </button>
            </div>
          </div>

          {fileMsg && (
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                padding: "6px 10px",
                borderRadius: "6px",
                marginBottom: "10px",
                backgroundColor: isFileError ? "#FEF2F2" : "#F0FDF4",
                color: isFileError ? "#DC2626" : "#16A34A",
                border: `1px solid ${isFileError ? "#FECACA" : "#BBF7D0"}`,
              }}
            >
              {fileMsg}
            </div>
          )}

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
                Chưa đúng định dạng? Dùng Prompt AI để chuyển đổi:
              </span>
            </div>

            <button
              type="button"
              onClick={onCopyPrompt}
              style={{
                padding: "5px 12px",
                fontSize: "0.76rem",
                fontWeight: 800,
                backgroundColor: copiedExamPrompt ? "var(--color-lime)" : "#F8FAFC",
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
              title="Sao chép Prompt mẫu để gửi cho ChatGPT / Gemini / Claude chuyển đổi đề thi sang định dạng chuẩn"
            >
              {copiedExamPrompt ? (
                <Check size={13} color="var(--color-dark)" />
              ) : (
                <Copy size={13} />
              )}
              <span>
                {copiedExamPrompt ? "Đã chép Prompt!" : "Sao chép Prompt AI"}
              </span>
            </button>
          </div>

          <textarea
            rows={8}
            value={rawExamText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={`101. Ms. Clara _______ the financial report before the board meeting tomorrow.\n(A) submit\n(B) will submit\n(C) submitted\n(D) submitting\nAnswer: B\nExplanation: Dấu hiệu 'tomorrow' chỉ thì tương lai đơn.`}
            className="positivus-input"
            style={{ width: "100%", padding: "10px", fontSize: "0.82rem", fontFamily: "monospace", boxSizing: "border-box" }}
          />
          {parserError && <p style={{ color: "#C00", fontSize: "0.78rem", margin: "4px 0 0" }}>{parserError}</p>}
          {parsedPreview.length > 0 && (
            <div style={{ marginTop: "8px", maxHeight: "120px", overflowY: "auto", background: "#F9F9FB", padding: "6px 10px", borderRadius: "6px", border: "1px solid #DDD" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#155724", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Check size={14} />
                <span>Đã nhận diện {parsedPreview.length} câu:</span>
              </span>
              {parsedPreview.map((p, i) => (
                <div key={i} style={{ fontSize: "0.75rem", borderBottom: "1px dashed #EEE", padding: "2px 0" }}>
                  <strong>Câu {i + 1}:</strong> {p.question} &bull; <span style={{ color: "#28A745" }}>Đáp án: {["A", "B", "C", "D"][p.answer]}</span>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            disabled={parsedPreview.length === 0}
            onClick={onSave}
            className="btn btn-lime btn-modal-action"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", width: "100%", marginTop: "12px", padding: "8px", opacity: parsedPreview.length === 0 ? 0.5 : 1 }}
          >
            <Rocket size={16} />
            <span>Lưu {parsedPreview.length} Câu Vào Học Phần</span>
          </button>
        </div>
      </div>
    </div>
  );
}
