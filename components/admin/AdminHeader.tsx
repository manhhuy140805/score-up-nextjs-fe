"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Menu, Zap, Plus } from "lucide-react";
import { useOptionalAdmin } from "@/features/admin/context/AdminContext";

interface AdminHeaderProps {
  onToggleSidebar: () => void;
  activeTabTitle?: string;
  onSyncDefaultTests?: () => void;
  onSyncAllIpa?: () => void;
  onCreateNewTest?: () => void;
}

const getRouteTitle = (path: string | null): string => {
  if (!path) return "Tổng quan";
  if (path.startsWith("/admin/categories")) return "Quản lý Danh mục";
  if (path.startsWith("/admin/tests")) return "Kho Đề thi Thư viện";
  if (path.startsWith("/admin/vocabulary") || path.startsWith("/admin/modules")) return "Quản lý Từ vựng";
  if (path.startsWith("/admin/users")) return "Người dùng & Phân quyền";
  if (path.startsWith("/admin/results")) return "Bảng Xếp Hạng & Thống Kê";
  if (path === "/admin" || path.startsWith("/admin")) return "Tổng quan";
  return "Tổng quan";
};

export default function AdminHeader({
  onToggleSidebar,
  activeTabTitle,
  onSyncAllIpa,
  onCreateNewTest,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const admin = useOptionalAdmin();

  const title = activeTabTitle || getRouteTitle(pathname);
  const handleSyncAllIpa = onSyncAllIpa || admin?.handleSyncAllIpa;

  const isTestsPage = Boolean(pathname?.startsWith("/admin/tests"));
  const isVocabPage = Boolean(pathname?.startsWith("/admin/vocabulary") || pathname?.startsWith("/admin/modules"));
  const isCategoriesPage = Boolean(pathname?.startsWith("/admin/categories"));

  const primaryAction = (() => {
    if (isTestsPage) {
      return {
        label: "Tạo Đề Thi Mới",
        onClick: () => {
          if (admin?.openCreateExamModal) admin.openCreateExamModal();
          else if (admin?.setIsCreateTestOpen) admin.setIsCreateTestOpen(true);
          else if (onCreateNewTest) onCreateNewTest();
        },
      };
    }
    if (isVocabPage) {
      return {
        label: "Tạo Bộ Từ Vựng",
        onClick: () => {
          if (admin?.openCreateVocabModal) admin.openCreateVocabModal();
        },
      };
    }
    if (isCategoriesPage) {
      return {
        label: "Thêm Danh Mục",
        onClick: () => {
          if (admin?.openCreateCategoryModal) admin.openCreateCategoryModal();
        },
      };
    }
    return null;
  })();

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0B2F64] text-white border-b border-blue-900/50 shadow-xs flex items-center justify-between px-4 sm:px-6 lg:px-8">
      {/* LEFT: MOBILE TOGGLE & PAGE TITLE */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 border border-white/15 transition-colors cursor-pointer"
          aria-label="Mở menu"
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>

        <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">
          {title}
        </h1>
      </div>

      {/* RIGHT: CONTEXTUAL ACTIONS */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Sync IPA Action (visible on vocabulary or overview) */}
        {handleSyncAllIpa && (isVocabPage || pathname === "/admin") && (
          <button
            type="button"
            onClick={handleSyncAllIpa}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white/90 hover:text-white text-xs font-medium border border-white/10 transition-colors cursor-pointer active:scale-98"
            title="Tự động cập nhật phiên âm quốc tế (IPA) cho từ vựng"
          >
            <Zap size={14} className="text-amber-300" />
            <span>Cập nhật IPA</span>
          </button>
        )}

        {/* Primary CTA Button: Clean, High-Contrast White Button */}
        {primaryAction?.onClick && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-[#0B2F64] text-xs font-bold shadow-xs transition-colors cursor-pointer active:scale-98"
          >
            <Plus size={15} strokeWidth={2.25} />
            <span>{primaryAction.label}</span>
          </button>
        )}
      </div>
    </header>
  );
}
