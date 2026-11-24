"use client";

import React from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { CategoriesTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";

export default function AdminCategoriesPage() {
  const admin = useAdmin();

  if (admin.loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ dữ liệu quản trị...</p>
      </div>
    );
  }

  return (
    <CategoriesTab
      categorySearch={admin.categorySearch}
      setCategorySearch={admin.setCategorySearch}
      openCreateCategoryModal={admin.openCreateCategoryModal}
      handleSyncDefaultCategories={admin.handleSyncDefaultCategories}
      categories={admin.categories}
      filteredCategories={admin.filteredCategories}
      tests={admin.tests}
      openEditCategoryModal={admin.openEditCategoryModal}
      setDeleteModalData={admin.setDeleteModalData}
      requestDeleteCategory={admin.requestDeleteCategory}
    />
  );
}
