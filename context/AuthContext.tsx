"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { UserRole, UserProfile } from "@/types";
import { authService, AuthResponseData, normalizeUserRole } from "@/services/auth.service";
import { userService } from "@/services/user.service";
import { hasToken, clearTokens } from "@/lib/auth-tokens";

// Chuyển username thành email ảo (giữ helper cho tương thích ngược)
export const formatUsernameToEmail = (username: string): string => {
  const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  return `${cleanUsername}@toeic.local`;
};

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export type User = AuthUser;

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  isTeacher: boolean;
  loading: boolean;
  login: (identifier: string, pass: string) => Promise<void>;
  loginWithGoogle: (idToken?: string) => Promise<void>;
  loginWithFacebook: (token?: string) => Promise<void>;
  loginWithApple: (idToken?: string) => Promise<void>;
  register: (
    name: string,
    emailOrIdentifier: string,
    pass: string,
    photoURL?: string,
    username?: string,
    registrationToken?: string
  ) => Promise<void>;
  updateUserProfile: (
    displayName: string,
    photoURL?: string,
    fullName?: string,
    realEmail?: string,
    bio?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  role: "user",
  isAdmin: false,
  isTeacher: false,
  loading: true,
  login: async () => {},
  loginWithGoogle: async () => {},
  loginWithFacebook: async () => {},
  loginWithApple: async () => {},
  register: async () => {},
  updateUserProfile: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>("user");
  const [loading, setLoading] = useState<boolean>(true);

  // Khởi động ứng dụng kiểm tra phiên qua GET /api/v1/auth/me (hoặc /api/v1/users/me)
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      if (!hasToken()) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const userProfile = await authService.getMe();
        if (!isMounted) return;

        if (userProfile?.isLocked) {
          await authService.logout();
          setUser(null);
          setProfile(null);
          setRole("user");
          setLoading(false);
          return;
        }

        const resolvedUid = userProfile?.uid || (userProfile as any)?.id || "";
        const userRole = normalizeUserRole(userProfile?.role);
        setRole(userRole);
        setProfile({ ...userProfile, uid: resolvedUid, role: userRole });
        setUser({
          uid: resolvedUid,
          email: userProfile.email || userProfile.realEmail || null,
          displayName:
            userProfile.displayName ||
            userProfile.nickname ||
            userProfile.fullName ||
            "User",
          photoURL: userProfile.photoURL || userProfile.avatarUrl || null,
        } as unknown as User);
      } catch (err) {
        console.warn("Could not restore session from API:", err);
        clearTokens();
        if (isMounted) {
          setUser(null);
          setProfile(null);
          setRole("user");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (identifier: string, pass: string) => {
    const cleanInput = identifier.trim();
    if (!cleanInput) throw new Error("Vui lòng nhập Email hoặc Tên đăng nhập.");

    const res = await authService.login({
      email: cleanInput,
      identifier: cleanInput,
      username: cleanInput,
      password: pass,
      pass: pass,
    });

    const userProfile = res.user;
    if (userProfile?.isLocked) {
      await authService.logout();
      setUser(null);
      setProfile(null);
      setRole("user");
      const reasonMsg = userProfile.lockReason ? ` Lý do: ${userProfile.lockReason}` : "";
      const err = new Error(`Tài khoản của bạn đã bị khóa bởi Quản trị viên.${reasonMsg}`);
      throw err;
    }

    const resolvedUid = userProfile?.uid || (userProfile as any)?.id || `user_${Date.now()}`;
    const userRole = normalizeUserRole(userProfile?.role);
    setRole(userRole);
    setProfile(userProfile ? { ...userProfile, uid: resolvedUid, role: userRole } : null);
    setUser({
      uid: resolvedUid,
      email: userProfile?.email || userProfile?.realEmail || cleanInput,
      displayName:
        userProfile?.displayName ||
        userProfile?.nickname ||
        userProfile?.fullName ||
        cleanInput,
      photoURL: userProfile?.photoURL || userProfile?.avatarUrl || null,
    } as unknown as User);
  };

  const loginWithSocial = async (provider: "google" | "facebook" | "apple", providedToken?: string) => {
    const idToken = providedToken;
    const email = "", displayName = "", photoURL = "";

    if (!idToken) {
      throw new Error(`Đăng nhập qua ${provider} yêu cầu ID token xác thực từ tài khoản ${provider}.`);
    }

    let res: AuthResponseData;
    if (provider === "google") {
      res = await authService.loginWithGoogle({ idToken, email, displayName, photoURL });
    } else if (provider === "facebook") {
      res = await authService.loginWithFacebook({ accessToken: idToken, idToken, email, displayName, photoURL });
    } else {
      res = await authService.loginWithApple({ idToken, email, displayName, photoURL });
    }

    const userProfile = res.user;
    if (userProfile?.isLocked) {
      await authService.logout();
      setUser(null);
      setProfile(null);
      setRole("user");
      const reasonMsg = userProfile.lockReason ? ` Lý do: ${userProfile.lockReason}` : "";
      throw new Error(`Tài khoản của bạn đã bị khóa bởi Quản trị viên.${reasonMsg}`);
    }

    const resolvedUid = userProfile?.uid || (userProfile as any)?.id || `user_${Date.now()}`;
    const userRole = normalizeUserRole(userProfile?.role);
    setRole(userRole);
    setProfile(userProfile ? { ...userProfile, uid: resolvedUid, role: userRole } : null);
    setUser({
      uid: resolvedUid,
      email: userProfile?.email || userProfile?.realEmail || email || null,
      displayName:
        userProfile?.displayName ||
        userProfile?.nickname ||
        userProfile?.fullName ||
        displayName ||
        "User",
      photoURL: userProfile?.photoURL || userProfile?.avatarUrl || photoURL || null,
    } as unknown as User);
  };

  const loginWithGoogle = async (idToken?: string) => loginWithSocial("google", idToken);
  const loginWithFacebook = async (token?: string) => loginWithSocial("facebook", token);
  const loginWithApple = async (idToken?: string) => loginWithSocial("apple", idToken);

  const register = async (
    name: string,
    emailOrIdentifier: string,
    pass: string,
    photoURL?: string,
    username?: string,
    registrationToken?: string
  ) => {
    const cleanEmail = emailOrIdentifier.trim().toLowerCase();
    const res = await authService.register({
      email: cleanEmail,
      password: pass,
      fullName: name.trim(),
      username: username?.toLowerCase().trim() || "",
      registrationToken: registrationToken || "",
    });

    const userProfile = res.user;
    const resolvedUid = userProfile?.uid || (userProfile as any)?.id || `user_${Date.now()}`;
    const userRole = normalizeUserRole(userProfile?.role);
    setRole(userRole);
    setProfile(userProfile ? { ...userProfile, uid: resolvedUid, role: userRole } : null);
    setUser({
      uid: resolvedUid,
      email: userProfile?.email || cleanEmail,
      displayName: userProfile?.displayName || name.trim(),
      photoURL: photoURL || userProfile?.photoURL || null,
    } as unknown as User);
  };

  const updateUserProfile = async (
    displayName: string,
    photoURL?: string,
    fullName?: string,
    realEmail?: string,
    bio?: string
  ) => {
    try {
      await userService.updateProfile({
        displayName: displayName.trim(),
        nickname: displayName.trim(),
        ...(photoURL ? { photoURL, avatarUrl: photoURL } : {}),
        ...(fullName ? { fullName: fullName.trim() } : {}),
        ...(realEmail ? { realEmail: realEmail.trim().toLowerCase() } : {}),
        ...(bio !== undefined ? { bio: bio.trim() } : {}),
      });
    } catch (err) {
      console.warn("Could not sync profile to backend:", err);
    }

    setProfile((prev) => {
      if (!prev) {
        return {
          uid: user?.uid || `user_${Date.now()}`,
          email: user?.email || realEmail || "",
          displayName: displayName.trim(),
          nickname: displayName.trim(),
          fullName: fullName?.trim(),
          photoURL: photoURL || null,
          role: role || "user",
        } as UserProfile;
      }
      return {
        ...prev,
        displayName: displayName.trim() || prev.displayName,
        nickname: displayName.trim() || prev.nickname,
        ...(fullName ? { fullName: fullName.trim() } : {}),
        ...(photoURL ? { photoURL } : {}),
        ...(realEmail ? { realEmail: realEmail.trim().toLowerCase() } : {}),
        ...(bio !== undefined ? { bio: bio.trim() } : {}),
      };
    });

    setUser((prev) => {
      if (!prev) {
        return {
          uid: profile?.uid || `user_${Date.now()}`,
          email: profile?.email || realEmail || null,
          displayName: displayName.trim(),
          photoURL: photoURL || null,
        } as unknown as User;
      }
      return {
        ...prev,
        displayName: displayName.trim() || prev.displayName,
        photoURL: photoURL || prev.photoURL,
      } as unknown as User;
    });
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setProfile(null);
    setRole("user");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        isAdmin: role === "admin",
        isTeacher: role === "teacher",
        loading,
        login,
        loginWithGoogle,
        loginWithFacebook,
        loginWithApple,
        register,
        updateUserProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
