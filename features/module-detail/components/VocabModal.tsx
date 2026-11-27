import React, { useState, useEffect, useRef, useCallback } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Edit, Sparkles, X, Check, Wand2, Search } from "lucide-react";
import { VocabularyItem } from "@/types";
import { VocabFormData } from "../types";
import { generateEnglishDistractors } from "@/features/exam/utils/distractorGenerator";
import { generateDistractorsViaAi } from "@/services/ai.service";
import { fetchWordIPA, cleanWordForLookup } from "@/lib/ipa";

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
  const [ipa, setIpa] = useState("");
  const [meaning, setMeaning] = useState("");
  const [example, setExample] = useState("");
  const [distractor1, setDistractor1] = useState("");
  const [distractor2, setDistractor2] = useState("");
  const [distractor3, setDistractor3] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isLoadingIpa, setIsLoadingIpa] = useState(false);

  const [prevVocab, setPrevVocab] = useState<VocabularyItem | null>(editingVocab);
  const [prevIsOpen, setPrevIsOpen] = useState<boolean>(isOpen);

  const hasUserEditedIpaRef = useRef(false);
  const lookupSeqRef = useRef(0);
  const isOpenRef = useRef(isOpen);
  const ipaRef = useRef(ipa);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    ipaRef.current = ipa;
  }, [ipa]);

  useEffect(() => {
    hasUserEditedIpaRef.current = false;
    lookupSeqRef.current += 1;
  }, [editingVocab, isOpen]);

  if (editingVocab !== prevVocab || isOpen !== prevIsOpen) {
    setPrevVocab(editingVocab);
    setPrevIsOpen(isOpen);
    if (editingVocab) {
      setWord(editingVocab.word || "");
      setPos(editingVocab.pos || "n");
      setIpa(editingVocab.ipa || "");
      setMeaning(editingVocab.meaning || "");
      setExample(editingVocab.example || "");
      setDistractor1(editingVocab.distractors?.[0] || "");
      setDistractor2(editingVocab.distractors?.[1] || "");
      setDistractor3(editingVocab.distractors?.[2] || "");
    } else {
      setWord("");
      setPos("n");
      setIpa("");
      setMeaning("");
      setExample("");
      setDistractor1("");
      setDistractor2("");
      setDistractor3("");
    }
  }

  const runAutoLookupIpa = useCallback(async (rawWord: string) => {
    const trimmed = rawWord.trim();
    const clean = cleanWordForLookup(trimmed);
    if (!trimmed || !clean || clean.split(/\s+/).length > 3) return;
    if (hasUserEditedIpaRef.current || ipaRef.current.trim().length > 0) return;

    const seq = ++lookupSeqRef.current;
    setIsLoadingIpa(true);
    try {
      const foundIpa = await fetchWordIPA(trimmed);
      if (
        !isOpenRef.current ||
        lookupSeqRef.current !== seq ||
        hasUserEditedIpaRef.current ||
        ipaRef.current.trim().length > 0
      ) {
        return;
      }
      if (foundIpa) {
        setIpa(foundIpa);
      }
    } catch (err) {
      console.warn("Lỗi tự động tra cứu IPA:", err);
    } finally {
      if (lookupSeqRef.current === seq) {
        setIsLoadingIpa(false);
      }
    }
  }, []);

  // Tự động tra IPA sau 450ms nếu người dùng gõ từ mới và ô IPA đang trống
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = word.trim();
    if (!trimmed || ipa.trim() || hasUserEditedIpaRef.current) return;

    const timer = setTimeout(() => {
      void runAutoLookupIpa(trimmed);
    }, 450);

    return () => {
      clearTimeout(timer);
    };
  }, [isOpen, word, ipa, runAutoLookupIpa]);

  useEffect(() => {
    if (!isOpen) {
      lookupSeqRef.current += 1;
      setIsLoadingIpa(false);
    }
    return () => {
      lookupSeqRef.current += 1;
    };
  }, [isOpen]);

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

  const handleGenerateAiDistractors = async () => {
    if (!word.trim() || isGeneratingAi) return;
    setIsGeneratingAi(true);
    try {
      const results = await generateDistractorsViaAi({
        word: word.trim(),
        partOfSpeech: pos,
        exampleSentence: example.trim(),
      });
      if (results && results.length > 0) {
        setDistractor1(results[0] || "");
        setDistractor2(results[1] || "");
        setDistractor3(results[2] || "");
      }
    } catch (err) {
      console.error("Lỗi tạo đáp án bằng AI:", err);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleLookupIpa = async () => {
    if (!word.trim() || isLoadingIpa) return;
    const seq = ++lookupSeqRef.current;
    setIsLoadingIpa(true);
    try {
      const foundIpa = await fetchWordIPA(word.trim());
      if (isOpenRef.current && lookupSeqRef.current === seq && foundIpa) {
        hasUserEditedIpaRef.current = false;
        setIpa(foundIpa);
      }
    } catch (err) {
      console.warn("Lỗi tra cứu IPA:", err);
    } finally {
      if (lookupSeqRef.current === seq) {
        setIsLoadingIpa(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !meaning.trim()) return;

    const distractorsList = [distractor1.trim(), distractor2.trim(), distractor3.trim()].filter(Boolean);

    onSave({
      word: word.trim(),
      pos,
      ipa: ipa.trim(),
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
              onBlur={() => {
                void runAutoLookupIpa(word);
              }}
              placeholder="Ví dụ: collaborate"
              className="positivus-input"
              style={{ width: "100%", padding: "8px 12px", boxSizing: "border-box" }}
            />
          </div>
          {/* PHIÊN ÂM IPA & TRA CỨU TỰ ĐỘNG */}
          <div style={{ marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 700 }}>Phiên âm IPA:</label>
              <button
                type="button"
                onClick={handleLookupIpa}
                disabled={!word.trim() || isLoadingIpa}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  color: "#2563EB",
                  backgroundColor: "#EFF6FF",
                  border: "1px solid #BFDBFE",
                  borderRadius: "6px",
                  padding: "3px 8px",
                  cursor: word.trim() && !isLoadingIpa ? "pointer" : "not-allowed",
                  opacity: word.trim() && !isLoadingIpa ? 1 : 0.6,
                }}
                title="Tự động tra cứu phiên âm quốc tế IPA từ từ điển"
              >
                <Search size={12} />
                <span>{isLoadingIpa ? "Đang tra..." : "Tra cứu IPA"}</span>
              </button>
            </div>
            <input
              type="text"
              value={ipa}
              onChange={(e) => {
                const next = e.target.value;
                hasUserEditedIpaRef.current = next.trim().length > 0;
                setIpa(next);
              }}
              placeholder="VD: /kəˈlæb.ə.reɪt/ hoặc kəˈlæb.ə.reɪt"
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
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <button
                  type="button"
                  onClick={handleGenerateAiDistractors}
                  disabled={!word.trim() || isGeneratingAi}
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
                    cursor: word.trim() && !isGeneratingAi ? "pointer" : "not-allowed",
                    opacity: word.trim() && !isGeneratingAi ? 1 : 0.6,
                    transition: "all 0.15s ease",
                  }}
                  title="Tự động sinh 3 đáp án gây nhiễu chuẩn ngữ pháp TOEIC qua AI Backend"
                >
                  <Sparkles size={12} className={isGeneratingAi ? "animate-spin" : ""} />
                  <span>{isGeneratingAi ? "Đang tạo AI..." : "Tạo đáp án bằng AI"}</span>
                </button>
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
                    transition: "all 0.15s ease",
                  }}
                  title="Tự động tìm kiếm các từ nhìn hao hao trong từ điển"
                >
                  <Wand2 size={12} />
                  <span>Gợi ý từ điển</span>
                </button>
              </div>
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
