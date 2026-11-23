/**
 * Types for Smart Multi-Meaning Dictionary Lookup & High-Accuracy Translation
 */

export type DictionaryPosCode =
  | "n"
  | "v"
  | "adj"
  | "adv"
  | "phrase"
  | "prep"
  | "conj"
  | "pron"
  | "interj";

export interface DictionaryAudioSources {
  us?: string;
  uk?: string;
}

export interface BackendDictionarySense {
  pos: string;
  posCode: string;
  definitionEn: string;
  definitionVi: string;
  examples: string[];
  synonyms?: string[];
}

export interface BackendDictionaryEntry {
  word: string;
  ipa?: string;
  audio: DictionaryAudioSources;
  senses: BackendDictionarySense[];
}

export interface DictionarySense {
  /** Từ loại: "Danh từ", "Động từ", "Tính từ", "Trạng từ", "Cụm từ", "Giới từ", v.v. */
  pos: string;
  /** Mã định danh từ loại chuẩn hóa */
  posCode?: DictionaryPosCode;
  /** Danh sách các nét nghĩa tiếng Việt */
  meanings: string[];
  /** Ví dụ ngữ cảnh ngắn gọn (nếu có) */
  examples?: string[];
  /** Từ đồng nghĩa (nếu có) */
  synonyms?: string[];
}

export interface DictionaryEntry {
  /** Từ vựng gốc đã chuẩn hóa (lowercase) */
  word: string;
  /** Phiên âm quốc tế IPA chuẩn Oxford / Cambridge */
  ipa?: string;
  /** Nguồn audio phát âm chuẩn US/UK */
  audio?: DictionaryAudioSources;
  /** Danh sách các nhóm nghĩa phân chia theo từng từ loại */
  senses: DictionarySense[];
  /** Nét nghĩa phù hợp nhất trong câu ngữ cảnh đang xét (nếu có) */
  contextMeaning?: string;
  /** Nguồn gốc dữ liệu tra cứu */
  source?: "module" | "local_dict" | "cache" | "ai_fallback" | "backend";
}

export interface DictionaryLookupRequest {
  word: string;
  sentence?: string;
}

export interface DictionaryLookupResponse {
  success: boolean;
  entry?: DictionaryEntry;
  error?: string;
}
