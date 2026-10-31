# Architecture Spec: Feature-Driven Refactor for Profile Module

- **Date:** 2026-10-10
- **Status:** Approved
- **Scope:** `features/profile/` and `app/profile/page.tsx`
- **Target Branch:** `refactor/project-structure`

---

## 1. Context & Motivation

The `score-up-toeic-fe` project currently suffers from large "God Components" where data fetching, business logic, form state, and presentation JSX are tightly coupled in monolithic page files. 

Specifically:
- `app/profile/page.tsx` contains **1,155 lines** of mixed code.
- Firestore operations are partially hardcoded or mixed with UI event handlers.
- UI styling adjustments risk breaking state/data logic, and vice-versa.

### Goals
1. Establish a **Feature-Driven Architecture** separating Data, Logic, and UI.
2. Pilot this pattern on the **Profile** module first (`features/profile/`).
3. Reduce `app/profile/page.tsx` to a thin **Page Shell** (< 80 lines).
4. Preserve 100% of existing behavior, design tokens (Montserrat typography, Deep Navy `#0B2F64`, Amber `#FFB800`), view/edit mode toggle, and live avatar preview/upload functionality.

---

## 2. Architectural Pattern

We adopt the **Feature-Driven + Headless Hook Architecture**:

```
┌────────────────────────────────────────────────────────┐
│             Route Page Shell (app/profile/page.tsx)    │
│            (Thin coordinator, ~60 lines of code)       │
└───────────────┬────────────────────────┬───────────────┘
                │                        │
     State & Actions                     │ Props
                ▼                        ▼
┌───────────────────────────────┐ ┌──────────────────────────────┐
│  Headless Hook (Logic Layer)  │ │   Presentational Components  │
│  useProfile()                 │ │          (UI Layer)          │
│  - useState, useEffect        │ │ - Pure presentational props  │
│  - Handlers, Form Validation  │ │ - Event callbacks            │
│  - Image Upload & Avatar Prep │ │ - Montserrat & Tailwind CSS  │
└───────────────┬───────────────┘ └──────────────────────────────┘
                │
                ▼
┌───────────────────────────────┐
│     Services (Data Layer)     │
│  profile.service.ts           │
│  - Firestore data access      │
│  - Free of React dependencies │
└───────────────────────────────┘
```

---

## 3. Directory & File Structure

```text
features/profile/
├── types/
│   └── index.ts                 # ProfileTab, ProfileState, ProfileActions, DTOs
├── services/
│   └── profile.service.ts       # Firestore fetch/update functions
├── hooks/
│   └── useProfile.ts            # Headless controller hook returning { state, actions }
└── components/                  # Pure presentational components
    ├── ProfileHero.tsx          # Deep Navy hero banner, avatar, role tag, 3 key metrics
    ├── ProfileTabNav.tsx        # Navigation tabs (Stats, Account, Avatar)
    ├── ProfileStatsTab.tsx      # Tab 1: Stats summary, accuracy circle, recent exams
    ├── ProfileAccountTab.tsx    # Tab 2: View Mode vs Edit Mode for user details & target score
    ├── ProfileAvatarTab.tsx     # Tab 3: Avatar studio (Live preview, upload, presets, colors)
    ├── ProfileSidebar.tsx       # Sidebar with quick links & study tips
    └── index.ts                 # Barrel exports for components
```

---

## 4. Layer Specifications

### 4.1. Types Layer (`features/profile/types/index.ts`)

```ts
import { UserLearningStats } from "@/types";

export type ProfileTab = "stats" | "account" | "avatar";

export interface ProfileState {
  activeTab: ProfileTab;
  isEditingAccount: boolean;
  cleanUsername: string;
  roleLabel: string;
  currentPhotoUrl: string;
  currentPhotoBg: string;
  fullNameInput: string;
  nicknameInput: string;
  targetScore: string;
  gender: "boy" | "girl";
  selectedAvatarUrl: string;
  selectedBg: string;
  customUploaded: boolean;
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
  setTargetScore: (score: string) => void;
  setGender: (gender: "boy" | "girl") => void;
  setSelectedAvatarUrl: (url: string) => void;
  setSelectedBg: (bg: string) => void;
  handleCustomImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleResetToDefaultAvatar: () => void;
  handleSaveProfile: (e?: React.FormEvent) => Promise<void>;
  handleCancelEdit: () => void;
}
```

