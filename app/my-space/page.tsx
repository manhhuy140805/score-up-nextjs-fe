"use client";

import React, { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuestionCountModal from "@/components/QuestionCountModal";
import ConfirmModal from "@/components/ConfirmModal";
import { Loader2, AlertTriangle, FolderPlus, BookPlus, Languages, BookOpen } from "lucide-react";
import { useMySpace } from "@/features/my-space/hooks/useMySpace";
import {
  MySpaceAuthPrompt,
  MySpaceHeader,
  MySpaceTabNav,
  MySpaceSearchBar,
  CreateFolderModal,
  CreateModuleModal
} from "@/features/my-space/components";
import { CommunityFoldersSection } from "@/features/community-tests";
import { TestGrid } from "@/features/test-library";

function MySpaceContent() {
  const {
    user,
    authLoading,
    activeTab,
    handleTabChange,
    searchQuery,
    setSearchQuery,
    moduleTypeFilter,
    setModuleTypeFilter,
    moduleTypeCounts,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize,
    // Dữ liệu thư mục & học phần
    folders,
    savedFolders,
    modules,
    savedModules,
    filteredFolders,
    filteredTests,
    paginatedTests,
    loadingFolders,
    loadingModules,
    handleTestCardClick,
    // Modals & controls
    selectedModalTest,
    isCountModalOpen,
    setIsCountModalOpen,
    isCreateFolderOpen,
    setIsCreateFolderOpen,
    isCreateModuleOpen,
    setIsCreateModuleOpen,
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    confirmModalConfig,
    setConfirmModalConfig,
    // Actions
    handleCreateFolder,
    handleCreateModule,
    handleConfirmStudy
  } = useMySpace();

  if (authLoading) {
    return (
      <>
        <Navbar />
        <main className="min-h-[75vh] flex flex-col items-center justify-center gap-3 bg-[var(--color-bg-white)] py-20 px-4 text-center">
          <Loader2 size={36} className="animate-spin text-blue-600" />
          <h3 className="text-base font-extrabold text-[var(--color-primary)]">
            Đang kiểm tra đăng nhập...
          </h3>
          <p className="text-xs text-slate-500">Vui lòng chờ trong giây lát</p>
        </main>
        <Footer />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <MySpaceAuthPrompt
          isOpen={isAuthModalOpen}
          mode={authModalMode}
          onOpen={openAuthModal}
          onClose={closeAuthModal}
        />
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
        <section
          id="my-space"
          className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-slate)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header: Title & Actions */}
            <MySpaceHeader
              onOpenCreateFolder={activeTab === "my-content" ? () => setIsCreateFolderOpen(true) : undefined}
              onOpenCreateModule={activeTab === "my-content" ? () => setIsCreateModuleOpen(true) : undefined}
            />

            {/* Tab Navigation: "Của tôi" & "Đã lưu" */}
            <MySpaceTabNav
              activeTab={activeTab}
              onChangeTab={handleTabChange}
              myFoldersCount={folders.length}
              myModulesCount={modules.length}
              savedFoldersCount={savedFolders.length}
              savedModulesCount={savedModules.length}
            />

            {/* Search Bar */}
            <MySpaceSearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              foldersCount={filteredFolders.length}
              modulesCount={filteredTests.length}
              dataSources={[
                ...filteredFolders.map((f) => f.name),
                ...filteredTests.map((t) => t.title),
              ]}
            />

            {/* Phần hiển thị thư mục - Tái sử dụng CommunityFoldersSection */}
            <CommunityFoldersSection
              folders={filteredFolders}
              loadingFolders={loadingFolders}
              searchQuery={searchQuery}
              title={activeTab === "saved-content" ? "Thư Mục Đã Lưu" : "Thư Mục Cá Nhân"}
              subtitle={
                activeTab === "saved-content"
                  ? "Các thư mục cộng đồng mà bạn đã lưu để theo dõi và học tập"
                  : "Các thư mục do bạn tạo để phân loại và quản lý học phần cá nhân"
              }
              emptyTitle={
                activeTab === "saved-content"
                  ? "Bạn chưa lưu thư mục nào"
                  : "Bạn chưa có thư mục cá nhân nào"
              }
              emptyMessage={
                activeTab === "saved-content"
                  ? "Khám phá thư viện cộng đồng để lưu các thư mục hữu ích về đây."
                  : "Bấm 'Thêm Thư Mục' ở góc phải để tạo thư mục đầu tiên của bạn."
              }
              action={
                activeTab === "my-content" ? (
                  <button
                    type="button"
                    onClick={() => setIsCreateFolderOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold shadow-2xs hover:border-slate-400 transition-all cursor-pointer active:scale-95 shrink-0"
                  >
                    <FolderPlus size={15} className="text-slate-500" />
                    <span>Thêm Thư Mục</span>
                  </button>
                ) : undefined
              }
            />

            {/* Tiêu đề danh sách học phần */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-slate-200/60">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--color-primary)] tracking-tight">
                  {searchQuery
                    ? "Học Phần Phù Hợp"
                    : activeTab === "saved-content"
                    ? "Học Phần Đã Lưu"
                    : "Học Phần Cá Nhân"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {searchQuery
                    ? `Các học phần phù hợp với từ khóa "${searchQuery}"`
                    : activeTab === "saved-content"
                    ? "Các học phần bạn đã lưu từ cộng đồng để ôn tập"
                    : "Các học phần từ vựng và câu hỏi trắc nghiệm do bạn tự biên soạn"}
                </p>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap">
                {/* Bộ lọc phân loại: Tất cả | Từ vựng | Đề thi */}
                <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70 shrink-0">
                  <button
                    type="button"
                    onClick={() => setModuleTypeFilter("all")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      moduleTypeFilter === "all"
                        ? "bg-white text-[var(--color-primary)] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tất cả{" "}
                    <span className="font-numeric" suppressHydrationWarning>
                      ({moduleTypeCounts.all})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleTypeFilter("vocabulary")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      moduleTypeFilter === "vocabulary"
                        ? "bg-white text-emerald-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Languages
                      size={13}
                      className={moduleTypeFilter === "vocabulary" ? "text-emerald-600" : "text-slate-400"}
                    />
                    <span>
                      Từ vựng{" "}
                      <span className="font-numeric" suppressHydrationWarning>
                        ({moduleTypeCounts.vocabulary})
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleTypeFilter("real_exam")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      moduleTypeFilter === "real_exam"
                        ? "bg-white text-blue-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <BookOpen
                      size={13}
                      className={moduleTypeFilter === "real_exam" ? "text-blue-600" : "text-slate-400"}
                    />
                    <span>
                      Đề thi{" "}
                      <span className="font-numeric" suppressHydrationWarning>
                        ({moduleTypeCounts.real_exam})
                      </span>
                    </span>
                  </button>
                </div>

                {activeTab === "my-content" && (
                  <button
                    type="button"
                    onClick={() => setIsCreateModuleOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-blue-900 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
                  >
                    <BookPlus size={15} />
                    <span>Thêm Học Phần</span>
                  </button>
                )}
              </div>
            </div>

            {/* Danh sách học phần - Tái sử dụng TestGrid */}
            <TestGrid
              tests={paginatedTests}
              loading={loadingModules}
              emptyTitle={
                searchQuery
                  ? `Không tìm thấy học phần phù hợp với "${searchQuery}"`
                  : activeTab === "saved-content"
                  ? "Bạn chưa lưu học phần nào"
                  : "Bạn chưa có học phần cá nhân nào"
              }
              emptyMessage={
                searchQuery
                  ? "Thử tìm kiếm với từ khóa khác như tên học phần, từ vựng hoặc tên người tạo."
                  : activeTab === "saved-content"
                  ? "Hãy khám phá thư viện cộng đồng để lưu các học phần hữu ích về đây ôn tập."
                  : "Hãy bấm 'Thêm Học Phần' ở góc phải để tạo học phần đầu tiên của bạn!"
              }
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredTests.length}
              pageSize={pageSize}
              itemLabel="học phần"
              onPageChange={setCurrentPage}
              onStartClick={handleTestCardClick}
            />
          </div>
        </section>
      </main>

      <Footer />

      {/* MODALS */}
      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
        onSubmit={handleCreateFolder}
      />

      <CreateModuleModal
        isOpen={isCreateModuleOpen}
        onClose={() => setIsCreateModuleOpen(false)}
        onSubmit={handleCreateModule}
        onShowAlert={(title, message) => {
          setConfirmModalConfig({
            isOpen: true,
            title,
            message,
            confirmText: "Đã hiểu",
            type: "warning",
            icon: <AlertTriangle size={20} color="#D97706" />,
            isAlertOnly: true,
            onClose: () => setConfirmModalConfig(null)
          });
        }}
      />

      <QuestionCountModal
        test={selectedModalTest}
        isOpen={isCountModalOpen}
        onClose={() => setIsCountModalOpen(false)}
        onConfirm={handleConfirmStudy}
      />

      {confirmModalConfig && <ConfirmModal {...confirmModalConfig} />}
    </>
  );
}

export default function MySpacePage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 px-4 text-center flex flex-col items-center justify-center gap-3 min-h-[75vh]">
          <Loader2 size={36} className="animate-spin text-blue-600" />
          <div className="text-sm font-bold text-slate-700">Đang tải Không Gian Cá Nhân...</div>
        </div>
      }
    >
      <MySpaceContent />
    </Suspense>
  );
}
