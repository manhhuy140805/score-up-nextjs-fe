/**
 * Phát âm tiếng Anh thông qua SpeechSynthesis của trình duyệt
 */
export function playSpeechAudio(
  text: string,
  rateOrLang: number | string = 1.0,
  rate: number = 1.0
): void {
  if (!text) return;
  if (typeof window === "undefined" || !window.speechSynthesis) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  if (typeof rateOrLang === "string") {
    utterance.lang = rateOrLang || "en-US";
    utterance.rate = typeof rate === "number" ? rate : 1.0;
  } else {
    utterance.lang = "en-US";
    utterance.rate = typeof rateOrLang === "number" ? rateOrLang : 1.0;
  }
  window.speechSynthesis.speak(utterance);
}

/**
 * Dừng phát âm thanh
 */
export function stopSpeechAudio(): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}
