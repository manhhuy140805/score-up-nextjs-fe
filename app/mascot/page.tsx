import React from "react";
import { ScoryShowcase } from "@/features/mascot";
import Link from "next/link";
import { ArrowLeft, Bot } from "lucide-react";

export const metadata = {
  title: "ScoreUp Mascot Scory | Preview",
  description: "Trải nghiệm tạo hình & hoạt họa của chú robot AI ScoreUp Scory.",
};

export default function MascotPreviewPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* TOP NAVIGATION */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[var(--color-primary)] transition"
          >
            <ArrowLeft size={16} />
            <span>Trở về Trang chủ</span>
          </Link>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <Bot size={16} className="text-[var(--color-primary)]" />
            <span>ScoreUp Mascot Studio</span>
          </div>
        </div>

        {/* SHOWCASE COMPONENT */}
        <ScoryShowcase />
      </div>
    </div>
  );
}