### 4.2. Data Service Layer (`features/profile/services/profile.service.ts`)

```ts
import { fetchUserLearningStats } from "@/lib/storage";
import { UserLearningStats } from "@/types";

export const profileService = {
  fetchLearningStats: async (userId: string): Promise<UserLearningStats> => {
    return await fetchUserLearningStats(userId);
  },

  updateUserProfile: async (
    updateProfileFn: (displayName: string, photoURL?: string, fullName?: string) => Promise<void>,
    payload: { nickname: string; fullPhotoURL: string; fullName: string }
  ): Promise<void> => {
    await updateProfileFn(payload.nickname, payload.fullPhotoURL, payload.fullName);
  }
};
```

### 4.3. Logic Hook Layer (`features/profile/hooks/useProfile.ts`)

- Accepts dependencies: `user`, `profile`, `isAdmin`, `updateUserProfile`.
- Manages state: active tab, view/edit mode toggle, form inputs, avatar choices, notifications.
- Executes `useEffect` on `user.uid` to query `profileService.fetchLearningStats`.
- Handlers:
  - `handleCustomImageUpload`: validates file size (<= 5MB), creates preview object URL, sets `customUploaded = true`.
  - `handleResetToDefaultAvatar`: resets to first boy/girl template and sets `customUploaded = false`.
  - `handleCancelEdit`: resets inputs to initial values and exits edit mode.
  - `handleSaveProfile`: builds `fullPhotoURL` using `buildAvatarPhotoURL`, calls `profileService.updateUserProfile`, exits edit mode, and displays 4-second auto-clearing success alert.
- Returns `{ state, actions }`.

### 4.4. Presentational Components Layer (`features/profile/components/`)

All components are strictly presentational (stateless with regards to network/storage):
- **`ProfileHero`**: Renders breadcrumbs, hero container, online status indicator, user details, and 3 metric widgets (*Số đề đã làm*, *Độ chính xác TB*, *Mục tiêu TOEIC*).
- **`ProfileTabNav`**: Renders 3 pills/buttons with active indicators and icons.
- **`ProfileStatsTab`**: Renders 4 metric cards, accuracy rate indicator, and recent exam results table.
- **`ProfileAccountTab`**: Renders View Mode (clean read-only card with "Chỉnh sửa" CTA) and Edit Mode (full name, nickname, read-only system tags, TOEIC score pill selector, cancel and save buttons).
- **`ProfileAvatarTab`**: Renders Live Preview circle with dynamic background, upload file input (< 5MB), reset button, default template selector (30 Boy / 30 Girl), background color palette, and "Lưu ảnh đại diện" button.
- **`ProfileSidebar`**: Renders quick links (*Bộ sưu tập học phần*, *Danh sách từ vựng*) and TOEIC learning tips.

### 4.5. Page Shell (`app/profile/page.tsx`)

A concise coordinator file (~60-70 lines):
- Uses `useAuth()` to get current user session.
- Invokes `useProfile({ user, profile, isAdmin, updateUserProfile })`.
- Handles unauthenticated state with login prompt & `AuthModal`.
- Assembles `Navbar`, `ProfileHero`, `ProfileTabNav`, active tab component, `ProfileSidebar`, `StickyFloatingActionButtons`, and `Footer`.

---

## 5. Verification & Acceptance Criteria

1. **Compilation**: `npm run build` passes with zero TypeScript errors or ESLint warnings.
2. **Behavioral Parity**:
   - Tab switching works seamlessly among Stats, Account, and Avatar tabs.
   - Account tab switches between View Mode and Edit Mode; save and cancel behave as expected.
   - Avatar Studio supports live preview, file upload selection, template switching, background color changes, and saving.
   - Hero banner reflects saved nickname and avatar instantly.
   - Learning statistics display correct real-time data from Firestore.
3. **Code Quality**:
   - `app/profile/page.tsx` line count drops from 1,155 lines to < 80 lines.
   - No circular dependencies across `features/profile/`.
   - Pure UI components do not import `firebase` or `useAuth` directly.
