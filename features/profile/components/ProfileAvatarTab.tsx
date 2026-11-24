"use client";

import React from "react";
import Image from "next/image";
import { Upload, RotateCcw, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { BOY_AVATARS, GIRL_AVATARS, AVATAR_BG_COLORS } from "@/lib/avatars";
import { ProfileState, ProfileActions } from "../types";

interface ProfileAvatarTabProps {
  state: ProfileState;
  actions: ProfileActions;
}

export function ProfileAvatarTab({ state, actions }: ProfileAvatarTabProps) {
  const {
    selectedAvatarUrl,
    selectedBg,
    gender,
    customUploaded,
    isSaving
  } = state;

  const activeAvatars = gender === "boy" ? BOY_AVATARS : GIRL_AVATARS;

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs animate-fadeIn">
      <div className="mb-6 pb-4 border-b border-slate-100">
        <h2 className="text-base sm:text-lg font-bold text-slate-900">
          Ảnh đại diện (Avatar)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Tùy chỉnh ảnh đại diện, tải ảnh cá nhân hoặc chọn từ bộ sưu tập mẫu có sẵn
        </p>
      </div>

      {/* KHUNG XEM TRƯỚC (LIVE PREVIEW) & TẢI ẢNH LÊN */}
      <div className="mb-7 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 flex flex-col sm:flex-row items-center sm:items-start gap-5">
        {/* Live Preview Avatar Circle */}
        <div className="relative shrink-0">
          <div
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-end justify-center shadow-md ring-4 ring-[#0B2F64]/10 overflow-hidden"
            style={{ backgroundColor: selectedBg }}
          >
            <Image
              src={selectedAvatarUrl}
              alt="Xem trước ảnh đại diện"
              width={112}
              height={112}
              unoptimized={selectedAvatarUrl.startsWith("blob:") || selectedAvatarUrl.startsWith("data:")}
              className="w-full h-full object-contain object-bottom pointer-events-none"
            />
          </div>
          <span className="absolute bottom-0 right-0 bg-[#0B2F64] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs border border-white">
            Xem trước
          </span>
        </div>

        {/* Action & Info Area */}
        <div className="flex-1 text-center sm:text-left space-y-2.5">
          <div>
            <h3 className="text-xs font-bold text-[#0B2F64] uppercase tracking-wider">
              Tải ảnh đại diện tùy chỉnh
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tải ảnh từ máy tính hoặc thiết bị của bạn để làm ảnh đại diện cá nhân
            </p>
          </div>

          {/* Upload Button & Reset Button */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#0B2F64] text-[#0B2F64] text-xs font-bold transition-all shadow-2xs cursor-pointer hover:bg-slate-50">
              <Upload size={14} className="text-[#0B2F64]" />
              <span>Tải ảnh lên</span>
              <input
                type="file"
                accept="image/*"
                onChange={actions.handleCustomImageUpload}
                className="hidden"
              />
            </label>

            {customUploaded && (
              <button
                type="button"
                onClick={actions.handleResetToDefaultAvatar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <RotateCcw size={13} />
                <span>Khôi phục mẫu mặc định</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-400">
            Định dạng hỗ trợ: JPG, PNG, WEBP (tối đa 5MB). Ảnh được tải lên và lưu trữ an toàn trên máy chủ ScoreUp.
          </p>

          {customUploaded && (
            <p className="text-[11px] text-emerald-600 font-semibold flex items-center justify-center sm:justify-start gap-1">
              <CheckCircle2 size={13} />
              Đang xem trước ảnh bạn vừa chọn. Bấm nút &ldquo;Lưu ảnh đại diện&rdquo; bên dưới để áp dụng!
            </p>
          )}
        </div>
      </div>

      {/* PHẦN CHỌN BỘ SƯU TẬP MẪU MẶC ĐỊNH */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-[#0B2F64] uppercase tracking-wider">
            Hoặc chọn từ bộ sưu tập mẫu:
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => actions.handleSelectGender("boy")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                gender === "boy"
                  ? "bg-[#0B2F64] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Mẫu Nam (<span className="font-numeric">{BOY_AVATARS.length}</span>)
            </button>
            <button
              type="button"
              onClick={() => actions.handleSelectGender("girl")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                gender === "girl"
                  ? "bg-[#0B2F64] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Mẫu Nữ (<span className="font-numeric">{GIRL_AVATARS.length}</span>)
            </button>
          </div>
        </div>

        {/* Grid danh sách Avatar mặc định */}
        <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-3 max-h-60 overflow-y-auto p-2.5 bg-[#F8FAFC] rounded-2xl border border-slate-200/60">
          {activeAvatars.map((avatarPath) => {
            const isSelected = !customUploaded && selectedAvatarUrl === avatarPath;
            return (
              <button
                key={avatarPath}
                type="button"
                onClick={() => actions.handleSelectDefaultAvatar(avatarPath)}
                className={`relative aspect-square rounded-2xl p-1 flex items-end justify-center transition-all cursor-pointer ${
                  isSelected
                    ? "ring-3 ring-[#FFB800] scale-105 shadow-md"
                    : "hover:scale-105 opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: selectedBg }}
              >
                <Image
                  src={avatarPath}
                  alt="Avatar"
                  width={54}
                  height={54}
                  className="w-full h-full object-contain object-bottom pointer-events-none"
                />
                {isSelected && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#FFB800] text-[#0B2F64] flex items-center justify-center font-black text-[9px] shadow-xs">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bảng chọn màu nền Avatar */}
      <div className="mb-6">
        <p className="text-xs font-bold text-[#0B2F64] uppercase tracking-wider mb-3">
          Chọn màu nền chân dung:
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {AVATAR_BG_COLORS.map((bgHex) => {
            const isSelected = selectedBg.toLowerCase() === bgHex.toLowerCase();
            return (
              <button
                key={bgHex}
                type="button"
                onClick={() => actions.setSelectedBg(bgHex)}
                className={`w-9 h-9 rounded-full transition-transform cursor-pointer relative shadow-xs ${
                  isSelected
                    ? "ring-3 ring-[#0B2F64] scale-110"
                    : "hover:scale-105 border border-slate-200"
                }`}
                style={{ backgroundColor: bgHex }}
                title={bgHex}
              >
                {isSelected && (
                  <span
                    className="absolute inset-0 flex items-center justify-center text-xs font-black"
                    style={{ color: bgHex === "#0B2F64" ? "#FFF" : "#0B2F64" }}
                  >
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Nút Áp dụng Avatar (Pill Button CTA) */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => actions.handleSaveProfile()}
          disabled={isSaving}
          className="px-8 py-3 rounded-full bg-[#FFB800] hover:bg-[#E5A600] text-[#0B2F64] font-black text-sm transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          <span>Lưu ảnh đại diện</span>
        </button>
      </div>
    </div>
  );
}
