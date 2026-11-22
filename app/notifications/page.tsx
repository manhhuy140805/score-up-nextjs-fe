"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Bell,
  Sparkles,
  BookOpen,
  Trophy,
  CheckCheck,
  Trash2,
  ChevronRight,
  Clock,
  ArrowRight,
  Info,
  Loader2,
} from "lucide-react";
import { NotificationItem } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { notificationService } from "@/services/notification.service";

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    type: "system",
    title: "Chào mừng bạn đến với ScoreUp TOEIC! 🚀",
    message: "Chúc mừng bạn đã gia nhập cộng đồng ôn thi TOEIC. Hãy cập nhật đầy đủ Họ tên, Nickname và chọn Ảnh đại diện trong hồ sơ của bạn nhé!",
    timestamp: "Hôm nay, 10:00",
    read: false,
    actionUrl: "/profile",
    actionLabel: "Xem Hồ sơ cá nhân"
  },
  {
    id: "notif-2",
    type: "study",
    title: "Nhắc nhở ôn luyện từ vựng mỗi ngày 📚",
    message: "Học đều đặn 15-20 từ vựng mỗi ngày giúp bạn ghi nhớ sâu và phản xạ nhanh trong bài thi Reading Part 5 & 6.",
    timestamp: "Hôm nay, 08:30",
    read: false,
    actionUrl: "/?category=vocabulary",
    actionLabel: "Luyện Từ Vựng ngay"
  },
  {
    id: "notif-3",
    type: "news",
    title: "Cập nhật kho đề thi mẫu TOEIC format mới 🎯",
    message: "Hệ thống đã sẵn sàng các bộ câu hỏi mẫu Part 5 với giải thích chi tiết đáp án và phiên âm IPA quốc tế.",
    timestamp: "Hôm qua, 15:45",
    read: true,
    actionUrl: "/",
    actionLabel: "Khám phá đề thi"
  },
  {
    id: "notif-4",
    type: "achievement",
    title: "Khởi động mục tiêu chinh phục 750+ TOEIC 🏆",
    message: "Đừng quên tạo các thư mục học tập riêng biệt tại Không gian cá nhân để gom nhóm từ vựng theo chủ đề chuyên biệt.",
    timestamp: "2 ngày trước",
    read: true,
    actionUrl: "/my-space",
    actionLabel: "Vào Không gian cá nhân"
  }
];

