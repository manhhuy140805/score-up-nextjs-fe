# Design Spec: Admin Multi-Page Nested Routing

## 1. Overview & Objective
Currently, `/admin` is a single-page component that toggles 6 tabs (`overview`, `categories`, `tests`, `modules`, `users`, `results`) using React local state (`activeTab`).
The objective is to refactor the Admin Console into a multi-page Next.js App Router architecture with a shared nested layout (`app/admin/layout.tsx`), dedicated subroutes for each administrative domain, persistent state via an `AdminProvider`, and instant client-side page transitions.

## 2. Route Architecture

| Route URL | Page File | Domain / Content |
| :--- | :--- | :--- |
| `/admin` | `app/admin/page.tsx` | Overview & KPI metrics dashboard |
| `/admin/categories` | `app/admin/categories/page.tsx` | Manage lesson & test categories |
| `/admin/tests` | `app/admin/tests/page.tsx` | Standardized test library & parser |
| `/admin/modules` | `app/admin/modules/page.tsx` | User study modules (vocab & quizzes) |
| `/admin/users` | `app/admin/users/page.tsx` | User accounts & role management |
| `/admin/results` | `app/admin/results/page.tsx` | Examination logs & score histories |

## 3. Component Architecture & Data Flow

```
app/admin/layout.tsx (Auth Guard + AdminProvider)
 ├── AdminSidebar (Persistent, uses usePathname() for active links)
 └── Main Content Area
      ├── AdminHeader (Persistent, dynamic breadcrumb from pathname)
      ├── Toast & Global Modals (Category, CreateTest, EditTest, Delete, Confirm)
      └── {children} (Current route page)
           ├── /admin                -> OverviewTab
           ├── /admin/categories     -> CategoriesTab
           ├── /admin/tests          -> TestsTab
           ├── /admin/modules        -> ModulesTab
           ├── /admin/users          -> UsersTab
           └── /admin/results        -> ResultsTab
```

### 3.1 `features/admin/context/AdminContext.tsx`
- Refactor the existing state management in `useAdminDashboard` into a React Context `AdminProvider` and hook `useAdmin()`.
- State hosted in context:
  - Data collections: `categories`, `tests`, `modules`, `users`, `results`.
  - Loading and toast states: `loading`, `actionMessage`, `showNotification`.
  - Modal states & form fields: `isCategoryModalOpen`, `isCreateTestOpen`, `editingTest`, `deleteModalData`, `confirmModalConfig`, etc.
  - CRUD action handlers: `handleSaveCategorySubmit`, `handleCreateTestSubmit`, `handleSaveEditTest`, `executeDelete`, `handleToggleUserRole`, `handleSyncDefaultCategories`, `handleSyncDefaultTests`, `handleSyncAllIpa`.
- Persistent Cache: Data is fetched once when entering the `/admin` subtree. Navigating between `/admin/tests` and `/admin/users` does not trigger refetches.

### 3.2 `components/admin/AdminSidebar.tsx`
- Replaces button `onClick` handlers with Next.js `<Link href="...">`.
- Uses `usePathname()`:
  - `/admin` is active when `pathname === "/admin"`.
  - Subroutes are active when `pathname.startsWith(item.href)` (e.g. `/admin/categories`).
- Maintains compact styling (`w-60`), clean Lucide icons, and absence of count badges.

### 3.3 `components/admin/AdminHeader.tsx`
- Computes `activeTabTitle` based on current `pathname`:
  - `/admin` -> "Tổng quan & Chỉ số"
  - `/admin/categories` -> "Quản lý Danh mục"
  - `/admin/tests` -> "Kho Đề thi Thư viện"
  - `/admin/modules` -> "Học phần Người dùng"
  - `/admin/users` -> "Người dùng & Phân quyền"
  - `/admin/results` -> "Lịch sử & Kết quả Luyện thi"
- Retains quick action toolbar (Sync IPA, Sync Default Tests, Create New Test).

### 3.4 `app/admin/layout.tsx`
- Client component handling Admin Role Guard:
  - If `authLoading`: renders loading state.
  - If `!user || !isAdmin`: renders Access Denied card with "Về Trang Chủ" link.
- Wraps application tree in `AdminProvider`.
- Renders `AdminSidebar`, `AdminHeader`, notification toasts, and all global modals.
- Renders `{children}` inside the max-w-7xl main container.

### 3.5 Individual Route Pages
- Each page (`app/admin/page.tsx`, `app/admin/categories/page.tsx`, etc.) consumes `useAdmin()` and renders its respective tab component (`OverviewTab`, `CategoriesTab`, etc.).
- Keeps code highly modular, clean, and easily maintainable.

## 4. Error Handling & Edge Cases
- **Non-admin direct URL access**: Any direct navigation (e.g., navigating directly to `/admin/users`) is intercepted by `layout.tsx` before child pages render.
- **Deep linking & Browser History**: Back and forward browser buttons work naturally across admin sections.
- **Form/Modal preservation**: Modal operations can be triggered from anywhere in the admin section (e.g. "Tạo Đề Mới" button in header) and update the shared context immediately.

## 5. Verification Plan
1. **Compilation**: Run `npm run build` to verify all 6 route pages compile successfully with TypeScript and Turbopack.
2. **Navigation check**: Verify URL transitions between `/admin`, `/admin/categories`, `/admin/tests`, `/admin/modules`, `/admin/users`, `/admin/results`.
3. **Sidebar synchronization**: Verify active menu item updates dynamically based on the current pathname.
4. **CRUD validation**: Verify modal actions (create test, edit category, delete confirm) continue to operate with the shared context.
