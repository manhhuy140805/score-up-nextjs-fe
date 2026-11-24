// ============================================================
// SCORE UP TOEIC - FILE & MEDIA UPLOAD SERVICE (FE-49)
// ============================================================

import { api, AppException, DEFAULT_API_BASE_URL } from "@/lib/api-client";

export interface UploadedFileResponse {
  url: string;
  path?: string;
  filename?: string;
  originalName?: string;
  mimetype?: string;
  size?: number;
}

export interface UploadOptions {
  folder?: string;
  filename?: string;
}

/**
 * Lấy Base URL của API server
 */
export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL;
}

/**
 * Chuyển đổi đường dẫn file tĩnh sang URL hoàn chỉnh truy xuất qua Backend
 * - Endpoint: GET /api/v1/files/:path
 */
export function getFileUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";

  // Nếu đã là URL hoàn chỉnh hoặc Data/Blob URL thì giữ nguyên
  if (
    pathOrUrl.startsWith("http://") ||
    pathOrUrl.startsWith("https://") ||
    pathOrUrl.startsWith("blob:") ||
    pathOrUrl.startsWith("data:")
  ) {
    return pathOrUrl;
  }

  const clean = pathOrUrl.startsWith("/") ? pathOrUrl.slice(1) : pathOrUrl;

  // Nếu đường dẫn đã chứa api/v1/files, ghép với domain gốc
  if (clean.startsWith("api/v1/files/")) {
    const baseUrl = getApiBaseUrl().replace(/\/api\/v1\/?$/, "");
    return `${baseUrl}/${clean}`;
  }

  return `${getApiBaseUrl()}/files/${clean}`;
}

/**
 * Tải lên tệp tin bất kỳ lên Backend Server
 * - Endpoint: POST /api/v1/files/upload
 * - Content-Type: multipart/form-data
 */
export async function uploadFile(
  file: File | Blob,
  options?: UploadOptions
): Promise<UploadedFileResponse> {
  if (!file) {
    throw new AppException("Vui lòng chọn tệp tin cần tải lên", { status: 400 });
  }

  const formData = new FormData();
  const filename =
    options?.filename ||
    (typeof File !== "undefined" && file instanceof File ? file.name : "upload.bin");
  formData.append("file", file, filename);

  if (options?.folder) {
    formData.append("folder", options.folder);
  }

  try {
    const res = await api.post<
      UploadedFileResponse | { data: UploadedFileResponse; url?: string; path?: string }
    >("/files/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    if (!res) {
      throw new AppException("Máy chủ không phản hồi kết quả tải lên", { status: 500 });
    }

    // Chuẩn hóa kết quả trả về từ ApiResponseEnvelope hoặc raw response
    let finalUrl = "";
    let finalPath: string | undefined;
    let finalFilename: string | undefined = filename;
    let finalSize: number | undefined = file.size;
    let finalMime: string | undefined = file.type;

    const rawObj = res as unknown as Record<string, unknown>;

    if (typeof res === "string") {
      finalUrl = res;
    } else if (rawObj && typeof rawObj === "object") {
      if (rawObj.data && typeof rawObj.data === "object") {
        const data = rawObj.data as Record<string, unknown>;
        finalUrl = (typeof data.url === "string" ? data.url : "") || (typeof data.path === "string" ? getFileUrl(data.path) : "");
        finalPath = typeof data.path === "string" ? data.path : undefined;
        finalFilename = (typeof data.filename === "string" ? data.filename : undefined) || (typeof data.originalName === "string" ? data.originalName : undefined) || filename;
        finalSize = typeof data.size === "number" ? data.size : file.size;
        finalMime = typeof data.mimetype === "string" ? data.mimetype : file.type;
      } else if (typeof rawObj.url === "string" && rawObj.url) {
        finalUrl = rawObj.url;
        finalPath = typeof rawObj.path === "string" ? rawObj.path : undefined;
        finalFilename = typeof rawObj.filename === "string" ? rawObj.filename : filename;
        finalSize = typeof rawObj.size === "number" ? rawObj.size : file.size;
        finalMime = typeof rawObj.mimetype === "string" ? rawObj.mimetype : file.type;
      } else if (typeof rawObj.path === "string" && rawObj.path) {
        finalPath = rawObj.path;
        finalUrl = getFileUrl(rawObj.path);
      }
    }

    if (!finalUrl && finalPath) {
      finalUrl = getFileUrl(finalPath);
    }

    if (!finalUrl) {
      throw new AppException("Không nhận được URL tệp sau khi tải lên", { status: 500 });
    }

    return {
      url: finalUrl,
      path: finalPath,
      filename: finalFilename,
      mimetype: finalMime,
      size: finalSize,
    };
  } catch (err) {
    if (err instanceof AppException) {
      throw err;
    }
    console.error("Failed to upload file via backend:", err);
    throw new AppException(
      err instanceof Error ? err.message : "Lỗi khi tải tệp tin lên máy chủ",
      { status: 500 }
    );
  }
}

/**
 * Tải lên ảnh đại diện người dùng
 * - Endpoint: POST /api/v1/files/upload (với folder='avatars')
 * - Trả về: URL ảnh đã tải lên
 */
export async function uploadAvatar(file: File | Blob): Promise<string> {
  const result = await uploadFile(file, { folder: "avatars" });
  return result.url;
}

/**
 * Tải lên tệp media đa phương tiện (âm thanh, hình ảnh, tài liệu)
 * - Endpoint: POST /api/v1/files/upload
 */
export async function uploadMedia(
  file: File | Blob,
  type: "audio" | "image" | "document" = "image"
): Promise<UploadedFileResponse> {
  return await uploadFile(file, { folder: type });
}

export const uploadService = {
  uploadFile,
  uploadAvatar,
  uploadMedia,
  getFileUrl,
  getApiBaseUrl,
};

export const fileService = uploadService;
export default uploadService;
