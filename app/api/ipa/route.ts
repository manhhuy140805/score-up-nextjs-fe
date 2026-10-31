import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// In-memory server-side cache
const serverIpaCache: Record<string, string> = {
  "variant": "ˈveə.ri.ənt",
  "various": "ˈveə.ri.əs",
  "variable": "ˈveə.ri.ə.bl",
  "variation": "ˌveə.riˈeɪ.ʃn",
  "variety": "vəˈraɪ.ə.ti",
  "vary": "ˈveə.ri",
  "postpone": "pəʊstˈpəʊn",
  "applicant": "ˈæp.lɪ.kənt",
  "initiative": "ɪˈnɪʃ.ə.tɪv",
  "schedule": "ˈʃed.juːl",
  "contract": "ˈkɒn.trækt",
  "efficient": "ɪˈfɪʃ.nt",
  "conference": "ˈkɒn.fər.əns",
  "phenomenon": "fəˈnɒm.ɪ.nən",
  "a": "ə",
  "an": "æn",
  "the": "ðə",
  "at": "æt",
  "in": "ɪn",
  "on": "ɒn",
  "of": "əv",
  "to": "tuː",
  "for": "fɔːr",
  "with": "wɪð",
  "from": "frɒm",
  "by": "baɪ",
  "out": "aʊt",
  "front": "frʌnt",
  "desk": "desk",
  "board": "bɔːd",
  "papers": "ˈpeɪ.pəz",
  "screen": "skriːn",
  "look": "lʊk",
  "make": "meɪk",
  "phone": "fəʊn",
  "call": "kɔːl",
  "hold": "həʊld",
  "sit": "sɪt",
  "stand": "stænd",
  "discuss": "dɪˈskʌs",
  "something": "ˈsʌm.θɪŋ",
  "document": "ˈdɒk.jə.mənt"
};

/**
 * Standardize & normalize IPA symbols to Oxford / Cambridge Learners' Standard
 */
function cleanLearnerIpa(raw: string): string {
  if (!raw) return "";
  let s = raw.trim();

  // Strip outer slashes, brackets, whitespace
  s = s.replace(/^[\/\[\s]+|[\/\]\s]+$/g, "");

  // Convert rhotic / non-standard symbols
  s = s.replace(/ɹ/g, "r");
  s = s.replace(/ɛə/g, "eə");
  s = s.replace(/eɪə/g, "eɪ.ə");
  s = s.replace(/eəri/g, "eə.ri");
  s = s.replace(/ɫ/g, "l");

  // Fix misplaced stress marks (e.g. "v'ɛ" or "vˈe" -> "ˈve")
  s = s.replace(/^([bcdfghjklmnpqrstvwxyz]+)['ˈ]/i, "ˈ$1");
  s = s.replace(/([aeiouəɪʊeəaɪɔɪaʊəʊ])([bcdfghjklmnpqrstvwxyz]+)['ˈ]/gi, "$1.ˈ$2");
  s = s.replace(/'/g, "ˈ");

  // Fix unstressed suffixes that should use schwa /ə/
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
 * Fetch IPA from Free Dictionary API (Oxford/Wiktionary phonetics)
 */
async function fetchFromFreeDict(word: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
      headers: { "User-Agent": "PositivusToeic/1.0" },
      signal: AbortSignal.timeout(1500),
      next: { revalidate: 86400 }
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const entry = data[0];
        let phoneticText = "";

        if (entry.phonetic) {
          phoneticText = entry.phonetic;
        } else if (Array.isArray(entry.phonetics)) {
          // Look for UK or US phonetic
          const item = entry.phonetics.find((p: any) => p.text && p.text.trim());
          if (item) phoneticText = item.text;
        }

        if (phoneticText) {
          const cleaned = cleanLearnerIpa(phoneticText);
          if (cleaned) return cleaned;
        }
      }
    }
  } catch {
    // fallback
  }
  return null;
}

/**
 * Fetch IPA from English Wiktionary parsed wikitext
 */
async function fetchFromWiktionary(word: string): Promise<string | null> {
  try {
    const url = `https://en.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(word)}&prop=wikitext&format=json&origin=*`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(1500),
      next: { revalidate: 86400 }
    });
    if (res.ok) {
      const data = await res.json();
      const wikitext = data?.parse?.wikitext?.["*"];
      if (wikitext && typeof wikitext === "string") {
        // Find {{IPA|en|/.../}} or {{IPA|en|/.../|...}}
        const ipaMatches = wikitext.matchAll(/\{\{IPA\|en\|([^\}]+)\}\}/g);
        for (const m of ipaMatches) {
          const content = m[1];
          const parts = content.split("|");
          for (const p of parts) {
            if (p.includes("/") || p.includes("[")) {
              const cleaned = cleanLearnerIpa(p);
              if (cleaned && cleaned.length > 1) {
                return cleaned;
              }
            }
          }
        }
      }
    }
  } catch {
    // fallback
  }
  return null;
}

