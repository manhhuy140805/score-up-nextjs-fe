# Admin Multi-Page Nested Routing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the single-page `/admin` tab dashboard into a Next.js App Router multi-page nested routing architecture with shared layout, persistent context, and dedicated subroutes.

**Architecture:** Introduce `AdminProvider` in `app/admin/layout.tsx` to host persistent state across route transitions. Convert `/admin` into the Overview dashboard and add dedicated subroute pages (`/admin/categories`, `/admin/tests`, `/admin/modules`, `/admin/users`, `/admin/results`). Update `AdminSidebar` and `AdminHeader` to use Next.js `<Link>` and `usePathname()`.

**Tech Stack:** Next.js 16.3 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, Firebase Firestore.

**Spec:** `docs/superpowers/specs/2026-10-14-admin-multi-page-routing-design.md`

## Global Constraints

- All client components in the `app/` and `components/` directory interacting with hooks/routing must specify `"use client"`.
- Preserve all existing admin CRUD logic and methods from `useAdminDashboard`.
- Maintain the compact EdTech Academic design system (`#0B2F64` Deep Navy header, `w-60` sidebar).
- No broken routes; `npm run build` must compile cleanly with 0 TypeScript or lint errors.

## Review Focus

1. Navigating between `/admin/tests` and `/admin/users` preserves loaded Firestore data in memory without refetching.
2. Direct browser navigation to any subroute (e.g. `/admin/modules`) applies the Admin Auth Guard from `layout.tsx`.
3. Header title and breadcrumb dynamically reflect the active subroute according to `usePathname()`.
4. Sidebar active highlight updates correctly on route changes.
5. Global modals triggered from header (e.g. "Tạo Đề Thi Mới") work correctly on any subpage.

---

### Task 1: Create AdminContext and Provider

**Files:**
- Create: `features/admin/context/AdminContext.tsx`
- Modify: `features/admin/components/index.ts` (export context or provide entry point)

**Interfaces:**
- Produces: `AdminProvider: React.FC<{ children: React.ReactNode }>`
- Produces: `useAdmin(): ReturnType<typeof useAdminDashboard>`

- [ ] **Step 1: Create `features/admin/context/AdminContext.tsx`**

Implement `AdminContext` and `AdminProvider` that wraps `useAdminDashboard` and exposes `useAdmin` hook with check for provider ancestor.

```typescript
"use client";

import React, { createContext, useContext } from "react";
import { useAdminDashboard } from "../hooks/useAdminDashboard";

type AdminContextType = ReturnType<typeof useAdminDashboard>;

const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const admin = useAdminDashboard();
  return (
    <AdminContext.Provider value={admin}>{children}</AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
```

- [ ] **Step 2: Export `AdminProvider` and `useAdmin` in `features/admin/context/index.ts` or `features/admin/index.ts`**

Ensure `AdminProvider` and `useAdmin` are exportable from `@/features/admin/context/AdminContext`.

- [ ] **Step 3: Verification**

Run `npx tsc --noEmit` to verify type safety and interface exports.

---

### Task 2: Refactor AdminSidebar to Route-Based Navigation

**Files:**
- Modify: `components/admin/AdminSidebar.tsx`

**Interfaces:**
- Consumes: Next.js `usePathname()`, `Link`
- Produces: `AdminSidebar: React.FC<{ isOpen: boolean; onClose: () => void }>`

- [ ] **Step 1: Update navigation items to use `href` instead of `key`**

Configure routes in menu items:
- Overview: `/admin`
- Categories: `/admin/categories`
- Tests: `/admin/tests`
- Modules: `/admin/modules`
- Users: `/admin/users`
- Results: `/admin/results`

- [ ] **Step 2: Use `usePathname()` for active item detection**

```typescript
const pathname = usePathname();
const isItemActive = (href: string) => {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname.startsWith(href);
};
```

- [ ] **Step 3: Replace `<button>` with `<Link href={item.href}>`**

Each navigation item is an accessible Next `<Link>` that calls `onClose()` on mobile navigation.

- [ ] **Step 4: Verification**

Run `npx tsc --noEmit` to verify `AdminSidebar.tsx` compiles with the new props and routing logic.

---

### Task 3: Refactor AdminHeader to Route-Driven Breadcrumb

**Files:**
- Modify: `components/admin/AdminHeader.tsx`

**Interfaces:**
- Consumes: Next.js `usePathname()`, `useAdmin()`
- Produces: `AdminHeader: React.FC<{ onToggleSidebar: () => void }>`

- [ ] **Step 1: Compute active title dynamically based on `pathname`**

Map route paths to clean Vietnamese titles:
- `/admin` -> "Tổng quan & Chỉ số"
- `/admin/categories` -> "Quản lý Danh mục"
- `/admin/tests` -> "Kho Đề thi Thư viện"
- `/admin/modules` -> "Học phần Người dùng"
- `/admin/users` -> "Người dùng & Phân quyền"
- `/admin/results` -> "Lịch sử & Kết quả Luyện thi"

