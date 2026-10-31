"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CommunityFolderItem } from "../types";

interface CommunityFolderCardProps {
  folder: CommunityFolderItem;
}

export function CommunityFolderCard({ folder }: CommunityFolderCardProps) {
  const modulesCount = folder.modulesCount || 0;
  const questionsCount = folder.questionsCount || 0;
  const author = folder.authorName || "Học viên TOEIC";

  return (
    <Link
      href={`/folder/${folder.id}`}
      className="group relative flex flex-col justify-between p-6 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-xs transition-colors duration-150 text-left min-h-[185px] h-full w-full cursor-pointer"
      title={folder.name}
    >
      <div>
        {/* Top Metadata: Chỉ hiển thị Thư mục */}
        <div className="mb-2.5">
          <span className="text-[11px] font-extrabold tracking-wider text-blue-800">
            THƯ MỤC
          </span>
        </div>

        {/* Folder Title */}
        <h4 className="text-base font-extrabold text-[var(--color-primary)] tracking-tight leading-snug line-clamp-1 group-hover:text-blue-700 transition-colors mb-2">
          {folder.name}
        </h4>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed">
          {folder.description || "Thư mục học tập tổng hợp các học phần và đề luyện thi do học viên chia sẻ."}
        </p>
      </div>

      {/* Footer: Module Count & Action */}
      <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-extrabold text-slate-800 font-numeric tracking-tight">
            {modulesCount}
          </span>
          <span className="text-slate-500 font-medium text-xs">
            học phần
          </span>
        </div>

        <div className="flex items-center gap-1 font-bold text-xs text-slate-600 group-hover:text-blue-700 transition-colors shrink-0">
          <span>Khám phá</span>
          <ArrowUpRight size={14} className="text-slate-400 group-hover:text-blue-700 transition-colors" />
        </div>
      </div>
    </Link>
  );
}
