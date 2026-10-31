// ============================================================
// POSITIVUS TOEIC - CLIENT IPA & PHONETICS ENGINE
// ============================================================

import { useState, useEffect } from "react";

// In-memory runtime cache for ultrafast 0ms re-lookups
const ipaMemoryCache: Record<string, string> = {
  "variant": "ˈveə.ri.ənt",
  "various": "ˈveə.ri.əs",
  "variable": "ˈveə.ri.ə.bl",
  "variation": "ˌveə.riˈeɪ.ʃn",
  "variety": "vəˈraɪ.ə.ti",
  "vary": "ˈveə.ri"
};

// Cache key prefix for localStorage
const CACHE_PREFIX = "toeic_ipa_v5_";

/**
 * Intelligent clean word extractor for any raw vocabulary string
 */
export function cleanWordForLookup(raw: string): string {
  if (!raw) return "";
  let str = raw.trim();

  // 1. Strip choice prefix e.g. "A. postpone", "(B) delay", "1. postpone", "Câu 1: postpone"
  str = str.replace(/^(?:[A-D][\.\)]|\([A-D]\))\s*/i, "");
  str = str.replace(/^(?:(?:\d+[\.\)]|(?:câu|question)\s*\d+[:\.]?))\s*/i, "");

  // 2. Strip Vietnamese notes e.g. "postpone - trì hoãn", "postpone: trì hoãn", "postpone ➔ hoãn"
  str = str.replace(/[\-–—:➔=>].*$/, "");

  // 3. Strip part-of-speech annotations e.g. "(v)", "(noun)", "(adj)", "/n/", "[v]"
  str = str.replace(/\s*[\(\[\/][a-z\s,\.\/]+[\)\]\/]\s*$/i, "");

  // 4. Strip multiple choices separated by comma or slash e.g. "applicant/candidate" -> "applicant"
  if (str.includes("/")) {
    str = str.split("/")[0].trim();
  }
  if (str.includes(",")) {
    str = str.split(",")[0].trim();
  }

  // 5. Clean punctuation & lowercase
  str = str.toLowerCase().trim();
  str = str.replace(/^[^a-z0-9]+/i, "").replace(/[^a-z0-9\-]+$/i, "");

  return str;
}

/**
 * Clean & standardize raw phonetic IPA string while preserving syllable break dots
 */
export function normalizeIpaSymbols(rawIpa: string): string {
  if (!rawIpa) return "";
  let s = rawIpa.trim();

  // Strip outer slashes, brackets, whitespace
  s = s.replace(/^[\/\[\s]+|[\/\]\s]+$/g, "");

  // Convert non-standard / dialect symbols to standard learner IPA
  s = s.replace(/ɹ/g, "r");
  s = s.replace(/ɛə/g, "eə");
  s = s.replace(/eɪə/g, "eɪ.ə");
  s = s.replace(/eəri/g, "eə.ri");
  s = s.replace(/ɫ/g, "l");

  // Fix misplaced stress mark after initial consonants e.g. v'ɛ or vˈe -> ˈve
  s = s.replace(/^([bcdfghjklmnpqrstvwxyz]+)['ˈ]/i, "ˈ$1");
  s = s.replace(/([aeiouəɪʊeəaɪɔɪaʊəʊ])([bcdfghjklmnpqrstvwxyz]+)['ˈ]/gi, "$1.ˈ$2");
  s = s.replace(/'/g, "ˈ");

  // Fix unstressed endings that should use schwa /ə/
  s = s.replace(/iʌnt$/g, "i.ənt");
  s = s.replace(/ʌnt$/g, "ənt");
  s = s.replace(/ʌn$/g, "ən");
  s = s.replace(/ʌs$/g, "əs");
  s = s.replace(/ʌl$/g, "əl");
  s = s.replace(/ʌm$/g, "əm");

  // Clean up formatting of syllable dots and stress marks
  s = s.replace(/\.+/g, ".");
  s = s.replace(/^\.|\.$/g, "");
  s = s.replace(/\.ˈ/g, ".ˈ");
  s = s.replace(/ˈ\./g, "ˈ");
  s = s.replace(/ˈ+/g, "ˈ").trim();

  return s;
}

/**
 * Synchronous / instant IPA retrieval from cache (0ms)
 */
export function getInstantIPA(word: string): string | null {
  const clean = cleanWordForLookup(word);
  if (!clean) return null;

  // 1. In-memory runtime cache
  if (clean in ipaMemoryCache) {
    return ipaMemoryCache[clean] || null;
  }

  // 2. LocalStorage cache
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(`${CACHE_PREFIX}${clean}`);
      if (cached !== null) {
        ipaMemoryCache[clean] = cached;
        return cached || null;
      }
    } catch {}
  }

  return null;
}

/**
 * Asynchronously fetch IPA from our dedicated standard API endpoint
 */
export async function fetchWordIPA(word: string): Promise<string | null> {
  const clean = cleanWordForLookup(word);
  if (!clean) return null;

  // Check cache first
  if (clean in ipaMemoryCache) {
    return ipaMemoryCache[clean] || null;
  }

  const instant = getInstantIPA(clean);
  if (instant !== null) return instant;

  try {
    const res = await fetch(`/api/ipa?word=${encodeURIComponent(clean)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.ipa) {
        const normalized = normalizeIpaSymbols(data.ipa);
        ipaMemoryCache[clean] = normalized;
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(`${CACHE_PREFIX}${clean}`, normalized);
          } catch {}
        }
        return normalized;
      } else {
        // Negative cache: mark as resolved with no IPA so we don't query again
        ipaMemoryCache[clean] = "";
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(`${CACHE_PREFIX}${clean}`, "");
          } catch {}
        }
        return null;
      }
    }
  } catch {
    // network error fallback
  }

  return null;
}

/**
 * Custom React Hook for seamless, zero-config IPA resolution for any word
 */
export function useWordIPA(word?: string, fallbackIpa?: string) {
  const [ipa, setIpa] = useState<string | null>(() => {
    if (fallbackIpa !== undefined) {
      return fallbackIpa.trim() ? normalizeIpaSymbols(fallbackIpa) : null;
    }
    if (!word) return null;
    return getInstantIPA(word);
  });
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    // Nếu dữ liệu đã có trường fallbackIpa (dù rỗng hay có giá trị), không cần fetch
    if (fallbackIpa !== undefined) {
      setIpa(fallbackIpa.trim() ? normalizeIpaSymbols(fallbackIpa) : null);
      return;
    }
    if (!word) {
      setIpa(null);
      return;
    }

    const clean = cleanWordForLookup(word);
    if (!clean) {
      setIpa(null);
      return;
    }

    // Không tra từ điển đơn cho các câu hoặc cụm từ quá 3 từ
    if (clean.split(/\s+/).length > 3) {
      setIpa(null);
      return;
    }

    if (clean in ipaMemoryCache) {
      setIpa(ipaMemoryCache[clean] || null);
      return;
    }

    const instant = getInstantIPA(word);
    if (instant) {
      setIpa(instant);
      return;
    }
    if (clean in ipaMemoryCache && !ipaMemoryCache[clean]) {
      setIpa(null);
      return;
    }

    let isMounted = true;
    setLoading(true);

    fetchWordIPA(word)
      .then((res) => {
        if (isMounted) {
          setIpa(res || null);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [word, fallbackIpa]);

  return { ipa, loading };
}

/**
 * Text-To-Speech Pronunciation trigger
 */
export function speakWord(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = cleanWordForLookup(text) || text;
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech synthesis fallback
  }
}
