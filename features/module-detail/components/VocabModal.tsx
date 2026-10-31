import React, { useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Edit, Sparkles, X, Check, Wand2 } from "lucide-react";
import { VocabularyItem } from "@/types";
import { VocabFormData } from "../types";
import { generateEnglishDistractors } from "@/features/exam/utils/distractorGenerator";

interface VocabModalProps {
  isOpen: boolean;
  editingVocab: VocabularyItem | null;
  onClose: () => void;
  onSave: (data: VocabFormData) => void;
  existingWords?: string[];
}

export function VocabModal({
  isOpen,
  editingVocab,
  onClose,
  onSave,
  existingWords = [],
}: VocabModalProps) {
  useBodyScrollLock(isOpen);
  const [word, setWord] = useState("");
  const [pos, setPos] = useState("n");
  const [meaning, setMeaning] = useState("");
  const [example, setExample] = useState("");
  const [distractor1, setDistractor1] = useState("");
  const [distractor2, setDistractor2] = useState("");
  const [distractor3, setDistractor3] = useState("");

  const [prevVocab, setPrevVocab] = useState<VocabularyItem | null>(editingVocab);
  const [prevIsOpen, setPrevIsOpen] = useState<boolean>(isOpen);

  if (editingVocab !== prevVocab || isOpen !== prevIsOpen) {
    setPrevVocab(editingVocab);
    setPrevIsOpen(isOpen);
    if (editingVocab) {
      setWord(editingVocab.word || "");
      setPos(editingVocab.pos || "n");
      setMeaning(editingVocab.meaning || "");
      setExample(editingVocab.example || "");
      setDistractor1(editingVocab.distractors?.[0] || "");
      setDistractor2(editingVocab.distractors?.[1] || "");
      setDistractor3(editingVocab.distractors?.[2] || "");
    } else {
      setWord("");
      setPos("n");
      setMeaning("");
      setExample("");
      setDistractor1("");
      setDistractor2("");
      setDistractor3("");
    }
  }

  if (!isOpen) return null;

  const handleAutoSuggestDistractors = () => {
    if (!word.trim()) return;
    const suggestions = generateEnglishDistractors(word.trim(), pos, existingWords);
    if (suggestions.length > 0) {
      setDistractor1(suggestions[0] || "");
      setDistractor2(suggestions[1] || "");
      setDistractor3(suggestions[2] || "");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !meaning.trim()) return;

    const distractorsList = [distractor1.trim(), distractor2.trim(), distractor3.trim()].filter(Boolean);

    onSave({
      word: word.trim(),
      pos,
      meaning: meaning.trim(),
      example: example.trim(),
      exampleVi:
        editingVocab && editingVocab.example?.trim() === example.trim()
          ? editingVocab.exampleVi
          : undefined,
      distractors: distractorsList.length > 0 ? distractorsList : undefined,
    });
  };

  return (
    <div className="positivus-modal-backdrop">
      <div className="positivus-modal-card" style={{ maxWidth: "480px" }}>
        <div
          className="modal-header"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            marginBottom: "16px",
          }}
        >
          <span
            className="badge-title"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.82rem",
              fontWeight: 800,
            }}
          >
            {editingVocab ? <Edit size={14} /> : <Sparkles size={14} />}
            <span>{editingVocab ? "SỬA TỪ VỰNG" : "THÊM TỪ VỰNG MỚI"}</span>
          </span>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px",
              borderRadius: "8px",
              border: "1px solid #E2E8F0",
              backgroundColor: "#FFFFFF",
              color: "#64748B",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            aria-label="Đóng form"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          <div style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Từ tiếng Anh:</label>
            <input
              type="text"
              required
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Ví dụ: collaborate"
              className="positivus-input"
              style={{ width: "100%", padding: "8px 12px", boxSizing: "border-box" }}
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Loại từ:</label>
            <select
              value={pos}
              onChange={(e) => setPos(e.target.value)}
              className="positivus-input"
              style={{ width: "100%", padding: "8px 12px", boxSizing: "border-box" }}
            >
              <option value="n">Noun (Danh từ)</option>
              <option value="v">Verb (Động từ)</option>
              <option value="adj">Adjective (Tính từ)</option>
              <option value="adv">Adverb (Trạng từ)</option>
            </select>
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Nghĩa tiếng Việt:</label>
            <input
              type="text"
              required
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="Ví dụ: cộng tác, hợp tác"
              className="positivus-input"
              style={{ width: "100%", padding: "8px 12px", boxSizing: "border-box" }}
            />
          </div>
          {/* 3 ĐÁP ÁN GÂY NHIỄU (DISTRACTORS) */}
          <div style={{ marginBottom: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--color-dark)" }}>
                3 đáp án tiếng Anh gây nhiễu (tùy chọn):
              </label>
              <button
                type="button"
                onClick={handleAutoSuggestDistractors}
                disabled={!word.trim()}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  color: "#4F46E5",
                  backgroundColor: "#EEF2FF",
                  border: "1px solid #C7D2FE",
                  borderRadius: "6px",
                  padding: "3px 8px",
                  cursor: word.trim() ? "pointer" : "not-allowed",
                  opacity: word.trim() ? 1 : 0.6,
                  transition: "all 0.15s ease"
                }}
                title="Tự động tìm kiếm các từ nhìn hao hao, cùng họ từ hoặc dễ nhầm lẫn trong đề thi TOEIC"
              >
                <Wand2 size={12} />
                <span>Gợi ý tự động</span>
              </button>
            </div>
            <p style={{ fontSize: "0.73rem", color: "#64748B", margin: "0 0 6px 0", lineHeight: 1.35 }}>
              Gợi ý từ điển các từ dễ nhầm lẫn (look-alikes/confusables), cùng từ loại và hạn chế từ chung họ để làm bẫy trắc nghiệm chất lượng.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
              <div>
                <input
                  type="text"
                  value={distractor1}
                  onChange={(e) => setDistractor1(e.target.value)}
                  placeholder="Nhiễu 1 (vd: assess)"
                  className="positivus-input"
                  style={{ width: "100%", padding: "7px 10px", fontSize: "0.82rem", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <input
                  type="text"
                  value={distractor2}
                  onChange={(e) => setDistractor2(e.target.value)}
                  placeholder="Nhiễu 2 (vd: excess)"
                  className="positivus-input"
                  style={{ width: "100%", padding: "7px 10px", fontSize: "0.82rem", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <input
                  type="text"
                  value={distractor3}
                  onChange={(e) => setDistractor3(e.target.value)}
                  placeholder="Nhiễu 3 (vd: asset)"
                  className="positivus-input"
                  style={{ width: "100%", padding: "7px 10px", fontSize: "0.82rem", boxSizing: "border-box" }}
                />
              </div>
            </div>
          </div>
          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "4px" }}>Ví dụ tiếng Anh (tùy chọn):</label>
            <input
              type="text"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="Ví dụ: We need to collaborate with the team."
              className="positivus-input"
              style={{ width: "100%", padding: "8px 12px", boxSizing: "border-box" }}
            />
          </div>
          <button
            type="submit"
            className="btn btn-lime btn-modal-action"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", width: "100%", padding: "8px" }}
          >
            <Check size={16} />
            <span>{editingVocab ? "Lưu Cập Nhật" : "Thêm Vào Học Phần"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
