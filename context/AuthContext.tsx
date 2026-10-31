"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as fbSignOut
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { UserRole, UserProfile } from "@/types";

// Chuyển username thành email ảo
export const formatUsernameToEmail = (username: string): string => {
  const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  return `${cleanUsername}@toeic.local`;
};

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  isTeacher: boolean;
  loading: boolean;
  login: (identifier: string, pass: string) => Promise<void>;
  register: (name: string, emailOrIdentifier: string, pass: string, photoURL?: string, explicitUsername?: string) => Promise<void>;
  updateUserProfile: (displayName: string, photoURL?: string, fullName?: string, realEmail?: string) => Promise<void>;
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
  register: async () => {},
  updateUserProfile: async () => {},
  logout: async () => {}
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>("user");
  const [loading, setLoading] = useState<boolean>(true);

  // Đồng bộ user profile vào Firestore collection `users` và lấy Role + Profile
  const syncUserProfileToFirestore = async (
    u: User,
    username?: string,
    customPhotoURL?: string,
    customFullName?: string,
    customNickname?: string,
    customRealEmail?: string
  ): Promise<{ role: UserRole; profile: UserProfile }> => {
    try {
      const userDocRef = doc(db, "users", u.uid);
      const userSnap = await getDoc(userDocRef);

      let cleanUsername = username;
      if (!cleanUsername) {
        if (u.email && u.email.endsWith("@toeic.local")) {
          cleanUsername = u.email.replace("@toeic.local", "");
        } else if (u.email) {
          cleanUsername = u.email.split("@")[0].replace(/[^a-z0-9_.-]/g, "");
        } else {
          cleanUsername = "user";
        }
      }
      
      // Mặc định: Nếu username là "admin" hoặc "quantri" hoặc đã có role trong Firestore là admin
      let userRole: UserRole = "user";
      let existingFullName = "";
      let existingNickname = "";
      let existingRealEmail = "";
      let existingPhotoURL = "";
      let isLocked = false;
      let lockReason = "";
      let lockedAt = "";
      let lockedBy = "";

      if (userSnap.exists()) {
        const data = userSnap.data();
        if (data.role) {
          userRole = data.role as UserRole;
        } else if (cleanUsername === "admin" || cleanUsername === "quantri") {
          userRole = "admin";
        }
        existingFullName = data.fullName || "";
        existingNickname = data.nickname || "";
        existingRealEmail = data.realEmail || "";
        existingPhotoURL = data.photoURL || "";
        if (data.isLocked) {
          isLocked = true;
          lockReason = data.lockReason || "";
          lockedAt = data.lockedAt || "";
          lockedBy = data.lockedBy || "";
        }
      } else {
        if (cleanUsername === "admin" || cleanUsername === "quantri") {
          userRole = "admin";
        }
      }

      // Tên đầy đủ: customFullName > existingFullName > u.displayName > cleanUsername
      const finalFullName = (customFullName || existingFullName || u.displayName || cleanUsername).trim();
      // Nickname: customNickname > existingNickname > u.displayName > cleanUsername
      const finalNickname = (customNickname || existingNickname || u.displayName || cleanUsername).trim();
      // Real email: customRealEmail > existingRealEmail > u.email (nếu u.email không phải @toeic.local)
      let finalRealEmail = (customRealEmail || existingRealEmail || "").trim();
      if (!finalRealEmail && u.email && !u.email.endsWith("@toeic.local")) {
        finalRealEmail = u.email;
      }

      const finalPhoto = (customPhotoURL || u.photoURL || existingPhotoURL || "").trim();
      let avatarUrl = "";
      let avatarBg = "";
      if (finalPhoto && finalPhoto.includes("?")) {
        const [base, query] = finalPhoto.split("?");
        avatarUrl = base;
        avatarBg = new URLSearchParams(query).get("bg") || "";
      } else if (finalPhoto) {
        avatarUrl = finalPhoto;
      }

      // Xây dựng dữ liệu Firestore: Tuyệt đối không chứa field có giá trị undefined
      const docData: Record<string, unknown> = {
        uid: u.uid,
        displayName: finalNickname,
        fullName: finalFullName,
        nickname: finalNickname,
        username: cleanUsername,
        email: u.email || `${cleanUsername}@toeic.local`,
        role: userRole,
        lastActive: new Date().toISOString()
      };

      if (finalRealEmail) {
        docData.realEmail = finalRealEmail;
      }
      if (finalPhoto) {
        docData.photoURL = finalPhoto;
      }
      if (avatarUrl) {
        docData.avatarUrl = avatarUrl;
      }
      if (avatarBg) {
        docData.avatarBg = avatarBg;
      }

      await setDoc(userDocRef, docData, { merge: true });

      const profileData: UserProfile = {
        uid: u.uid,
        displayName: finalNickname,
        fullName: finalFullName,
        nickname: finalNickname,
        username: cleanUsername,
        email: u.email || `${cleanUsername}@toeic.local`,
        role: userRole,
        lastActive: docData.lastActive as string,
        ...(finalRealEmail ? { realEmail: finalRealEmail } : {}),
        ...(finalPhoto ? { photoURL: finalPhoto } : {}),
        ...(avatarUrl ? { avatarUrl } : {}),
        ...(avatarBg ? { avatarBg } : {}),
        ...(isLocked ? { isLocked: true, lockReason, lockedAt, lockedBy } : {})
      };

      return { role: userRole, profile: profileData };
    } catch (err) {
      console.warn("Could not sync user profile to Firestore:", err);
      const fallback: UserProfile = {
        uid: u.uid,
        displayName: u.displayName || "User",
        fullName: customFullName || u.displayName || "Học viên TOEIC",
        nickname: customNickname || u.displayName || "Học viên",
        username: username || (u.email ? u.email.replace("@toeic.local", "") : "user"),
        email: u.email || "",
        role: "user",
        ...(customRealEmail ? { realEmail: customRealEmail } : {})
      };
      return { role: "user", profile: fallback };
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const { role: userRole, profile: p } = await syncUserProfileToFirestore(currentUser);
        if (p?.isLocked) {
          await fbSignOut(auth);
          setUser(null);
          setProfile(null);
          setRole("user");
          setLoading(false);
          return;
        }
        setRole(userRole);
        setProfile(p);
      } else {
        setRole("user");
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const checkAndSetAuthenticatedUser = async (u: User, cleanUsernameFallback?: string) => {
    const { role: userRole, profile: p } = await syncUserProfileToFirestore(u, cleanUsernameFallback);
    if (p?.isLocked) {
      await fbSignOut(auth);
      setUser(null);
      setProfile(null);
      setRole("user");
      const reasonMsg = p.lockReason ? ` Lý do: ${p.lockReason}` : "";
      const err = new Error(`Tài khoản của bạn đã bị khóa bởi Quản trị viên.${reasonMsg}`);
      (err as unknown as { code: string }).code = "auth/user-disabled";
      throw err;
    }
    setRole(userRole);
    setProfile(p);
  };

  const login = async (identifier: string, pass: string) => {
    const cleanInput = identifier.trim().toLowerCase();
    if (!cleanInput) throw new Error("Vui lòng nhập Email hoặc Tên đăng nhập.");

    // Nếu người dùng nhập Email (có @)
    if (cleanInput.includes("@")) {
      // 1. Thử đăng nhập trực tiếp bằng email (cho tài khoản mới dùng email thật)
      if (!cleanInput.endsWith("@toeic.local")) {
        try {
          const cred = await signInWithEmailAndPassword(auth, cleanInput, pass);
          if (cred.user) {
            await checkAndSetAuthenticatedUser(cred.user);
            return;
          }
        } catch (firstErr: unknown) {
          const fbErr = firstErr as { code?: string };
          // Nếu sai mật khẩu hoặc tài khoản bị khóa, ném lỗi luôn
          if (fbErr.code === "auth/wrong-password" || fbErr.code === "auth/user-disabled") {
            throw firstErr;
          }
        }

        // 2. Tra cứu Firestore xem có tài khoản cũ nào lưu realEmail này không
        try {
          const usersRef = collection(db, "users");
          const q = query(usersRef, where("realEmail", "==", cleanInput));
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const userData = querySnapshot.docs[0].data();
            if (userData.username) {
              const fakeEmail = formatUsernameToEmail(userData.username);
              const cred = await signInWithEmailAndPassword(auth, fakeEmail, pass);
              if (cred.user) {
                await checkAndSetAuthenticatedUser(cred.user);
                return;
              }
            }
          }
        } catch (secondErr: unknown) {
          const fbErr = secondErr as { code?: string };
          if (fbErr.code === "auth/user-disabled") {
            throw secondErr;
          }
          console.warn("Fallback login by Firestore realEmail failed:", secondErr);
        }
      }

      // 3. Fallback cho chuỗi email (hoặc @toeic.local)
      const cred = await signInWithEmailAndPassword(auth, cleanInput, pass);
      if (cred.user) {
        await checkAndSetAuthenticatedUser(cred.user);
      }
    } else {
      // Người dùng nhập username cũ (không có @)
      const fakeEmail = formatUsernameToEmail(cleanInput);
      const cred = await signInWithEmailAndPassword(auth, fakeEmail, pass);
      if (cred.user) {
        await checkAndSetAuthenticatedUser(cred.user, cleanInput);
      }
    }
  };

  const register = async (
    name: string,
    emailOrIdentifier: string,
    pass: string,
    photoURL?: string,
    explicitUsername?: string
  ) => {
    const cleanInput = emailOrIdentifier.trim().toLowerCase();
    const isEmail = cleanInput.includes("@");

    let authEmail = "";
    let cleanUsername = "";
    let cleanRealEmail: string | undefined = undefined;

    if (isEmail) {
      // Đăng ký tài khoản mới trực tiếp bằng Email thật!
      authEmail = cleanInput;
      cleanRealEmail = cleanInput;
      cleanUsername = (explicitUsername || cleanInput.split("@")[0]).replace(/[^a-z0-9_.-]/g, "");
      if (!cleanUsername) cleanUsername = `user_${Date.now()}`;
    } else {
      // Tương thích ngược: Đăng ký bằng username cũ
      cleanUsername = cleanInput.replace(/[^a-z0-9_.-]/g, "");
      authEmail = formatUsernameToEmail(cleanUsername);
    }

    const userCredential = await createUserWithEmailAndPassword(auth, authEmail, pass);
    const finalName = name?.trim() || cleanUsername;

    if (userCredential.user) {
      await updateProfile(userCredential.user, {
        displayName: finalName,
        photoURL: photoURL || undefined
      });
      setUser({ ...userCredential.user, displayName: finalName, photoURL: photoURL || null });
      const { role: userRole, profile: p } = await syncUserProfileToFirestore(
        userCredential.user,
        cleanUsername,
        photoURL,
        finalName, // customFullName
        finalName, // customNickname initially
        cleanRealEmail
      );
      setRole(userRole);
      setProfile(p);
    }
  };

  const updateUserProfile = async (displayName: string, photoURL?: string, fullName?: string, realEmail?: string) => {
    if (!auth.currentUser) return;
    const finalNickname = displayName.trim() || (auth.currentUser.email ? auth.currentUser.email.replace("@toeic.local", "") : "User");
    await updateProfile(auth.currentUser, {
      displayName: finalNickname,
      photoURL: photoURL || undefined
    });
    setUser({ ...auth.currentUser, displayName: finalNickname, photoURL: photoURL || null });
    const cleanUsername = auth.currentUser.email
      ? auth.currentUser.email.replace("@toeic.local", "")
      : "";
    const { role: userRole, profile: p } = await syncUserProfileToFirestore(
      auth.currentUser,
      cleanUsername,
      photoURL,
      fullName, // customFullName
      finalNickname, // customNickname
      realEmail ? realEmail.trim().toLowerCase() : undefined
    );
    setRole(userRole);
    setProfile(p);
  };

  const logout = async () => {
    await fbSignOut(auth);
    setRole("user");
    setProfile(null);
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
        register,
        updateUserProfile,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
