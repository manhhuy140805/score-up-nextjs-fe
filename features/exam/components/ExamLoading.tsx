import React from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft } from "lucide-react";

interface ExamLoadingProps {
  loading: boolean;
}

export function ExamLoading({ loading }: ExamLoadingProps) {
  const router = useRouter();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 size={32} className="animate-spin text-[#0B2F64] mb-3" />
        <p className="text-sm font-bold text-slate-600">Đang tải dữ liệu bài thi...</p>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-base sm:text-lg font-bold text-slate-800">Không tìm thấy bài thi</h2>
      <button
        type="button"
        onClick={() => {
          if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
          } else {
            router.push("/");
          }
        }}
        className="mt-4 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Trở về trang trước</span>
      </button>
    </div>
  );
}
