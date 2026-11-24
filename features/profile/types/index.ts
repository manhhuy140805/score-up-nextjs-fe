import React from "react";
import { AuthUser as FirebaseUser } from "@/context/AuthContext";
import { UserLearningStats, UserProfile } from "@/types";

export type ProfileTab = "stats" | "history" | "account" | "avatar";

export interface ProfileState {
  // Tab điều hướng
  activeTab: ProfileTab;

  // Dữ liệu User hiển thị
  cleanUsername: string;
  roleLabel: string;
  currentPhotoUrl: string | null;
  currentPhotoBg: string;

  // Form chỉnh sửa thông tin tài khoản
  isEditingAccount: boolean;
  fullNameInput: string;
  nicknameInput: string;
  bioInput: string;
  targetScore: string;

  // Trạng thái Avatar Studio
  gender: "boy" | "girl";
  selectedAvatarUrl: string;
  selectedBg: string;
  customUploaded: boolean;
  pendingAvatarFile: File | null;

  // Thống kê học tập & phản hồi
  stats: UserLearningStats;
  loadingStats: boolean;
  isSaving: boolean;
  successMsg: string;
  errorMsg: string;
}

export interface ProfileActions {
  setActiveTab: (tab: ProfileTab) => void;
  setIsEditingAccount: (val: boolean) => void;
  setFullNameInput: (val: string) => void;
  setNicknameInput: (val: string) => void;
  setBioInput: (val: string) => void;
  setTargetScore: (score: string) => void;
  setGender: (gender: "boy" | "girl") => void;
  setSelectedAvatarUrl: (url: string) => void;
  setSelectedBg: (bg: string) => void;
  handleSelectGender: (gender: "boy" | "girl") => void;
  handleSelectDefaultAvatar: (url: string) => void;
  handleCustomImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleResetToDefaultAvatar: () => void;
  handleSaveProfile: (e?: React.FormEvent) => Promise<void>;
  handleCancelEdit: () => void;
}

export interface UseProfileParams {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  updateUserProfile: (displayName: string, photoURL?: string, fullName?: string, bio?: string) => Promise<void>;
}
