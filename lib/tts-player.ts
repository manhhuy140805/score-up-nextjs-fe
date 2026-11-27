import { synthesizeSpeechBlob, normalizeTtsText } from "@/services/tts.service";

export interface PlaySpeechOptions {
  text: string;
  rate?: number;
  lang?: string;
  voice?: string;
  sessionScope?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export type PlaybackOutcome = "tts" | "webspeech" | "aborted" | "noop";

let playbackToken = 0;
let activeAbortController: AbortController | null = null;
let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeOnEndCallback: (() => void) | null = null;

function clampPlaybackRate(rate?: number): number {
  if (typeof rate !== "number" || Number.isNaN(rate)) return 1.0;
  return Math.min(2.0, Math.max(0.5, rate));
}

function getSpeechSynthesisApi(): SpeechSynthesis | null {
  if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis) {
    return window.speechSynthesis;
  }
  const globalSynth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  return globalSynth || null;
}

function getUtteranceConstructor(): typeof SpeechSynthesisUtterance | null {
  if (typeof SpeechSynthesisUtterance !== "undefined") {
    return SpeechSynthesisUtterance;
  }
  return globalThis.SpeechSynthesisUtterance || null;
}

function getAudioConstructor(): typeof Audio | null {
  if (typeof window !== "undefined" && window.Audio) {
    return window.Audio;
  }
  if (typeof Audio !== "undefined") {
    return Audio;
  }
  return globalThis.Audio || null;
}

/**
 * Chọn giọng đọc Web Speech API tự nhiên nhất sẵn có trên trình duyệt.
 */
export function selectPreferredSpeechVoice(
  voices: SpeechSynthesisVoice[],
  lang: string = "en-US"
): SpeechSynthesisVoice | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const targetLang = (lang || "en-US").toLowerCase();

  if (targetLang.startsWith("vi")) {
    return (
      voices.find((v) => (v.lang || "").toLowerCase() === "vi-vn") ||
      voices.find((v) => (v.lang || "").toLowerCase().startsWith("vi")) ||
      null
    );
  }

  const enVoices = voices.filter((v) => (v.lang || "").toLowerCase().startsWith("en"));
  if (enVoices.length === 0) return null;

  const isMicrosoftNatural = (v: SpeechSynthesisVoice) =>
    /microsoft/i.test(v.name || "") &&
    /online/i.test(v.name || "") &&
    /natural/i.test(v.name || "");

  return (
    enVoices.find(
      (v) => isMicrosoftNatural(v) && (v.lang || "").toLowerCase().startsWith("en-us")
    ) ||
    enVoices.find((v) => isMicrosoftNatural(v)) ||
    enVoices.find((v) => /google us english/i.test(v.name || "")) ||
    enVoices.find((v) => /google uk english/i.test(v.name || "")) ||
    enVoices.find((v) => /natural/i.test(v.name || "")) ||
    enVoices.find(
      (v) =>
        (/microsoft|google/i.test(v.name || "")) &&
        (v.lang || "").toLowerCase().startsWith("en-us")
    ) ||
    enVoices.find((v) => (v.lang || "").toLowerCase().startsWith("en-us")) ||
    enVoices[0] ||
    null
  );
}

/**
 * Phát âm trực tiếp qua Web Speech API với chọn giọng tự nhiên ưu tiên.
 */
export function speakWithWebSpeech(
  text: string,
  options?: {
    lang?: string;
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  const synth = getSpeechSynthesisApi();
  const UtteranceCtor = getUtteranceConstructor();
  if (!synth || !UtteranceCtor) {
    options?.onError?.();
    return false;
  }

  const cleanText = text.trim();
  if (!cleanText) {
    options?.onEnd?.();
    return false;
  }

  try {
    synth.cancel();
    const utterance = new UtteranceCtor(cleanText);
    const lang = options?.lang || "en-US";
    utterance.lang = lang;
    utterance.rate = clampPlaybackRate(options?.rate);

    if (typeof synth.getVoices === "function") {
      const preferredVoice = selectPreferredSpeechVoice(synth.getVoices(), lang);
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
    }

    utterance.onstart = () => {
      options?.onStart?.();
    };
    utterance.onend = () => {
      if (activeOnEndCallback) {
        activeOnEndCallback = null;
      }
      options?.onEnd?.();
    };
    utterance.onerror = () => {
      if (activeOnEndCallback) {
        activeOnEndCallback = null;
      }
      options?.onError?.();
    };

    synth.speak(utterance);
    return true;
  } catch {
    options?.onError?.();
    return false;
  }
}

function cleanupActiveAudioResources(): void {
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = "";
    } catch {}
    activeAudio = null;
  }

  if (activeObjectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {}
    activeObjectUrl = null;
  }
}