/**
 * Fetch IPA from Datamuse CMU Pronouncing API as last resort with proper phonetic post-processing
 */
async function fetchFromDatamuse(word: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&md=r&ipa=1&max=1`, {
      signal: AbortSignal.timeout(1500),
      next: { revalidate: 86400 }
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0].tags)) {
        const ipaTag = data[0].tags.find((t: string) => t.startsWith("ipa_pron:"));
        if (ipaTag) {
          const raw = ipaTag.replace("ipa_pron:", "");
          const cleaned = cleanLearnerIpa(raw);
          if (cleaned) return cleaned;
        }
      }
    }
  } catch {
    // fallback
  }
  return null;
}

async function resolveSingleWordIPA(w: string): Promise<string | null> {
  const clean = w.trim().toLowerCase().replace(/^[^a-z0-9]+/i, "").replace(/[^a-z0-9\-]+$/i, "");
  if (!clean) return null;
  if (serverIpaCache[clean]) return serverIpaCache[clean];

  let ipa = await fetchFromFreeDict(clean);
  if (!ipa) ipa = await fetchFromWiktionary(clean);
  if (!ipa) ipa = await fetchFromDatamuse(clean);

  if (ipa) {
    serverIpaCache[clean] = ipa;
  }
  return ipa;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawWord = searchParams.get("word") || "";
  const word = rawWord
    .trim()
    .toLowerCase()
    .replace(/^[^a-z0-9]+/i, "")
    .replace(/[^a-z0-9\-]+$/i, "");

  if (!word) {
    return NextResponse.json({ error: "Missing word" }, { status: 400 });
  }

  // 1. Check in-memory cache
  if (serverIpaCache[word]) {
    return NextResponse.json(
      { word, ipa: serverIpaCache[word], source: "cache" },
      { headers: { "Cache-Control": "public, s-maxage=604800, max-age=86400" } }
    );
  }

  // 2. Multi-word phrase support (e.g. "look at the screen", "make a phone call")
  if (word.includes(" ")) {
    const parts = word.split(/\s+/).filter(Boolean);
    if (parts.length > 1 && parts.length <= 6) {
      const ipaParts = await Promise.all(parts.map((p) => resolveSingleWordIPA(p)));
      if (ipaParts.every(Boolean)) {
        const combined = ipaParts.join(" ");
        serverIpaCache[word] = combined;
        return NextResponse.json(
          { word, ipa: combined, source: "composite" },
          { headers: { "Cache-Control": "public, s-maxage=604800, max-age=86400" } }
        );
      }
    }
  }

  // 3. Single word lookup
  const ipa = await resolveSingleWordIPA(word);

  if (ipa) {
    serverIpaCache[word] = ipa;
    return NextResponse.json(
      { word, ipa, source: "api" },
      { headers: { "Cache-Control": "public, s-maxage=604800, max-age=86400" } }
    );
  }

  // Negative cache to prevent repeated miss lookups
  serverIpaCache[word] = "";
  return NextResponse.json(
    { word, ipa: null },
    { status: 200, headers: { "Cache-Control": "public, s-maxage=86400, max-age=3600" } }
  );
}
