"use client";

import React, { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommunityTestsLoading from "./loading";
import { useCommunityTests } from "@/features/community-tests/hooks/useCommunityTests";
import {
  CommunityTestsHeader,
  CommunityFoldersSection,
  CommunitySearchBar,
} from "@/features/community-tests";
import { TestGrid } from "@/features/test-library";

function CommunityTestsContent() {
  const {
    tests = [],
    filteredTests = [],
    paginatedTests = [],
    typeFilter = "all",
    setTypeFilter,
    typeCounts = { all: 0, vocabulary: 0, exam: 0 },
    folders = [],
    filteredFolders = [],
    loadingFolders = false,
    isFoldersExpanded = false,
    toggleFoldersExpanded,
    searchQuery = "",
    setSearchQuery,
    currentPage = 1,
    setCurrentPage,
    totalPages = 1,
    pageSize = 9,
    loading = false,
    handleResetFilter,
    cloningTestId,
    handleCloneTest,
  } = useCommunityTests();

  return (
    <>
      <Navbar />

      <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
        <section
          id="community-tests"
          className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-slate)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <CommunityTestsHeader />

            {/* Thanh tìm kiếm trên cùng: tìm kiếm cả thư mục và học phần */}
            <CommunitySearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              foldersCount={filteredFolders?.length ?? 0}
              testsCount={filteredTests?.length ?? 0}
              dataSources={[
                ...folders.map((f) => f.name),
                ...tests.map((t) => t.title),
              ]}
            />

            {/* Phần hiển thị thư mục */}
            <CommunityFoldersSection
              folders={filteredFolders}
              loadingFolders={loadingFolders}
              isFoldersExpanded={isFoldersExpanded}
              onToggleExpanded={toggleFoldersExpanded}
              searchQuery={searchQuery}
            />

            {/* Tiêu đề danh sách học phần & Bộ lọc Từ vựng / Đề thi */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-3 border-b border-slate-200/60">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--color-primary)] tracking-tight">
                  {searchQuery ? "Học Phần & Đề Thi Phù Hợp" : "Học Phần & Đề Thi Cộng Đồng"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {searchQuery
                    ? `Các học phần và đề thi phù hợp với từ khóa "${searchQuery}"`
                    : "Các học phần từ vựng và đề luyện thi trắc nghiệm do học viên chia sẻ"}
                </p>
              </div>

              {/* Bộ lọc phân loại: Tất cả | Từ vựng | Đề thi */}
              <div
                role="tablist"
                aria-label="Phân loại học phần cộng đồng"
                className="flex items-center gap-2 flex-wrap self-start sm:self-auto shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === "all"}
                  onClick={() => setTypeFilter("all")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold tracking-normal transition-colors duration-150 cursor-pointer ${
                    typeFilter === "all"
                      ? "bg-[var(--color-primary)] text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200/90 hover:border-slate-300 hover:text-[var(--color-primary)]"
                  }`}
                >
                  Tất cả <span className="font-numeric text-[11px] opacity-80">({typeCounts.all})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === "vocabulary"}
                  onClick={() => setTypeFilter("vocabulary")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold tracking-normal transition-colors duration-150 cursor-pointer ${
                    typeFilter === "vocabulary"
                      ? "bg-[var(--color-primary)] text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200/90 hover:border-slate-300 hover:text-[var(--color-primary)]"
                  }`}
                >
                  Từ vựng <span className="font-numeric text-[11px] opacity-80">({typeCounts.vocabulary})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === "exam"}
                  onClick={() => setTypeFilter("exam")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold tracking-normal transition-colors duration-150 cursor-pointer ${
                    typeFilter === "exam"
                      ? "bg-[var(--color-primary)] text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200/90 hover:border-slate-300 hover:text-[var(--color-primary)]"
                  }`}
                >
                  Đề thi <span className="font-numeric text-[11px] opacity-80">({typeCounts.exam})</span>
                </button>
              </div>
            </div>

            <TestGrid
              tests={paginatedTests}
              loading={loading}
              variant="community"
              onCloneClick={handleCloneTest}
              cloningTestId={cloningTestId}
              emptyTitle={
                searchQuery
                  ? `Không tìm thấy học phần phù hợp với "${searchQuery}"`
                  : "Chưa có học phần nào do người dùng chia sẻ"
              }
              emptyMessage={
                searchQuery
                  ? "Thử tìm kiếm với từ khóa khác như tên học phần, từ vựng hoặc tên người tạo."
                  : "Hãy là người đầu tiên tạo và chia sẻ học phần hữu ích này đến cộng đồng học viên!"
              }
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredTests.length}
              pageSize={pageSize}
              itemLabel="học phần"
              onPageChange={setCurrentPage}
              onResetFilter={handleResetFilter}
            />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default function CommunityTestsPage() {
  return (
    <Suspense fallback={<CommunityTestsLoading />}>
      <CommunityTestsContent />
    </Suspense>
  );
}
