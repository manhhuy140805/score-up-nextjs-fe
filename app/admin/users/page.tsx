"use client";

import React from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { UsersTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";

export default function AdminUsersPage() {
  const admin = useAdmin();

  if (admin.loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ dữ liệu quản trị...</p>
      </div>
    );
  }

  return (
    <UsersTab
      users={admin.users}
      userSearch={admin.userSearch}
      setUserSearch={admin.setUserSearch}
      filteredUsers={admin.filteredUsers}
      handleToggleUserRole={admin.handleToggleUserRole}
      handleUpdateUserRole={admin.handleUpdateUserRole}
      handleSaveUserRole={admin.handleSaveUserRole}
      handleLockUser={admin.handleLockUser}
      handleUnlockUser={admin.handleUnlockUser}
      handleSendNotification={admin.handleSendNotification}
    />
  );
}
