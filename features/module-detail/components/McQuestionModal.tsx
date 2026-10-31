import React, { useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Plus, Edit, X, Check } from "lucide-react";
import { McQuestionItem } from "@/types";
import { McFormData } from "../types";

interface McQuestionModalProps {
  editingMc: McQuestionItem | null;
  onClose: () => void;
  onSave: (data: McFormData) => void;
}

export function McQuestionModal({
  editingMc,
  onClose,
  onSave
}: McQuestionModalProps) {
  useBodyScrollLock(Boolean(editingMc));
  const [questionText, setQuestionText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [answer, setAnswer] = useState<number>(0);
  const [explanation, setExplanation] = useState("");

  const [prevEditingMc, setPrevEditingMc] = useState<McQuestionItem | null>(editingMc);

  if (editingMc !== prevEditingMc) {
    setPrevEditingMc(editingMc);
    if (editingMc) {
      setQuestionText(editingMc.question || "");
      setOptA(editingMc.options[0]?.replace(/^A\.\s*/i, "") || "");
      setOptB(editingMc.options[1]?.replace(/^B\.\s*/i, "") || "");
      setOptC(editingMc.options[2]?.replace(/^C\.\s*/i, "") || "");
      setOptD(editingMc.options[3]?.replace(/^D\.\s*/i, "") || "");
      setAnswer(editingMc.answer || 0);
      setExplanation(editingMc.explanation || "");
    }
  }

  if (!editingMc) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !optA.trim() || !optB.trim()) return;

    onSave({
      question: questionText.trim(),
      optA: optA.trim(),
      optB: optB.trim(),
      optC: optC.trim(),
      optD: optD.trim(),
      answer,
      explanation: explanation.trim()
    });
  };

  const isNew = editingMc.id === "new";

  return (
    <div className="positivus-modal-backdrop">
      <div className="positivus-modal-card" style={{ maxWidth: "520px" }}>
        <div className="modal-header">
          <span className="badge-title" style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.8rem" }}>
            {isNew ? <Plus size={14} /> : <Edit size={14} />}
            <span>{isNew ? "Thêm Câu Hỏi Trắc Nghiệm Mới" : "Chỉnh Sửa Câu Hỏi Trắc Nghiệm"}</span>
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
        <form onSubmit={handleSubmit} className="modal-body">
          <div style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Nội dung câu hỏi:</label>
            <textarea
              rows={3}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Ví dụ: The manager decided to ______ the meeting until tomorrow."
              className="positivus-input"
              style={{ width: "100%", padding: "8px", boxSizing: "border-box" }}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "10px" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>Đáp án A:</label>
              <input type="text" required value={optA} onChange={(e) => setOptA(e.target.value)} className="positivus-input" style={{ width: "100%", padding: "6px", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>Đáp án B:</label>
              <input type="text" required value={optB} onChange={(e) => setOptB(e.target.value)} className="positivus-input" style={{ width: "100%", padding: "6px", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>Đáp án C:</label>
              <input type="text" value={optC} onChange={(e) => setOptC(e.target.value)} className="positivus-input" style={{ width: "100%", padding: "6px", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700 }}>Đáp án D:</label>
              <input type="text" value={optD} onChange={(e) => setOptD(e.target.value)} className="positivus-input" style={{ width: "100%", padding: "6px", boxSizing: "border-box" }} />
            </div>
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Đáp án đúng:</label>
            <select
              value={answer}
              onChange={(e) => setAnswer(Number(e.target.value))}
              className="positivus-input"
              style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
            >
              <option value={0}>Đáp án A</option>
              <option value={1}>Đáp án B</option>
              <option value={2}>Đáp án C</option>
              <option value={3}>Đáp án D</option>
            </select>
          </div>
          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Lời giải thích chi tiết:</label>
            <textarea
              rows={4}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Nhập giải thích ngữ pháp, dịch nghĩa câu, phương pháp giải..."
              className="positivus-input"
              style={{ width: "100%", padding: "10px", fontSize: "0.85rem", lineHeight: 1.4, boxSizing: "border-box" }}
            />
          </div>
          <button
            type="submit"
            className="btn btn-lime btn-modal-action"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", width: "100%", padding: "8px" }}
          >
            <Check size={16} />
            <span>{isNew ? "Thêm Câu Hỏi Vào Học Phần" : "Lưu Cập Nhật Câu Hỏi"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