const getStoredNotifications = (): NotificationItem[] => {
  if (typeof window === "undefined") return INITIAL_NOTIFICATIONS;
  try {
    const savedReadIds = localStorage.getItem("scoreup_read_notif_ids");
    if (savedReadIds) {
      const parsedIds: string[] = JSON.parse(savedReadIds);
      return INITIAL_NOTIFICATIONS.map((n) =>
        parsedIds.includes(n.id) ? { ...n, read: true } : n
      );
    }
  } catch {
    // fallback
  }
  return INITIAL_NOTIFICATIONS;
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => getStoredNotifications());
  const [filter, setFilter] = useState<"all" | "unread" | "system" | "study">("all");
  const [isLoadingNotifs, setIsLoadingNotifs] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadNotifications = async () => {
      setIsLoadingNotifs(true);
      try {
        const apiNotifs = await notificationService.getNotifications();
        if (!isMounted) return;
        const savedReadIds = typeof window !== "undefined"
          ? JSON.parse(localStorage.getItem("scoreup_read_notif_ids") || "[]")
          : [];

        // Kết hợp thông báo từ REST API và thông báo hệ thống mẫu nếu cần
        const rawList = Array.isArray(apiNotifs) && apiNotifs.length > 0
          ? apiNotifs
          : INITIAL_NOTIFICATIONS;

        const withReadStatus = rawList.map((n) => ({
          ...n,
          read: savedReadIds.includes(n.id) || Boolean(n.read),
        }));
        setNotifications(withReadStatus);
      } catch (err) {
        console.warn("Could not load notifications from REST API:", err);
      } finally {
        if (isMounted) setIsLoadingNotifs(false);
      }
    };

    loadNotifications();
    return () => {
      isMounted = false;
    };
  }, [user?.uid]);

  const saveReadIds = (list: NotificationItem[]) => {
    try {
      const readIds = list.filter((n) => n.read).map((n) => n.id);
      localStorage.setItem("scoreup_read_notif_ids", JSON.stringify(readIds));
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    saveReadIds(updated);

    try {
      await notificationService.markAllAsRead();
    } catch (err) {
      console.warn("Could not mark all notifications as read via API:", err);
    }
  };

  const toggleRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    const newReadStatus = !target?.read;

    const updated = notifications.map((n) =>
      n.id === id ? { ...n, read: newReadStatus } : n
    );
    setNotifications(updated);
    saveReadIds(updated);

    if (newReadStatus) {
      try {
        await notificationService.markAsRead(id);
      } catch (err) {
        console.warn("Could not mark notification as read via API:", err);
      }
    }
  };

  const deleteNotification = async (id: string) => {
    const updated = notifications.filter((n) => n.id !== id);
    setNotifications(updated);
    saveReadIds(updated);

    try {
      await notificationService.deleteNotification(id);
    } catch (err) {
      console.warn("Could not delete notification via API:", err);
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "system") return n.type === "system" || n.type === "news";
    if (filter === "study") return n.type === "study" || n.type === "achievement";
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getTypeIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "study":
        return <BookOpen size={18} className="text-[#0084FF]" />;
      case "achievement":
        return <Trophy size={18} className="text-[#FFB800]" />;
      case "news":
        return <Sparkles size={18} className="text-purple-500" />;
      case "system":
      default:
        return <Info size={18} className="text-[#0B2F64]" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <Navbar />

      <main className="flex-1">
        {/* TOP BANNER: DEEP NAVY (#0B2F64) */}
        <section className="bg-[#0B2F64] text-white pt-7 pb-9 border-b border-[#071F43] relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Breadcrumbs */}
            <nav className="flex items-center gap-2 text-xs text-white/70 font-semibold mb-4" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
              <ChevronRight size={14} className="text-white/40" />
              <Link href="/profile" className="hover:text-white transition-colors">Hồ sơ</Link>
              <ChevronRight size={14} className="text-white/40" />
              <span className="text-[#FFB800] font-bold">Thông báo</span>
            </nav>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-[#FFB800] border border-white/15 shadow-sm relative">
                  <Bell size={24} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white font-black text-[11px] flex items-center justify-center border-2 border-[#0B2F64]">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight uppercase">
                    Trung tâm Thông báo
                  </h1>
                  <p className="text-xs sm:text-sm text-white/80 font-medium flex items-center gap-2">
                    <span>Cập nhật tin tức học tập, nhắc nhở bài thi và thông báo từ ScoreUp</span>
                    {isLoadingNotifs && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-white/70 font-normal">
                        <Loader2 size={11} className="animate-spin text-[#FFB800]" />
                        <span>Đang tải...</span>
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all flex items-center gap-2 border border-white/20 cursor-pointer shadow-xs active:scale-95"
                >
                  <CheckCheck size={16} />
                  <span>Đánh dấu đã đọc tất cả</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* NOTIFICATIONS CONTENT: #F8FAFC */}
        <section className="py-10 bg-[#F8FAFC]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            {/* FILTER TABS (EDTECH UNDERLINE STYLE) */}
            <div className="border-b border-slate-200">
              <nav className="flex gap-4 sm:gap-8 overflow-x-auto no-scrollbar -mb-px">
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className={`py-3.5 px-1 text-xs sm:text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    filter === "all"
                      ? "border-[#FFB800] text-[#0B2F64]"
                      : "border-transparent text-[#64748B] hover:text-[#0B2F64]"
                  }`}
                >
                  Tất cả ({notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("unread")}
                  className={`py-3.5 px-1 text-xs sm:text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    filter === "unread"
                      ? "border-[#FFB800] text-[#0B2F64]"
                      : "border-transparent text-[#64748B] hover:text-[#0B2F64]"
                  }`}
                >
                  <span>Chưa đọc</span>
                  {unreadCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("study")}
                  className={`py-3.5 px-1 text-xs sm:text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    filter === "study"
                      ? "border-[#FFB800] text-[#0B2F64]"
                      : "border-transparent text-[#64748B] hover:text-[#0B2F64]"
                  }`}
                >
                  Học tập & Tiến độ
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("system")}
                  className={`py-3.5 px-1 text-xs sm:text-sm font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    filter === "system"
                      ? "border-[#FFB800] text-[#0B2F64]"
                      : "border-transparent text-[#64748B] hover:text-[#0B2F64]"
                  }`}
                >
                  Hệ thống & Tin mới
                </button>
              </nav>
            </div>

            {/* LIST ITEMS */}
            <div className="space-y-3">
              {filteredNotifications.length === 0 ? (
                <div className="bg-white rounded-2xl p-12 text-center border border-[#0B2F64]/8 shadow-[0_4px_20px_rgba(11,47,100,0.06)] space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Bell size={28} />
                  </div>
                  <h3 className="text-base font-extrabold uppercase tracking-wide text-[#0B2F64]">
                    Không có thông báo nào trong danh mục này
                  </h3>
                  <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                    Bạn đã xem hết các thông báo gần đây. Chúng tôi sẽ nhắc nhở ngay khi có thông tin mới!
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      notif.read
                        ? "border-[#0B2F64]/8 hover:border-[#0B2F64]/20 shadow-[0_4px_20px_rgba(11,47,100,0.04)]"
                        : "border-[#0084FF]/40 bg-blue-50/20 shadow-[0_4px_20px_rgba(0,132,255,0.08)] ring-1 ring-blue-100"
                    }`}
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/60 flex items-center justify-center shrink-0 mt-0.5">
                        {getTypeIcon(notif.type)}
                      </div>
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className={`text-sm font-extrabold truncate ${notif.read ? "text-[#1E293B]" : "text-[#0B2F64] font-black"}`}>
                            {notif.title}
                          </h4>
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-[#0084FF] shrink-0" title="Chưa đọc" />
                          )}
                        </div>
                        <p className="text-xs text-[#64748B] leading-relaxed font-medium">
                          {notif.message}
                        </p>
                        <div className="flex items-center gap-4 pt-1 text-[11px] text-[#64748B] font-semibold">
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {notif.timestamp}
                          </span>
                          {notif.actionUrl && (
                            <Link
                              href={notif.actionUrl}
                              className="text-[#0B2F64] hover:text-[#0084FF] font-bold flex items-center gap-1 hover:underline transition-colors"
                            >
                              <span>{notif.actionLabel || "Xem chi tiết"}</span>
                              <ArrowRight size={12} />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleRead(notif.id)}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#64748B] hover:text-[#0B2F64] hover:bg-slate-100 transition-colors cursor-pointer border border-transparent hover:border-slate-200"
                      >
                        {notif.read ? "Đánh dấu chưa đọc" : "Đã đọc"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNotification(notif.id)}
                        className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Xóa thông báo"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