- [ ] **Step 2: Connect action toolbar buttons directly to `useAdmin()`**

Access `onSyncAllIpa`, `onSyncDefaultTests`, and `setIsCreateTestOpen` directly from `useAdmin()`.

- [ ] **Step 3: Verification**

Run `npx tsc --noEmit` to verify `AdminHeader.tsx` compiles cleanly.

---

### Task 4: Create Nested Admin Layout (`app/admin/layout.tsx`)

**Files:**
- Create: `app/admin/layout.tsx`

**Interfaces:**
- Consumes: `useAuth()`, `AdminProvider`, `useAdmin()`, `AdminSidebar`, `AdminHeader`, global modals
- Produces: Next.js App Router Root Layout for `/admin/*`

- [ ] **Step 1: Implement `app/admin/layout.tsx` with Auth Guard**

1. If `authLoading`: render the centered loading indicator.
2. If `!user || !isAdmin`: render Access Denied card with "Về Trang Chủ" button.
3. If admin authorized: wrap layout shell in `<AdminProvider>`.

- [ ] **Step 2: Render persistent Shell, Toasts, and Global Modals**

Inside `AdminProviderShell`:
- `AdminSidebar`
- Main container (`flex-1 flex flex-col min-h-screen lg:ml-60 w-full lg:w-[calc(100%-15rem)] bg-[#F8FAFC]`)
- `AdminHeader`
- Notification Toast (`admin.actionMessage`)
- `<main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>`
- Admin Footer
- Global Modals: `CategoryModal`, `CreateTestModal`, `EditTestModal`, `DeleteConfirmModal`, `ConfirmModal`.

- [ ] **Step 3: Verification**

Run `npx tsc --noEmit` to verify `app/admin/layout.tsx` compiles without type issues.

---

### Task 5: Refactor Overview Route (`app/admin/page.tsx`)

**Files:**
- Modify: `app/admin/page.tsx`

**Interfaces:**
- Consumes: `useAdmin()`, `OverviewTab`
- Produces: Page component for `/admin`

- [ ] **Step 1: Refactor `app/admin/page.tsx` to render `OverviewTab`**

```typescript
"use client";

import React from "react";
import { useAdmin } from "@/features/admin/context/AdminContext";
import { OverviewTab } from "@/features/admin/components";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { AdminTab } from "@/features/admin/types";

export default function AdminOverviewPage() {
  const admin = useAdmin();
  const router = useRouter();

  if (admin.loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs max-w-md mx-auto my-12">
        <Loader2 size={30} className="animate-spin text-[#0B2F64] mx-auto mb-3" />
        <p className="font-semibold text-slate-800 text-sm">Đang đồng bộ dữ liệu quản trị...</p>
      </div>
    );
  }

  const handleNavigateTab = (tab: AdminTab) => {
    if (tab === "overview") router.push("/admin");
    else router.push(`/admin/${tab}`);
  };

  return (
    <OverviewTab
      stats={admin.stats}
      categories={admin.categories}
      results={admin.results}
      setActiveTab={handleNavigateTab}
    />
  );
}
```

- [ ] **Step 2: Verification**

Run `npx tsc --noEmit` to verify `app/admin/page.tsx` compiles.

---

### Task 6: Implement Dedicated Subroute Pages

**Files:**
- Create: `app/admin/categories/page.tsx`
- Create: `app/admin/tests/page.tsx`
- Create: `app/admin/modules/page.tsx`
- Create: `app/admin/users/page.tsx`
- Create: `app/admin/results/page.tsx`

**Interfaces:**
- Each page consumes `useAdmin()` and renders its respective tab component.

- [ ] **Step 1: Create `app/admin/categories/page.tsx`**

Consumes `useAdmin()` and renders `<CategoriesTab />`.

- [ ] **Step 2: Create `app/admin/tests/page.tsx`**

Consumes `useAdmin()` and renders `<TestsTab />`.

- [ ] **Step 3: Create `app/admin/modules/page.tsx`**

Consumes `useAdmin()` and renders `<ModulesTab />`.

- [ ] **Step 4: Create `app/admin/users/page.tsx`**

Consumes `useAdmin()` and renders `<UsersTab />`.

- [ ] **Step 5: Create `app/admin/results/page.tsx`**

Consumes `useAdmin()` and renders `<ResultsTab />`.

- [ ] **Step 6: Verification**

Run `npx tsc --noEmit` to verify all subroute pages compile cleanly.

---

### Task 7: Full System Build & Route Verification

**Files:**
- All created and modified files from Tasks 1-6.

- [ ] **Step 1: Run production build**

Run: `npm run build`
Expected: Success with 0 errors, output showing generated routes:
- `/admin`
- `/admin/categories`
- `/admin/tests`
- `/admin/modules`
- `/admin/users`
- `/admin/results`

- [ ] **Step 2: Inspect git diff**

Verify all changes are limited strictly to the admin routing scope and no accidental edits occurred.
