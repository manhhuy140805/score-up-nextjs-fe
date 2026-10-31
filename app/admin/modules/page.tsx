"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function AdminModulesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/vocabulary");
  }, [router]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
      <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
      <p className="font-semibold text-slate-800 text-sm">Đang chuyển hướng sang Quản lý Từ vựng...</p>
    </div>
  );
}
