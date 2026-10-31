# Profile Module Refactoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the monolithic 1,155-line `app/profile/page.tsx` into a modular Feature-Driven architecture with headless logic and pure presentational components under `features/profile/`, shrinking `page.tsx` to under 80 lines while preserving 100% of existing behavior and visual styling.

**Architecture:** Feature-Driven Architecture separating Data (`profile.service.ts`), Logic (`useProfile` headless hook), and UI (`ProfileHero`, `ProfileTabNav`, `ProfileStatsTab`, `ProfileAccountTab`, `ProfileAvatarTab`, `ProfileSidebar`). The route file `app/profile/page.tsx` serves strictly as a thin coordinator shell.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS v4, Montserrat Typography Design System tokens, Lucide React, Firebase Auth/Firestore.

**Spec:** [`docs/superpowers/specs/2026-10-10-profile-refactor-design.md`](file:///home/manhhuy/1.WorkSpace/toeic/score-up-toeic-fe/docs/superpowers/specs/2026-10-10-profile-refactor-design.md)

## Global Constraints

- Preserve all existing Design Tokens: Deep Navy (`#0B2F64`), Amber/Accent (`#FFB800`), Clean White (`#FFFFFF`), Slate (`#F8FAFC`), and Google Font Montserrat (`font-academic`, `font-numeric` with `tabular-nums`).
- Pure UI components must remain stateless regarding network/storage (no direct Firestore or `useAuth` calls).
- The file upload preview must enforce the 5MB file size limit and safely unoptimize blob/data image previews in Next.js `Image`.
- No disruption or regression to existing authentication state or other routes.

## Review Focus

- File size overflow on avatar upload: uploading a file > 5MB must set `errorMsg` and abort preview without crashing.
- Live avatar preview synchronization: selecting an avatar or changing background color must immediately update the live preview box and persist correctly upon saving.
- Account editing cancellation: clicking "Hủy bỏ" in Edit Mode must revert inputs to the original values and exit Edit Mode cleanly.
- Unauthenticated user experience: visiting `/profile` without logging in must render the empty/prompt state and open `AuthModal`.
- Line count gate: `app/profile/page.tsx` must be reduced from 1,155 lines to under 80 lines.

---

### Task 1: Create Types and Data Service Layer

**Files:**
- Create: `features/profile/types/index.ts`
- Create: `features/profile/services/profile.service.ts`

**Interfaces:**
- Produces:
  - `ProfileTab`: `"stats" | "account" | "avatar"`
  - `ProfileState`: state interface for the profile feature
  - `ProfileActions`: action handlers interface for the profile feature
  - `UseProfileParams`: `{ user, profile, isAdmin, updateUserProfile }`
  - `profileService.fetchLearningStats(userId: string) => Promise<UserLearningStats>`
  - `profileService.updateUserProfile(updateFn, payload) => Promise<void>`

- [ ] **Step 1: Create `features/profile/types/index.ts`**
Define `ProfileTab`, `ProfileState`, `ProfileActions`, `UseProfileParams` as specified in the architecture spec.

- [ ] **Step 2: Create `features/profile/services/profile.service.ts`**
Implement `profileService` wrapping `fetchUserLearningStats` from `@/lib/storage` and the profile update delegation function.

- [ ] **Step 3: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**
```bash
git add features/profile/types/index.ts features/profile/services/profile.service.ts
git commit -m "feat(profile): define types and data service layer"
```

---

### Task 2: Implement Headless Controller Hook (`useProfile`)

**Files:**
- Create: `features/profile/hooks/useProfile.ts`

**Interfaces:**
- Consumes:
  - `ProfileState`, `ProfileActions`, `UseProfileParams` from `../types`
  - `profileService` from `../services/profile.service`
  - `BOY_AVATARS`, `GIRL_AVATARS`, `AVATAR_BG_COLORS`, `parseAvatarInfo`, `buildAvatarPhotoURL` from `@/lib/avatars`
- Produces:
  - `useProfile(params: UseProfileParams): { state: ProfileState; actions: ProfileActions }`

- [ ] **Step 1: Implement `features/profile/hooks/useProfile.ts`**
Implement the hook handling:
- `activeTab` ("stats" | "account" | "avatar")
- `isEditingAccount` toggle state
- Form inputs (`fullNameInput`, `nicknameInput`, `targetScore`)
- Avatar Studio state (`gender`, `selectedAvatarUrl`, `selectedBg`, `customUploaded`)
- Notification messages (`successMsg`, `errorMsg`) with 4-second auto-clearing timer
- Effects: fetching learning stats when `user.uid` changes
- Handlers: `handleCustomImageUpload` (with 5MB file validation), `handleResetToDefaultAvatar`, `handleCancelEdit`, `handleSaveProfile`

- [ ] **Step 2: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 3: Commit**
```bash
git add features/profile/hooks/useProfile.ts
git commit -m "feat(profile): implement headless useProfile hook"
```

---

### Task 3: Implement Pure Presentational Components

**Files:**
- Create: `features/profile/components/ProfileHero.tsx`
- Create: `features/profile/components/ProfileTabNav.tsx`
- Create: `features/profile/components/ProfileStatsTab.tsx`
- Create: `features/profile/components/ProfileAccountTab.tsx`
- Create: `features/profile/components/ProfileAvatarTab.tsx`
- Create: `features/profile/components/ProfileSidebar.tsx`
- Create: `features/profile/components/index.ts`

**Interfaces:**
- Consumes:
  - `ProfileState`, `ProfileActions`, `ProfileTab` from `../types`
  - Constants from `@/lib/avatars`
- Produces:
  - Barrel export of all 6 components from `features/profile/components/index.ts`

- [ ] **Step 1: Implement `ProfileHero.tsx`**
Extract Deep Navy hero banner, breadcrumbs, user avatar circle with ring-4 `#FFB800` & online status, and 3 stat widgets (*Số đề đã làm*, *Độ chính xác TB*, *Mục tiêu TOEIC*).

- [ ] **Step 2: Implement `ProfileTabNav.tsx`**
Extract EdTech pill tab navigation with active state indicator and icons (BarChart3, User, Sparkles).

- [ ] **Step 3: Implement `ProfileStatsTab.tsx`**
Extract Tab 1 UI: 4 metric summary cards, circular accuracy rate progress widget, and recent exams table.

- [ ] **Step 4: Implement `ProfileAccountTab.tsx`**
Extract Tab 2 UI: View Mode card with "Chỉnh sửa" CTA button and Edit Mode form with input fields, read-only system badges, TOEIC score pill selectors, cancel and save buttons.

- [ ] **Step 5: Implement `ProfileAvatarTab.tsx`**
Extract Tab 3 UI: Live Preview card, file upload button (< 5MB limit), reset to default button, default avatar grid (30 Boy / 30 Girl), background color palette, and "Lưu ảnh đại diện" CTA.

- [ ] **Step 6: Implement `ProfileSidebar.tsx`**
Extract right sidebar: personal shortcuts (*Bộ sưu tập học phần*, *Danh sách từ vựng*) and TOEIC learning tips card.

- [ ] **Step 7: Create barrel export `features/profile/components/index.ts`**
Export all components cleanly.

- [ ] **Step 8: Verify TypeScript compilation**
Run: `npx tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 9: Commit**
```bash
git add features/profile/components/
git commit -m "feat(profile): create modular presentational components"
```

---

### Task 4: Refactor `app/profile/page.tsx` into Thin Page Shell

**Files:**
- Modify: `app/profile/page.tsx`

**Interfaces:**
- Consumes:
  - `useAuth` from `@/context/AuthContext`
  - `useProfile` from `@/features/profile/hooks/useProfile`
  - `ProfileHero`, `ProfileTabNav`, `ProfileStatsTab`, `ProfileAccountTab`, `ProfileAvatarTab`, `ProfileSidebar` from `@/features/profile/components`
  - `Navbar`, `Footer`, `StickyFloatingActionButtons`, `AuthModal` from `@/components`

- [ ] **Step 1: Rewrite `app/profile/page.tsx`**
Replace the 1,155-line monolith with the thin Page Shell:
- Call `useAuth()`
- Call `useProfile()`
- Render unauthenticated prompt if `!user`
- Render `Navbar`, `ProfileHero`, `ProfileTabNav`, active tab content, `ProfileSidebar`, `StickyFloatingActionButtons`, `Footer`
- Ensure file length is under 80 lines.

- [ ] **Step 2: Verify line count reduction**
Run: `wc -l app/profile/page.tsx`
Expected: <= 80 lines (down from 1,155 lines).

- [ ] **Step 3: Verify build and linting**
Run: `npm run build`
Expected: Compiled successfully with 0 errors.

- [ ] **Step 4: Commit**
```bash
git add app/profile/page.tsx
git commit -m "refactor(profile): shrink page shell to thin coordinator component"
```

---

### Task 5: End-to-End Verification & Verification Report

**Files:**
- All files across `features/profile/` and `app/profile/page.tsx`

- [ ] **Step 1: Run full production build**
Run: `npm run build`
Expected: Code 0, all static pages generated.

- [ ] **Step 2: Verify no regressions in git status**
Run: `git status`
Expected: Working tree clean on `refactor/project-structure`.

- [ ] **Step 3: Produce completion report**
Document before/after line counts, architecture benefits, and verification results.
