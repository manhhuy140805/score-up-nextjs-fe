import { NotificationItem, NotificationType } from "@/types";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
  limit,
} from "firebase/firestore";

// ============================================================
// 🔔 DỊCH VỤ THÔNG BÁO (NOTIFICATION SERVICE)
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

/**
 * Gửi thông báo đến người dùng hoặc toàn hệ thống
 */
export async function sendNotificationToFirestore(
  payload: SendNotificationPayload
): Promise<boolean> {
  try {
    const notifsCol = collection(db, "notifications");
    const currentUid = auth.currentUser?.uid || "admin";
    const currentName = auth.currentUser?.displayName || "Ban Quản trị ScoreUp";

    await addDoc(notifsCol, {
      userId: payload.userId,
      targetUserName: payload.targetUserName || (payload.userId === "all" ? "Tất cả người dùng" : "Học viên"),
      type: payload.type,
      title: payload.title.trim(),
      message: payload.message.trim(),
      actionUrl: payload.actionUrl?.trim() || "",
      actionLabel: payload.actionLabel?.trim() || "",
      senderId: payload.senderId || currentUid,
      senderName: payload.senderName || currentName,
      createdAt: new Date().toISOString(),
      timestamp: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      }),
    });

    return true;
  } catch (err) {
    console.error("Error sending notification to Firestore:", err);
    return false;
  }
}

/**
 * Lấy danh sách thông báo cho người dùng hiện tại (bao gồm thông báo riêng và thông báo toàn hệ thống 'all')
 */
export async function fetchUserNotificationsFromFirestore(
  userId?: string
): Promise<NotificationItem[]> {
  try {
    const notifsCol = collection(db, "notifications");
    const targetUid = userId || auth.currentUser?.uid;

    const items: NotificationItem[] = [];

    if (targetUid) {
      // Query notifications addressed to this user or 'all'
      try {
        const q = query(
          notifsCol,
          where("userId", "in", [targetUid, "all"]),
          limit(50)
        );
        const snapshot = await getDocs(q);
        snapshot.forEach((d) => {
          items.push({ id: d.id, ...(d.data() as Omit<NotificationItem, "id">) });
        });
      } catch (inQueryErr) {
        console.warn("Firestore 'in' query failed, falling back to simple query:", inQueryErr);
        // Fallback: fetch general and specific separately
        const snap = await getDocs(notifsCol);
        snap.forEach((d) => {
          const data = d.data() as Omit<NotificationItem, "id">;
          if (data.userId === "all" || data.userId === targetUid) {
            items.push({ id: d.id, ...data });
          }
        });
      }
    } else {
      // Guest or unauthenticated: only 'all' notifications
      const q = query(notifsCol, where("userId", "==", "all"), limit(30));
      const snapshot = await getDocs(q);
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...(d.data() as Omit<NotificationItem, "id">) });
      });
    }

    // Sắp xếp giảm dần theo thời gian tạo
    return items.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  } catch (err) {
    console.error("Error fetching notifications from Firestore:", err);
    return [];
  }
}

/**
 * Xóa thông báo khỏi Firestore
 */
export async function deleteNotificationFromFirestore(id: string): Promise<boolean> {
  try {
    const notifRef = doc(db, "notifications", id);
    await deleteDoc(notifRef);
    return true;
  } catch (err) {
    console.error("Error deleting notification:", err);
    return false;
  }
}
