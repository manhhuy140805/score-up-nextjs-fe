import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { getAccessToken } from "./auth-tokens";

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
 * Unwraps { success: true, data: T } and throws AppException on { success: false } or HTTP errors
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

      // Unwrap and return the payload data
      return envelope.data as unknown as AxiosResponse;
    }

    return body;
  },
  (error: unknown) => {
    if (error instanceof AppException) {
      return Promise.reject(error);
    }

    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const responseData = error.response?.data as ApiResponseEnvelope | undefined;

      if (responseData && typeof responseData === "object") {
        const message = responseData.message || error.message || "An unexpected error occurred";
        throw new AppException(message, {
          code: responseData.code || error.code,
          status: responseData.statusCode || status,
          data: responseData.data,
          errors: responseData.errors,
        });
      }

      throw new AppException(error.message || "Network error", {
        code: error.code,
        status,
      });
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
