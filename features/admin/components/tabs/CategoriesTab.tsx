import React, { useMemo } from "react";
import {
  Search,
  Plus,
  Folder,
  Edit3,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";
import { CategoryItem, ToeicTest } from "@/types";
import { DeleteModalData } from "../../types";

interface CategoriesTabProps {
  categorySearch: string;
  setCategorySearch: (v: string) => void;
  handleSyncDefaultCategories?: () => void;
  openCreateCategoryModal: () => void;
  categories?: CategoryItem[];
  filteredCategories: CategoryItem[];
  tests: ToeicTest[];
  openEditCategoryModal: (cat: CategoryItem) => void;
  setDeleteModalData: (data: DeleteModalData) => void;
  requestDeleteCategory?: (cat: CategoryItem) => void;
}

export default function CategoriesTab({
  categorySearch,
  setCategorySearch,
  handleSyncDefaultCategories,
  openCreateCategoryModal,
  categories,
  filteredCategories,
  tests,
  openEditCategoryModal,
  setDeleteModalData,
  requestDeleteCategory,
}: CategoriesTabProps) {
  // Map of categoryId -> test count for fast lookup
  const categoryTestCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of filteredCategories) {
      const count = tests.filter(
        (t) =>
          (t.category || "").toLowerCase() === cat.name.toLowerCase() ||
          (t.categoryType || "").toLowerCase() === cat.id.toLowerCase()
      ).length;
      counts[cat.id] = count;
    }
    return counts;
  }, [filteredCategories, tests]);

  const totalCategoriesCount = categories ? categories.length : filteredCategories.length;
  const totalCategorizedTests = useMemo(() => {
    return tests.filter((t) => t.category || t.categoryType).length;
  }, [tests]);

  return (
    <div className="space-y-6">
      {/* 1. SECTION HEADER: Title & Quick Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Danh mục đề thi
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý và phân loại các bộ đề thi TOEIC thực chiến trong hệ thống
          </p>
        </div>

        {/* Quick Summary Metrics */}
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>
            Tổng số: <strong className="text-slate-900 font-mono font-bold">{totalCategoriesCount}</strong> danh mục
          </span>
          <span className="text-slate-300">•</span>
          <span>
            Đã phân loại: <strong className="text-slate-900 font-mono font-bold">{totalCategorizedTests}</strong> đề
          </span>
        </div>
      </div>

      {/* 2. TABLE WRAPPER WITH INTEGRATED TOOLBAR */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        {/* Table Toolbar */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Tìm theo tên danh mục, mã slug, mô tả..."
              className="w-full h-8.5 pl-8.5 pr-7 text-xs bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 transition-colors placeholder:text-slate-400 text-slate-900"
            />
            {categorySearch && (
              <button
                type="button"
                onClick={() => setCategorySearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <span className="text-xs text-slate-500 font-medium">
              {filteredCategories.length} / {totalCategoriesCount} danh mục
            </span>

            {handleSyncDefaultCategories && (
              <button
                type="button"
                onClick={handleSyncDefaultCategories}
                className="h-8.5 px-3 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                title="Đồng bộ 6 danh mục chuẩn TOEIC mặc định lên Backend"
              >
                <RefreshCw size={13} />
                <span>Đồng Bộ Chuẩn</span>
              </button>
            )}

            <button
              type="button"
              onClick={openCreateCategoryModal}
              className="h-8.5 px-3 rounded-lg bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>Thêm Danh Mục</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        {filteredCategories.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 border border-slate-200/80 flex items-center justify-center mx-auto mb-3">
              <Folder size={22} strokeWidth={1.75} />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {categorySearch ? "Không tìm thấy danh mục phù hợp" : "Chưa có danh mục nào"}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {categorySearch
                ? `Không có danh mục nào khớp với từ khóa "${categorySearch}".`
                : "Hệ thống chưa có danh mục đề thi nào. Hãy bấm Thêm Danh Mục hoặc Đồng Bộ Chuẩn để khởi tạo."}
            </p>
            {!categorySearch && handleSyncDefaultCategories && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncDefaultCategories}
                  className="h-8.5 px-3.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <RefreshCw size={13} />
                  <span>Đồng Bộ Chuẩn</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateCategoryModal}
                  className="h-8.5 px-3.5 rounded-lg bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Thêm Danh Mục</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Danh Mục</th>
                  <th className="py-3 px-4">Mô Tả</th>
                  <th className="py-3 px-4 text-right">Số Lượng Đề Thi</th>
                  <th className="py-3 px-4 text-right w-24">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => {
                  const testCount = categoryTestCounts[cat.id] || 0;

                  return (
                    <tr
                      key={cat.id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Category Name & Slug */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 text-[#0B2F64] border border-slate-200/80 flex items-center justify-center shrink-0">
                            <Folder size={14} strokeWidth={1.75} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {cat.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {cat.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-3.5 px-4 max-w-md">
                        {cat.description ? (
                          <p className="text-xs text-slate-600 line-clamp-1">
                            {cat.description}
                          </p>
                        ) : (
                          <span className="text-slate-400 text-xs italic">
                            — Chưa có mô tả —
                          </span>
                        )}
                      </td>

                      {/* Test Count */}
                      <td className="py-3.5 px-4 text-right font-mono">
                        <span className="font-semibold text-slate-900">
                          {testCount}
                        </span>
                        <span className="text-slate-400 ml-1">đề</span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => openEditCategoryModal(cat)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Chỉnh sửa danh mục"
                            aria-label="Chỉnh sửa danh mục"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (requestDeleteCategory) {
                                requestDeleteCategory(cat);
                              } else {
                                setDeleteModalData({
                                  type: "category",
                                  id: cat.id,
                                  title: cat.name,
                                });
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Xóa danh mục"
                            aria-label="Xóa danh mục"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
