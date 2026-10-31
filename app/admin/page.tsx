"use client";

import React from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { OverviewTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { AdminTab } from "@/features/admin/types";

export default function AdminOverviewPage() {
  const admin = useAdmin();
  const router = useRouter();

  if (admin.loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ dữ liệu quản trị...</p>
      </div>
    );
  }

  const handleNavigateTab = (tab: AdminTab) => {
    if (tab === "overview") router.push("/admin");
    else router.push(`/admin/${tab}`);
  };

  return (
    <OverviewTab
      stats={admin.stats}
      categories={admin.categories}
      modules={admin.modules}
      users={admin.users}
      results={admin.results}
      setActiveTab={handleNavigateTab}
    />
  );
}
