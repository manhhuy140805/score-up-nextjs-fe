"use client";

import React, { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2 } from "lucide-react";
import {
  useVocabulary,
  VocabularyHeader,
  VocabularySearchBar,
  VocabularyCategoryTabs,
  VocabularyGrid,
} from "@/features/vocabulary";

function VocabularyContent() {
  const {
    tests,
    filteredTests,
    paginatedTests,
    allCategoryTabs,
    currentCategory,
    setCurrentCategory,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize,
    loading,
    handleResetFilter,
  } = useVocabulary();

  const emptyTitle = searchQuery
    ? `Không tìm thấy học phần phù hợp với "${searchQuery}"`
    : "Chưa có học phần từ vựng nào cho chuyên đề này";

  const emptyMessage = searchQuery
    ? "Vui lòng kiểm tra lại từ khóa hoặc xóa bộ lọc tìm kiếm để xem tất cả học phần từ vựng."
    : "Vui lòng chọn chuyên đề khác hoặc xóa bộ lọc để tiếp tục ôn luyện.";

  return (
    <>
      <Navbar />

      <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
        <section
          id="vocabulary-library"
          className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-slate)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <VocabularyHeader />

            {/* Thanh tìm kiếm theo chuẩn trang cộng đồng */}
            <VocabularySearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              totalCount={filteredTests.length}
              dataSources={tests.map((t) => t.title)}
            />

            <VocabularyCategoryTabs
              tabs={allCategoryTabs}
              activeCategory={currentCategory}
              onSelectCategory={setCurrentCategory}
            />

            <VocabularyGrid
              tests={paginatedTests}
              loading={loading}
              emptyTitle={emptyTitle}
              emptyMessage={emptyMessage}
              onResetFilter={handleResetFilter}
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredTests.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default function VocabularyPage() {
  return (
    <Suspense
      fallback={
        <div
          className="max-w-7xl mx-auto px-4 py-20 text-center flex flex-col items-center justify-center gap-3 min-h-[50vh]"
          role="status"
          aria-live="polite"
        >
          <Loader2 size={36} className="animate-spin text-[var(--color-primary)]" />
          <p className="text-base font-bold text-[var(--color-primary)]">
            Đang tải học phần từ vựng hệ thống...
          </p>
        </div>
      }
    >
      <VocabularyContent />
    </Suspense>
  );
}
