"use client";

import React from "react";
import Link from "next/link";
import { Lock, LogIn, UserPlus } from "lucide-react";

interface MySpaceAuthPromptProps {
  isOpen?: boolean;
  mode?: "login" | "register";
  onOpen?: (mode: "login" | "register") => void;
  onClose?: () => void;
}

export function MySpaceAuthPrompt(_props?: MySpaceAuthPromptProps) {
  void _props;
  return (
    <main className="min-h-[75vh] flex items-center justify-center py-16 px-4 bg-[var(--color-bg-slate)]">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 p-8 sm:p-10 shadow-xs text-center">
        {/* Icon Lock Badge */}
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[var(--color-primary)] border border-blue-100/80 flex items-center justify-center mx-auto mb-5 shadow-2xs">
          <Lock size={26} strokeWidth={2.2} />
        </div>

        {/* Heading */}
        <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--color-primary)] tracking-tight">
          Không Gian Cá Nhân
        </h1>

        {/* Subtitle */}
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mt-2.5 mb-8">
          Vui lòng đăng nhập để tạo thư mục, quản lý học phần từ vựng và các đề luyện thi cá nhân của riêng bạn.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3">
          <Link
            href="/login?redirect=/my-space"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white font-bold text-sm shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <LogIn size={16} />
            <span>Đăng nhập</span>
          </Link>
          <Link
            href="/register?redirect=/my-space"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-2xs hover:border-slate-400 transition-all cursor-pointer active:scale-95"
          >
            <UserPlus size={16} className="text-slate-500" />
            <span>Tạo tài khoản</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
