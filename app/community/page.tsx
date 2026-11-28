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
  const [sidebarTab, setSidebarTab] = useState<"conversations" | "friends" | "suggestions">("conversations");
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

      // Nếu có tin nhắn local optimistic trùng nội dung của cùng người gửi -> thay thế bằng tin nhắn chính thức từ server
      const localIdx = prev.findIndex(
        (m) =>
          m.id.startsWith("local_") &&
          m.senderId === newMsg.senderId &&
          m.text === newMsg.text
      );

      let nextList: ChatMessage[];
      if (localIdx !== -1) {
        nextList = [...prev];
        nextList[localIdx] = newMsg;
      } else {
        nextList = [...prev, newMsg];
      }

      // Luôn đảm bảo thứ tự thời gian tăng dần: tin nhắn cũ ở trên, tin nhắn mới nhất ở dưới
      return nextList.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });

    setTimeout(scrollToLatest, 50);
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

      setMessages((prev) => {
        const localMsgs = prev.filter(
          (p) =>
            p.id.startsWith("local_") && !msgs.some((m) => m.text === p.text)
        );
        const combined = [...msgs, ...localMsgs];
        return combined.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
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
    setMessages((prev) => {
      const combined = [...prev, optimisticMsg];
      return combined.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });

    setTimeout(scrollToLatest, 40);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center gap-3 py-20 px-4 text-center">
          <Loader2 size={36} className="animate-spin text-[#0B2F64]" />
          <h3 className="text-base font-extrabold text-slate-900">
            Đang kiểm tra đăng nhập...
          </h3>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="rounded-3xl bg-white/95 backdrop-blur-sm border border-slate-200/80 shadow-md p-8 sm:p-10 max-w-md w-full mx-auto text-center my-12">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#0B2F64] flex items-center justify-center mx-auto mb-5">
              <MessageSquare size={32} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-2">
              Bạn Bè & Trò Chuyện
            </h3>
            <p className="text-sm text-slate-500 mb-7 leading-relaxed">
              Vui lòng đăng nhập tài khoản để kết bạn và trò chuyện cùng các bạn học TOEIC khác.
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Link
                href="/login?redirect=/community"
                className="px-6 py-2.5 rounded-full bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] font-bold text-sm shadow-xs transition-all inline-flex items-center justify-center"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register?redirect=/community"
                className="px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2F64] font-bold text-sm transition-all inline-flex items-center justify-center"
              >
                Tạo tài khoản
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Helper lấy thông tin người chat cùng trong conversation
  const getPartnerProfile = (conv: Conversation) => {
    if (conv.recipient) {
      return {
        id: String(conv.recipient.id || conv.recipient.uid || ""),
        displayName: conv.recipient.displayName || "Bạn học",
        username: conv.recipient.username || "user",
        photoURL: conv.recipient.photoURL || conv.recipient.avatarUrl || null,
        avatarUrl: conv.recipient.avatarUrl || conv.recipient.photoURL || null,
      };
    }
    const partnerId =
      conv.participants.find((id) => id !== user.uid) ||
      conv.participants[0] ||
      "";
    const fromProfiles = conv.participantProfiles?.[partnerId];
    if (fromProfiles) {
      return {
        id: partnerId,
        displayName: fromProfiles.displayName || "Bạn học",
        username: fromProfiles.username || "user",
        photoURL:
          (fromProfiles as any).photoURL ||
          (fromProfiles as any).avatarUrl ||
          null,
        avatarUrl:
          (fromProfiles as any).avatarUrl ||
          (fromProfiles as any).photoURL ||
          null,
      };
    }
    const fromFriends = friends.find(
      (f) => f.id === partnerId || f.uid === partnerId
    );
    if (fromFriends) {
      return {
        id: partnerId,
        displayName:
          fromFriends.displayName || fromFriends.fullName || "Bạn học",
        username: fromFriends.username || "user",
        photoURL: fromFriends.photoURL || fromFriends.avatarUrl || null,
        avatarUrl: fromFriends.avatarUrl || fromFriends.photoURL || null,
      };
    }
    return {
      id: partnerId,
      displayName: "Bạn học",
      username: "user",
      photoURL: null,
      avatarUrl: null,
    };
  };

  return (
    <div className="flex flex-col h-dvh overflow-hidden bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1 min-h-0 h-[calc(100dvh-64px)] px-3 sm:px-6 lg:px-8 flex flex-col overflow-hidden">
        <div className="max-w-7xl w-full mx-auto my-2 sm:my-4 h-full md:h-[calc(100dvh-96px)] bg-white rounded-3xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row overflow-hidden">
          {/* CỘT TRÁI: DANH SÁCH HỘI THOẠI, BẠN BÈ, LỜI MỜI & TÌM KIẾM */}
          <div
            className={`w-full md:w-88 lg:w-96 border-r border-slate-100 flex-col bg-slate-50/40 min-h-0 ${
              mobileView === "chat" ? "hidden md:flex" : "flex flex-1 md:flex-none"
            }`}
          >
            {/* HEADER SIDEBAR */}
            <div className="px-4 pt-4 pb-3 border-b border-slate-100 shrink-0">
              <h1 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <MessageSquare size={18} className="text-[#0B2F64] shrink-0" />
                <span>Tin nhắn & Bạn bè</span>
              </h1>
            </div>

            {/* TÌM KIẾM BẠN BÈ */}
            <div className="px-3 pt-3 pb-2 shrink-0 relative">
              <form onSubmit={handleSearch} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="Tìm theo username/tên..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-xl bg-white border border-slate-200/90 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/20 focus:border-[#0B2F64]/40 transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  aria-label="Tìm kiếm bạn bè"
                  className="rounded-xl bg-[#0B2F64] hover:bg-[#0B2F64]/90 text-white px-3 py-2 text-xs font-semibold inline-flex items-center justify-center transition-colors shadow-2xs disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {isSearching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                </button>
              </form>

              {/* KẾT QUẢ TÌM KIẾM */}
              {searchResults.length > 0 && (
                <div className="mt-2 bg-white border border-slate-200/90 rounded-2xl p-2.5 shadow-sm max-h-48 overflow-y-auto space-y-1.5">
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-700">
                      Kết quả ({searchResults.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchResults([])}
                      className="text-xs text-slate-400 hover:text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X size={12} />
                      <span>Đóng</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {searchResults.map((u) => {
                      const isSent = sentRequestMap[u.uid];
                      return (
                        <div
                          key={u.uid}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 bg-slate-50/80 hover:bg-slate-100/80 rounded-xl border border-slate-100 transition-colors"
                        >
                          <Link
                            href={`/profile/${u.uid}`}
                            className="flex items-center gap-2.5 flex-1 min-w-0 group"
                            title="Xem hồ sơ cá nhân"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#0B2F64]/10 text-[#0B2F64] font-bold text-xs flex items-center justify-center shrink-0">
                              {(u.displayName || u.username || "U").charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <strong className="block text-xs font-bold text-slate-900 group-hover:text-[#0B2F64] group-hover:underline truncate">
                                {u.displayName}
                              </strong>
                              <span className="block text-[11px] text-slate-400 truncate">
                                @{u.username}
                              </span>
                            </div>
                          </Link>

                          <button
                            type="button"
                            disabled={isSent}
                            onClick={() => handleSendRequest(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0B2F64] hover:bg-[#0B2F64]/90 text-white transition-colors disabled:opacity-50 cursor-pointer shrink-0"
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

            {/* TABS CHỌN GIỮA HỘI THOẠI, BẠN BÈ VÀ GỢI Ý */}
            <div className="flex-1 flex flex-col min-h-0">
              <div className="px-3 pt-1 shrink-0">
                <div className="bg-slate-200/60 p-1 rounded-xl flex gap-1 mb-2">
                  <button
                    type="button"
                    onClick={() => setSidebarTab("conversations")}
                    className={`flex-1 py-1.5 px-2 text-xs inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      sidebarTab === "conversations"
                        ? "bg-white text-[#0B2F64] font-bold shadow-2xs rounded-lg"
                        : "text-slate-500 font-medium hover:text-slate-800 rounded-lg"
                    }`}
                  >
                    <MessageSquare size={13} />
                    <span>Hội thoại ({conversations.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSidebarTab("friends")}
                    className={`flex-1 py-1.5 px-2 text-xs inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      sidebarTab === "friends"
                        ? "bg-white text-[#0B2F64] font-bold shadow-2xs rounded-lg"
                        : "text-slate-500 font-medium hover:text-slate-800 rounded-lg"
                    }`}
                  >
                    <Users size={13} />
                    <span>Bạn bè ({friends.length})</span>
                    {friendRequests.length > 0 && (
                      <span
                        className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                        title={`${friendRequests.length} lời mời kết bạn mới`}
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSidebarTab("suggestions")}
                    className={`flex-1 py-1.5 px-2 text-xs inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      sidebarTab === "suggestions"
                        ? "bg-white text-[#0B2F64] font-bold shadow-2xs rounded-lg"
                        : "text-slate-500 font-medium hover:text-slate-800 rounded-lg"
                    }`}
                  >
                    <UserPlus size={13} />
                    <span>Gợi ý ({suggestions.length})</span>
                  </button>
                </div>
              </div>

              {/* NỘI DUNG TAB 1: DANH SÁCH HỘI THOẠI */}
              {sidebarTab === "conversations" ? (
                conversations.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 text-slate-400">
                    <MessageSquare size={28} className="mb-2 opacity-40" />
                    <p className="text-xs font-semibold text-slate-600 mb-1">
                      Chưa có hội thoại nào.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Tìm kiếm bạn học hoặc vào tab Bạn bè để nhắn tin!
                    </p>
                  </div>
                ) : (
                  <div className="overflow-y-auto flex-1 space-y-1.5 p-2">
                    {conversations.map((conv) => {
                      const isSelected = activeConversation?.id === conv.id;
                      const partner = getPartnerProfile(conv);
                      const partnerId = partner.id;
                      const isPartnerOnline = Boolean(onlineUsers[partnerId]);
                      const lastMsgText =
                        typeof conv.lastMessage === "string"
                          ? conv.lastMessage
                          : (conv.lastMessage as any)?.text || "";

                      return (
                        <div
                          key={conv.id}
                          onClick={() => {
                            setActiveConversation(conv);
                            setMobileView("chat");
                            isAutoScrollEnabledRef.current = true;
                          }}
                          className={`rounded-2xl p-3 transition-all cursor-pointer border flex items-center gap-3 ${
                            isSelected
                              ? "bg-blue-50/80 border-blue-200/60 shadow-2xs"
                              : "border-transparent hover:bg-white hover:shadow-2xs"
                          }`}
                        >
                          <div className="relative w-10 h-10 shrink-0">
                            {partner.photoURL || partner.avatarUrl ? (
                              <img
                                src={partner.photoURL || partner.avatarUrl!}
                                alt={partner.displayName}
                                className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-2xs"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0B2F64] to-blue-700 text-white font-bold text-sm flex items-center justify-center ring-2 ring-white shadow-2xs">
                                {(partner.displayName || "B")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                                isPartnerOnline
                                  ? "bg-emerald-500"
                                  : "bg-slate-300"
                              }`}
                              title={
                                isPartnerOnline ? "Trực tuyến" : "Ngoại tuyến"
                              }
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-slate-900 truncate">
                                {partner.displayName}
                              </span>
                              <span className="text-[11px] text-slate-400 shrink-0">
                                @{partner.username}
                              </span>
                            </div>
                            {lastMsgText ? (
                              <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                                {lastMsgText}
                              </p>
                            ) : (
                              <p className="text-xs text-slate-400 italic line-clamp-1 mt-0.5">
                                Bắt đầu cuộc trò chuyện
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : sidebarTab === "friends" ? (
                /* NỘI DUNG TAB 2: DANH SÁCH BẠN BÈ REST API (FE-12) */
                <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-2 space-y-2">
                  {/* LỜI MỜI KẾT BẠN ĐANG CHỜ DUYỆT */}
                  {friendRequests.length > 0 && (
                    <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3 shrink-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 mb-2">
                        <Bell size={14} className="text-amber-600 shrink-0" />
                        <span>Lời mời kết bạn ({friendRequests.length})</span>
                      </div>

                      <div className="space-y-1.5">
                        {friendRequests.map((req) => (
                          <div
                            key={req.id}
                            className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-xl border border-amber-200/70"
                          >
                            <div className="min-w-0 flex-1">
                              <strong className="block text-xs font-bold text-slate-900 truncate">
                                {req.senderName}
                              </strong>
                              <span className="block text-[11px] text-slate-400 truncate">
                                @{req.senderUsername}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleRespond(req.id, true)}
                                className="bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Đồng ý
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRespond(req.id, false)}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Từ chối
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {friendsLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 text-slate-500 text-xs">
                      <Loader2
                        size={22}
                        className="animate-spin text-[#0B2F64] mb-2"
                      />
                      <p>Đang tải danh sách bạn bè...</p>
                    </div>
                  ) : friends.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 text-slate-400">
                      <Users size={28} className="mb-2 opacity-40" />
                      <p className="text-xs font-semibold text-slate-600 mb-1">
                        Chưa có bạn bè nào trong danh sách.
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Xem tab Gợi ý kết bạn để kết nối bạn học cùng mục tiêu!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 flex-1">
                      {friends.map((friend) => {
                        const fId =
                          friend.id || friend.uid || friend.friendId || "";
                        const isOnline =
                          onlineUsers[fId] !== undefined
                            ? Boolean(onlineUsers[fId])
                            : friend.status === "online";
                        const isUnfriending = unfriendingId === fId;
                        const avatarSrc = friend.photoURL || friend.avatarUrl;

                        return (
                          <div
                            key={fId}
                            className="rounded-2xl p-3 bg-white border border-slate-200/70 hover:border-slate-300/80 hover:shadow-2xs transition-all flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="relative w-10 h-10 shrink-0">
                                {avatarSrc ? (
                                  <img
                                    src={avatarSrc}
                                    alt={friend.displayName}
                                    className="w-10 h-10 rounded-full object-cover ring-2 ring-white"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-slate-100 text-[#0B2F64] font-bold text-sm flex items-center justify-center ring-2 ring-white">
                                    {friend.displayName.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span
                                  className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                                    isOnline
                                      ? "bg-emerald-500"
                                      : "bg-slate-300"
                                  }`}
                                  title={
                                    isOnline ? "Trực tuyến" : "Ngoại tuyến"
                                  }
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/profile/${fId}`}
                                  className="block font-bold text-sm text-slate-900 hover:text-[#0B2F64] hover:underline truncate"
                                  title="Xem hồ sơ"
                                >
                                  {friend.displayName}
                                </Link>
                                <div className="flex items-center gap-1.5 text-[11px]">
                                  <span className="text-slate-400 truncate">
                                    @{friend.username}
                                  </span>
                                  <span className="text-slate-300">&bull;</span>
                                  <span
                                    className={
                                      isOnline
                                        ? "text-emerald-600 font-semibold"
                                        : "text-slate-400"
                                    }
                                  >
                                    {isOnline ? "Trực tuyến" : "Ngoại tuyến"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartChatWithFriend(friend)}
                                className="px-2.5 py-1.5 rounded-xl bg-[#0B2F64] hover:bg-[#0B2F64]/90 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Nhắn tin"
                              >
                                <MessageSquare size={12} />
                                <span>Chat</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUnfriend(fId, friend.displayName)
                                }
                                disabled={isUnfriending}
                                className="p-1.5 rounded-xl border border-slate-200/80 text-rose-500 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                                title="Hủy kết bạn"
                                aria-label={`Hủy kết bạn với ${friend.displayName}`}
                              >
                                {isUnfriending ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <UserMinus size={13} />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* LỐI TẮT XEM GỢI Ý KẾT BẠN */}
                  {suggestions.length > 0 && (
                    <div className="pt-2 pb-1 text-center shrink-0">
                      <button
                        type="button"
                        onClick={() => setSidebarTab("suggestions")}
                        className="text-xs font-semibold text-[#0B2F64] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus size={13} />
                        <span>
                          Xem {suggestions.length} gợi ý bạn học mới &rarr;
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* NỘI DUNG TAB 3: GỢI Ý KẾT BẠN (FE-13) */
                suggestions.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 text-slate-400">
                    <UserPlus size={28} className="mb-2 opacity-40" />
                    <p className="text-xs font-semibold text-slate-600 mb-1">
                      Chưa có gợi ý kết bạn nào.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Bạn có thể dùng ô tìm kiếm để kết nối với bạn học mới!
                    </p>
                  </div>
                ) : (
                  <div className="overflow-y-auto flex-1 space-y-1.5 p-2">
                    <div className="px-1.5 py-1 text-[11px] font-semibold text-slate-500 flex items-center justify-between">
                      <span>Gợi ý bạn học cùng mục tiêu TOEIC</span>
                      <span className="text-slate-400">
                        {suggestions.length} người
                      </span>
                    </div>

                    {suggestions.map((sug) => {
                      const sugId = String(sug.uid || sug.id || "");
                      const isSent = !!sentRequestMap[sugId];
                      const photo =
                        typeof sug.avatarUrl === "string"
                          ? sug.avatarUrl
                          : typeof sug.photoURL === "string"
                          ? sug.photoURL
                          : null;
                      const name = String(
                        sug.displayName ||
                          sug.fullName ||
                          sug.username ||
                          "Học viên"
                      );
                      const username = String(
                        sug.username || (sugId ? `user_${sugId.slice(-4)}` : "user")
                      );

                      return (
                        <div
                          key={sugId}
                          className="rounded-2xl p-3 bg-white border border-slate-200/70 hover:border-slate-300/80 hover:shadow-2xs transition-all flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="relative w-10 h-10 shrink-0">
                              {photo ? (
                                <img
                                  src={photo}
                                  alt={name}
                                  className="w-10 h-10 rounded-full object-cover ring-2 ring-white"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-100 text-[#0B2F64] font-bold text-sm flex items-center justify-center ring-2 ring-white">
                                  {name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <strong className="block text-xs font-bold text-slate-900 truncate">
                                {name}
                              </strong>
                              <span className="block text-[11px] text-slate-400 truncate">
                                @{username}
                              </span>
                              {sug.reason && (
                                <span className="inline-block mt-0.5 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                                  {String(sug.reason)}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isSent}
                            onClick={() =>
                              handleSendRequest({
                                uid: sugId,
                                displayName: name,
                                username: sug.username,
                              } as UserProfile)
                            }
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                              isSent
                                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                                : "bg-[#0B2F64] hover:bg-[#0B2F64]/90 text-white shadow-2xs"
                            }`}
                          >
                            {isSent ? (
                              <>
                                <UserCheck size={13} />
                                <span>Đã gửi</span>
                              </>
                            ) : (
                              <>
                                <UserPlus size={13} />
                                <span>Kết bạn</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          </div>

          {/* CỘT PHẢI: CỬA SỔ CHAT TRỰC TUYẾN (REALTIME) */}
          <div
            className={`flex-1 flex-col bg-white min-w-0 h-full min-h-0 ${
              mobileView === "list" ? "hidden md:flex" : "flex"
            }`}
          >
            {activeConversation ? (
              <div className="h-full flex flex-col min-h-0">
                {/* CHAT HEADER */}
                <div className="border-b border-slate-100 px-4 sm:px-5 py-3 flex items-center justify-between gap-3 bg-white shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileView("list")}
                      className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <ArrowLeft size={14} />
                      <span>Danh sách</span>
                    </button>

                    {(() => {
                      const partnerId = activeConversation.participants.find((id) => id !== user.uid) || "";
                      const partner = getPartnerProfile(activeConversation);
                      const isPartnerOnline = Boolean(onlineUsers[partnerId]);
                      return (
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative w-10 h-10 shrink-0 hidden sm:block">
                            {partner.photoURL || partner.avatarUrl ? (
                              <img
                                src={partner.photoURL || partner.avatarUrl!}
                                alt={partner.displayName}
                                className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-2xs"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0B2F64] to-blue-700 text-white font-bold text-sm flex items-center justify-center ring-2 ring-white shadow-2xs">
                                {(partner.displayName || "B")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                                isPartnerOnline
                                  ? "bg-emerald-500"
                                  : "bg-slate-300"
                              }`}
                              title={
                                isPartnerOnline
                                  ? "Đang trực tuyến"
                                  : "Ngoại tuyến"
                              }
                            />
                          </div>

                          <div className="min-w-0">
                            <Link
                              href={partnerId ? `/profile/${partnerId}` : "#"}
                              className="font-extrabold text-sm sm:text-base text-slate-900 hover:text-[#0B2F64] hover:underline truncate block"
                              title="Xem hồ sơ cá nhân"
                            >
                              {partner.displayName}
                            </Link>
                            <div className="text-xs flex items-center gap-1.5 flex-wrap">
                              <span className="text-slate-400">@{partner.username}</span>
                              <span className="text-slate-300">&bull;</span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  isPartnerOnline ? "text-emerald-600" : "text-slate-400"
                                }`}
                                title={isPartnerOnline ? "Đang trực tuyến" : "Ngoại tuyến"}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isPartnerOnline ? "bg-emerald-500" : "bg-slate-400"
                                  }`}
                                />
                                {isPartnerOnline ? "Đang trực tuyến" : "Ngoại tuyến"}
                              </span>
                              <span className="text-slate-300 hidden sm:inline">&bull;</span>
                              <span
                                className={`hidden sm:inline-flex items-center gap-1 font-medium ${
                                  isChatConnected ? "text-emerald-600" : "text-slate-400"
                                }`}
                              >
                                {isChatConnected ? "Realtime" : "Kết nối lại..."}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {(() => {
                    const partnerId = activeConversation.participants.find((id) => id !== user.uid) || "";
                    const partner = getPartnerProfile(activeConversation);
                    if (!partnerId) return null;

                    return (
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          href={`/profile/${partnerId}`}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                          title="Xem hồ sơ"
                        >
                          <UserCheck size={14} />
                          <span className="hidden sm:inline">Hồ sơ</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleUnfriend(partnerId, partner.displayName)}
                          disabled={unfriendingId === partnerId}
                          className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                          title="Hủy kết bạn"
                        >
                          {unfriendingId === partnerId ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <UserMinus size={14} />
                          )}
                          <span className="hidden sm:inline">Hủy kết bạn</span>
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* MESSAGES SCROLL AREA VỚI LAZY LOADING */}
                <div
                  ref={messagesContainerRef}
                  onScroll={handleScrollMessages}
                  className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-slate-50/30 min-h-0 flex flex-col"
                >
                  {/* NÚT TẢI THÊM TIN NHẮN CŨ NẾU CÒN */}
                  {hasMoreMessages && (
                    <div className="text-center py-1">
                      <button
                        type="button"
                        onClick={handleLoadOlderMessages}
                        disabled={loadingOlder}
                        className="px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 hover:bg-slate-50 text-slate-600 text-xs font-semibold shadow-2xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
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
                    <div className="m-auto text-center max-w-xs text-slate-400">
                      <p className="text-sm font-semibold text-slate-600 mb-1">
                        Chưa có tin nhắn nào.
                      </p>
                      <p className="text-xs leading-relaxed">
                        Hãy gửi lời chào đến bạn học để cùng nhau luyện thi TOEIC!
                      </p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMe = m.senderId === user.uid;
                      const partner = getPartnerProfile(activeConversation);

                      if (isMe) {
                        return (
                          <div key={m.id} className="self-end flex flex-col items-end max-w-[80%] sm:max-w-[70%]">
                            <div className="bg-[#0B2F64] text-white rounded-2xl rounded-tr-xs px-4 py-2.5 shadow-2xs text-sm leading-relaxed break-words">
                              {m.text}
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 px-1">
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div key={m.id} className="self-start flex items-end gap-2 max-w-[80%] sm:max-w-[70%]">
                          {partner.photoURL || partner.avatarUrl ? (
                            <img
                              src={partner.photoURL || partner.avatarUrl!}
                              alt={partner.displayName}
                              className="w-7 h-7 rounded-full object-cover shrink-0 mb-5 ring-1 ring-white"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-200 text-[#0B2F64] font-bold text-xs flex items-center justify-center shrink-0 mb-5">
                              {(partner.displayName || m.senderName || "B")
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col items-start min-w-0">
                            <div className="bg-white border border-slate-200/80 text-slate-800 rounded-2xl rounded-tl-xs px-4 py-2.5 shadow-2xs text-sm leading-relaxed break-words">
                              {m.text}
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 px-1">
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* ĐIỂM NEO CUỐI CÙNG messagesEndRef */}
                  <div ref={messagesEndRef} className="h-px shrink-0" />
                </div>

                {/* TYPING INDICATOR */}
                {isOtherTyping && (
                  <div className="px-4 sm:px-6 py-2 bg-slate-50/70 border-t border-slate-100 flex items-center gap-2.5 text-xs text-slate-500 shrink-0">
                    <div className="inline-flex items-center gap-1">
                      <span className="chat-typing-dot" />
                      <span className="chat-typing-dot" />
                      <span className="chat-typing-dot" />
                    </div>
                    <span>
                      <strong className="font-semibold text-slate-700">
                        {typingUser || "Bạn học"}
                      </strong>{" "}
                      đang soạn tin...
                    </span>
                  </div>
                )}

                {/* CHAT INPUT BAR */}
                <form
                  onSubmit={handleSendMessage}
                  className="border-t border-slate-100 p-3 sm:p-4 bg-white flex items-center gap-2 shrink-0"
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
                    className="flex-1 rounded-full bg-slate-100 border border-slate-200/90 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0B2F64]/20 focus:border-[#0B2F64]/40 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim()}
                    aria-label="Gửi tin nhắn"
                    className="w-10 h-10 rounded-full bg-[#0B2F64] text-white flex items-center justify-center hover:bg-[#0B2F64]/90 hover:scale-105 active:scale-95 transition-all shadow-xs disabled:opacity-40 disabled:hover:scale-100 cursor-pointer shrink-0"
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center p-6 text-center">
                <div className="max-w-sm">
                  <div className="w-18 h-18 rounded-3xl bg-blue-50 text-[#0B2F64] flex items-center justify-center mx-auto mb-3.5">
                    <MessageSquare size={32} />
                  </div>
                  <h4 className="text-base font-extrabold text-slate-900 mb-1.5">
                    Chọn một cuộc trò chuyện
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Chọn bạn học từ danh sách bên trái hoặc tìm kiếm bạn mới để bắt đầu thảo luận bài tập & đề thi TOEIC!
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
