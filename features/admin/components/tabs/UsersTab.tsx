"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  ShieldCheck,
  Shield,
  GraduationCap,
  Search,
  X,
  Users,
  Bell,
  Lock,
  Unlock,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { UserProfile, UserRole } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { SendNotificationPayload } from "@/services/notification.service";
import UserRoleModal from "../modals/UserRoleModal";
import UserLockModal from "../modals/UserLockModal";
import SendNotificationModal from "../modals/SendNotificationModal";

interface UsersTabProps {
  users?: UserProfile[];
  userSearch: string;
  setUserSearch: (v: string) => void;
  filteredUsers: UserProfile[];
  handleToggleUserRole?: (user: UserProfile) => void;
  handleUpdateUserRole?: (user: UserProfile, newRole: UserRole) => void;
  handleSaveUserRole?: (user: UserProfile, newRole: UserRole) => Promise<boolean> | void;
  handleLockUser?: (user: UserProfile, reason: string) => Promise<boolean> | void;
  handleUnlockUser?: (user: UserProfile) => Promise<boolean> | void;
  handleSendNotification?: (payload: SendNotificationPayload) => Promise<boolean> | void;
}

const formatDate = (dateStr?: string): string => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export default function UsersTab({
  users,
  userSearch,
  setUserSearch,
  filteredUsers,
  handleUpdateUserRole,
  handleSaveUserRole,
  handleLockUser,
  handleUnlockUser,
  handleSendNotification,
}: UsersTabProps) {
  const { user: currentUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "teacher" | "user">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "locked">("all");

  // Modals state
  const [selectedUserForRole, setSelectedUserForRole] = useState<UserProfile | null>(null);
  const [selectedUserForLock, setSelectedUserForLock] = useState<UserProfile | null>(null);
  const [selectedUserForNotif, setSelectedUserForNotif] = useState<UserProfile | null>(null);
  const [isBroadcastNotifOpen, setIsBroadcastNotifOpen] = useState(false);

  const allUsers = users || filteredUsers;
  const totalUsersCount = allUsers.length;
  const adminCount = useMemo(
    () => allUsers.filter((u) => u.role === "admin").length,
    [allUsers]
  );
  const teacherCount = useMemo(
    () => allUsers.filter((u) => u.role === "teacher").length,
    [allUsers]
  );
  const studentCount = useMemo(
    () => allUsers.filter((u) => u.role !== "admin" && u.role !== "teacher").length,
    [allUsers]
  );
  const lockedCount = useMemo(
    () => allUsers.filter((u) => Boolean(u.isLocked)).length,
    [allUsers]
  );

  const displayedUsers = useMemo(() => {
    return filteredUsers.filter((u) => {
      // Role filter
      if (roleFilter === "admin" && u.role !== "admin") return false;
      if (roleFilter === "teacher" && u.role !== "teacher") return false;
      if (roleFilter === "user" && (u.role === "admin" || u.role === "teacher")) return false;

      // Status filter
      if (statusFilter === "active" && u.isLocked) return false;
      if (statusFilter === "locked" && !u.isLocked) return false;

      return true;
    });
  }, [filteredUsers, roleFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* 1. SECTION HEADER: Clean Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản lý người dùng
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Danh sách tài khoản học viên, giáo viên và quản trị viên hệ thống ScoreUp
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsBroadcastNotifOpen(true)}
          className="h-8.5 px-3.5 rounded-lg text-xs font-semibold text-white bg-[#0B2F64] hover:bg-[#071F43] active:bg-[#051630] transition-colors shadow-2xs cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <Bell size={13} />
          <span>Thông báo toàn hệ thống</span>
        </button>
      </div>

      {/* 2. TABLE WRAPPER WITH COMPACT TOOLBAR */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        {/* Table Toolbar: Search & Dropdown Filters */}
        <div className="p-3 sm:p-3.5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-2xl">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm người dùng theo tên, email, UID..."
                className="w-full h-8.5 pl-8.5 pr-7 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 transition-colors placeholder:text-slate-400 text-slate-900"
              />
              {userSearch && (
                <button
                  type="button"
                  onClick={() => setUserSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Role Filter Dropdown */}
            <div className="relative sm:w-44 shrink-0">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as "all" | "admin" | "teacher" | "user")}
                className="w-full h-8.5 pl-3 pr-8 text-xs bg-slate-50/70 hover:bg-slate-100/60 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:bg-white focus:border-slate-400 cursor-pointer transition-colors appearance-none"
              >
                <option value="all">Tất cả vai trò ({totalUsersCount})</option>
                <option value="user">Học viên ({studentCount})</option>
                <option value="teacher">Giáo viên ({teacherCount})</option>
                <option value="admin">Quản trị viên ({adminCount})</option>
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
            </div>

            {/* Status Filter Dropdown */}
            <div className="relative sm:w-40 shrink-0">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "locked")}
                className="w-full h-8.5 pl-3 pr-8 text-xs bg-slate-50/70 hover:bg-slate-100/60 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:bg-white focus:border-slate-400 cursor-pointer transition-colors appearance-none"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động ({totalUsersCount - lockedCount})</option>
                <option value="locked">Bị khóa ({lockedCount})</option>
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
            </div>

            {/* Reset Filters Button */}
            {(userSearch || roleFilter !== "all" || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setUserSearch("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
                className="h-8.5 px-2 text-[11px] text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw size={12} />
                <span>Đặt lại</span>
              </button>
            )}
          </div>

          <div className="text-xs text-slate-500 font-medium shrink-0 self-end md:self-auto font-mono">
            {displayedUsers.length} / {totalUsersCount} tài khoản
          </div>
        </div>

        {/* Table Content */}
        {displayedUsers.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 border border-slate-200/80 flex items-center justify-center mx-auto mb-3">
              <Users size={22} strokeWidth={1.75} />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {userSearch ? "Không tìm thấy người dùng phù hợp" : "Chưa có tài khoản nào"}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {userSearch
                ? `Không có người dùng nào khớp với từ khóa "${userSearch}".`
                : "Hệ thống chưa ghi nhận người dùng nào trong danh sách."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Người Dùng</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4 w-28">Vai Trò</th>
                  <th className="py-3 px-4 w-28">Trạng Thái</th>
                  <th className="py-3 px-4 text-right">Hoạt Động Gần Nhất</th>
                  <th className="py-3 px-4 text-right w-56">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedUsers.map((u) => {
                  const role = u.role || "user";
                  const isAdminRole = role === "admin";
                  const isTeacherRole = role === "teacher";
                  const isCurrentAuthUser = currentUser?.uid === u.uid;
                  const isLocked = Boolean(u.isLocked);
                  const avatarUrl = u.photoURL || u.avatarUrl;
                  const displayInitial =
                    (u.displayName || u.username || u.email || "U")[0]?.toUpperCase() || "U";

                  return (
                    <tr
                      key={u.uid}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isLocked ? "bg-rose-50/20" : ""
                      }`}
                    >
                      {/* Name & Username */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {avatarUrl ? (
                            <span className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-slate-100 flex items-center justify-center">
                              <Image
                                src={avatarUrl.split("?")[0]}
                                alt={u.displayName || "Avatar"}
                                width={32}
                                height={32}
                                unoptimized
                                className="w-full h-full object-cover"
                              />
                            </span>
                          ) : (
                            <span className="w-8 h-8 rounded-full bg-slate-800 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                              {displayInitial}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                              <span>{u.displayName || u.username || "Chưa đặt tên"}</span>
                              {isCurrentAuthUser && (
                                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              @{u.username || "user"}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs text-slate-700">
                          {u.realEmail || u.email || "—"}
                        </span>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4 w-28 whitespace-nowrap">
                        {isAdminRole ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B2F64] bg-blue-50/80 border border-blue-200/80 px-2 py-0.5 rounded-md">
                            <ShieldCheck size={12} className="shrink-0 text-[#0B2F64]" />
                            <span>Admin</span>
                          </span>
                        ) : isTeacherRole ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50/80 border border-purple-200/80 px-2 py-0.5 rounded-md">
                            <GraduationCap size={12} className="shrink-0 text-purple-700" />
                            <span>Giáo viên</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-[11px] font-medium text-slate-600 bg-slate-100/80 border border-slate-200/80 px-2 py-0.5 rounded-md">
                            Học viên
                          </span>
                        )}
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4 w-28 whitespace-nowrap">
                        {isLocked ? (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md"
                            title={u.lockReason ? `Lý do: ${u.lockReason}` : "Tài khoản đang bị khóa"}
                          >
                            <Lock size={11} className="shrink-0 text-rose-600" />
                            <span>Bị khóa</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            <span>Hoạt động</span>
                          </span>
                        )}
                      </td>

                      {/* Last Active */}
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {formatDate(u.lastActive)}
                      </td>

                      {/* Action Buttons: Phân quyền | Thông báo | Khóa/Mở khóa */}
                      <td className="py-3.5 px-4 text-right w-56 whitespace-nowrap">
                        {isCurrentAuthUser ? (
                          <span className="text-[11px] text-slate-400 italic">
                            Tài khoản hiện tại
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Phân quyền */}
                            <button
                              type="button"
                              onClick={() => setSelectedUserForRole(u)}
                              className="h-7 px-2.5 rounded-md text-[11px] font-medium border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs active:scale-98"
                              title="Thay đổi phân quyền vai trò"
                            >
                              <Shield size={12} className="text-slate-500 shrink-0" />
                              <span>Quyền</span>
                            </button>

                            {/* Gửi thông báo */}
                            <button
                              type="button"
                              onClick={() => setSelectedUserForNotif(u)}
                              className="h-7 px-2.5 rounded-md text-[11px] font-medium border border-blue-200 text-[#0B2F64] bg-blue-50/50 hover:bg-blue-100/60 transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs active:scale-98"
                              title="Gửi thông báo riêng đến người dùng này"
                            >
                              <Bell size={12} className="text-[#0B2F64] shrink-0" />
                              <span>Nhắn tin</span>
                            </button>

                            {/* Khóa / Mở khóa tài khoản */}
                            {isLocked ? (
                              <button
                                type="button"
                                onClick={() => setSelectedUserForLock(u)}
                                className="h-7 px-2.5 rounded-md text-[11px] font-medium border border-emerald-200 text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs active:scale-98"
                                title="Mở khóa tài khoản"
                              >
                                <Unlock size={12} className="text-emerald-600 shrink-0" />
                                <span>Mở khóa</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSelectedUserForLock(u)}
                                className="h-7 px-2.5 rounded-md text-[11px] font-medium border border-rose-200 text-rose-600 bg-white hover:bg-rose-50 transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs active:scale-98"
                                title="Khóa tài khoản"
                              >
                                <Lock size={12} className="text-rose-500 shrink-0" />
                                <span>Khóa</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. MODALS */}
      {/* 3.1. Detailed User Role Modal */}
      <UserRoleModal
        key={`role-${selectedUserForRole?.uid || "none"}`}
        isOpen={Boolean(selectedUserForRole)}
        user={selectedUserForRole}
        onClose={() => setSelectedUserForRole(null)}
        onSaveRole={async (targetUser, newRole) => {
          if (handleSaveUserRole) {
            await handleSaveUserRole(targetUser, newRole);
          } else if (handleUpdateUserRole) {
            handleUpdateUserRole(targetUser, newRole);
          }
        }}
      />

      {/* 3.2. Lock / Unlock Account Modal */}
      <UserLockModal
        key={`lock-${selectedUserForLock?.uid || "none"}`}
        isOpen={Boolean(selectedUserForLock)}
        user={selectedUserForLock}
        onClose={() => setSelectedUserForLock(null)}
        onLockUser={async (targetUser, reason) => {
          if (handleLockUser) {
            await handleLockUser(targetUser, reason);
          }
        }}
        onUnlockUser={async (targetUser) => {
          if (handleUnlockUser) {
            await handleUnlockUser(targetUser);
          }
        }}
      />

      {/* 3.3. Send Notification Modal (Single User or Broadcast) */}
      <SendNotificationModal
        key={`notif-${selectedUserForNotif?.uid || (isBroadcastNotifOpen ? "broadcast" : "none")}`}
        isOpen={Boolean(selectedUserForNotif) || isBroadcastNotifOpen}
        user={selectedUserForNotif}
        onClose={() => {
          setSelectedUserForNotif(null);
          setIsBroadcastNotifOpen(false);
        }}
        onSendNotification={async (payload) => {
          if (handleSendNotification) {
            await handleSendNotification(payload);
          }
        }}
      />
    </div>
  );
}
