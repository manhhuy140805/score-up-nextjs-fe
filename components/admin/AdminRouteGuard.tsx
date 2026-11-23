"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, ArrowLeft } from "lucide-react";

export interface AdminRouteGuardProps {
  children: React.ReactNode;
  user?: { uid: string; email?: string | null; displayName?: string | null; role?: string } | null;
  isAdmin?: boolean;
  loading?: boolean;
  autoRedirect?: boolean;
  redirectUrl?: string;
}

export function checkAdminAccess(
  user: { uid: string; role?: string } | null | undefined,
  isAdmin: boolean | undefined,
  loading: boolean | undefined
): "loading" | "denied" | "authorized" {
  if (loading) return "loading";
  if (!user || !isAdmin || (user.role && user.role !== "admin")) return "denied";
  return "authorized";
}

export default function AdminRouteGuard({
  children,
  user,
  isAdmin,
  loading,
  autoRedirect = false,
  redirectUrl = "/",
}: AdminRouteGuardProps) {
  const router = useRouter();
  const status = checkAdminAccess(user, isAdmin, loading);

  useEffect(() => {
    if (autoRedirect && status === "denied") {
      router.replace(redirectUrl);
    }
  }, [autoRedirect, status, redirectUrl, router]);

  // 1. Loading auth state
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-8 text-center max-w-sm w-full">
          <Loader2
            size={32}
            className="animate-spin text-[#0B2F64] mx-auto mb-3"
          />
          <h3 className="font-semibold text-slate-900 text-sm mb-1">
            Không Gian Quản Trị
          </h3>
          <p className="font-normal text-slate-500 text-xs">
            Đang xác thực quyền hạn và kết nối hệ thống...
          </p>
        </div>
      </div>
    );
  }

  // 2. If not Admin -> Access Denied State
  if (status === "denied") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 text-center max-w-md w-full">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto mb-3.5">
            <ShieldAlert size={24} strokeWidth={1.75} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-1.5 tracking-tight">
            Truy Cập Bị Giới Hạn
          </h2>
          <p className="text-slate-600 text-xs leading-relaxed mb-5 font-normal">
            Trang Quản trị Hệ thống chỉ dành riêng cho tài khoản có quyền{" "}
            <strong className="text-slate-900 font-semibold">
              Quản trị viên (Admin)
            </strong>
            . Vui lòng đăng nhập đúng tài khoản quản trị để tiếp tục.
          </p>
          <div className="flex justify-center">
            <Link
              href={redirectUrl}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2F64] hover:bg-[#071F43] text-white text-xs font-medium transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={1.75} />
              <span>Về Trang Chủ</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Admin authorized
  return <>{children}</>;
}
