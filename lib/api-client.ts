import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from "./auth-tokens";

export const DEFAULT_API_BASE_URL = "http://localhost:3000/api/v1";

/**
 * Standard API Envelope format matching Backend contract
 */
export interface ApiResponseEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  statusCode?: number;
  errors?: unknown;
  /** Envelope lỗi của BE (AllExceptionsFilter): { success, error: { code, message, details } } */
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

/**
 * Application Exception for API errors and business failures
 */
export class AppException extends Error {
  public code?: string;
  public status?: number;
  public data?: unknown;
  public errors?: unknown;

  constructor(
    message: string,
    options?: {
      code?: string;
      status?: number;
      data?: unknown;
      errors?: unknown;
    }
  ) {
    super(message);
    this.name = "AppException";
    this.code = options?.code;
    this.status = options?.status;
    this.data = options?.data;
    this.errors = options?.errors;
    Object.setPrototypeOf(this, AppException.prototype);
  }
}

/**
 * Extended request config with retry flag
 */
export interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/**
 * State and queue management for auto-refresh concurrency
 */
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

export const resetRefreshState = (): void => {
  isRefreshing = false;
  failedQueue = [];
};

const processQueue = (error: unknown, token: string | null = null): void => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-otp",
  "/setup-profile",
];

export const PUBLIC_ROUTES = [
  "/test",
  "/vocabulary",
];

export const isAuthRoute = (path?: string): boolean => {
  if (!path) return false;
  return AUTH_ROUTES.some((authPath) => path.startsWith(authPath));
};

export const isPublicRoute = (path?: string): boolean => {
  if (!path) return false;
  return PUBLIC_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
};

/**
 * Logout redirect helper
 */
export const handleAuthFailure = (): void => {
  clearTokens();
  if (typeof window !== "undefined" && window.location) {
    const currentPath = window.location.pathname || "";
    if (isAuthRoute(currentPath) || isPublicRoute(currentPath)) {
      return;
    }
    window.location.href = "/login";
  }
};

/**
 * Refresh token executor
 * Calls POST /api/v1/auth/refresh-token directly using bare axios to avoid interceptor loop
 */
export const handleTokenRefresh = async (): Promise<string> => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new AppException("No refresh token available", { status: 401 });
  }

  const baseURL = apiClient.defaults.baseURL || DEFAULT_API_BASE_URL;
  const refreshUrl = `${baseURL.replace(/\/+$/, "")}/auth/refresh-token`;

  const response = await axios.post(refreshUrl, { refreshToken });

  const raw = response.data as
    | ApiResponseEnvelope<{
        token?: string;
        accessToken?: string;
        refreshToken?: string;
      }>
    | { token?: string; accessToken?: string; refreshToken?: string };

  const payload =
    raw && typeof raw === "object" && "data" in raw && raw.data ? raw.data : raw;
  const newAccessToken =
    (payload as { token?: string; accessToken?: string })?.token ||
    (payload as { token?: string; accessToken?: string })?.accessToken;
  const newRefreshToken = (payload as { refreshToken?: string })?.refreshToken;

  if (!newAccessToken) {
    throw new AppException("Invalid response from refresh-token endpoint", {
      status: 401,
    });
  }

  setTokens({
    accessToken: newAccessToken,
    refreshToken: newRefreshToken || refreshToken,
  });

  return newAccessToken;
};

