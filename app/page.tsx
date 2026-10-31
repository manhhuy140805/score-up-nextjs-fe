"use client";

import React, { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2 } from "lucide-react";
import {
  useTestLibrary,
  TestLibraryHeader,
  ExamSearchBar,
  CategoryTabs,
  TestGrid,
} from "@/features/test-library";

function HomeContent() {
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
  } = useTestLibrary();

  const handleResetFilter = () => {
    setCurrentCategory("all");
    setSearchQuery("");
  };

  return (
    <>
      <Navbar />

      <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
        <section
          id="test-library"
          className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-slate)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <TestLibraryHeader />

            {/* Thanh tìm kiếm theo chuẩn trang cộng đồng */}
            <ExamSearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              totalCount={filteredTests.length}
              dataSources={tests.map((t) => t.title)}
            />

            <CategoryTabs
              tabs={allCategoryTabs}
              activeCategory={currentCategory}
              onSelectCategory={setCurrentCategory}
            />

            <TestGrid
              tests={paginatedTests}
              loading={loading}
              emptyTitle="Chưa tìm thấy bộ đề phù hợp"
              emptyMessage={
                searchQuery
                  ? `Không có kết quả nào khớp với từ khóa "${searchQuery}". Hãy thử từ khóa khác hoặc xóa bộ lọc.`
                  : "Chưa có bộ đề nào cho chủ đề này. Vui lòng chọn danh mục khác để tiếp tục luyện tập."
              }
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

export default function HomePage() {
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
            Đang tải thư viện đề thi...
          </p>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
