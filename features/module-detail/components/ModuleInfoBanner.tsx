import React from "react";

interface ModuleInfoBannerProps {
  description?: string;
  vocabsCount: number;
  mcCount: number;
  totalItems: number;
  isAdmin?: boolean;
  canManage?: boolean;
  isRealExam?: boolean;
  isPublic?: boolean;
  authorName?: string;
}

export function ModuleInfoBanner({
  description,
  vocabsCount,
  mcCount,
  totalItems,
  isRealExam = false,
  authorName
}: ModuleInfoBannerProps) {
  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 mb-5">
      {description && (
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3">
          {description}
        </p>
      )}

      {/* Clean neutral metadata row */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        {authorName && (
          <span>
            Tác giả: <strong className="text-slate-700 font-medium">{authorName}</strong>
          </span>
        )}

        {authorName && <span>•</span>}

        <span>
          {isRealExam ? (
            <><strong>{mcCount}</strong> câu hỏi trắc nghiệm</>
          ) : (
            <><strong>{vocabsCount}</strong> từ vựng</>
          )}
        </span>

        {totalItems > 0 && isRealExam && vocabsCount > 0 && (
          <>
            <span>•</span>
            <span>Tổng cộng: <strong>{totalItems}</strong> nội dung</span>
          </>
        )}
      </div>
    </div>
  );
}


