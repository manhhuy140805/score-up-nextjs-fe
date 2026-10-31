"use client";

import React from "react";

export function TestLibraryHeader() {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-[rgba(11,47,100,0.08)]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-primary)] tracking-tight">
          Thư Viện Đề Thi & Chuyên Đề TOEIC
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] max-w-xl leading-relaxed mt-2">
          Hệ thống đề thi chuẩn cấu trúc ETS, phân loại theo Part 5, 6, 7 và các chuyên đề ngữ pháp trọng điểm giúp bứt phá band điểm nhanh chóng.
        </p>
      </div>
    </div>
  );
}
