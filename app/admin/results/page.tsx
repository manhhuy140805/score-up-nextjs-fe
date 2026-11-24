"use client";

import React, { useEffect } from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { ResultsTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";

export default function AdminResultsPage() {
  const admin = useAdmin();

  useEffect(() => {
    if (admin.results.length === 0 && !admin.loading) {
      void admin.refreshExamResults();
    }
  }, [admin]);

  if (admin.loading && admin.results.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ dữ liệu bảng xếp hạng & thống kê...</p>
      </div>
    );
  }

  return (
    <ResultsTab
      results={admin.results}
      users={admin.users}
      tests={admin.tests}
      resultSearch={admin.resultSearch}
      setResultSearch={admin.setResultSearch}
      filteredResults={admin.filteredResults}
    />
  );
}
