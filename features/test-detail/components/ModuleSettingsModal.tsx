"use client";

import React, { useState, useEffect } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  Settings,
  X,
  Globe,
  Lock,
  Layers,
  Headphones,
  Sparkles,
  FileText,
  Pencil,
  Check,
  Loader2,
  Clock,
  Compass,
  Folder,
} from "lucide-react";
import { StudyMode, CategoryItem, UserFolder } from "@/types";
import { UnifiedStudyData } from "../hooks/useUnifiedTestDetail";
import { fetchUserFolders } from "@/services/folder.service";

interface ModuleSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: UnifiedStudyData;
  onSave: (payload: {
    title: string;
    description: string;
    isPublic: boolean;
    allowedModes: StudyMode[];
    category?: string;
    folderId?: string;
  }) => Promise<void>;
  categories?: CategoryItem[];
  folders?: UserFolder[];
}

interface ModeOption {
  key: StudyMode;
  label: string;
  desc: string;
  icon: React.ReactNode;
}

const VOCAB_MODE_OPTIONS: ModeOption[] = [
  {
    key: "flashcard",
    label: "Thẻ ghi nhớ (Flashcard)",
    desc: "Lật thẻ trực quan học nghĩa, phát âm IPA và ví dụ minh họa.",
    icon: <Layers size={16} className="text-blue-600" />,
  },
  {
    key: "meaning_mc_bilingual",
    label: "Trắc nghiệm song ngữ (Học & Luyện)",
    desc: "Câu hỏi trắc nghiệm phản xạ 2 chiều nhanh nhạy.",
    icon: <Sparkles size={16} className="text-amber-500" />,
  },
  {
    key: "dictation",
    label: "Luyện chính tả (Dictation)",
    desc: "Nghe phát âm chuẩn quốc tế và gõ lại đúng từng từ.",
    icon: <Headphones size={16} className="text-emerald-600" />,
  },
  {
    key: "meaning_essay_bilingual",
    label: "Tự luận viết (Essay)",
    desc: "Tự nhập câu trả lời không gợi ý để ghi nhớ lâu dài.",
    icon: <Pencil size={16} className="text-violet-600" />,
  },
  {
    key: "meaning_mc_en_vi",
    label: "Bài kiểm tra tổng hợp",
    desc: "Trắc nghiệm chuẩn đánh giá tỷ lệ thuộc từ.",
    icon: <FileText size={16} className="text-rose-500" />,
  },
];

const REAL_EXAM_MODE_OPTIONS: ModeOption[] = [
  {
    key: "standard_mc",
    label: "Thi thử bấm giờ (Timed Exam)",
    desc: "Làm bài theo áp lực thời gian thực, nộp bài tính điểm tổng quan.",
    icon: <Clock size={16} className="text-blue-600" />,
  },
  {
    key: "standard_mc_practice",
    label: "Luyện tập tự do (Practice)",
    desc: "Làm từng câu và hiển thị ngay đáp án đúng kèm lời giải chi tiết.",
    icon: <Compass size={16} className="text-emerald-600" />,
  },
];

