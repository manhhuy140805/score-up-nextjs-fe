/**
 * Authentication Token Manager
 * Handles access token and refresh token persistence across client-side storage.
 * Provides SSR-safe fallbacks when running in a server context.
 */

export const ACCESS_TOKEN_KEY = "scoreup_access_token";
export const REFRESH_TOKEN_KEY = "scoreup_refresh_token";

let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;

const isBrowser = (): boolean => {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
};

export const getAccessToken = (): string | null => {
  if (!isBrowser()) {
    return inMemoryAccessToken;
  }
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY) ?? inMemoryAccessToken;
  } catch {
    return inMemoryAccessToken;
  }
};

export const setAccessToken = (token: string): void => {
  inMemoryAccessToken = token;
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // Graceful fallback to memory storage
  }
};

export const getRefreshToken = (): string | null => {
  if (!isBrowser()) {
    return inMemoryRefreshToken;
  }
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY) ?? inMemoryRefreshToken;
  } catch {
    return inMemoryRefreshToken;
  }
};

export const setRefreshToken = (token: string): void => {
  inMemoryRefreshToken = token;
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } catch {
    // Graceful fallback to memory storage
  }
};

export interface SetTokensOptions {
  accessToken: string;
  refreshToken?: string;
}

export const setTokens = ({ accessToken, refreshToken }: SetTokensOptions): void => {
  setAccessToken(accessToken);
  if (refreshToken) {
    setRefreshToken(refreshToken);
  }
};

export const clearTokens = (): void => {
  inMemoryAccessToken = null;
  inMemoryRefreshToken = null;
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Graceful fallback
  }
};

export const hasToken = (): boolean => {
  return Boolean(getAccessToken());
};
