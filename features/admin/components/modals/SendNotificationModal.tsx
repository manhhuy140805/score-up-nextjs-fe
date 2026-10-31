"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  Bell,
  Sparkles,
  BookOpen,
  Trophy,
  Info,
  X,
  Loader2,
  Send,
  Users,
  ExternalLink,
} from "lucide-react";
import { UserProfile, NotificationType } from "@/types";
import { SendNotificationPayload } from "@/services/notification.service";

interface SendNotificationModalProps {
  isOpen: boolean;
  user: UserProfile | null; // null means send to ALL users (broadcast)
  onClose: () => void;
  onSendNotification: (payload: SendNotificationPayload) => Promise<void> | void;
}

const NOTIFICATION_TYPES: {
  type: NotificationType;
  label: string;
  icon: typeof Info;
  colorClass: string;
  badgeClass: string;
}[] = [
  {
    type: "system",
    label: "Hệ thống",
    icon: Info,
    colorClass: "text-[#0B2F64]",
    badgeClass: "bg-blue-50 border-blue-200 text-[#0B2F64]",
  },
  {
    type: "study",
    label: "Học tập",
    icon: BookOpen,
    colorClass: "text-[#0084FF]",
    badgeClass: "bg-sky-50 border-sky-200 text-sky-700",
  },
  {
    type: "achievement",
    label: "Thành tích",
    icon: Trophy,
    colorClass: "text-[#FFB800]",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
  },
  {
    type: "news",
    label: "Tin tức",
    icon: Sparkles,
    colorClass: "text-purple-600",
    badgeClass: "bg-purple-50 border-purple-200 text-purple-700",
  },
];

const PRESET_TEMPLATES = [
  {
    title: "Nhắc nhở hoàn thành lộ trình TOEIC mục tiêu 📚",
    message: "Bạn ơi, hãy dành 15-20 phút hôm nay để làm một bài mini-test và củng cố từ vựng nhé. Sự kiên trì mỗi ngày sẽ tạo nên kết quả bứt phá!",
    type: "study" as NotificationType,
    actionUrl: "/",
    actionLabel: "Luyện đề ngay",
  },
  {
    title: "Chúc mừng bạn đạt thành tích học tập xuất sắc! 🏆",
    message: "Ban Quản trị ScoreUp xin chúc mừng bạn đã đạt kết quả bài thi ấn tượng và vươn lên vị trí cao trên Bảng xếp hạng tuần.",
    type: "achievement" as NotificationType,
    actionUrl: "/profile",
    actionLabel: "Xem Bảng vàng",
  },
  {
    title: "Thông báo cập nhật nội dung đề thi & từ vựng mới 🚀",
    message: "Hệ thống vừa cập nhật thêm các bộ đề thi thử định dạng mới và các học phần từ vựng trọng tâm Part 5 & 6. Mời bạn vào trải nghiệm!",
    type: "news" as NotificationType,
    actionUrl: "/?category=vocabulary",
    actionLabel: "Khám phá ngay",
  },
  {
    title: "Cảnh báo nhắc nhở tuân thủ quy chế tài khoản ⚠️",
    message: "Hệ thống ghi nhận dấu hiệu bất thường trong việc đăng nhập hoặc làm bài thi của bạn. Vui lòng kiểm tra lại tài khoản để đảm bảo tính minh bạch.",
    type: "system" as NotificationType,
    actionUrl: "/settings",
    actionLabel: "Cài đặt tài khoản",
  },
];

