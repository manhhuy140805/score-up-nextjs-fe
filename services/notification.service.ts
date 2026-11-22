import { NotificationItem, NotificationType } from "@/types";
import { api } from "@/lib/api-client";

// ============================================================
// 🔔 DỊCH VỤ THÔNG BÁO (NOTIFICATION SERVICE) - REST API
// ============================================================

export interface SendNotificationPayload {
  userId: string; // 'all' hoặc uid của user cụ thể
  targetUserName?: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  senderId?: string;
  senderName?: string;
}

export interface MarkAllAsReadResponse {
  success: boolean;
  count?: number;
  message?: string;
}

export interface DeleteNotificationResponse {
  success: boolean;
  message?: string;
}

/**
 * Lấy danh sách thông báo của người dùng từ Backend REST API
 * GET /api/v1/notifications
 */
export async function getNotifications(): Promise<NotificationItem[]> {
  const res = await api.get<NotificationItem[] | { notifications: NotificationItem[] }>(
    "/notifications"
  );

  if (Array.isArray(res)) {
    return res;
  }

  if (res && typeof res === "object" && Array.isArray((res as { notifications: NotificationItem[] }).notifications)) {
    return (res as { notifications: NotificationItem[] }).notifications;
  }

  return [];
}

/**
 * Đánh dấu một thông báo đã đọc
 * PATCH /api/v1/notifications/:id/read
 */
export async function markAsRead(id: string): Promise<NotificationItem> {
  return api.patch<NotificationItem>(`/notifications/${encodeURIComponent(id)}/read`);
}

/**
 * Đánh dấu toàn bộ thông báo đã đọc
 * PATCH /api/v1/notifications/read-all
 */
export async function markAllAsRead(): Promise<MarkAllAsReadResponse> {
  return api.patch<MarkAllAsReadResponse>("/notifications/read-all");
}

/**
 * Xóa một thông báo theo ID
 * DELETE /api/v1/notifications/:id
 */
export async function deleteNotification(id: string): Promise<DeleteNotificationResponse> {
  return api.delete<DeleteNotificationResponse>(`/notifications/${encodeURIComponent(id)}`);
}

/**
 * Gửi thông báo đến người dùng hoặc toàn hệ thống qua REST API
 * POST /api/v1/notifications
 */
export async function sendNotification(
  payload: SendNotificationPayload
): Promise<boolean> {
  try {
    await api.post("/notifications", payload);
    return true;
  } catch {
    return false;
  }
}

// ============================================================
// 🔄 Backward Compatibility Aliases (No Firebase SDK dependency)
// ============================================================
export const fetchNotifications = getNotifications;
export const fetchUserNotificationsFromFirestore = getNotifications;
export const deleteNotificationFromFirestore = deleteNotification;
export const sendNotificationToFirestore = sendNotification;

export const notificationService = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  sendNotification,
};

export default notificationService;