export default function ModuleSettingsModal({
  isOpen,
  onClose,
  data,
  onSave,
  categories = [],
  folders,
}: ModuleSettingsModalProps) {
  useBodyScrollLock(isOpen);

  const [title, setTitle] = useState(data.title || "");
  const [description, setDescription] = useState(data.description || "");
  const [isPublic, setIsPublic] = useState(data.isPublic !== false);
  const [allowedModes, setAllowedModes] = useState<StudyMode[]>(data.allowedModes || []);
  const [category, setCategory] = useState(data.rawTestData?.category || "Ngữ pháp TOEIC");
  const [folderId, setFolderId] = useState<string>(data.rawModuleData?.folderId || "");
  const [userFolders, setUserFolders] = useState<UserFolder[]>(folders || []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Sync state whenever modal opens or data changes
  useEffect(() => {
    if (isOpen) {
      setTitle(data.title || "");
      setDescription(data.description || "");
      setIsPublic(data.isPublic !== false);
      setAllowedModes(
        data.allowedModes && data.allowedModes.length > 0
          ? data.allowedModes
          : data.isVocab
          ? ["flashcard", "meaning_mc_bilingual", "dictation", "meaning_essay_bilingual", "meaning_mc_en_vi"]
          : ["standard_mc", "standard_mc_practice"]
      );
      setCategory(data.rawTestData?.category || "Ngữ pháp TOEIC");
      setFolderId(data.rawModuleData?.folderId || "");
      setErrorMsg("");
      setIsSubmitting(false);

      if (data.source === "module") {
        if (folders && folders.length > 0) {
          setUserFolders(folders);
        } else {
          fetchUserFolders()
            .then((res) => {
              if (res && Array.isArray(res)) {
                setUserFolders(res);
              }
            })
            .catch(() => {});
        }
      }
    }
  }, [isOpen, data, folders]);

  if (!isOpen) return null;

  const modeOptions = data.isVocab ? VOCAB_MODE_OPTIONS : REAL_EXAM_MODE_OPTIONS;

  const toggleMode = (mode: StudyMode) => {
    if (allowedModes.includes(mode)) {
      if (allowedModes.length === 1) {
        setErrorMsg("Học phần cần ít nhất 1 chế độ học tập được kích hoạt!");
        return;
      }
      setErrorMsg("");
      setAllowedModes(allowedModes.filter((m) => m !== mode));
    } else {
      setErrorMsg("");
      setAllowedModes([...allowedModes, mode]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Vui lòng nhập tên học phần / đề thi!");
      return;
    }
    if (allowedModes.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất 1 phương thức học!");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        isPublic,
        allowedModes,
        category: data.source === "test" ? category : undefined,
        folderId: data.source === "module" ? folderId || undefined : undefined,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Đã xảy ra lỗi khi lưu thiết lập!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col my-auto animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
              <Settings size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">
                {data.source === "module" ? "Thiết Lập Học Phần" : "Thiết Lập Đề Thi"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cập nhật thông tin, quyền hiển thị và cấu hình học tập
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* 1. TÊN HỌC PHẦN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Tên học phần / bài thi <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: 300 Từ vựng TOEIC Part 5 thường gặp"
              required
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs font-medium"
            />
          </div>

          {/* 2. MÔ TẢ */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Mô tả tóm tắt
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập mô tả hoặc mục tiêu luyện tập cho học phần..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs resize-none leading-relaxed"
            />
          </div>

          {/* 3. CATEGORY (NẾU LÀ TEST DO ADMIN QUẢN LÝ) */}
          {data.source === "test" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Danh mục bài thi / học phần
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs cursor-pointer"
              >
                {categories.length > 0 ? (
                  categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Ngữ pháp TOEIC">Ngữ pháp TOEIC</option>
                    <option value="Từ vựng TOEIC">Từ vựng TOEIC</option>
                    <option value="Luyện thi Part 5">Luyện thi Part 5</option>
                    <option value="Đề thi thử Full Test">Đề thi thử Full Test</option>
                  </>
                )}
              </select>
            </div>
          )}

          {/* 4. THƯ MỤC LƯU TRỮ (CHO HỌC PHẦN CÁ NHÂN) */}
          {data.source === "module" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Folder size={14} className="text-blue-600" />
                <span>Thư mục lưu trữ</span>
              </label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs cursor-pointer"
              >
                <option value="">(Không thuộc thư mục nào / Mặc định)</option>
                {userFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    📁 {f.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Giúp bạn gom nhóm và sắp xếp học phần gọn gàng trong Không gian của tôi
              </p>
            </div>
          )}

          {/* 5. CHẾ ĐỘ HIỂN THỊ (PUBLIC / PRIVATE CHO MODULE) */}
          {data.source === "module" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Quyền riêng tư & Hiển thị
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                    isPublic
                      ? "bg-emerald-50/60 border-emerald-300 ring-2 ring-emerald-500/10"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isPublic ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Globe size={14} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Công khai</span>
                      {isPublic && <Check size={13} className="text-emerald-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Mọi người có thể tìm kiếm và cùng học bộ đề này.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                    !isPublic
                      ? "bg-amber-50/60 border-amber-300 ring-2 ring-amber-500/10"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      !isPublic ? "bg-amber-600 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Lock size={14} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Riêng tư</span>
                      {!isPublic && <Check size={13} className="text-amber-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Chỉ mình bạn có quyền xem, học và quản lý nội dung.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* 5. CÁC PHƯƠNG THỨC HỌC ĐƯỢC PHÉP (ALLOWED STUDY MODES) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-700">
                Phương thức học tập được hỗ trợ
              </label>
              <span className="text-[11px] text-slate-400">
                Đã chọn {allowedModes.length}/{modeOptions.length}
              </span>
            </div>

            <div className="space-y-2">
              {modeOptions.map((opt) => {
                const isChecked = allowedModes.includes(opt.key);
                return (
                  <label
                    key={opt.key}
                    onClick={() => toggleMode(opt.key)}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      isChecked
                        ? "bg-blue-50/40 border-blue-200"
                        : "bg-white border-slate-200 hover:bg-slate-50/80"
                    }`}
                  >
                    <div
                      className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isChecked
                          ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isChecked && <Check size={12} strokeWidth={3} />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {opt.icon}
                        <span className="text-xs font-bold text-slate-800">
                          {opt.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-xl bg-[#0B2F64] hover:bg-[#082249] text-white text-xs font-bold transition-all cursor-pointer shadow-xs inline-flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <span>Lưu Thay Đổi</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