export default function SendNotificationModal({
  isOpen,
  user,
  onClose,
  onSendNotification,
}: SendNotificationModalProps) {
  useBodyScrollLock(isOpen);

  const [type, setType] = useState<NotificationType>("system");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [actionUrl, setActionUrl] = useState("");
  const [actionLabel, setActionLabel] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const isBroadcast = !user;

  const handleApplyPreset = (preset: typeof PRESET_TEMPLATES[0]) => {
    setTitle(preset.title);
    setMessage(preset.message);
    setType(preset.type);
    setActionUrl(preset.actionUrl);
    setActionLabel(preset.actionLabel);
    setErrorMsg("");
  };

  const handleSend = async () => {
    if (!title.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề thông báo.");
      return;
    }
    if (!message.trim()) {
      setErrorMsg("Vui lòng nhập nội dung thông báo.");
      return;
    }

    setIsSending(true);
    setErrorMsg("");
    try {
      await onSendNotification({
        userId: user ? user.uid : "all",
        targetUserName: user ? (user.displayName || user.username) : "Tất cả người dùng",
        type,
        title: title.trim(),
        message: message.trim(),
        actionUrl: actionUrl.trim(),
        actionLabel: actionLabel.trim(),
      });
      onClose();
    } catch {
      setErrorMsg("Không thể gửi thông báo. Vui lòng thử lại sau.");
    } finally {
      setIsSending(false);
    }
  };

  const avatarUrl = user?.photoURL || user?.avatarUrl;
  const displayInitial =
    user ? (user.displayName || user.username || user.email || "U")[0]?.toUpperCase() : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSending) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B2F64] border border-blue-200/80 flex items-center justify-center shrink-0">
              <Bell size={18} strokeWidth={2.25} />
            </div>
            <div>
              <h2
                id="notif-modal-title"
                className="text-base font-bold text-slate-900 leading-tight"
              >
                {isBroadcast ? "Gửi thông báo toàn hệ thống" : `Gửi thông báo đến học viên`}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isBroadcast
                  ? "Tất cả người dùng ScoreUp sẽ nhận được thông báo này"
                  : `Người nhận: ${user.displayName || user.username}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Recipient Card */}
          {user ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
              {avatarUrl ? (
                <span className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-white flex items-center justify-center">
                  <Image
                    src={avatarUrl.split("?")[0]}
                    alt={user.displayName || "Avatar"}
                    width={40}
                    height={40}
                    unoptimized
                    className="w-full h-full object-cover"
                  />
                </span>
              ) : (
                <span className="w-10 h-10 rounded-full bg-slate-800 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                  {displayInitial}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-900 text-xs truncate">
                  {user.displayName || user.username}
                </div>
                <div className="text-[11px] text-slate-500 font-mono truncate">
                  {user.realEmail || user.email || `@${user.username}`}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center gap-3 text-xs text-[#0B2F64]">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                <Users size={16} />
              </div>
              <div className="font-medium">
                Thông báo chung sẽ được chuyển đến Trung tâm Thông báo của tất cả học viên trong hệ thống.
              </div>
            </div>
          )}

          {/* Notification Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phân loại thông báo
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {NOTIFICATION_TYPES.map((t) => {
                const Icon = t.icon;
                const isSelected = type === t.type;
                return (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => setType(t.type)}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? "bg-[#0B2F64]/5 border-[#0B2F64] shadow-xs ring-1 ring-[#0B2F64]/20"
                        : "bg-white border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <Icon size={16} className={isSelected ? "text-[#0B2F64]" : t.colorClass} />
                    <span
                      className={`text-xs font-semibold ${
                        isSelected ? "text-[#0B2F64]" : "text-slate-700"
                      }`}
                    >
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preset Templates */}
          <div>
            <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
              Mẫu thông báo sẵn có (Bấm để áp dụng):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {PRESET_TEMPLATES.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="text-left text-[11px] p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 truncate transition-colors cursor-pointer"
                  title={preset.title}
                >
                  <span className="font-medium truncate block">{preset.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Title Input */}
          <div>
            <label
              htmlFor="notif-title"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tiêu đề thông báo <span className="text-rose-500">*</span>
            </label>
            <input
              id="notif-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Nhắc nhở hoàn thành bài thi TOEIC..."
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/20 focus:border-[#0B2F64] transition-all"
            />
          </div>

          {/* Message Textarea */}
          <div>
            <label
              htmlFor="notif-message"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nội dung thông báo <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="notif-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Nhập nội dung thông điệp gửi tới người dùng..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/20 focus:border-[#0B2F64] transition-all resize-none"
            />
          </div>

          {/* Action Link & Label (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="notif-action-url"
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                Đường dẫn liên kết (Tùy chọn)
              </label>
              <div className="relative">
                <input
                  id="notif-action-url"
                  type="text"
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="Ví dụ: /profile hoặc /my-space"
                  className="w-full h-8 pl-7 pr-3 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/20 focus:border-[#0B2F64]"
                />
                <ExternalLink
                  size={12}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="notif-action-label"
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                Nhãn nút bấm (Tùy chọn)
              </label>
              <input
                id="notif-action-label"
                type="text"
                value={actionLabel}
                onChange={(e) => setActionLabel(e.target.value)}
                placeholder="Ví dụ: Xem chi tiết"
                className="w-full h-8 px-3 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/20 focus:border-[#0B2F64]"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="h-9 px-4 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={isSending}
            className="h-9 px-5 rounded-xl text-xs font-bold text-white bg-[#0B2F64] hover:bg-[#071F43] active:bg-[#051630] transition-colors shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            {isSending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Đang gửi...</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Gửi thông báo</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
