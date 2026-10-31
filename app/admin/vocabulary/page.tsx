"use client";

import React from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { VocabularyTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";

export default function AdminVocabularyPage() {
  const admin = useAdmin();

  if (admin.loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ dữ liệu từ vựng...</p>
      </div>
    );
  }

  return (
    <VocabularyTab
      vocabSearch={admin.vocabSearch}
      setVocabSearch={admin.setVocabSearch}
      vocabCategoryFilter={admin.vocabCategoryFilter}
      setVocabCategoryFilter={admin.setVocabCategoryFilter}
      vocabularyTests={admin.vocabularyTests}
      categories={admin.categories}
      filteredVocabTests={admin.filteredVocabTests}
      openCreateVocabModal={admin.openCreateVocabModal}
      openEditTestModal={admin.openEditTestModal}
      setDeleteModalData={admin.setDeleteModalData}
    />
  );
}