/**
 * Centrally configured Axios Instance
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * Request Interceptor:
 * Automatically attaches Bearer token from auth-tokens manager if present
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      if (!config.headers.get("Authorization")) {
        config.headers.set("Authorization", `Bearer ${token}`);
      }
    }
    return config;
  },
  (error: unknown) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor:
 * Unwraps { success: true, data: T }, handles 401 auto-refresh with retry,
 * and throws AppException on failures
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data;

    // Check if the payload follows the standard backend envelope
    if (body && typeof body === "object" && "success" in body) {
      const envelope = body as ApiResponseEnvelope;

      if (envelope.success === false) {
        throw new AppException(envelope.message || "Request failed", {
          code: envelope.code,
          status: envelope.statusCode || response.status,
          data: envelope.data,
          errors: envelope.errors,
        });
      }

      // Unwrap and return the payload data. Khi BE trả { data: null, message }
      // (VD: send-register-otp), giữ nguyên envelope để FE đọc được message.
      return (envelope.data ?? envelope) as unknown as AxiosResponse;
    }

    return body;
  },
  async (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const originalRequest = error.config as CustomAxiosRequestConfig | undefined;
      const status = error.response?.status;
      const isRefreshRequest = originalRequest?.url?.includes("/auth/refresh-token");

      // 401 Unauthorized handling & Token Refresh Lifecycle
      if (status === 401 && originalRequest && !isRefreshRequest && !originalRequest._retry) {
        const refreshToken = getRefreshToken();

        // If no refresh token exists, immediately clear session and redirect
        if (!refreshToken) {
          const appException = new AppException(
            error.response?.data?.message || "Unauthorized: No session token",
            { status: 401, code: "UNAUTHORIZED" }
          );
          handleAuthFailure();
          return Promise.reject(appException);
        }

        // If a refresh is already in progress, enqueue this request
        if (isRefreshing) {
          return new Promise<AxiosResponse>((resolve, reject) => {
            failedQueue.push({
              resolve: (token: string) => {
                originalRequest.headers.set("Authorization", `Bearer ${token}`);
                resolve(apiClient.request(originalRequest));
              },
              reject: (err: unknown) => {
                reject(err);
              },
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const newAccessToken = await handleTokenRefresh();
          processQueue(null, newAccessToken);
          originalRequest.headers.set("Authorization", `Bearer ${newAccessToken}`);
          return await apiClient.request(originalRequest);
        } catch (refreshErr) {
          processQueue(refreshErr, null);
          const appException =
            refreshErr instanceof AppException
              ? refreshErr
              : new AppException("Session expired, please login again", {
                  status: 401,
                  code: "SESSION_EXPIRED",
                });
          handleAuthFailure();
          return Promise.reject(appException);
        } finally {
          isRefreshing = false;
        }
      }

      // If 401 came from refresh request itself or already retried
      if (status === 401 && (isRefreshRequest || originalRequest?._retry)) {
        const appException = new AppException(
          error.response?.data?.message || "Session invalid or expired",
          { status: 401, code: "SESSION_EXPIRED" }
        );
        handleAuthFailure();
        return Promise.reject(appException);
      }

      // Other HTTP errors (400, 403, 404, 500, etc.)
      const responseData = error.response?.data as ApiResponseEnvelope | undefined;

      if (responseData && typeof responseData === "object") {
        // BE bọc lỗi trong envelope { success:false, error:{ code, message, details } }
        const nestedError = responseData.error;
        const message =
          nestedError?.message ||
          responseData.message ||
          error.message ||
          "An unexpected error occurred";
        throw new AppException(message, {
          code: nestedError?.code || responseData.code || error.code,
          status: responseData.statusCode || status,
          data: responseData.data,
          errors: nestedError?.details ?? responseData.errors,
        });
      }

      throw new AppException(error.message || "Network error", {
        code: error.code,
        status,
      });
    }

    if (error instanceof AppException) {
      return Promise.reject(error);
    }

    if (error instanceof Error) {
      throw new AppException(error.message);
    }

    throw new AppException("Unknown error occurred");
  }
);

/**
 * Strongly typed wrapper API methods
 */
export const api = {
  get: <T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    apiClient.get(url, config) as unknown as Promise<T>,

  post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> =>
    apiClient.post(url, data, config) as unknown as Promise<T>,

  put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> =>
    apiClient.put(url, data, config) as unknown as Promise<T>,

  patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> =>
    apiClient.patch(url, data, config) as unknown as Promise<T>,

  delete: <T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    apiClient.delete(url, config) as unknown as Promise<T>,
};

export default apiClient;
