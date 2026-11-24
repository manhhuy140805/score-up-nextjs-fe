"use client";

import React, { useState, useEffect } from "react";
import {
  ProfileTab,
  ProfileState,
  ProfileActions,
  UseProfileParams
} from "../types";
import { profileService } from "../services/profile.service";
import { uploadService } from "@/services/upload.service";
import {
  BOY_AVATARS,
  GIRL_AVATARS,
  AVATAR_BG_COLORS,
  parseAvatarInfo,
  buildAvatarPhotoURL
} from "@/lib/avatars";
import { UserLearningStats } from "@/types";

export function useProfile({
  user,
  profile,
  isAdmin,
  updateUserProfile
}: UseProfileParams): { state: ProfileState; actions: ProfileActions } {
  const parsed = parseAvatarInfo(user?.photoURL);
  const cleanUsername =
    profile?.username || (user?.email ? user.email.replace("@toeic.local", "") : "");
  const initialFullName = profile?.fullName || user?.displayName || cleanUsername;
  const initialNickname = profile?.nickname || user?.displayName || cleanUsername;
  const initialBio = profile?.bio || "";
  const initialGender = parsed.avatarUrl?.includes("/girl/") ? "girl" : "boy";
  const initialAvatarUrl =
    parsed.avatarUrl || (initialGender === "boy" ? BOY_AVATARS[0] : GIRL_AVATARS[0]);
  const initialBg =
    parsed.avatarBg && parsed.avatarBg !== "transparent"
      ? parsed.avatarBg
      : AVATAR_BG_COLORS[0];

  // Tab điều hướng
  const [activeTab, setActiveTab] = useState<ProfileTab>("stats");

  // Chế độ chỉnh sửa thông tin tài khoản
  const [isEditingAccount, setIsEditingAccount] = useState(false);

  // Form State
  const [fullNameInput, setFullNameInput] = useState(initialFullName);
  const [nicknameInput, setNicknameInput] = useState(initialNickname);
  const [bioInput, setBioInput] = useState(initialBio);
  const [gender, setGender] = useState<"boy" | "girl">(initialGender);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(initialAvatarUrl);
  const [selectedBg, setSelectedBg] = useState(initialBg);
  const [targetScore, setTargetScore] = useState("750");
  const [customUploaded, setCustomUploaded] = useState(false);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);

  // Feedback states
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Statistics State
  const [stats, setStats] = useState<UserLearningStats>({
    completedExamsCount: 0,
    totalQuestionsPracticed: 0,
    totalVocabCount: 0,
    totalQuestionsStudied: 0,
    averageAccuracy: 0,
    totalModulesCount: 0,
    totalFoldersCount: 0,
    recentResults: []
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Lấy dữ liệu học tập khi user.uid khả dụng
  useEffect(() => {
    if (!user?.uid) return;
    let active = true;

    profileService
      .fetchLearningStats(user.uid)
      .then((data) => {
        if (active) {
          setStats(data);
          setLoadingStats(false);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch user learning stats from API:", err);
        if (active) {
          setLoadingStats(false);
        }
      });

    profileService
      .fetchProfile(user.uid)
      .then((data) => {
        if (active && data) {
          if (data.fullName) setFullNameInput(data.fullName);
          if (data.nickname || data.displayName) setNicknameInput(data.nickname || data.displayName);
          if (data.bio) setBioInput(data.bio);
          if (data.photoURL) {
            const parsedPhoto = parseAvatarInfo(data.photoURL);
            if (parsedPhoto.avatarUrl) setSelectedAvatarUrl(parsedPhoto.avatarUrl);
            if (parsedPhoto.avatarBg) setSelectedBg(parsedPhoto.avatarBg);
          }
        }
      })
      .catch((err) => {
        console.warn("Could not fetch user profile from API:", err);
      });

    return () => {
      active = false;
    };
  }, [user?.uid]);

  // Đồng bộ lại form khi user hoặc profile thay đổi (nếu không đang chỉnh sửa)
  useEffect(() => {
    if (!isEditingAccount) {
      setFullNameInput(initialFullName);
      setNicknameInput(initialNickname);
      setBioInput(initialBio);
    }
  }, [initialFullName, initialNickname, initialBio, isEditingAccount]);

  // Xử lý upload ảnh xem trước
  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Dung lượng ảnh không được vượt quá 5MB!");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedAvatarUrl(previewUrl);
    setPendingAvatarFile(file);
    setCustomUploaded(true);
    setSuccessMsg("Đã chọn ảnh xem trước! Nhấn 'Lưu ảnh đại diện' để tải lên máy chủ.");

    setTimeout(() => {
      setSuccessMsg("");
    }, 4000);
  };

  // Khôi phục avatar về mẫu mặc định
  const handleResetToDefaultAvatar = () => {
    setSelectedAvatarUrl(gender === "boy" ? BOY_AVATARS[0] : GIRL_AVATARS[0]);
    setPendingAvatarFile(null);
    setCustomUploaded(false);
  };

  // Hủy chỉnh sửa thông tin tài khoản
  const handleCancelEdit = () => {
    setFullNameInput(initialFullName);
    setNicknameInput(initialNickname);
    setBioInput(initialBio);
    setIsEditingAccount(false);
  };

  // Chọn mẫu avatar mặc định
  const handleSelectDefaultAvatar = (url: string) => {
    setSelectedAvatarUrl(url);
    setPendingAvatarFile(null);
    setCustomUploaded(false);
  };

  // Chọn giới tính avatar
  const handleSelectGender = (newGender: "boy" | "girl") => {
    setGender(newGender);
    setSelectedAvatarUrl(newGender === "boy" ? BOY_AVATARS[0] : GIRL_AVATARS[0]);
    setPendingAvatarFile(null);
    setCustomUploaded(false);
  };

  // Lưu thông tin hồ sơ
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      let finalAvatarUrl = selectedAvatarUrl;

      // Nếu có tệp ảnh mới tải lên từ máy tính, gửi lên backend qua uploadService
      if (pendingAvatarFile) {
        try {
          const uploadedUrl = await uploadService.uploadAvatar(pendingAvatarFile);
          if (uploadedUrl) {
            finalAvatarUrl = uploadedUrl;
            setSelectedAvatarUrl(uploadedUrl);
            setPendingAvatarFile(null);
          }
        } catch (uploadErr) {
          console.error("Lỗi khi tải ảnh đại diện lên máy chủ:", uploadErr);
          setErrorMsg("Không thể tải ảnh lên máy chủ. Vui lòng kiểm tra kết nối!");
          setIsSaving(false);
          return;
        }
      }

      const finalFullName = fullNameInput.trim();
      const finalNickname = nicknameInput.trim() || finalFullName || "User";
      const fullPhotoURL = buildAvatarPhotoURL(finalAvatarUrl, selectedBg);

      await profileService.updateUserProfile(updateUserProfile, {
        nickname: finalNickname,
        fullPhotoURL,
        fullName: finalFullName,
        bio: bioInput.trim(),
        userId: user?.uid,
      });

      setIsEditingAccount(false);
      setSuccessMsg("Cập nhật thông tin hồ sơ thành công!");
      setTimeout(() => {
        setSuccessMsg("");
      }, 4000);
    } catch (err: unknown) {
      console.error("Save profile error:", err);
      setErrorMsg("Đã xảy ra lỗi khi lưu thông tin. Vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  const roleLabel = isAdmin ? "Quản trị viên" : "Học viên";
  const { avatarUrl: currentPhotoUrl, avatarBg: currentPhotoBg } = parseAvatarInfo(user?.photoURL);

  return {
    state: {
      activeTab,
      cleanUsername,
      roleLabel,
      currentPhotoUrl,
      currentPhotoBg,
      isEditingAccount,
      fullNameInput,
      nicknameInput,
      bioInput,
      targetScore,
      gender,
      selectedAvatarUrl,
      selectedBg,
      customUploaded,
      pendingAvatarFile,
      stats,
      loadingStats,
      isSaving,
      successMsg,
      errorMsg
    },
    actions: {
      setActiveTab,
      setIsEditingAccount,
      setFullNameInput,
      setNicknameInput,
      setBioInput,
      setTargetScore,
      setGender,
      setSelectedAvatarUrl,
      setSelectedBg,
      handleSelectGender,
      handleSelectDefaultAvatar,
      handleCustomImageUpload,
      handleResetToDefaultAvatar,
      handleSaveProfile,
      handleCancelEdit
    }
  };
}
