import {
  DEFAULT_TTS_VOICE,
  hasTtsSessionBlob,
  normalizeTtsText,
  synthesizeSpeechBlob,
} from "@/services/tts.service";

export type ReadingTtsPrefetchStatus = "idle" | "prefetching" | "ready" | "paused";

export interface ReadingTtsPrefetchProgress {
  completed: number;
  total: number;
  status: ReadingTtsPrefetchStatus;
}

export interface RunSequentialReadingTtsPrefetchOptions {
  sentences: string[];
  voice?: string;
  sessionScope: string;
  signal: AbortSignal;
  onProgress?: (progress: ReadingTtsPrefetchProgress) => void;
  maxConsecutiveFailures?: number;
}

function isAbortSignalError(err: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  if (!err || typeof err !== "object") return false;
  const obj = err as { name?: string; code?: string };
  return (
    obj.name === "AbortError" ||
    obj.name === "CanceledError" ||
    obj.code === "ERR_CANCELED"
  );
}

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const obj = err as { status?: number; message?: string };
  if (obj.status === 429) return true;
  return /rate.?limit|too many requests|429|quota/i.test(String(obj.message || ""));
}

/**
 * Chạy hàng đợi pre-fetch tuần tự toàn bộ các câu trong bài đọc (concurrency = 1)
 * để tránh 429 rate-limit, dedupe với playback người dùng, và dừng êm ái khi gặp 429 / lỗi liên tiếp.
 */
export async function runSequentialReadingTtsPrefetch({
  sentences,
  voice = DEFAULT_TTS_VOICE,
  sessionScope,
  signal,
  onProgress,
  maxConsecutiveFailures = 2,
}: RunSequentialReadingTtsPrefetchOptions): Promise<ReadingTtsPrefetchProgress> {
  const uniqueSentences: string[] = [];
  const seen = new Set<string>();

  for (const raw of sentences) {
    const clean = normalizeTtsText(raw);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    uniqueSentences.push(clean);
  }

  const total = uniqueSentences.length;
  const countReady = () =>
    uniqueSentences.reduce(
      (acc, text) => acc + (hasTtsSessionBlob(text, voice, sessionScope) ? 1 : 0),
      0
    );

  if (total === 0) {
    const idleResult: ReadingTtsPrefetchProgress = { completed: 0, total: 0, status: "ready" };
    onProgress?.(idleResult);
    return idleResult;
  }

  const initialCompleted = countReady();
  if (initialCompleted === total) {
    const readyResult: ReadingTtsPrefetchProgress = { completed: total, total, status: "ready" };
    onProgress?.(readyResult);
    return readyResult;
  }

  onProgress?.({ completed: initialCompleted, total, status: "prefetching" });

  let consecutiveFailures = 0;

  for (const sentenceText of uniqueSentences) {
    if (signal.aborted) {
      return { completed: countReady(), total, status: "paused" };
    }

    if (hasTtsSessionBlob(sentenceText, voice, sessionScope)) {
      consecutiveFailures = 0;
      continue;
    }

    try {
      await synthesizeSpeechBlob(sentenceText, {
        voice,
        signal,
        sessionScope,
      });
      if (signal.aborted) {
        return { completed: countReady(), total, status: "paused" };
      }
      consecutiveFailures = 0;
      onProgress?.({
        completed: countReady(),
        total,
        status: "prefetching",
      });
    } catch (err) {
      if (isAbortSignalError(err, signal)) {
        return { completed: countReady(), total, status: "paused" };
      }

      if (isRateLimitError(err)) {
        const pausedResult: ReadingTtsPrefetchProgress = {
          completed: countReady(),
          total,
          status: "paused",
        };
        onProgress?.(pausedResult);
        return pausedResult;
      }

      consecutiveFailures += 1;
      if (consecutiveFailures >= maxConsecutiveFailures) {
        const pausedResult: ReadingTtsPrefetchProgress = {
          completed: countReady(),
          total,
          status: "paused",
        };
        onProgress?.(pausedResult);
        return pausedResult;
      }
    }
  }

  const completed = countReady();
  const finalStatus: ReadingTtsPrefetchStatus = completed >= total ? "ready" : "paused";
  const finalResult: ReadingTtsPrefetchProgress = {
    completed,
    total,
    status: finalStatus,
  };
  if (!signal.aborted) {
    onProgress?.(finalResult);
  }
  return finalResult;
}
