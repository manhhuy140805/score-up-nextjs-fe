"use client";

import React from "react";
import Image from "next/image";
import { Pencil, Target, Loader2, Save, Upload } from "lucide-react";
import { ProfileState, ProfileActions } from "../types";

interface ProfileAccountTabProps {
  state: ProfileState;
  actions: ProfileActions;
}

export function ProfileAccountTab({ state, actions }: ProfileAccountTabProps) {
  const {
    isEditingAccount,
    fullNameInput,
    nicknameInput,
    bioInput,
    cleanUsername,
    roleLabel,
    targetScore,
    isSaving
  } = state;

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Thông tin tài khoản
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEditingAccount
              ? "Chỉnh sửa họ tên hiển thị, biệt danh và mục tiêu điểm số TOEIC"
              : "Hồ sơ cá nhân và lộ trình học tập của bạn trên ScoreUp TOEIC"}
          </p>
        </div>
        {!isEditingAccount && (
          <button
            type="button"
            onClick={() => actions.setIsEditingAccount(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-semibold transition-all shadow-xs self-start sm:self-auto cursor-pointer"
          >
            <Pencil size={13} />
            <span>Chỉnh sửa thông tin</span>
          </button>
        )}
      </div>

      {!isEditingAccount ? (
        /* CHẾ ĐỘ XEM (MẶC ĐỊNH KHÔNG CHO SỬA) */
        <div className="space-y-5 animate-fadeIn">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Họ và tên đầy đủ */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Họ và tên đầy đủ
              </span>
              <p className="text-sm font-bold text-slate-900">
                {fullNameInput || "Chưa thiết lập"}
              </p>
            </div>

            {/* Nickname / Biệt danh */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Nickname / Biệt danh
              </span>
              <p className="text-sm font-bold text-[#0B2F64]">
                {nicknameInput || "Chưa thiết lập"}
              </p>
            </div>

            {/* Tên đăng nhập (Username) */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Tên đăng nhập (Username)
              </span>
              <p className="text-sm font-mono text-slate-700">
                @{cleanUsername || "user"}
              </p>
            </div>

            {/* Vai trò hệ thống */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Vai trò hệ thống
              </span>
              <p className="text-sm font-bold text-slate-900 flex items-center justify-between">
                <span>{roleLabel}</span>
                <span className="text-xs font-normal text-slate-500">Hệ thống cấp</span>
              </p>
            </div>

            {/* Giới thiệu (Bio) */}
            <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Giới thiệu (Bio)
              </span>
              <p className="text-sm font-medium text-slate-800">
                {bioInput || "Chưa thiết lập giới thiệu bản thân."}
              </p>
            </div>
          </div>

          {/* Mục tiêu điểm TOEIC */}
          <div className="p-4 sm:p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#0B2F64] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Target size={20} className="text-[#FFB800]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Mục tiêu điểm số TOEIC
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lộ trình luyện đề và từ vựng tự động tối ưu hóa theo mục tiêu này
                </p>
              </div>
            </div>

            <div className="self-start sm:self-auto shrink-0 flex items-center gap-2 bg-white px-4 py-2.5 rounded-xl border border-slate-200/90 shadow-2xs whitespace-nowrap">
              <span className="text-xs font-medium text-slate-500">Mục tiêu hiện tại:</span>
              <span className="inline-flex items-center gap-1 font-bold text-sm text-[#0B2F64]">
                <span className="font-numeric text-lg font-extrabold text-[#0B2F64]">{targetScore}</span>
                <span className="text-[#FFB800] font-black text-sm">+</span>
                <span className="text-xs font-semibold text-slate-600 ml-0.5">Điểm</span>
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* CHẾ ĐỘ CHỈNH SỬA (KHI BẤM NÚT SỬA) */
        <form onSubmit={actions.handleSaveProfile} className="space-y-5 animate-fadeIn">
          {/* Ảnh đại diện & Tải ảnh nhanh */}
          <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-full overflow-hidden flex items-end justify-center shadow-xs ring-2 ring-[#0B2F64]/10 shrink-0"
                style={{ backgroundColor: state.selectedBg }}
              >
                <Image
                  src={state.selectedAvatarUrl}
                  alt="Avatar"
                  width={48}
                  height={48}
                  unoptimized={state.selectedAvatarUrl.startsWith("blob:") || state.selectedAvatarUrl.startsWith("data:")}
                  className="w-full h-full object-contain object-bottom pointer-events-none"
                />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Ảnh đại diện học viên
                </span>
                <span className="text-[11px] text-slate-500">
                  {state.customUploaded
                    ? "Đã chọn ảnh mới từ thiết bị"
                    : "Tải ảnh từ thiết bị hoặc chọn từ bộ sưu tập mẫu"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0B2F64] text-[#0B2F64] text-xs font-semibold shadow-2xs transition-all cursor-pointer">
                <Upload size={13} />
                <span>Tải ảnh</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={actions.handleCustomImageUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => actions.setActiveTab("avatar")}
                className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200 text-xs font-medium transition-colors cursor-pointer"
              >
                Mẫu có sẵn
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Họ và tên đầy đủ */}
            <div>
              <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-2">
                Họ và tên đầy đủ <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={fullNameInput}
                onChange={(e) => actions.setFullNameInput(e.target.value)}
                required
                placeholder="Ví dụ: Trần Đình Mạnh Huy"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-semibold focus:outline-hidden focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10 transition-all"
              />
              <p className="text-[11px] text-[#64748B] mt-1 font-medium pl-1">
                Hiển thị trong hồ sơ học tập và bảng thành tích.
              </p>
            </div>

            {/* Nickname / Biệt danh */}
            <div>
              <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-2">
                Nickname / Biệt danh <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={nicknameInput}
                onChange={(e) => actions.setNicknameInput(e.target.value)}
                required
                placeholder="Ví dụ: Leight, Huy TOEIC"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-semibold focus:outline-hidden focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10 transition-all"
              />
              <p className="text-[11px] text-[#64748B] mt-1 font-medium pl-1">
                Hiển thị nhanh trên thanh Navbar và góc trò chuyện.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Username (Readonly) */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Tên đăng nhập (Username)
              </label>
              <div className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 font-mono text-sm">
                @{cleanUsername}
              </div>
            </div>

            {/* Vai trò / Quyền hạn (Readonly) */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Vai trò hệ thống
              </label>
              <div className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-sm">
                {roleLabel}
              </div>
            </div>
          </div>

          {/* Giới thiệu bản thân (Bio) */}
          <div className="pt-1">
            <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-2">
              Giới thiệu bản thân (Bio)
            </label>
            <textarea
              value={bioInput}
              onChange={(e) => actions.setBioInput(e.target.value)}
              rows={3}
              placeholder="Ví dụ: Đang nỗ lực luyện thi đạt 850+ TOEIC để phục vụ công việc..."
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-medium focus:outline-hidden focus:border-[#0B2F64] focus:ring-2 focus:ring-[#0B2F64]/10 transition-all resize-none"
            />
            <p className="text-[11px] text-[#64748B] mt-1 font-medium pl-1">
              Giới thiệu ngắn gọn về bản thân hoặc phương châm học tập.
            </p>
          </div>

          {/* Mục tiêu điểm TOEIC */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-2">
              Mục tiêu điểm số TOEIC của bạn
            </label>
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {["550", "650", "750", "850+"].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => actions.setTargetScore(score)}
                  className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all text-center cursor-pointer ${
                    targetScore === score
                      ? "bg-[#0B2F64] !text-white border-[#0B2F64] shadow-xs"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="font-numeric">{score}</span> Điểm
                </button>
              ))}
            </div>
          </div>

          {/* Submit & Cancel Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={actions.handleCancelEdit}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-[#0B2F64] hover:bg-[#164282] !text-white text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save size={14} />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
