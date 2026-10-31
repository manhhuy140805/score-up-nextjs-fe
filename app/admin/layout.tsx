"use client";

import React from "react";
import Link from "next/link";
import {
  Loader2,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AdminProvider, useAdmin } from "@/features/admin";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import ConfirmModal from "@/components/ConfirmModal";
import {
  CategoryModal,
  CreateTestModal,
  EditTestModal,
  DeleteConfirmModal,
  DeleteCategoryModal,
} from "@/features/admin/components";

function AdminLayoutShell({ children }: { children: React.ReactNode }) {
  const admin = useAdmin();

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-800">
      {/* BRAND ADMIN SIDEBAR */}
      <AdminSidebar
        isOpen={admin.isSidebarOpen}
        onClose={() => admin.setIsSidebarOpen(false)}
      />

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col min-h-screen lg:ml-60 w-full lg:w-[calc(100%-15rem)] bg-[#F8FAFC]">
        {/* TOP HEADER (Deep Navy) */}
        <AdminHeader
          onToggleSidebar={() => admin.setIsSidebarOpen(!admin.isSidebarOpen)}
          onSyncAllIpa={admin.handleSyncAllIpa}
          onCreateNewTest={() => admin.setIsCreateTestOpen(true)}
        />

        {/* TOAST / ACTION NOTIFICATION */}
        {admin.actionMessage && (
          <div className="fixed top-20 right-4 sm:right-6 z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs text-slate-700 font-medium flex items-center gap-2.5 max-w-sm animate-in fade-in slide-in-from-top-2 duration-200">
            <div
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                admin.actionMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-600"
                  : admin.actionMessage.type === "error"
                  ? "bg-rose-50 text-rose-600"
                  : "bg-blue-50 text-blue-600"
              }`}
            >
              {admin.actionMessage.type === "success" ? (
                <CheckCircle2 size={16} strokeWidth={1.75} />
              ) : admin.actionMessage.type === "error" ? (
                <AlertTriangle size={16} strokeWidth={1.75} />
              ) : (
                <Info size={16} strokeWidth={1.75} />
              )}
            </div>

            <span className="flex-1 font-medium text-slate-700 leading-snug">
              {admin.actionMessage.text}
            </span>

            <button
              type="button"
              onClick={() => admin.setActionMessage(null)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title="Đóng thông báo"
              aria-label="Đóng thông báo"
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* MAIN BODY VIEW */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* DEDICATED ADMIN FOOTER */}
        <footer className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500 font-normal">
          <div>
            <strong className="text-slate-700 font-medium">
              ScoreUp TOEIC Admin Console
            </strong>{" "}
            • Phiên bản 2.0 • Firebase Realtime Sync
          </div>
          <div>
            Đang hoạt động với quyền{" "}
            <strong className="text-[#0B2F64] font-medium">Quản trị viên</strong>
          </div>
        </footer>
      </div>

      {/* ADMIN MODALS */}
      <CategoryModal
        isOpen={admin.isCategoryModalOpen}
        editingCategory={admin.editingCategory}
        categoryName={admin.categoryName}
        setCategoryName={admin.setCategoryName}
        categoryIdCustom={admin.categoryIdCustom}
        setCategoryIdCustom={admin.setCategoryIdCustom}
        categoryDesc={admin.categoryDesc}
        setCategoryDesc={admin.setCategoryDesc}
        isSavingCategory={admin.isSavingCategory}
        onClose={() => admin.setIsCategoryModalOpen(false)}
        onSubmit={admin.handleSaveCategorySubmit}
      />

      <CreateTestModal
        isOpen={admin.isCreateTestOpen}
        onClose={() => admin.setIsCreateTestOpen(false)}
        onSubmit={admin.handleCreateTestSubmit}
        categories={admin.categories}
        newTestTitle={admin.newTestTitle}
        setNewTestTitle={admin.setNewTestTitle}
        newTestDesc={admin.newTestDesc}
        setNewTestDesc={admin.setNewTestDesc}
        newTestCategory={admin.newTestCategory}
        setNewTestCategory={admin.setNewTestCategory}
        newTestType={admin.newTestType}
        setNewTestType={admin.setNewTestType}
        newTestRawText={admin.newTestRawText}
        setNewTestRawText={admin.setNewTestRawText}
        parsedPreviewQuestions={admin.parsedPreviewQuestions}
        setParsedPreviewQuestions={admin.setParsedPreviewQuestions}
        parserError={admin.parserError}
        isCreatingTest={admin.isCreatingTest}
        copiedExamPrompt={admin.copiedExamPrompt}
        handleCopyExamPrompt={admin.handleCopyExamPrompt}
        handleTestParsePreview={admin.handleTestParsePreview}
      />

      <EditTestModal
        editingTest={admin.editingTest}
        onClose={() => admin.setEditingTest(null)}
        onSubmit={admin.handleSaveEditTest}
        categories={admin.categories}
        editTitle={admin.editTitle}
        setEditTitle={admin.setEditTitle}
        editCategory={admin.editCategory}
        setEditCategory={admin.setEditCategory}
        editDesc={admin.editDesc}
        setEditDesc={admin.setEditDesc}
      />

      <DeleteConfirmModal
        deleteModalData={admin.deleteModalData}
        onClose={() => admin.setDeleteModalData(null)}
        onConfirm={admin.executeDelete}
      />

      <DeleteCategoryModal
        isOpen={Boolean(admin.deleteCategoryTarget)}
        category={admin.deleteCategoryTarget}
        affectedTestsCount={admin.deleteCategoryAffectedTestsCount}
        availableCategories={admin.availableCategoriesForMigration}
        isMigrating={admin.isMigratingCategory}
        onClose={() => admin.setDeleteCategoryTarget(null)}
        onConfirm={admin.handleConfirmCategoryMigration}
      />

      {admin.confirmModalConfig && (
        <ConfirmModal {...admin.confirmModalConfig} />
      )}
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAdmin, loading: authLoading } = useAuth();

  // 1. Loading auth state
  if (authLoading) {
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
  if (!user || !isAdmin) {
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
              href="/"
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

  // 3. Admin authorized -> Persistent AdminProvider and Shell
  return (
    <AdminProvider>
      <AdminLayoutShell>{children}</AdminLayoutShell>
    </AdminProvider>
  );
}
