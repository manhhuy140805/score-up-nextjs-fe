// ============================================================
// POSITIVUS TOEIC - CLIENT IPA & PHONETICS ENGINE
// ============================================================

import { useState, useEffect } from "react";
import {
  getIpaForWord,
  cleanWordForLookup,
  normalizeIpaSymbols,
} from "@/services/ipa.service";

export { cleanWordForLookup, normalizeIpaSymbols };

// In-memory runtime cache for ultrafast 0ms re-lookups
const ipaMemoryCache: Record<string, string> = {
  "variant": "ˈveə.ri.ənt",
  "various": "ˈveə.ri.əs",
  "variable": "ˈveə.ri.ə.bl",
  "variation": "ˌveə.riˈeɪ.ʃn",
  "variety": "vəˈraɪ.ə.ti",
  "vary": "ˈveə.ri",
};

// Cache key prefix for localStorage
const CACHE_PREFIX = "scoreup_ipa_v2_";
const LEGACY_CACHE_PREFIX = "toeic_ipa_v5_";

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
      const raw = localStorage.getItem(`${CACHE_PREFIX}${clean}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Date.now() <= parsed.expiresAt) {
          ipaMemoryCache[clean] = parsed.ipa || "";
          return parsed.ipa || null;
        }
      }
      const legacyCached = localStorage.getItem(`${LEGACY_CACHE_PREFIX}${clean}`);
      if (legacyCached !== null) {
        ipaMemoryCache[clean] = legacyCached;
        return legacyCached || null;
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
    const ipa = await getIpaForWord(clean);
    if (ipa) {
      ipaMemoryCache[clean] = ipa;
      return ipa;
    } else {
      ipaMemoryCache[clean] = "";
      return null;
    }
  } catch {
    return null;
  }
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
