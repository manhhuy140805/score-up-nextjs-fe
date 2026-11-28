"use client";

import React from "react";
import { FileText, BookOpen, Shield, Eye } from "lucide-react";
import { ToeicTest } from "@/types";

interface TestDetailInfoBannerProps {
  testData: ToeicTest;
  isAdmin: boolean;
  questionCount: number;
  vocabCount: number;
}

export default function TestDetailInfoBanner({
  testData,
  isAdmin,
  questionCount,
  vocabCount,
}: TestDetailInfoBannerProps) {
  const lessonName = testData.lesson || testData.category || "TOEIC";
  const subtopicName = testData.subtopic || "Trọng tâm bài học";

  return (
    <div className="bg-white border border-t-0 border-slate-200/90 rounded-2xl p-5 sm:p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Thông tin chủ đề & số lượng câu */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-600 m-0">
          Chủ đề:{" "}
          <span className="text-[var(--color-primary)] font-bold">
            {lessonName}
          </span>{" "}
          &bull; Chuyên đề:{" "}
          <span className="text-[var(--color-primary)] font-bold">
            {subtopicName}
          </span>
        </p>

        <div className="flex items-center gap-4 flex-wrap text-xs sm:text-sm text-slate-500 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} className="text-slate-400" />
            <span>
              Tổng số:{" "}
              <strong className="text-[var(--color-primary)] font-bold">
                {questionCount}
              </strong>{" "}
              câu hỏi
            </span>
          </span>

          {vocabCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <BookOpen size={15} className="text-slate-400" />
              <span>
                Từ vựng:{" "}
                <strong className="text-[var(--color-primary)] font-bold">
                  {vocabCount}
                </strong>{" "}
                từ
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Badge phân quyền */}
      <div className="flex items-center gap-2 shrink-0">
        {isAdmin ? (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-amber-300 text-xs font-bold tracking-wide shadow-xs">
            <Shield size={14} className="text-amber-400" />
            <span>Quản Trị Viên (Toàn Quyền Sửa/Xóa)</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold">
            <Eye size={14} className="text-slate-500" />
            <span>Chế độ học viên (Xem trước)</span>
          </span>
        )}
      </div>
    </div>
  );
}
