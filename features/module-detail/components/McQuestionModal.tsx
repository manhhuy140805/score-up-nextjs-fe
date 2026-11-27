import React, { useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Plus, Edit, X, Check, Sparkles } from "lucide-react";
import { McQuestionItem } from "@/types";
import { McFormData } from "../types";
import { generateDistractorsViaAi } from "@/services/ai.service";
import { TOEIC_PART_META } from "@/features/test-detail/utils/toeicExamHelpers";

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
  const [part, setPart] = useState<number>(5);
  const [passageTitle, setPassageTitle] = useState("");
  const [passage, setPassage] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [showAdvancedMedia, setShowAdvancedMedia] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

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
      setPart(typeof editingMc.part === "number" && editingMc.part >= 1 && editingMc.part <= 7 ? editingMc.part : 5);
      setPassageTitle(editingMc.passageTitle || "");
      setPassage(editingMc.passage || "");
      setImageUrl(editingMc.imageUrl || "");
      setAudioUrl(editingMc.audioUrl || "");
      setShowAdvancedMedia(Boolean(editingMc.passage || editingMc.imageUrl || editingMc.audioUrl));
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
      part,
      partName: `Part ${part}`,
      passageTitle: passageTitle.trim() || undefined,
      passage: passage.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      audioUrl: audioUrl.trim() || undefined,
      explanation: explanation.trim()
    });
  };

  const isNew = editingMc.id === "new";

  const handleGenerateAiDistractors = async () => {
    const currentOptions = [optA.trim(), optB.trim(), optC.trim(), optD.trim()];
    const correctWord = currentOptions[answer] || optA.trim();
    if (!correctWord || isGeneratingAi) return;

    setIsGeneratingAi(true);
    try {
      const distractors = await generateDistractorsViaAi({
        word: correctWord,
        exampleSentence: questionText.trim(),
      });

      if (distractors && distractors.length > 0) {
        let distractorIdx = 0;
        const newOptions = [...currentOptions];
        for (let i = 0; i < 4; i++) {
          if (i !== answer) {
            newOptions[i] = distractors[distractorIdx] || newOptions[i];
            distractorIdx++;
          }
        }
        setOptA(newOptions[0]);
        setOptB(newOptions[1]);
        setOptC(newOptions[2]);
        setOptD(newOptions[3]);
      }
    } catch (err) {
      console.error("Lỗi tạo đáp án bằng AI:", err);
    } finally {
      setIsGeneratingAi(false);
    }
  };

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
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
            <label style={{ fontSize: "0.82rem", fontWeight: 700 }}>4 lựa chọn đáp án:</label>
            <button
              type="button"
              onClick={handleGenerateAiDistractors}
              disabled={(!optA.trim() && !optB.trim() && !questionText.trim()) || isGeneratingAi}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "0.74rem",
                fontWeight: 700,
                color: "#059669",
                backgroundColor: "#ECFDF5",
                border: "1px solid #A7F3D0",
                borderRadius: "6px",
                padding: "3px 8px",
                cursor: (optA.trim() || optB.trim() || questionText.trim()) && !isGeneratingAi ? "pointer" : "not-allowed",
                opacity: (optA.trim() || optB.trim() || questionText.trim()) && !isGeneratingAi ? 1 : 0.6,
                transition: "all 0.15s ease",
              }}
              title="Tự động sinh 3 đáp án gây nhiễu cho câu hỏi dựa vào đáp án đúng và ngữ cảnh"
            >
              <Sparkles size={12} className={isGeneratingAi ? "animate-spin" : ""} />
              <span>{isGeneratingAi ? "Đang tạo AI..." : "Tạo đáp án bằng AI"}</span>
            </button>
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
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "10px" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Phần thi (TOEIC Part):</label>
              <select
                value={part}
                onChange={(e) => setPart(Number(e.target.value))}
                className="positivus-input"
                style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
              >
                {TOEIC_PART_META.map((meta) => (
                  <option key={meta.part} value={meta.part}>
                    Part {meta.part}: {meta.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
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
          </div>

          <div style={{ marginBottom: "10px" }}>
            <button
              type="button"
              onClick={() => setShowAdvancedMedia((prev) => !prev)}
              style={{
                fontSize: "0.76rem",
                fontWeight: 700,
                color: "#0B2F64",
                background: "transparent",
                border: "none",
                padding: 0,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              {showAdvancedMedia ? "Ẩn đoạn văn / Audio / Hình ảnh" : "+ Thêm đoạn văn / Audio / Hình ảnh (Part 1-4, 6, 7)"}
            </button>

            {showAdvancedMedia && (
              <div style={{ marginTop: "8px", padding: "10px", borderRadius: "8px", backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", display: "grid", gap: "8px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "3px" }}>Tiêu đề đoạn văn (nếu có):</label>
                  <input
                    type="text"
                    value={passageTitle}
                    onChange={(e) => setPassageTitle(e.target.value)}
                    placeholder="Ví dụ: Email / Notice / Questions 147-150"
                    className="positivus-input"
                    style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "3px" }}>Đoạn văn đọc hiểu (Part 6, 7):</label>
                  <textarea
                    rows={3}
                    value={passage}
                    onChange={(e) => setPassage(e.target.value)}
                    placeholder="Dán nội dung đoạn văn hoặc thư tín..."
                    className="positivus-input"
                    style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "3px" }}>URL Hình ảnh:</label>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="positivus-input"
                      style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "3px" }}>URL Audio:</label>
                    <input
                      type="text"
                      value={audioUrl}
                      onChange={(e) => setAudioUrl(e.target.value)}
                      placeholder="https://..."
                      className="positivus-input"
                      style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
                    />
                  </div>
                </div>
              </div>
            )}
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
