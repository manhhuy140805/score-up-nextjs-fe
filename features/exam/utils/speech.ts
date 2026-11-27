import { playSpeechWithFallback, stopAllSpeechPlayback } from "@/lib/tts-player";

/**
 * Phát âm tiếng Anh qua Neural TTS Backend kèm cache & fallback Web Speech API tự động.
 */
export function playSpeechAudio(
  text: string,
  rateOrLang: number | string = 1.0,
  rate: number = 1.0
): void {
  if (!text || !text.trim()) return;

  const resolvedLang =
    typeof rateOrLang === "string" ? rateOrLang || "en-US" : "en-US";
  const resolvedRate =
    typeof rateOrLang === "string"
      ? typeof rate === "number"
        ? rate
        : 1.0
      : typeof rateOrLang === "number"
      ? rateOrLang
      : 1.0;

  void playSpeechWithFallback({
    text,
    lang: resolvedLang,
    rate: resolvedRate,
  });
}

/**
 * Dừng phát âm thanh ngay lập tức (hủy cả request TTS đang tải và SpeechSynthesis).
 */
export function stopSpeechAudio(): void {
  stopAllSpeechPlayback();
}
