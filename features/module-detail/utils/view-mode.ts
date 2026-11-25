import { VocabularyItem } from "@/types";

export type VocabViewMode = "cards" | "table" | "compact";

export const VOCAB_VIEW_MODE_KEY = "scoreup_vocab_view_mode";

/**
 * Lấy chế độ xem từ vựng đã lưu trong localStorage (hoặc storage tùy chọn).
 * Mặc định trả về "cards" nếu chưa lưu hoặc không hợp lệ.
 */
export function getSavedVocabViewMode(storage?: Storage): VocabViewMode {
  const targetStorage = storage || (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!targetStorage) return "cards";

  try {
    const saved = targetStorage.getItem(VOCAB_VIEW_MODE_KEY);
    if (saved === "cards" || saved === "table" || saved === "compact") {
      return saved;
    }
  } catch {}

  return "cards";
}

/**
 * Lưu chế độ xem từ vựng vào localStorage.
 */
export function saveVocabViewMode(mode: VocabViewMode, storage?: Storage): void {
  const targetStorage = storage || (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!targetStorage) return;

  try {
    targetStorage.setItem(VOCAB_VIEW_MODE_KEY, mode);
  } catch {}
}

/**
 * Lọc danh sách từ vựng theo từ khóa tức thì trên cả 3 view modes.
 * Tìm kiếm không phân biệt hoa thường trên word, meaning, ipa, pos, example, exampleVi.
 */
export function filterVocabularies(vocabs: VocabularyItem[], searchTerm: string): VocabularyItem[] {
  if (!Array.isArray(vocabs)) return [];
  if (!searchTerm || !searchTerm.trim()) return vocabs;

  const term = searchTerm.toLowerCase().trim();
  return vocabs.filter((v) => {
    if (!v) return false;
    return (
      (v.word && v.word.toLowerCase().includes(term)) ||
      (v.meaning && v.meaning.toLowerCase().includes(term)) ||
      (v.ipa && v.ipa.toLowerCase().includes(term)) ||
      (v.pos && v.pos.toLowerCase().includes(term)) ||
      (v.example && v.example.toLowerCase().includes(term)) ||
      (v.exampleVi && v.exampleVi.toLowerCase().includes(term))
    );
  });
}
