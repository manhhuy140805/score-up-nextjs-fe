"use client";

import React from "react";

export function CommunityTestsHeader() {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-[rgba(11,47,100,0.08)]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-primary)] tracking-tight">
          Học Phần & Đề Thi Cộng Đồng
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] max-w-xl leading-relaxed mt-2">
          Khám phá các thư mục học tập, học phần từ vựng và đề luyện thi do cộng đồng học viên chia sẻ. Tự do ôn luyện và nhân đôi hiệu quả học tập mỗi ngày.
        </p>
      </div>
    </div>
  );
}
