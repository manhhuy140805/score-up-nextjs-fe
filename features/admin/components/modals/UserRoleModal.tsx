"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  ShieldCheck,
  GraduationCap,
  User,
  X,
  Check,
  Loader2,
  Calendar,
} from "lucide-react";
import { UserProfile, UserRole } from "@/types";

interface UserRoleModalProps {
  isOpen: boolean;
  user: UserProfile | null;
  onClose: () => void;
  onSaveRole: (targetUser: UserProfile, newRole: UserRole) => Promise<void> | void;
}

const formatDate = (dateStr?: string): string => {
  if (!dateStr) return "Chưa ghi nhận";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function UserRoleModal({
  isOpen,
  user,
  onClose,
  onSaveRole,
}: UserRoleModalProps) {
  useBodyScrollLock(isOpen);

  const [prevUserUid, setPrevUserUid] = useState<string | undefined>(user?.uid);
  const [selectedRole, setSelectedRole] = useState<UserRole>(user?.role || "user");
  const [isSaving, setIsSaving] = useState(false);

  if (user && user.uid !== prevUserUid) {
    setPrevUserUid(user.uid);
    setSelectedRole(user.role || "user");
  }

  if (!isOpen || !user) return null;

  const handleSave = async () => {
    if (selectedRole === user.role) {
      onClose();
      return;
    }
    setIsSaving(true);
    try {
      await onSaveRole(user, selectedRole);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const displayInitial =
    (user.displayName || user.username || user.email || "U")[0]?.toUpperCase() || "U";
  const avatarUrl = user.photoURL || user.avatarUrl;

  const roleOptions: Array<{
    role: UserRole;
    title: string;
    description: string;
    icon: React.ReactNode;
    badgeStyle: string;
  }> = [
    {
      role: "user",
      title: "Học viên",
      description: "Quyền tài khoản học tập tiêu chuẩn. Làm bài thi, lưu từ vựng, flashcard và xem kết quả cá nhân.",
      icon: <User size={18} className="text-slate-600" />,
      badgeStyle: "bg-slate-100 text-slate-700 border-slate-200",
    },
    {
      role: "teacher",
      title: "Giáo viên",
      description: "Quyền biên soạn bài học và giảng dạy. Soạn thảo đề thi, quản lý bộ từ vựng và hỗ trợ học viên.",
      icon: <GraduationCap size={18} className="text-purple-700" />,
      badgeStyle: "bg-purple-50 text-purple-700 border-purple-200",
    },
    {
      role: "admin",
      title: "Quản trị viên (Admin)",
      description: "Toàn quyền quản trị hệ thống. Quản lý toàn bộ danh mục, đề thi, từ vựng, phân quyền tài khoản và cấu hình.",
      icon: <ShieldCheck size={18} className="text-[#0B2F64]" />,
      badgeStyle: "bg-blue-50 text-[#0B2F64] border-blue-200",
    },
  ];

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-5 sm:p-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B2F64] border border-blue-100 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} strokeWidth={2} />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-900 leading-tight">
                Phân quyền tài khoản
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Xem chi tiết người dùng và cập nhật vai trò phân quyền
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X size={18} />
          </button>
        </div>

        {/* MODAL BODY (SCROLLABLE) */}
        <div className="space-y-4 pt-4 pb-2 overflow-y-auto flex-1 pr-0.5">
          {/* USER INFO SPOTLIGHT CARD */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center gap-3">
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
              <span className="w-11 h-11 rounded-full bg-slate-800 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {displayInitial}
              </span>
            )}

            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm text-slate-900 truncate">
                {user.displayName || user.username || "Chưa đặt tên"}
              </div>
              <div className="text-xs text-slate-500 font-mono truncate mt-0.5">
                @{user.username} {user.email && `• ${user.realEmail || user.email}`}
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono mt-1">
                <span>UID: {user.uid.slice(0, 10)}...</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar size={11} />
                  <span>Hoạt động: {formatDate(user.lastActive)}</span>
                </span>
              </div>
            </div>
          </div>

          {/* ROLE SELECTOR CARDS */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Chọn vai trò phân quyền
            </label>
            <div className="space-y-2.5">
              {roleOptions.map((opt) => {
                const isSelected = selectedRole === opt.role;

                return (
                  <div
                    key={opt.role}
                    onClick={() => setSelectedRole(opt.role)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? "border-[#0B2F64] bg-blue-50/20 ring-2 ring-[#0B2F64]/10"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                    }`}
                  >
                    {/* Radio circle */}
                    <div
                      className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? "border-[#0B2F64] bg-[#0B2F64]"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>

                    {/* Role Icon & Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="shrink-0">{opt.icon}</div>
                        <span className="font-bold text-xs text-slate-900">
                          {opt.title}
                        </span>
                        {user.role === opt.role && (
                          <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                            Hiện tại
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="h-9 px-4 rounded-lg bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={14} className="animate-spin text-white" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Check size={14} strokeWidth={2.5} />
                <span>Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
