"use client";

import React from "react";

export function VocabularyHeader() {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-[rgba(11,47,100,0.08)]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-primary)] tracking-tight">
          Học Phần Từ Vựng & Chuyên Đề TOEIC
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] max-w-xl leading-relaxed mt-2">
          Tổng hợp từ vựng chuẩn hóa theo từng Part và chủ điểm trọng tâm đề thi TOEIC. Hỗ trợ đa dạng phương pháp ôn luyện: flashcards, trắc nghiệm từ loại và gõ phản xạ.
        </p>
      </div>
    </div>
  );
}
