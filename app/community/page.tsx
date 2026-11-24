"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import {
  searchUsers,
  sendFriendRequest,
  respondFriendRequest,
  subscribeFriendRequests,
  subscribeConversations,
  subscribeMessages,
  sendMessage
} from "@/lib/chat";
import { UserProfile, FriendRequest, Conversation, ChatMessage, FriendUser } from "@/types";
import { socialService, FriendSuggestionItem } from "@/services/social.service";
import { chatService } from "@/services/chat.service";
import { useChatSocket } from "@/hooks/useChatSocket";
import {
  MessageSquare,
  Search,
  UserPlus,
  UserMinus,
  UserCheck,
  Bell,
  Users,
  ArrowLeft,
  Send,
  History,
  Loader2,
  X,
  Check
} from "lucide-react";

export default function CommunityPage() {
  const { user, loading: authLoading } = useAuth();

  // 1. Danh sách bạn bè / Cuộc trò chuyện
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);

  // Tab chuyển đổi trên Mobile: "list" hoặc "chat"
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  // 2. Lời mời kết bạn
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);

  // 3. Tìm kiếm bạn bè
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [suggestions, setSuggestions] = useState<FriendSuggestionItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [sentRequestMap, setSentRequestMap] = useState<{ [uid: string]: boolean }>({});

  // 4. Tin nhắn & Lazy Loading
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageLimit, setMessageLimit] = useState<number>(30);
  const [hasMoreMessages, setHasMoreMessages] = useState<boolean>(true);
  const [loadingOlder, setLoadingOlder] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState("");

  // 5. Danh sách bạn bè REST API (FE-12)
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [friendsLoading, setFriendsLoading] = useState<boolean>(true);
  const [sidebarTab, setSidebarTab] = useState<"conversations" | "friends">("conversations");
  const [unfriendingId, setUnfriendingId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const isAutoScrollEnabledRef = useRef<boolean>(true);
  const prevScrollHeightRef = useRef<number>(0);

  // Tải danh sách bạn bè qua GET /api/v1/social/friends
  const loadFriends = useCallback(async () => {
    if (!user) return;
    setFriendsLoading(true);
    try {
      const list = await socialService.getFriends();
      setFriends(list);
    } catch (err) {
      console.error("Failed to load friends list:", err);
    } finally {
      setFriendsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  // Hủy kết bạn qua DELETE /api/v1/social/friends/:friendId
  const handleUnfriend = async (friendId: string, displayName?: string) => {
    const name = displayName || "người dùng này";
    if (typeof window !== "undefined") {
      const ok = window.confirm(`Bạn có chắc chắn muốn hủy kết bạn với ${name}?`);
      if (!ok) return;
    }

    setUnfriendingId(friendId);
    try {
      await socialService.unfriend(friendId);
      setFriends((prev) =>
        prev.filter((f) => f.id !== friendId && f.uid !== friendId && f.friendId !== friendId)
      );
    } catch (err) {
      console.error("Failed to unfriend:", err);
      if (typeof window !== "undefined") {
        alert("Không thể hủy kết bạn lúc này. Vui lòng thử lại!");
      }
    } finally {
      setUnfriendingId(null);
    }
  };

  // Mở hội thoại với một bạn bè từ danh sách qua chatService (FE-14)
  const handleStartChatWithFriend = async (friend: FriendUser) => {
    if (!user) return;
    const partnerId = friend.id || friend.uid || friend.friendId || "";
    const existing = conversations.find((c) => c.participants.includes(partnerId));
    if (existing) {
      setActiveConversation(existing);
    } else {
      try {
        const created = await chatService.createConversation(partnerId);
        if (created && created.id) {
          setActiveConversation(created);
          setConversations((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
        } else {
          throw new Error("No conversation id returned");
        }
      } catch {
        const convId = [user.uid, partnerId].sort().join("_");
        const syntheticConv: Conversation = {
          id: convId,
          participants: [user.uid, partnerId],
          participantProfiles: {
            [user.uid]: {
              displayName: user.displayName || "Bạn",
              username: user.email ? user.email.replace("@toeic.local", "") : "user",
            },
            [partnerId]: {
              displayName: friend.displayName,
              username: friend.username,
            },
          },
          lastMessage: "",
          updatedAt: new Date().toISOString(),
        };
        setActiveConversation(syntheticConv);
      }
    }
    setMobileView("chat");
    isAutoScrollEnabledRef.current = true;
  };

  // Lắng nghe Realtime Lời mời kết bạn và Danh sách hội thoại
  useEffect(() => {
    if (!user) return;

    const unsubRequests = subscribeFriendRequests((reqs) => {
      setFriendRequests(reqs);
    });

    void socialService.getFriendSuggestions(5).then(setSuggestions).catch(() => {});

    const unsubConvs = subscribeConversations((convs) => {
      setConversations(convs);
      if (convs.length > 0) {
        setActiveConversation((prev) => {
          if (!prev) return convs[0];
          const refreshed = convs.find((c) => c.id === prev.id);
          return refreshed || convs[0];
        });
      } else {
        setActiveConversation(null);
      }
    });

    return () => {
      unsubRequests();
      unsubConvs();
    };
  }, [user]);

  // Reset khi đổi cuộc trò chuyện
  useEffect(() => {
    setMessageLimit(30);
    setHasMoreMessages(true);
    isAutoScrollEnabledRef.current = true;
  }, [activeConversation?.id]);

  // Hàm ép cuộn xuống tin nhắn mới nhất trực tiếp
  const scrollToLatest = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "instant" as any, block: "end" });
    }
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  // Khi messages thay đổi hoặc khi đổi activeConversation -> thực hiện cuộn
  useEffect(() => {
    if (messages.length === 0) return;

    if (isAutoScrollEnabledRef.current) {
      scrollToLatest();
      // Thực hiện nhiều nhịp để bắt trúng khi DOM render xong ảnh / font
      const t1 = setTimeout(scrollToLatest, 30);
      const t2 = setTimeout(scrollToLatest, 80);
      const t3 = setTimeout(scrollToLatest, 200);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    } else if (prevScrollHeightRef.current > 0 && messagesContainerRef.current) {
      const newScrollHeight = messagesContainerRef.current.scrollHeight;
      const diff = newScrollHeight - prevScrollHeightRef.current;
      messagesContainerRef.current.scrollTop += diff;
      prevScrollHeightRef.current = 0;
    }
  }, [messages, activeConversation?.id, mobileView]);

  // Lắng nghe Realtime Tin nhắn qua WebSocket Gateway (FE-15)
  const handleIncomingSocketMessage = useCallback((newMsg: ChatMessage) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === newMsg.id)) return prev;
      return [...prev, newMsg];
    });
  }, []);

  const {
    isConnected: isChatConnected,
    sendMessage: sendSocketMessage,
    sendTyping,
    isOtherTyping,
    typingUser,
    onlineUsers,
  } = useChatSocket({
    conversationId: activeConversation?.id,
    onNewMessage: handleIncomingSocketMessage,
    enabled: !!activeConversation?.id && !!user,
  });

  // Khi người đối diện đang soạn tin nhắn -> cuộn xuống để người dùng thấy ngay
  useEffect(() => {
    if (isOtherTyping && isAutoScrollEnabledRef.current) {
      scrollToLatest();
    }
  }, [isOtherTyping]);

  // Lắng nghe Realtime Tin nhắn
  useEffect(() => {
    if (!activeConversation) {
      setMessages([]);
      return;
    }

    const unsubMessages = subscribeMessages(activeConversation.id, messageLimit, (msgs) => {
      if (msgs.length < messageLimit) {
        setHasMoreMessages(false);
      } else {
        setHasMoreMessages(true);
      }

      setMessages(msgs);
      setLoadingOlder(false);
    });

    return () => unsubMessages();
  }, [activeConversation?.id, messageLimit]);

  // Tải thêm tin nhắn cũ (Lazy Load)
  const handleLoadOlderMessages = () => {
    if (!hasMoreMessages || loadingOlder) return;
    setLoadingOlder(true);
    isAutoScrollEnabledRef.current = false;
    if (messagesContainerRef.current) {
      prevScrollHeightRef.current = messagesContainerRef.current.scrollHeight;
    }
    setMessageLimit((prev) => prev + 30);
  };

  // Phát hiện cuộn
  const handleScrollMessages = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;

    // Cuộn lên đỉnh (< 40px) -> Tải tin nhắn cũ
    if (scrollTop < 40 && hasMoreMessages && !loadingOlder) {
      handleLoadOlderMessages();
    }

    // Cuộn sát đáy (< 80px) -> Bật lại auto scroll
    if (scrollHeight - scrollTop - clientHeight < 80) {
      isAutoScrollEnabledRef.current = true;
    } else {
      isAutoScrollEnabledRef.current = false;
    }
  };

  // Tìm kiếm bạn bè
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    const results = await searchUsers(searchTerm, user?.uid);
    setSearchResults(results);
    setIsSearching(false);
  };

  // Gửi lời mời kết bạn
  const handleSendRequest = async (targetUser: UserProfile) => {
    const success = await sendFriendRequest(targetUser);
    if (success) {
      const uId = targetUser.uid;
      setSentRequestMap((prev) => ({ ...prev, [uId]: true }));
      setSuggestions((prev) => prev.filter((s) => s.uid !== uId && s.id !== uId));
    }
  };

  // Phản hồi lời mời kết bạn
  const handleRespond = async (requestId: string, accept: boolean) => {
    await respondFriendRequest(requestId, accept);
    setFriendRequests((prev) => prev.filter((r) => r.id !== requestId));
  };

  // Gửi tin nhắn qua Socket.io Gateway
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !inputMessage.trim() || !user) return;

    const textToSend = inputMessage.trim();
    setInputMessage("");
    sendTyping(false);
    isAutoScrollEnabledRef.current = true;

    const partnerId = activeConversation.participants.find((id) => id !== user.uid);

    const sent = sendSocketMessage({
      content: textToSend,
      recipientId: partnerId,
    });

    if (!sent) {
      await sendMessage(activeConversation.id, textToSend, partnerId);
    }

    const optimisticMsg: ChatMessage = {
      id: `local_${Date.now()}`,
      conversationId: activeConversation.id,
      senderId: user.uid,
      senderName: user.displayName || "Bạn",
      text: textToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    setTimeout(scrollToLatest, 40);
  };

  if (authLoading) {
    return (
      <>
        <Navbar />
        <main className="container" style={{ padding: "40px 20px", textAlign: "center", minHeight: "85vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px" }}>
          <Loader2 size={32} className="animate-spin" />
          <h3>Đang kiểm tra đăng nhập...</h3>
        </main>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="container" style={{ padding: "60px 20px", textAlign: "center", minHeight: "75vh" }}>
          <div
            style={{
              maxWidth: "460px",
              margin: "40px auto 0",
              background: "#F3F3F3",
              padding: "36px 20px",
              borderRadius: "16px",
              border: "2px solid var(--color-dark)",
              boxShadow: "0 4px 0 var(--color-dark)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center"
            }}
          >
            <MessageSquare size={44} style={{ color: "var(--color-dark)" }} />
            <h3 style={{ fontSize: "1.3rem", margin: "14px 0 8px", fontWeight: 800 }}>
              Bạn Bè & Trò Chuyện
            </h3>
            <p style={{ color: "#555", marginBottom: "18px", fontSize: "0.88rem" }}>
              Vui lòng đăng nhập tài khoản để kết bạn và trò chuyện cùng các bạn học TOEIC khác.
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
              <Link
                href="/login?redirect=/community"
                className="btn btn-lime"
                style={{ padding: "9px 18px", fontSize: "0.9rem", textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                Đăng nhập
              </Link>
              <Link
                href="/register?redirect=/community"
                className="btn btn-outline"
                style={{ padding: "9px 18px", fontSize: "0.9rem", textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                Tạo tài khoản
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Helper lấy thông tin người chat cùng trong conversation
  const getPartnerProfile = (conv: Conversation) => {
    const partnerId = conv.participants.find((id) => id !== user.uid) || "";
    return conv.participantProfiles?.[partnerId] || { displayName: "Bạn học", username: "user" };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden" }}>
      <Navbar />

      <main style={{ flex: 1, padding: "10px 0 14px", minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
          {/* MAIN GRID: 2 CỘT RESPONSIVE */}
          <div className={`chat-main-grid ${mobileView === "chat" ? "show-chat-view" : "show-list-view"}`}>
            {/* CỘT TRÁI: TÌM BẠN + LỜI MỜI + DANH SÁCH HỘI THOẠI */}
            <div className="chat-sidebar-col">
              {/* TÌM KIẾM BẠN BÈ */}
              <div>
                <form onSubmit={handleSearch} style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="text"
                    placeholder="Tìm theo username/tên..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="positivus-input"
                    style={{ flex: 1, padding: "8px 12px", fontSize: "0.85rem" }}
                  />
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="btn btn-lime"
                    style={{ padding: "8px 12px", fontSize: "0.85rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                  >
                    {isSearching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                  </button>
                </form>

                {/* KẾT QUẢ TÌM KIẾM */}
                {searchResults.length > 0 && (
                  <div
                    style={{
                      marginTop: "8px",
                      background: "#FFF",
                      border: "1.5px solid var(--color-dark)",
                      borderRadius: "10px",
                      padding: "10px",
                      maxHeight: "150px",
                      overflowY: "auto"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontSize: "0.78rem", fontWeight: 800 }}>Kết quả ({searchResults.length}):</span>
                      <button
                        type="button"
                        onClick={() => setSearchResults([])}
                        style={{ background: "none", border: "none", fontSize: "0.75rem", color: "#888", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "2px" }}
                      >
                        <X size={12} />
                        <span>Đóng</span>
                      </button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {searchResults.map((u) => {
                        const isSent = sentRequestMap[u.uid];
                        return (
                          <div
                            key={u.uid}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              padding: "6px 8px",
                              background: "#F8F8FA",
                              borderRadius: "6px",
                              border: "1px solid #EEE"
                            }}
                          >
                            <Link
                              href={`/profile/${u.uid}`}
                              className="hover:underline"
                              style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, minWidth: 0, textDecoration: "none", color: "inherit" }}
                              title="Xem hồ sơ cá nhân"
                            >
                              <strong style={{ fontSize: "0.82rem", display: "block" }}>{u.displayName}</strong>
                              <span style={{ fontSize: "0.72rem", color: "#777" }}>@{u.username}</span>
                            </Link>

                            <button
                              type="button"
                              disabled={isSent}
                              onClick={() => handleSendRequest(u)}
                              className="btn btn-lime"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "4px 8px",
                                fontSize: "0.72rem",
                                borderRadius: "6px",
                                opacity: isSent ? 0.6 : 1
                              }}
                            >
                              {isSent ? (
                                <>
                                  <Check size={12} />
                                  <span>Đã gửi</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus size={12} />
                                  <span>Kết bạn</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* DANH SÁCH LỜI MỜI KẾT BẠN */}
              {friendRequests.length > 0 && (
                <div
                  style={{
                    background: "#FFFBEB",
                    border: "1.5px solid var(--color-dark)",
                    borderRadius: "10px",
                    padding: "10px",
                    boxShadow: "1.5px 1.5px 0 var(--color-dark)"
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.8rem", fontWeight: 800, color: "#92400E", marginBottom: "6px" }}>
                    <Bell size={14} />
                    <span>Lời mời kết bạn ({friendRequests.length}):</span>
                  </span>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {friendRequests.map((req) => (
                      <div
                        key={req.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          background: "#FFF",
                          padding: "6px 8px",
                          borderRadius: "6px",
                          border: "1px solid #FDE68A"
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: "0.82rem", display: "block" }}>{req.senderName}</strong>
                          <span style={{ fontSize: "0.7rem", color: "#777" }}>@{req.senderUsername}</span>
                        </div>

                        <div style={{ display: "flex", gap: "4px" }}>
                          <button
                            type="button"
                            onClick={() => handleRespond(req.id, true)}
                            className="btn btn-lime"
                            style={{ padding: "3px 8px", fontSize: "0.72rem", borderRadius: "4px" }}
                          >
                            Đồng ý
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond(req.id, false)}
                            className="btn btn-outline"
                            style={{ padding: "3px 8px", fontSize: "0.72rem", borderRadius: "4px" }}
                          >
                            Từ chối
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* GỢI Ý KẾT BẠN */}
              {suggestions.length > 0 && (
                <div
                  style={{
                    background: "#F0FDF4",
                    border: "1.5px solid var(--color-dark)",
                    borderRadius: "10px",
                    padding: "10px",
                    boxShadow: "1.5px 1.5px 0 var(--color-dark)"
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.8rem", fontWeight: 800, color: "#166534", marginBottom: "6px" }}>
                    <UserPlus size={14} />
                    <span>Gợi ý kết bạn ({suggestions.length}):</span>
                  </span>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {suggestions.map((sug) => {
                      const sugId = (sug.uid || sug.id) as string;
                      const isSent = !!sentRequestMap[sugId];
                      return (
                        <div
                          key={sugId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            background: "#FFF",
                            padding: "6px 8px",
                            borderRadius: "6px",
                            border: "1px solid #BBF7D0"
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: "0.82rem", display: "block" }}>
                              {sug.displayName || sug.fullName || "Học viên"}
                            </strong>
                            {sug.reason && (
                              <span style={{ fontSize: "0.68rem", color: "#16A34A" }}>{sug.reason}</span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={isSent}
                            onClick={() =>
                              handleSendRequest({
                                uid: sugId,
                                displayName: sug.displayName || sug.fullName || "Học viên",
                              } as UserProfile)
                            }
                            className="btn btn-lime"
                            style={{ padding: "3px 8px", fontSize: "0.72rem", borderRadius: "4px" }}
                          >
                            {isSent ? "Đã gửi" : "Kết bạn"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TABS CHỌN GIỮA HỘI THOẠI VÀ BẠN BÈ */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
                <div style={{ display: "flex", gap: "6px", marginBottom: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setSidebarTab("conversations")}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                      cursor: "pointer",
                      border: "1.5px solid var(--color-dark)",
                      backgroundColor: sidebarTab === "conversations" ? "var(--color-lime)" : "#FFF",
                      boxShadow: sidebarTab === "conversations" ? "1.5px 1.5px 0 var(--color-dark)" : "none",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px"
                    }}
                  >
                    <MessageSquare size={13} />
                    <span>Hội thoại ({conversations.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSidebarTab("friends")}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                      cursor: "pointer",
                      border: "1.5px solid var(--color-dark)",
                      backgroundColor: sidebarTab === "friends" ? "var(--color-lime)" : "#FFF",
                      boxShadow: sidebarTab === "friends" ? "1.5px 1.5px 0 var(--color-dark)" : "none",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px"
                    }}
                  >
                    <Users size={13} />
                    <span>Bạn bè ({friends.length})</span>
                  </button>
                </div>

                {/* NỘI DUNG TAB 1: DANH SÁCH HỘI THOẠI */}
                {sidebarTab === "conversations" ? (
                  conversations.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "24px 10px", color: "#777", fontSize: "0.82rem" }}>
                      <p style={{ margin: "0 0 6px" }}>Chưa có hội thoại nào.</p>
                      <p style={{ margin: 0, fontSize: "0.75rem" }}>Tìm kiếm bạn học hoặc vào tab Bạn bè để nhắn tin!</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", overflowY: "auto", flex: 1 }}>
                      {conversations.map((conv) => {
                        const isSelected = activeConversation?.id === conv.id;
                        const partnerId = conv.participants.find((id) => id !== user.uid) || "";
                        const partner = getPartnerProfile(conv);
                        const isPartnerOnline = Boolean(onlineUsers[partnerId]);

                        return (
                          <div
                            key={conv.id}
                            onClick={() => {
                              setActiveConversation(conv);
                              setMobileView("chat");
                              isAutoScrollEnabledRef.current = true;
                            }}
                            style={{
                              padding: "10px 12px",
                              borderRadius: "8px",
                              border: "1.5px solid var(--color-dark)",
                              backgroundColor: isSelected ? "var(--color-lime)" : "#FFF",
                              boxShadow: isSelected ? "1.5px 1.5px 0 var(--color-dark)" : "none",
                              cursor: "pointer",
                              transition: "all 0.15s ease"
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontWeight: 800, fontSize: "0.88rem", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                <span
                                  style={{
                                    width: "8px",
                                    height: "8px",
                                    borderRadius: "50%",
                                    backgroundColor: isPartnerOnline ? "#10B981" : "#CBD5E1",
                                    display: "inline-block",
                                    flexShrink: 0,
                                  }}
                                  title={isPartnerOnline ? "Trực tuyến" : "Ngoại tuyến"}
                                />
                                <span>{partner.displayName}</span>
                              </span>
                              <span style={{ fontSize: "0.72rem", color: "#666" }}>
                                @{partner.username}
                              </span>
                            </div>
                            {conv.lastMessage && (
                              <p
                                style={{
                                  margin: "3px 0 0",
                                  fontSize: "0.78rem",
                                  color: "#555",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis"
                                }}
                              >
                                {conv.lastMessage}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  /* NỘI DUNG TAB 2: DANH SÁCH BẠN BÈ REST API (FE-12) */
                  friendsLoading ? (
                    <div style={{ textAlign: "center", padding: "24px 10px", color: "#777", fontSize: "0.82rem" }}>
                      <Loader2 size={20} className="animate-spin" style={{ margin: "0 auto 6px" }} />
                      <p style={{ margin: 0 }}>Đang tải danh sách bạn bè...</p>
                    </div>
                  ) : friends.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "24px 10px", color: "#777", fontSize: "0.82rem" }}>
                      <p style={{ margin: "0 0 6px" }}>Chưa có bạn bè nào trong danh sách.</p>
                      <p style={{ margin: 0, fontSize: "0.75rem" }}>Tìm kiếm bạn học ở trên để kết nối và học tập cùng nhau!</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", overflowY: "auto", flex: 1 }}>
                      {friends.map((friend) => {
                        const fId = friend.id || friend.uid || friend.friendId || "";
                        const isOnline = onlineUsers[fId] !== undefined ? Boolean(onlineUsers[fId]) : friend.status === "online";
                        const isUnfriending = unfriendingId === fId;

                        return (
                          <div
                            key={fId}
                            style={{
                              padding: "8px 10px",
                              borderRadius: "8px",
                              border: "1.5px solid var(--color-dark)",
                              backgroundColor: "#FFF",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "8px"
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden", minWidth: 0, flex: 1 }}>
                              <div style={{ position: "relative", width: "32px", height: "32px", flexShrink: 0 }}>
                                <div
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    borderRadius: "50%",
                                    backgroundColor: "#E2E8F0",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: "0.85rem",
                                    fontWeight: 800,
                                    color: "#0F172A",
                                    overflow: "hidden"
                                  }}
                                >
                                  {friend.displayName.charAt(0).toUpperCase()}
                                </div>
                                <span
                                  style={{
                                    position: "absolute",
                                    bottom: 0,
                                    right: 0,
                                    width: "9px",
                                    height: "9px",
                                    borderRadius: "50%",
                                    backgroundColor: isOnline ? "#10B981" : "#94A3B8",
                                    border: "1.5px solid #FFF"
                                  }}
                                  title={isOnline ? "Trực tuyến" : "Ngoại tuyến"}
                                />
                              </div>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                <Link
                                  href={`/profile/${fId}`}
                                  style={{ textDecoration: "none", color: "inherit", fontWeight: 800, fontSize: "0.84rem", display: "block" }}
                                  className="hover:underline"
                                  title="Xem hồ sơ"
                                >
                                  {friend.displayName}
                                </Link>
                                <span style={{ fontSize: "0.72rem", color: "#666", display: "block" }}>
                                  @{friend.username} &bull; {isOnline ? "Online" : "Offline"}
                                </span>
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
                              <button
                                type="button"
                                onClick={() => handleStartChatWithFriend(friend)}
                                className="btn btn-lime"
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "0.72rem",
                                  borderRadius: "6px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "3px"
                                }}
                                title="Nhắn tin"
                              >
                                <MessageSquare size={12} />
                                <span>Chat</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUnfriend(fId, friend.displayName)}
                                disabled={isUnfriending}
                                style={{
                                  background: "none",
                                  border: "1px solid #E2E8F0",
                                  borderRadius: "6px",
                                  padding: "4px 6px",
                                  fontSize: "0.72rem",
                                  color: "#EF4444",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  opacity: isUnfriending ? 0.5 : 1
                                }}
                                title="Hủy kết bạn"
                              >
                                {isUnfriending ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <UserMinus size={12} />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* CỘT PHẢI: CỬA SỔ CHAT TRỰC TUYẾN (REALTIME) */}
            <div className="chat-window-col">
              {activeConversation ? (
                <div style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
                  {/* CHAT HEADER */}
                  <div
                    style={{
                      padding: "10px 16px",
                      borderBottom: "1.5px solid #EEE",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "#FAFAFA",
                      flexShrink: 0
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <button
                        type="button"
                        onClick={() => setMobileView("list")}
                        className="mobile-back-to-list-btn"
                        style={{
                          background: "#FFF",
                          border: "1.5px solid var(--color-dark)",
                          borderRadius: "8px",
                          padding: "4px 8px",
                          fontSize: "0.8rem",
                          fontWeight: 800,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px"
                        }}
                      >
                        <ArrowLeft size={14} />
                        <span>Danh sách</span>
                      </button>
                      <div>
                        {(() => {
                          const partnerId = activeConversation.participants.find((id) => id !== user.uid) || "";
                          const partner = getPartnerProfile(activeConversation);
                          const isPartnerOnline = Boolean(onlineUsers[partnerId]);
                          return (
                            <>
                              <Link
                                href={partnerId ? `/profile/${partnerId}` : "#"}
                                style={{ textDecoration: "none", color: "inherit" }}
                                title="Xem hồ sơ cá nhân"
                              >
                                <h4 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                  <MessageSquare size={16} />
                                  <span className="hover:underline">{partner.displayName}</span>
                                </h4>
                              </Link>
                              <span style={{ fontSize: "0.75rem", color: "#777", display: "flex", alignItems: "center", gap: "6px" }}>
                                <span>@{partner.username}</span>
                                <span>&bull;</span>
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    color: isPartnerOnline ? "#16A34A" : "#64748B",
                                    fontWeight: 700,
                                  }}
                                  title={isPartnerOnline ? "Đang trực tuyến" : "Ngoại tuyến"}
                                >
                                  <span
                                    style={{
                                      width: "7px",
                                      height: "7px",
                                      borderRadius: "50%",
                                      backgroundColor: isPartnerOnline ? "#22C55E" : "#94A3B8",
                                    }}
                                  />
                                  {isPartnerOnline ? "Trực tuyến" : "Ngoại tuyến"}
                                </span>
                                <span>&bull;</span>
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    color: isChatConnected ? "#16A34A" : "#9CA3AF",
                                    fontWeight: 700,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: "6px",
                                      height: "6px",
                                      borderRadius: "50%",
                                      backgroundColor: isChatConnected ? "#22C55E" : "#9CA3AF",
                                    }}
                                  />
                                  {isChatConnected ? "Realtime" : "Kết nối lại..."}
                                </span>
                              </span>
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    {(() => {
                      const partnerId = activeConversation.participants.find((id) => id !== user.uid) || "";
                      const partner = getPartnerProfile(activeConversation);
                      if (!partnerId) return null;

                      return (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <Link
                            href={`/profile/${partnerId}`}
                            className="btn btn-outline"
                            style={{
                              padding: "4px 8px",
                              fontSize: "0.75rem",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px"
                            }}
                            title="Xem hồ sơ"
                          >
                            <UserCheck size={13} />
                            <span>Hồ sơ</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleUnfriend(partnerId, partner.displayName)}
                            disabled={unfriendingId === partnerId}
                            style={{
                              background: "none",
                              border: "1px solid #FCA5A5",
                              borderRadius: "6px",
                              padding: "4px 8px",
                              fontSize: "0.75rem",
                              color: "#DC2626",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              opacity: unfriendingId === partnerId ? 0.6 : 1
                            }}
                            title="Hủy kết bạn"
                          >
                            {unfriendingId === partnerId ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <UserMinus size={13} />
                            )}
                            <span>Hủy kết bạn</span>
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* MESSAGES SCROLL AREA VỚI LAZY LOADING */}
                  <div
                    ref={messagesContainerRef}
                    onScroll={handleScrollMessages}
                    style={{
                      flex: 1,
                      padding: "14px",
                      overflowY: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      background: "#FDFDFD",
                      minHeight: 0
                    }}
                  >
                    {/* NÚT TẢI THÊM TIN NHẮN CŨ NẾU CÒN */}
                    {hasMoreMessages && (
                      <div style={{ textAlign: "center", padding: "4px 0 8px" }}>
                        <button
                          type="button"
                          onClick={handleLoadOlderMessages}
                          disabled={loadingOlder}
                          style={{
                            background: "#F0F0F3",
                            border: "1px solid #CCC",
                            borderRadius: "20px",
                            padding: "4px 12px",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            color: "#555",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px"
                          }}
                        >
                          {loadingOlder ? (
                            <>
                              <Loader2 size={13} className="animate-spin" />
                              <span>Đang tải tin nhắn cũ...</span>
                            </>
                          ) : (
                            <>
                              <History size={13} />
                              <span>Tải tin nhắn cũ hơn</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {messages.length === 0 ? (
                      <div style={{ textAlign: "center", margin: "auto", color: "#888", fontSize: "0.85rem" }}>
                        <p>Chưa có tin nhắn nào.</p>
                        <p style={{ margin: 0 }}>Hãy gửi lời chào đến bạn học để cùng nhau luyện thi TOEIC!</p>
                      </div>
                    ) : (
                      messages.map((m) => {
                        const isMe = m.senderId === user.uid;
                        return (
                          <div
                            key={m.id}
                            style={{
                              alignSelf: isMe ? "flex-end" : "flex-start",
                              maxWidth: "75%",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: isMe ? "flex-end" : "flex-start"
                            }}
                          >
                            <div
                              style={{
                                padding: "8px 12px",
                                borderRadius: "12px",
                                border: "1px solid var(--color-dark)",
                                backgroundColor: isMe ? "var(--color-lime)" : "#F0F0F0",
                                color: "var(--color-dark)",
                                fontSize: "0.85rem",
                                lineHeight: 1.4,
                                wordBreak: "break-word"
                              }}
                            >
                              {m.text}
                            </div>
                            <span style={{ fontSize: "0.65rem", color: "#999", marginTop: "2px", padding: "0 4px" }}>
                              {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        );
                      })
                    )}

                    {/* ĐIỂM NEO CUỐI CÙNG messagesEndRef */}
                    <div ref={messagesEndRef} style={{ float: "left", clear: "both", height: "1px" }} />
                  </div>

                  {/* TYPING INDICATOR */}
                  {isOtherTyping && (
                    <div
                      style={{
                        padding: "6px 14px",
                        fontSize: "0.78rem",
                        color: "#475569",
                        background: "#F8FAFC",
                        borderTop: "1px dashed #E2E8F0",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexShrink: 0
                      }}
                    >
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                        <span className="chat-typing-dot" />
                        <span className="chat-typing-dot" />
                        <span className="chat-typing-dot" />
                      </div>
                      <span>
                        <strong style={{ fontWeight: 700 }}>{typingUser || "Bạn học"}</strong> đang soạn tin nhắn...
                      </span>
                    </div>
                  )}

                  {/* CHAT INPUT BAR */}
                  <form
                    onSubmit={handleSendMessage}
                    style={{
                      padding: "10px 14px",
                      borderTop: "1.5px solid #EEE",
                      display: "flex",
                      gap: "8px",
                      background: "#FFF",
                      flexShrink: 0
                    }}
                  >
                    <input
                      type="text"
                      required
                      placeholder="Nhập tin nhắn..."
                      value={inputMessage}
                      onChange={(e) => {
                        setInputMessage(e.target.value);
                        sendTyping(true);
                      }}
                      onBlur={() => sendTyping(false)}
                      className="positivus-input"
                      style={{ flex: 1, padding: "8px 12px", fontSize: "0.88rem" }}
                    />
                    <button
                      type="submit"
                      className="btn btn-lime"
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px", fontSize: "0.88rem", fontWeight: 800 }}
                    >
                      <span>Gửi</span>
                      <Send size={15} />
                    </button>
                  </form>
                </div>
              ) : (
                <div
                  style={{
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    padding: "20px"
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <MessageSquare size={44} color="#888" />
                    <h4 style={{ fontSize: "1.1rem", margin: "10px 0 4px" }}>Chọn một bạn học để trò chuyện</h4>
                    <p style={{ color: "#777", margin: 0, fontSize: "0.85rem" }}>
                      Hoặc tìm kiếm username ở danh sách để kết nối bạn bè mới!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
