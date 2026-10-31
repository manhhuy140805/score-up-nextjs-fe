import React from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Edit, X, Check } from "lucide-react";
import { Question } from "@/types";

interface EditQuestionModalProps {
  editingQ: Question | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  qText: string;
  setQText: (v: string) => void;
  optA: string;
  setOptA: (v: string) => void;
  optB: string;
  setOptB: (v: string) => void;
  optC: string;
  setOptC: (v: string) => void;
  optD: string;
  setOptD: (v: string) => void;
  qAnswer: number;
  setQAnswer: (v: number) => void;
  qExplanation: string;
  setQExplanation: (v: string) => void;
  qWord: string;
  setQWord: (v: string) => void;
  qPos: string;
  setQPos: (v: string) => void;
  qMeaning: string;
  setQMeaning: (v: string) => void;
}

export default function EditQuestionModal({
  editingQ,
  onClose,
  onSubmit,
  qText,
  setQText,
  optA,
  setOptA,
  optB,
  setOptB,
  optC,
  setOptC,
  optD,
  setOptD,
  qAnswer,
  setQAnswer,
  qExplanation,
  setQExplanation,
  qWord,
  setQWord,
  qPos,
  setQPos,
  qMeaning,
  setQMeaning,
}: EditQuestionModalProps) {
  useBodyScrollLock(Boolean(editingQ));

  if (!editingQ) return null;

  return (
    <div className="positivus-modal-backdrop">
      <div className="positivus-modal-card" style={{ maxWidth: "540px" }}>
        <div className="modal-header">
          <span
            className="badge-title"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "0.8rem",
            }}
          >
            <Edit size={14} />
            <span>Chỉnh Sửa Câu Hỏi Thư Viện</span>
          </span>
          <button
            className="modal-close-btn"
            onClick={onClose}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "4px",
            }}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="modal-body">
          <div style={{ marginBottom: "10px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.82rem",
                fontWeight: 700,
                marginBottom: "4px",
              }}
            >
              Nội dung câu hỏi:
            </label>
            <textarea
              rows={3}
              required
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              className="positivus-input"
              style={{
                width: "100%",
                padding: "8px",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Từ vựng / Loại từ (nếu có) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 80px 1fr",
              gap: "6px",
              marginBottom: "10px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                Từ vựng:
              </label>
              <input
                type="text"
                value={qWord}
                onChange={(e) => setQWord(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                Loại từ:
              </label>
              <input
                type="text"
                value={qPos}
                onChange={(e) => setQPos(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
                placeholder="n, v..."
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                Nghĩa tiếng Việt:
              </label>
              <input
                type="text"
                value={qMeaning}
                onChange={(e) => setQMeaning(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
              marginBottom: "10px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                }}
              >
                Đáp án A:
              </label>
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                }}
              >
                Đáp án B:
              </label>
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                }}
              >
                Đáp án C:
              </label>
              <input
                type="text"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                }}
              >
                Đáp án D:
              </label>
              <input
                type="text"
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                className="positivus-input"
                style={{
                  width: "100%",
                  padding: "6px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.82rem",
                fontWeight: 700,
                marginBottom: "4px",
              }}
            >
              Đáp án đúng:
            </label>
            <select
              value={qAnswer}
              onChange={(e) => setQAnswer(Number(e.target.value))}
              className="positivus-input"
              style={{
                width: "100%",
                padding: "6px",
                boxSizing: "border-box",
              }}
            >
              <option value={0}>Đáp án A</option>
              <option value={1}>Đáp án B</option>
              <option value={2}>Đáp án C</option>
              <option value={3}>Đáp án D</option>
            </select>
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.82rem",
                fontWeight: 700,
                marginBottom: "4px",
              }}
            >
              Lời giải thích chi tiết:
            </label>
            <textarea
              rows={4}
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              placeholder="Nhập giải thích ngữ pháp, dịch nghĩa câu, phương pháp giải..."
              className="positivus-input"
              style={{
                width: "100%",
                padding: "10px",
                fontSize: "0.85rem",
                lineHeight: 1.4,
                boxSizing: "border-box",
              }}
            />
          </div>

          <button
            type="submit"
            className="btn btn-lime btn-modal-action"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              width: "100%",
              padding: "8px",
            }}
          >
            <Check size={16} />
            <span>Lưu Cập Nhật Câu Hỏi</span>
          </button>
        </form>
      </div>
    </div>
  );
}
