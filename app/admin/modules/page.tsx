"use client";

import React, { useEffect } from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { ModulesTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";

export default function AdminModulesPage() {
  const admin = useAdmin();

  useEffect(() => {
    if (admin.modules.length === 0 && !admin.loading) {
      void admin.refreshStudyModules();
    }
  }, [admin]);

  if (admin.loading && admin.modules.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ danh sách học phần công khai...</p>
      </div>
    );
  }

  return (
    <ModulesTab
      moduleSearch={admin.moduleSearch}
      setModuleSearch={admin.setModuleSearch}
      filteredModules={admin.filteredModules}
      setDeleteModalData={admin.setDeleteModalData}
    />
  );
}