function stopInternal(invokeOnEnd: boolean): void {
  playbackToken += 1;

  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {}
    activeAbortController = null;
  }

  cleanupActiveAudioResources();

  const synth = getSpeechSynthesisApi();
  if (synth) {
    try {
      synth.cancel();
    } catch {}
  }

  if (invokeOnEnd && activeOnEndCallback) {
    const cb = activeOnEndCallback;
    activeOnEndCallback = null;
    try {
      cb();
    } catch {}
  } else {
    activeOnEndCallback = null;
  }
}

/**
 * Dừng hoàn toàn mọi request TTS đang chờ, HTMLAudioElement và Web Speech API.
 */
export function stopAllSpeechPlayback(): void {
  stopInternal(true);
}

function isCancellationError(err: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  if (!err || typeof err !== "object") return false;
  const obj = err as { name?: string; code?: string };
  return (
    obj.name === "AbortError" ||
    obj.name === "CanceledError" ||
    obj.code === "ERR_CANCELED"
  );
}

/**
 * Phát âm Neural TTS từ Backend (`audio/wav`) kèm cache và tự động fallback sang Web Speech API.
 */
export async function playSpeechWithFallback(
  options: PlaySpeechOptions
): Promise<PlaybackOutcome> {
  const cleanText = normalizeTtsText(options.text);
  if (!cleanText) {
    options.onEnd?.();
    return "noop";
  }

  stopInternal(false);
  const myToken = playbackToken;
  const lang = options.lang || "en-US";
  const rate = clampPlaybackRate(options.rate);

  const finalizeEnd = () => {
    if (playbackToken === myToken) {
      activeOnEndCallback = null;
    }
    options.onEnd?.();
  };

  const finalizeError = () => {
    if (playbackToken === myToken) {
      activeOnEndCallback = null;
    }
    if (options.onError) {
      options.onError();
    } else {
      options.onEnd?.();
    }
  };

  activeOnEndCallback = options.onEnd || null;
  options.onStart?.();

  // Tiếng Việt sử dụng trực tiếp Web Speech API
  if (lang.toLowerCase().startsWith("vi")) {
    const started = speakWithWebSpeech(cleanText, {
      lang,
      rate,
      onEnd: finalizeEnd,
      onError: finalizeError,
    });
    return started ? "webspeech" : "noop";
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  activeAbortController = controller;

  try {
    const { blob } = await synthesizeSpeechBlob(cleanText, {
      voice: options.voice,
      signal: controller?.signal,
      sessionScope: options.sessionScope,
    });

    if (playbackToken !== myToken || controller?.signal.aborted) {
      return "aborted";
    }

    const AudioCtor = getAudioConstructor();
    const hasObjectUrl =
      typeof URL !== "undefined" && typeof URL.createObjectURL === "function";

    if (!AudioCtor || !hasObjectUrl) {
      throw new Error("Browser Audio playback API unavailable");
    }

    const objectUrl = URL.createObjectURL(blob);
    const audio = new AudioCtor(objectUrl);
    activeObjectUrl = objectUrl;
    activeAudio = audio;
    audio.playbackRate = rate;

    audio.onended = () => {
      if (playbackToken === myToken) {
        cleanupActiveAudioResources();
        finalizeEnd();
      }
    };

    audio.onerror = () => {
      if (playbackToken !== myToken || controller?.signal.aborted) return;
      cleanupActiveAudioResources();
      speakWithWebSpeech(cleanText, {
        lang,
        rate,
        onEnd: finalizeEnd,
        onError: finalizeError,
      });
    };

    await audio.play();

    if (playbackToken !== myToken || controller?.signal.aborted) {
      cleanupActiveAudioResources();
      return "aborted";
    }

    return "tts";
  } catch (err) {
    if (playbackToken !== myToken || isCancellationError(err, controller?.signal)) {
      return "aborted";
    }

    cleanupActiveAudioResources();
    const started = speakWithWebSpeech(cleanText, {
      lang,
      rate,
      onEnd: finalizeEnd,
      onError: finalizeError,
    });
    return started ? "webspeech" : "noop";
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}
