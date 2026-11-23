"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AdminProvider, useAdmin } from "@/features/admin";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminRouteGuard from "@/components/admin/AdminRouteGuard";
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
            • Phiên bản 2.0 • REST API Gateway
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

  return (
    <AdminRouteGuard user={user} isAdmin={isAdmin} loading={authLoading}>
      <AdminProvider>
        <AdminLayoutShell>{children}</AdminLayoutShell>
      </AdminProvider>
    </AdminRouteGuard>
  );
}
