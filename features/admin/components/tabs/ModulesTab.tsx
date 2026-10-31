"use client";

import React from "react";
import Link from "next/link";
import {
  Library,
  BookOpen,
  Target,
  User,
  Search,
  X,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { UserStudyModule } from "@/types";
import { DeleteModalData } from "../../types";

interface ModulesTabProps {
  moduleSearch: string;
  setModuleSearch: (v: string) => void;
  filteredModules: UserStudyModule[];
  setDeleteModalData?: (data: DeleteModalData) => void;
}

export default function ModulesTab({
  moduleSearch,
  setModuleSearch,
  filteredModules,
  setDeleteModalData,
}: ModulesTabProps) {
  return (
    <div className="space-y-6">
      {/* 1. SEARCH & STATS TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={moduleSearch}
            onChange={(e) => setModuleSearch(e.target.value)}
            placeholder="Tìm kiếm học phần theo tiêu đề, tác giả..."
            className="w-full h-10 pl-9.5 pr-8 text-xs bg-white border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all placeholder:text-slate-400 text-slate-800"
          />
          {moduleSearch && (
            <button
              type="button"
              onClick={() => setModuleSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
              aria-label="Xóa tìm kiếm"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Counter */}
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            Hiển thị <strong className="text-slate-900 font-bold">{filteredModules.length}</strong> học phần
          </span>
        </div>
      </div>

      {/* 2. MODULE CARDS GRID / EMPTY STATE */}
      {filteredModules.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs py-16 px-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4 border border-slate-200/80">
            <Library size={26} strokeWidth={1.75} />
          </div>
          <h3 className="font-bold text-slate-800 text-base mb-1">
            {moduleSearch ? "Không tìm thấy học phần phù hợp" : "Chưa có học phần nào"}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Học phần được người dùng tạo trong mục &ldquo;Không gian cá nhân&rdquo; sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredModules.map((mod) => {
            const vocabCount = mod.vocabularies?.length || 0;
            const mcCount = mod.mcQuestions?.length || 0;
            const isRealExam =
              mod.moduleType === "real_exam" ||
              (mcCount > 0 && vocabCount === 0);

            return (
              <div
                key={mod.id}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-200 shadow-2xs hover:shadow-xs p-5 transition-all duration-200 flex flex-col justify-between group"
              >
                <div>
                  {/* Top Type Badge & Created Date */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      {isRealExam ? (
                        <>
                          <Target size={13} className="text-purple-600 shrink-0" />
                          <span>Đề thực tế</span>
                        </>
                      ) : (
                        <>
                          <BookOpen size={13} className="text-[#0B2F64] shrink-0" />
                          <span>Từ vựng</span>
                        </>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {new Date(mod.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>

                  {/* Module Title */}
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-[#0B2F64] transition-colors line-clamp-1 mb-1.5">
                    {mod.title}
                  </h3>

                  {/* Module Description */}
                  {mod.description ? (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3.5">
                      {mod.description}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic mb-3.5">
                      Không có mô tả chi tiết
                    </p>
                  )}

                  {/* Stats Counter */}
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium py-2.5 my-1 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen size={13} className="text-slate-400" />
                      <strong className="text-slate-800 font-bold">{vocabCount}</strong> từ vựng
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Target size={13} className="text-slate-400" />
                      <strong className="text-slate-800 font-bold">{mcCount}</strong> câu hỏi
                    </span>
                  </div>
                </div>

                {/* Bottom Author & Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-2">
                  <div className="flex items-center gap-1.5 min-w-0 text-xs text-slate-500 font-medium">
                    <User size={13} className="text-slate-400 shrink-0" />
                    <span className="truncate">
                      Tạo bởi: <strong className="text-slate-800 font-semibold">{mod.authorName || "Học viên"}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {setDeleteModalData && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteModalData({
                            type: "module",
                            id: mod.id,
                            title: mod.title,
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Xóa học phần"
                        aria-label="Xóa học phần"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    <Link
                      href={`/test/${encodeURIComponent(mod.id)}`}
                      className="h-8 px-3 rounded-lg bg-slate-50 hover:bg-[#0B2F64] text-slate-700 hover:text-white text-xs font-bold border border-slate-200/80 transition-all flex items-center gap-1"
                    >
                      <span>Xem</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
