import type { NextRequest } from "next/server";

export interface RateLimitOptions {
  limitPerMinute?: number; // default: 3
  limitPerDay?: number;    // default: 30
}

export interface RateLimitResult {
  allowed: boolean;
  limitMinute: number;
  remainingMinute: number;
  limitDay: number;
  remainingDay: number;
  retryAfterSeconds?: number;
  period?: "minute" | "day";
  errorMessage?: string;
}

// In-memory sliding window store: Map<identifier, timestamp[]>
const rateLimitStore = new Map<string, number[]>();

let lastCleanup = Date.now();

function cleanupOldEntries() {
  const now = Date.now();
  // Clean up at most once every 5 minutes
  if (now - lastCleanup < 5 * 60 * 1000) return;
  lastCleanup = now;

  const cutoff = now - 24 * 60 * 60 * 1000;
  for (const [key, timestamps] of rateLimitStore.entries()) {
    const valid = timestamps.filter((t) => t > cutoff);
    if (valid.length === 0) {
      rateLimitStore.delete(key);
    } else {
      rateLimitStore.set(key, valid);
    }
  }
}

/**
 * Checks and records an AI request under sliding window rate limits:
 * - 3 requests per 60 seconds (1 minute)
 * - 30 requests per 24 hours (1 day)
 */
export function checkAiRateLimit(
  identifier: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  cleanupOldEntries();

  const limitPerMinute = options.limitPerMinute ?? 3;
  const limitPerDay = options.limitPerDay ?? 30;

  const now = Date.now();
  const dayWindowStart = now - 24 * 60 * 60 * 1000;
  const minuteWindowStart = now - 60 * 1000;

  const existing = rateLimitStore.get(identifier) || [];
  // Keep only timestamps within the last 24 hours
  const timestampsInDay = existing.filter((t) => t > dayWindowStart);
  // Keep only timestamps within the last 60 seconds
  const timestampsInMinute = timestampsInDay.filter((t) => t > minuteWindowStart);

  // 1. Check per-minute rate limit (3 req / min)
  if (timestampsInMinute.length >= limitPerMinute) {
    const oldestInMinute = timestampsInMinute[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInMinute + 60 * 1000 - now) / 1000)
    );

    return {
      allowed: false,
      limitMinute: limitPerMinute,
      remainingMinute: 0,
      limitDay: limitPerDay,
      remainingDay: Math.max(0, limitPerDay - timestampsInDay.length),
      retryAfterSeconds,
      period: "minute",
      errorMessage: `Bạn đã thực hiện quá nhiều yêu cầu tạo bài đọc bằng AI (tối đa ${limitPerMinute} lần / phút). Vui lòng đợi ${retryAfterSeconds} giây nữa trước khi thử lại.`
    };
  }

  // 2. Check per-day rate limit (30 req / day)
  if (timestampsInDay.length >= limitPerDay) {
    const oldestInDay = timestampsInDay[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInDay + 24 * 60 * 60 * 1000 - now) / 1000)
    );
    const retryAfterHours = Math.ceil(retryAfterSeconds / 3600);

    return {
      allowed: false,
      limitMinute: limitPerMinute,
      remainingMinute: Math.max(0, limitPerMinute - timestampsInMinute.length),
      limitDay: limitPerDay,
      remainingDay: 0,
      retryAfterSeconds,
      period: "day",
      errorMessage: `Bạn đã sử dụng hết hạn ngạch tạo bài đọc AI hôm nay (tối đa ${limitPerDay} lần / ngày). Lượt tạo tiếp theo sẽ khả dụng sau khoảng ${retryAfterHours} giờ nữa. Bạn có thể sử dụng tính năng "Sao chép Prompt AI" để tạo trực tiếp trên ChatGPT hoặc Claude hoàn toàn miễn phí.`
    };
  }

  // 3. Request is allowed - record timestamp
  timestampsInDay.push(now);
  rateLimitStore.set(identifier, timestampsInDay);

  return {
    allowed: true,
    limitMinute: limitPerMinute,
    remainingMinute: Math.max(0, limitPerMinute - (timestampsInMinute.length + 1)),
    limitDay: limitPerDay,
    remainingDay: Math.max(0, limitPerDay - timestampsInDay.length)
  };
}

/**
 * Rolls back the most recent request for an identifier (e.g., when upstream AI provider failed).
 */
export function rollbackAiRateLimit(identifier: string): void {
  const existing = rateLimitStore.get(identifier);
  if (existing && existing.length > 0) {
    existing.pop();
    if (existing.length === 0) {
      rateLimitStore.delete(identifier);
    } else {
      rateLimitStore.set(identifier, existing);
    }
  }
}

/**
 * Extracts a client identifier from NextRequest (userId priority, fallback to IP).
 */
export function getClientIdentifier(
  request: NextRequest,
  customUserId?: string
): string {
  if (customUserId && typeof customUserId === "string" && customUserId.trim()) {
    return `user:${customUserId.trim()}`;
  }

  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const firstIp = xForwardedFor.split(",")[0]?.trim();
    if (firstIp) return `ip:${firstIp}`;
  }

  const xRealIp = request.headers.get("x-real-ip");
  if (xRealIp?.trim()) {
    return `ip:${xRealIp.trim()}`;
  }

  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp?.trim()) {
    return `ip:${cfConnectingIp.trim()}`;
  }

  return "ip:anonymous";
}

/**
 * Applies standard rate-limit headers to a Headers object.
 */
export function applyRateLimitHeaders(
  headers: Headers,
  result: RateLimitResult
): void {
  headers.set("X-RateLimit-Limit-Minute", String(result.limitMinute));
  headers.set("X-RateLimit-Remaining-Minute", String(result.remainingMinute));
  headers.set("X-RateLimit-Limit-Day", String(result.limitDay));
  headers.set("X-RateLimit-Remaining-Day", String(result.remainingDay));

  if (result.retryAfterSeconds !== undefined && result.retryAfterSeconds > 0) {
    headers.set("Retry-After", String(result.retryAfterSeconds));
  }
}

/**
 * Helper to reset rate limit for a specific identifier or all (useful in unit testing).
 */
export function resetRateLimit(identifier?: string): void {
  if (identifier) {
    rateLimitStore.delete(identifier);
  } else {
    rateLimitStore.clear();
  }
}
