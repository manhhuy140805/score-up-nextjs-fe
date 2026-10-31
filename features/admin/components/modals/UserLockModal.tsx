"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
  ShieldAlert,
  Calendar,
} from "lucide-react";
import { UserProfile } from "@/types";

interface UserLockModalProps {
  isOpen: boolean;
  user: UserProfile | null;
  onClose: () => void;
  onLockUser: (targetUser: UserProfile, reason: string) => Promise<void> | void;
  onUnlockUser: (targetUser: UserProfile) => Promise<void> | void;
}

const PRESET_REASONS = [
  "Vi phạm tiêu chuẩn cộng đồng ScoreUp",
  "Nghi vấn gian lận kết quả làm bài thi",
  "Phát tán spam hoặc quảng cáo trái phép",
  "Hành vi lăng mạ, quấy rối thành viên khác",
  "Tạm khóa theo yêu cầu bảo mật của chủ tài khoản",
];

export default function UserLockModal({
  isOpen,
  user,
  onClose,
  onLockUser,
  onUnlockUser,
}: UserLockModalProps) {
  useBodyScrollLock(isOpen);

  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !user) return null;

  const isCurrentlyLocked = Boolean(user.isLocked);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      if (isCurrentlyLocked) {
        await onUnlockUser(user);
      } else {
        await onLockUser(user, reason.trim() || "Vi phạm quy chế hệ thống");
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const avatarUrl = user.photoURL || user.avatarUrl;
  const displayInitial =
    (user.displayName || user.username || user.email || "U")[0]?.toUpperCase() || "U";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div
          className={`px-6 py-4.5 border-b flex items-center justify-between ${
            isCurrentlyLocked
              ? "bg-emerald-50/50 border-emerald-100"
              : "bg-rose-50/50 border-rose-100"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isCurrentlyLocked
                  ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                  : "bg-rose-100 text-rose-700 border-rose-200"
              }`}
            >
              {isCurrentlyLocked ? (
                <Unlock size={18} strokeWidth={2.25} />
              ) : (
                <Lock size={18} strokeWidth={2.25} />
              )}
            </div>
            <div>
              <h2
                id="lock-modal-title"
                className="text-base font-bold text-slate-900 leading-tight"
              >
                {isCurrentlyLocked ? "Mở khóa tài khoản" : "Khóa tài khoản người dùng"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isCurrentlyLocked
                  ? "Khôi phục quyền truy cập vào hệ thống cho học viên"
                  : "Đình chỉ quyền truy cập của người dùng này vào ScoreUp"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Target User Summary Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
            {avatarUrl ? (
              <span className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-white flex items-center justify-center">
                <Image
                  src={avatarUrl.split("?")[0]}
                  alt={user.displayName || "Avatar"}
                  width={44}
                  height={44}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              </span>
            ) : (
              <span className="w-11 h-11 rounded-full bg-slate-800 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                {displayInitial}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm truncate">
                  {user.displayName || user.username || "Chưa đặt tên"}
                </h3>
                {isCurrentlyLocked ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                    Đang bị khóa
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                    Đang hoạt động
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 font-mono truncate">
                {user.realEmail || user.email || `@${user.username}`}
              </div>
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                UID: {user.uid.slice(0, 14)}...
              </div>
            </div>
          </div>

          {/* Mode 1: Locking Account */}
          {!isCurrentlyLocked ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Cảnh báo tác động: </span>
                  Khi bị khóa, người dùng sẽ bị buộc đăng xuất ngay lập tức và không thể đăng nhập lại vào ScoreUp cho tới khi được Quản trị viên mở khóa.
                </div>
              </div>

              <div>
                <label
                  htmlFor="lock-reason"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Lý do khóa tài khoản <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="lock-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Nhập lý do chi tiết (sẽ hiển thị khi người dùng cố gắng đăng nhập)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
                />
              </div>

              {/* Preset suggestion chips */}
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-2">
                  Lý do nhanh (Bấm để chọn):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_REASONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReason(preset)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer text-left ${
                        reason === preset
                          ? "bg-rose-50 border-rose-200 text-rose-700 font-medium"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Mode 2: Unlocking Account */
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-start gap-2.5 text-xs text-emerald-900">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Xác nhận mở khóa: </span>
                  Tài khoản sẽ được kích hoạt lại ngay lập tức. Học viên có thể tiếp tục đăng nhập và học tập như bình thường.
                </div>
              </div>

              {user.lockReason && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <ShieldAlert size={14} className="text-rose-500" />
                    <span>Lý do đã khóa trước đây:</span>
                  </div>
                  <p className="text-slate-600 italic pl-5">“{user.lockReason}”</p>
                  {user.lockedAt && (
                    <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1 pl-5 pt-1">
                      <Calendar size={11} />
                      <span>Thời điểm khóa: {new Date(user.lockedAt).toLocaleString("vi-VN")}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 px-4 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>

          {!isCurrentlyLocked ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-9 px-5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 transition-colors shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Đang khóa...</span>
                </>
              ) : (
                <>
                  <Lock size={14} />
                  <span>Xác nhận khóa</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-9 px-5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Đang mở khóa...</span>
                </>
              ) : (
                <>
                  <Unlock size={14} />
                  <span>Xác nhận mở khóa</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
