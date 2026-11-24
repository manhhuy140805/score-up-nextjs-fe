"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Bookmark, Folder, FolderPlus, X, Loader2, Check, AlertCircle } from "lucide-react";
import { ToeicTest, UserFolder, UserStudyModule } from "@/types";
import { fetchUserFolders, createUserFolder, cloneTestToStudyModule } from "@/services";

interface SaveModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  test: ToeicTest;
  onSuccess?: (savedModule: UserStudyModule) => void;
}

function SaveModuleModalContent({
  onClose,
  test,
  onSuccess,
}: Omit<SaveModuleModalProps, "isOpen">) {
  const router = useRouter();
  const [folders, setFolders] = useState<UserFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("");
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>("");
  const [moduleTitle, setModuleTitle] = useState<string>(test.title || "");
  const [loadingFolders, setLoadingFolders] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    let isSubscribed = true;
    fetchUserFolders()
      .then((userFolders) => {
        if (!isSubscribed) return;
        setFolders(userFolders);
        if (userFolders.length > 0) {
          setSelectedFolderId(userFolders[0].id);
        } else {
          setIsCreatingNewFolder(true);
          setNewFolderName("Học phần đã lưu");
        }
      })
      .catch((err) => {
        if (!isSubscribed) return;
        console.error("Lỗi tải danh sách thư mục:", err);
        setErrorMsg("Không thể tải danh sách thư mục. Vui lòng thử lại!");
      })
      .finally(() => {
        if (isSubscribed) {
          setLoadingFolders(false);
        }
      });

    return () => {
      isSubscribed = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!moduleTitle.trim()) {
      setErrorMsg("Vui lòng nhập tên học phần!");
      return;
    }

    let targetFolderId = selectedFolderId;

    setIsSaving(true);
    try {
      if (isCreatingNewFolder) {
        if (!newFolderName.trim()) {
          setErrorMsg("Vui lòng nhập tên thư mục mới!");
          setIsSaving(false);
          return;
        }

        const createdFolder = await createUserFolder(
          newFolderName.trim(),
          "Thư mục lưu học phần từ Thư viện đề thi"
        );

        if (!createdFolder) {
          setErrorMsg("Không thể tạo thư mục mới. Vui lòng thử lại!");
          setIsSaving(false);
          return;
        }

        targetFolderId = createdFolder.id;
      }

      if (!targetFolderId) {
        setErrorMsg("Vui lòng chọn hoặc tạo một thư mục để lưu học phần!");
        setIsSaving(false);
        return;
      }

      const savedModule = await cloneTestToStudyModule({
        testId: test.id,
        targetFolderId,
        customTitle: moduleTitle.trim(),
      });

      if (savedModule) {
        onSuccess?.(savedModule);
        onClose();
        router.push(`/test/${encodeURIComponent(savedModule.id)}`);
      } else {
        setErrorMsg("Không thể lưu học phần. Vui lòng kiểm tra lại kết nối!");
      }
    } catch (err) {
      console.error("Lỗi khi lưu học phần:", err);
      setErrorMsg("Đã xảy ra lỗi trong quá trình lưu học phần!");
    } finally {
      setIsSaving(false);
    }
  };

  const questionCount = (test.questions || []).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/60">
              <Bookmark size={18} className="fill-amber-500/20" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[var(--color-primary)] m-0 leading-tight">
                Lưu vào Học phần cá nhân
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 m-0">
                Lưu trữ đề thi để ôn tập theo Flashcard, Trắc nghiệm trong Không gian cá nhân
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Tên học phần */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Tên học phần
            </label>
            <input
              type="text"
              required
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              placeholder="Nhập tên học phần..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[var(--color-primary)] text-sm font-semibold text-slate-800 transition-colors"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              Bao gồm <span className="font-bold text-[var(--color-primary)]">{questionCount}</span> câu hỏi/từ vựng từ đề thi này.
            </p>
          </div>

          {/* Chọn hoặc tạo Thư mục */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Thư mục lưu trữ
              </label>
              <button
                type="button"
                onClick={() => setIsCreatingNewFolder(!isCreatingNewFolder)}
                className="text-xs font-bold text-[var(--color-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                {isCreatingNewFolder ? (
                  <>
                    <Folder size={13} />
                    <span>Chọn thư mục có sẵn</span>
                  </>
                ) : (
                  <>
                    <FolderPlus size={13} />
                    <span>+ Tạo thư mục mới</span>
                  </>
                )}
              </button>
            </div>

            {loadingFolders ? (
              <div className="py-6 flex flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 size={20} className="animate-spin text-[var(--color-primary)]" />
                <span className="text-xs font-medium">Đang tải danh sách thư mục...</span>
              </div>
            ) : isCreatingNewFolder ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <FolderPlus size={15} className="text-[var(--color-primary)]" />
                  <span>Tên thư mục mới</span>
                </div>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Ví dụ: TOEIC 600+, Từ vựng ETS, Ôn tập..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[var(--color-primary)] text-sm font-semibold text-slate-800 bg-white transition-colors"
                  autoFocus
                />
              </div>
            ) : folders.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs text-center space-y-2">
                <p className="font-semibold">Bạn chưa có thư mục nào trong Không gian cá nhân.</p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingNewFolder(true);
                    setNewFolderName("Học phần đã lưu");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FolderPlus size={14} />
                  <span>Tạo thư mục &ldquo;Học phần đã lưu&rdquo;</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {folders.map((folder) => {
                  const isSelected = selectedFolderId === folder.id;
                  return (
                    <label
                      key={folder.id}
                      onClick={() => setSelectedFolderId(folder.id)}
                      className={`flex items-center justify-between p-3 rounded-xl border text-sm cursor-pointer transition-all ${
                        isSelected
                          ? "bg-[rgba(11,47,100,0.05)] border-[var(--color-primary)] text-[var(--color-primary)] font-bold shadow-xs"
                          : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Folder
                          size={17}
                          className={isSelected ? "text-[var(--color-primary)] shrink-0" : "text-slate-400 shrink-0"}
                        />
                        <span className="truncate">{folder.name}</span>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check size={12} strokeWidth={3} />}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSaving || loadingFolders}
              className="px-5 py-2.5 rounded-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-primary)] text-xs font-extrabold uppercase tracking-wider transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Bookmark size={15} className="fill-current" />
                  <span>Xác nhận lưu học phần</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SaveModuleModal({
  isOpen,
  onClose,
  test,
  onSuccess,
}: SaveModuleModalProps) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <SaveModuleModalContent
      onClose={onClose}
      test={test}
      onSuccess={onSuccess}
    />
  );
}
