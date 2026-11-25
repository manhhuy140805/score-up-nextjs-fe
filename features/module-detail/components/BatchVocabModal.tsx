import React, { useRef, useState, useMemo } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  Zap,
  X,
  Sparkles,
  Check,
  Copy,
  Rocket,
  FileSpreadsheet,
  Download,
  Upload,
} from "lucide-react";
import {
  parseVocabExcelFile,
  downloadVocabExcelTemplate,
} from "@/features/my-space/utils/excelParser";
import { parseBatchVocabText, VocabDelimiter } from "../utils/parser";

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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [fileMsg, setFileMsg] = useState("");
  const [isFileError, setIsFileError] = useState(false);
  const [delimiter, setDelimiter] = useState<VocabDelimiter>("auto");

  const parsedCount = useMemo(() => {
    if (!batchText.trim()) return 0;
    const { items } = parseBatchVocabText(batchText, delimiter);
    return items.length;
  }, [batchText, delimiter]);

  const getPlaceholder = () => {
    if (delimiter === "tab") {
      return `collaborate\tv\tcộng tác, hợp tác\tWe need to collaborate with the team.\nefficient\tadj\tcó hiệu quả\tThe new software makes work efficient.\ndeadline\tn\thạn chót\tPlease submit before the deadline.`;
    }
    if (delimiter === "colon") {
      return `collaborate : v : cộng tác, hợp tác : We need to collaborate with the team.\nefficient : adj : có hiệu quả : The new software makes work efficient.\ndeadline : n : hạn chót : Please submit before the deadline.`;
    }
    return `collaborate - v - cộng tác, hợp tác - We need to collaborate with the team. - Chúng ta cần hợp tác với đội ngũ.\nefficient - adj - có hiệu quả - The new software makes our work more efficient. - Phần mềm mới giúp công việc hiệu quả hơn.\ndeadline - n - hạn chót - Please submit before the deadline. - Vui lòng nộp trước thời hạn.`;
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingFile(true);
    setFileMsg("");
    setIsFileError(false);

    try {
      const items = await parseVocabExcelFile(file);
      if (items.length === 0) {
        setIsFileError(true);
        setFileMsg("Không tìm thấy từ vựng hợp lệ trong file Excel/CSV.");
        return;
      }

      const formattedText = items
        .map(
          (it) =>
            `${it.word} - ${it.pos || "n"} - ${it.meaning} - ${it.example || ""} - ${it.exampleVi || ""}`
        )
        .join("\n");

      onChangeText(batchText ? `${batchText.trim()}\n${formattedText}` : formattedText);
      setIsFileError(false);
      setFileMsg(`Đã trích xuất ${items.length} từ từ file "${file.name}"!`);
    } catch (err: any) {
      setIsFileError(true);
      setFileMsg(err?.message || "Đã xảy ra lỗi khi phân tích file Excel/CSV.");
    } finally {
      setIsParsingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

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
          {/* EXCEL / CSV IMPORT BAR */}
          <div className="flex items-center justify-between gap-2 p-2.5 mb-3 bg-slate-50 border border-slate-200/90 rounded-xl text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileSpreadsheet size={16} className="text-emerald-600 shrink-0" />
              <span className="font-semibold text-slate-700 truncate">Nhập từ tệp Excel / CSV:</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={downloadVocabExcelTemplate}
                className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                title="Tải tệp mẫu ScoreUp_Mau_Nhap_Tu_Vung.xlsx"
              >
                <Download size={12} />
                <span>Mẫu .xlsx</span>
              </button>

              <button
                type="button"
                disabled={isParsingFile}
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                <Upload size={12} className={isParsingFile ? "animate-bounce" : ""} />
                <span>{isParsingFile ? "Đang đọc..." : "Chọn file"}</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {fileMsg && (
            <div
              className={`p-2 mb-2 text-xs rounded-lg flex items-center gap-1.5 ${
                isFileError
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200"
              }`}
            >
              <Check size={13} className={isFileError ? "hidden" : "shrink-0"} />
              <span>{fileMsg}</span>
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
          {/* DELIMITER SELECTOR FOR VOCABULARY */}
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
                      border: delimiter === d ? "1.5px solid var(--color-dark)" : "1px solid #CBD5E1",
                      backgroundColor: delimiter === d ? "var(--color-lime)" : "#FFFFFF",
                      color: "var(--color-dark)",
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

          <textarea
            rows={7}
            value={batchText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={getPlaceholder()}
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
