import {
  UserProfile,
  FriendRequest,
  ChatMessage,
  Conversation
} from "@/types";
import { db, auth } from "./firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot
} from "firebase/firestore";

/**
 * 1. TÌM KIẾM NGƯỜI DÙNG BẰNG USERNAME HOẶC TÊN HIỂN THỊ
 */
export async function searchUsers(searchTerm: string): Promise<UserProfile[]> {
  const currentUser = auth.currentUser;
  if (!currentUser || !searchTerm.trim()) return [];

  const clean = searchTerm.trim().toLowerCase();

  try {
    const usersCol = collection(db, "users");
    const snapshot = await getDocs(usersCol);

    const results: UserProfile[] = [];
    snapshot.forEach((d) => {
      const data = d.data() as UserProfile;
      if (
        data.uid !== currentUser.uid &&
        ((data.username && data.username.toLowerCase().includes(clean)) ||
          (data.displayName && data.displayName.toLowerCase().includes(clean)))
      ) {
        results.push(data);
      }
    });

    return results;
  } catch (err) {
    console.error("Error searching users:", err);
    return [];
  }
}

/**
 * 2. GỬI LỜI MỜI KẾT BẠN
 */
export async function sendFriendRequest(targetUser: UserProfile): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;

  try {
    const requestId = `${currentUser.uid}_${targetUser.uid}`;
    const requestDocRef = doc(db, "friend_requests", requestId);

    const reqData: FriendRequest = {
      id: requestId,
      senderId: currentUser.uid,
      senderName: currentUser.displayName || "Bạn học",
      senderUsername: currentUser.email ? currentUser.email.replace("@toeic.local", "") : "user",
      receiverId: targetUser.uid,
      receiverName: targetUser.displayName,
      status: "pending",
      createdAt: new Date().toISOString()
    };

    await setDoc(requestDocRef, reqData, { merge: true });
    return true;
  } catch (err) {
    console.error("Error sending friend request:", err);
    return false;
  }
}

/**
 * 3. CHẤP NHẬN / TỪ CHỐI LỜI MỜI KẾT BẠN
 */
export async function respondFriendRequest(requestId: string, accept: boolean): Promise<boolean> {
  try {
    const requestDocRef = doc(db, "friend_requests", requestId);
    const snap = await getDoc(requestDocRef);

    if (!snap.exists()) return false;
    const req = snap.data() as FriendRequest;

    if (accept) {
      // Cập nhật trạng thái lời mời
      await setDoc(requestDocRef, { status: "accepted" }, { merge: true });

      // Tạo Conversation giữa 2 người
      const convId = [req.senderId, req.receiverId].sort().join("_");
      const convDocRef = doc(db, "conversations", convId);

      await setDoc(
        convDocRef,
        {
          id: convId,
          participants: [req.senderId, req.receiverId],
          participantProfiles: {
            [req.senderId]: {
              displayName: req.senderName,
              username: req.senderUsername
            },
            [req.receiverId]: {
              displayName: req.receiverName,
              username: req.receiverName
            }
          },
          lastMessage: "Đã trở thành bạn bè! Hãy bắt đầu trò chuyện.",
          lastMessageTime: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
    } else {
      await deleteDoc(requestDocRef);
    }

    return true;
  } catch (err) {
    console.error("Error responding to friend request:", err);
    return false;
  }
}

/**
 * 4. LẮNG NGHE LỜI MỜI KẾT BẠN ĐẾN (REALTIME)
 */
export function subscribeFriendRequests(
  callback: (requests: FriendRequest[]) => void
): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser) return () => {};

  const q = query(
    collection(db, "friend_requests"),
    where("receiverId", "==", currentUser.uid),
    where("status", "==", "pending")
  );

  return onSnapshot(q, (snapshot) => {
    const list: FriendRequest[] = [];
    snapshot.forEach((d) => list.push(d.data() as FriendRequest));
    callback(list);
  });
}

/**
 * 5. LẮNG NGHE DANH SÁCH CUỘC TRÒ CHUYỆN / BẠN BÈ (REALTIME)
 */
export function subscribeConversations(
  callback: (conversations: Conversation[]) => void
): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser) return () => {};

  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", currentUser.uid)
  );

  return onSnapshot(q, (snapshot) => {
    const list: Conversation[] = [];
    snapshot.forEach((d) => list.push(d.data() as Conversation));
    // Sắp xếp theo tin nhắn mới nhất
    list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    callback(list);
  });
}

/**
 * 6. LẮNG NGHE TIN NHẮN TRONG CUỘC TRÒ CHUYỆN (REALTIME HỖ TRỢ LAZY LOADING)
 * Lấy n tin nhắn mới nhất (mặc định 25 tin)
 */
export function subscribeMessages(
  conversationId: string,
  messageLimit: number = 25,
  callback: (messages: ChatMessage[]) => void
): () => void {
  const messagesCol = collection(db, "conversations", conversationId, "messages");
  // Lấy các tin nhắn mới nhất bằng cách sắp xếp giảm dần theo thời gian và limit
  const q = query(messagesCol, orderBy("createdAt", "desc"), limit(messageLimit));

  return onSnapshot(q, (snapshot) => {
    const msgs: ChatMessage[] = [];
    snapshot.forEach((d) => msgs.push({ id: d.id, ...(d.data() as any) }));
    // Đảo ngược lại theo thứ tự thời gian tăng dần để hiển thị từ trên xuống dưới
    msgs.reverse();
    callback(msgs);
  });
}

/**
 * 7. GỬI TIN NHẮN
 */
export async function sendMessage(conversationId: string, text: string): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser || !text.trim()) return false;

  try {
    const messagesCol = collection(db, "conversations", conversationId, "messages");
    const msgData = {
      conversationId,
      senderId: currentUser.uid,
      senderName: currentUser.displayName || "Bạn",
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    await addDoc(messagesCol, msgData);

    // Cập nhật lastMessage của Conversation
    const convDocRef = doc(db, "conversations", conversationId);
    await setDoc(
      convDocRef,
      {
        lastMessage: text.trim(),
        lastMessageTime: new Date().toISOString(),
        lastSenderId: currentUser.uid,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );

    return true;
  } catch (err) {
    console.error("Error sending message:", err);
    return false;
  }
}
