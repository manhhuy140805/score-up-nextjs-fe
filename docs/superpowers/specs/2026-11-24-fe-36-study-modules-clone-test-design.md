# Technical Design Spec: FE-36 Sao chép Đề thi Thư viện thành Học phần Cá nhân

**Ticket:** FE-36: StudyModules — Sao chép Đề thi Thư viện thành Học phần Cá nhân  
**Module:** `studymodules`  
**Branch:** `feat/FE-36-study-modules-clone-test`  
**Pull Request:** `[FE] FE-36 - Sao chép Đề thi Thư viện thành Học phần Cá nhân`  
**Labels:** `module: studymodules`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `POST /api/v1/study-modules/clone-from-test`

---

## 1. Intent & The Why

Tính năng **Sao chép Đề thi Thư viện thành Học phần Cá nhân** cho phép học viên biến bất kỳ đề thi nào từ Thư viện đề thi thành một Học phần (Study Module) riêng trong Không gian cá nhân của mình để ôn tập từ vựng (Flashcard, Spaced Repetition) và luyện tập trắc nghiệm theo tiến độ tự do.

Trước đây:
1. Hàm `saveTestToUserModule()` trong [`services/module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts) ghi trực tiếp vào Firestore qua `collection(db, "user_modules")` và `setDoc`, đồng thời gọi `syncModuleToToeicTest` thủ công với hơn 80 dòng code Firestore nặng nề.
2. Trên trang Chi tiết đề thi [`app/test-detail/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/test-detail/[id]/page.tsx), Hero Banner chỉ có một nút "Bắt đầu làm bài", khiến học viên không thể tiếp cận tính năng sao chép học phần một cách thuận tiện ngay khi xem khảo sát cấu trúc đề.
3. Khi sao chép thành công, học viên chưa được tự động chuyển hướng (redirect) vào phòng học của học phần vừa tạo để bắt đầu ôn luyện.

Mục tiêu của **FE-36** là:
- Kết nối thông suốt với REST API Backend qua endpoint: `POST /api/v1/study-modules/clone-from-test`.
- Tích hợp hàm `cloneTestToStudyModule` trong [`services/study-module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts) và cập nhật bộ nhớ đệm `localStorage` (`scoreup_user_modules_${userId}`).
- Xóa bỏ triệt để 100% các câu lệnh Firestore `collection(db, "user_modules")` và `setDoc` trong `saveTestToUserModule()`, chuyển tiếp sang `cloneTestToStudyModule`.
- Bổ sung nút **"Lưu thành học phần"** (Secondary CTA) trên Hero Banner của trang `app/test-detail/[id]/page.tsx`.
- Khi người dùng chọn/tạo thư mục và xác nhận trong [`SaveModuleModal.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/test-detail/components/SaveModuleModal.tsx), tiến hành gọi API và tự động chuyển hướng đến `/test/:clonedModuleId`.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Mở rộng [services/study-module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts):
  - Định nghĩa interface `CloneTestToStudyModulePayload { testId: string; targetFolderId?: string; customTitle?: string; }`.
  - Triển khai `cloneTestToStudyModule(payload: CloneTestToStudyModulePayload): Promise<UserStudyModule | null>`.
  - Gửi request REST `POST /api/v1/study-modules/clone-from-test`.
  - Tự động unwrap envelope `{ data: UserStudyModule }` hoặc đối tượng module trực tiếp.
  - Tự động lưu học phần mới tạo vào cache `localStorage` (`scoreup_user_modules_${userId}`).
  - Thêm `cloneTestToStudyModule` vào namespace `studyModuleService`.
- Cập nhật [services/module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts):
  - Hàm `saveTestToUserModule(folderId, test, customTitle)` chuyển tiếp sang `cloneTestToStudyModule`.
  - Xóa bỏ hoàn toàn hơn 80 dòng code Firestore ghi trực tiếp `user_modules`.
  - Re-export `cloneTestToStudyModule` và `CloneTestToStudyModulePayload`.
- Cập nhật [features/test-detail/components/SaveModuleModal.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/test-detail/components/SaveModuleModal.tsx):
  - Sử dụng `cloneTestToStudyModule` từ `@/services`.
  - Tự động kích hoạt `router.push('/test/' + encodeURIComponent(savedModule.id))` sau khi sao chép thành công.
- Cập nhật [app/test-detail/[id]/page.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/test-detail/[id]/page.tsx):
  - Bổ sung nút Secondary CTA "Lưu thành học phần" cạnh nút "Bắt đầu làm bài" trên Hero Banner.
  - Quản lý state mở/đóng `SaveModuleModal` với dữ liệu bài thi `testData`.
- Viết bộ kiểm thử đơn vị trong [tests/clone-test-module.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/clone-test-module.test.ts) đạt 100% pass, 0 lỗi TypeScript, 0 Firestore calls.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ tính điểm bài thi trong phòng thi `/exam/[testId]`.
- Không thay đổi cấu trúc bảng ma trận 7 Part trên trang `test-detail`.

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, "user_modules")` hay `setDoc`).
- **Không phá vỡ chức năng cũ của `SaveModuleModal`:** Vẫn hỗ trợ chọn thư mục sẵn có hoặc tạo thư mục mới tại chỗ.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines (dự kiến ~150 lines), tổng số files ≤ 15.
- **Backend API Endpoint:** `POST /api/v1/study-modules/clone-from-test`.
- **Payload Schema:**
  ```json
  {
    "testId": "string (bắt buộc)",
    "targetFolderId": "string (tùy chọn)",
    "customTitle": "string (tùy chọn)"
  }
  ```
- **Envelope Handling:** Hỗ trợ cả `{ data: UserStudyModule }` và đối tượng `UserStudyModule` trực tiếp.
- **Zero Firebase:** 100% không còn lệnh gọi `collection(db, "user_modules")` trong luồng sao chép đề thi.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tích hợp `cloneTestToStudyModule` vào `services/study-module.service.ts` & Bổ sung nút Secondary CTA trên Hero Banner `app/test-detail/[id]/page.tsx`
- **Mô tả:**
  - Viết `cloneTestToStudyModule` trong `study-module.service.ts`.
  - Cập nhật `SaveModuleModal.tsx` gọi hàm REST mới và thực hiện redirect.
  - Thêm nút "Lưu thành học phần" trên Hero Banner của `test-detail`.
  - Chuyển tiếp `saveTestToUserModule` trong `module.service.ts`.
- **Ưu điểm:**
  - Kiến trúc phân lớp chuẩn REST, tập trung API của module tại một nơi.
  - Trải nghiệm người dùng liền mạch (Above-the-fold CTA $\rightarrow$ Modal chọn thư mục $\rightarrow$ Chuyển hướng học ngay).
  - Diff cực kỳ tinh gọn (~150 dòng).

### Phương án 2: Tách sang một hook riêng `useCloneTest` và gọi API trực tiếp trong component
- **Lý do loại bỏ:** Phân tán logic gọi API ra khỏi tầng Service, khó viết unit test cô lập cho luồng gọi API và caching.

---

## 5. Detailed Technical Specifications

### 5.1 Service: `services/study-module.service.ts`

```typescript
export interface CloneTestToStudyModulePayload {
  testId: string;
  targetFolderId?: string;
  customTitle?: string;
}

/**
 * 6. SAO CHÉP ĐỀ THI THÀNH HỌC PHẦN CÁ NHÂN (FE-36)
 * Endpoint: POST /api/v1/study-modules/clone-from-test
 */
export async function cloneTestToStudyModule(
  payload: CloneTestToStudyModulePayload
): Promise<UserStudyModule | null> {
  if (!payload || !payload.testId || !payload.testId.trim()) return null;

  try {
    const res = await api.post<any>("/study-modules/clone-from-test", {
      testId: payload.testId.trim(),
      targetFolderId: payload.targetFolderId?.trim() || undefined,
      customTitle: payload.customTitle?.trim() || undefined,
    });

    const created: UserStudyModule = res && res.data ? res.data : res;

    if (created && created.id) {
      const currentList = getLocalUserModules();
      saveLocalUserModules([created, ...currentList.filter((m) => m.id !== created.id)]);
      return created;
    }
  } catch (err) {
    console.warn("Backend cloneTestToStudyModule failed:", err);
  }

  return null;
}
```

### 5.2 UI: Hero Banner trong `app/test-detail/[id]/page.tsx`

```tsx
<div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-3">
  {/* Nút 1: Bắt đầu làm bài (Primary CTA) */}
  <Link
    href={`/test/${encodeURIComponent(detailId)}`}
    className="px-6 py-3.5 rounded-xl bg-[var(--color-primary)] hover:opacity-95 text-white font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all shadow-md hover:shadow-lg active:scale-98"
  >
    <Play size={18} className="fill-white" />
    <span>Bắt đầu làm bài</span>
  </Link>

  {/* Nút 2: Lưu thành học phần (Secondary CTA) */}
  <button
    type="button"
    onClick={() => setIsSaveModalOpen(true)}
    className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all border border-slate-200/90 shadow-2xs hover:border-slate-300 active:scale-98 cursor-pointer"
  >
    <FolderPlus size={18} className="text-amber-500" />
    <span>Lưu thành học phần</span>
  </button>
</div>
```

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/clone-test-module.test.ts`)**
   - Test `cloneTestToStudyModule` gọi `POST /study-modules/clone-from-test`.
   - Test unwrapping response envelope `{ data: UserStudyModule }` và direct object.
   - Test cập nhật `localStorage` cache sau khi clone thành công.
   - Test trả về `null` ngay lập tức khi `testId` rỗng hoặc trắng mà không gọi API.
   - Test xử lý lỗi API mềm mại không văng exception.
2. **Task 2: Implement `cloneTestToStudyModule` & Eradicate Firestore in `module.service.ts`**
   - Triển khai `cloneTestToStudyModule` trong `services/study-module.service.ts`.
   - Chuyển tiếp `saveTestToUserModule` trong `services/module.service.ts` sang `cloneTestToStudyModule`.
   - Xóa bỏ triệt để hơn 80 dòng Firestore trong `saveTestToUserModule`.
   - Re-export trong `services/index.ts`.
3. **Task 3: Connect `SaveModuleModal` & Hero Banner in `app/test-detail/[id]/page.tsx`**
   - Cập nhật `SaveModuleModal.tsx` gọi `cloneTestToStudyModule` và `router.push('/test/' + encodeURIComponent(savedModule.id))`.
   - Thêm nút "Lưu thành học phần" trên Hero Banner của `app/test-detail/[id]/page.tsx` và gắn state mở modal.
   - Kiểm tra `npx tsc --noEmit`.
4. **Task 4: Full Verification & PR Creation**
   - Chạy `npm test` và `npx tsc --noEmit`.
   - Kiểm tra `git grep` 0 Firestore calls trong luồng clone đề thi.
   - Kiểm tra diff limits (≤ 15 files, ≤ 400 lines diff).
   - Push branch `feat/FE-36-study-modules-clone-test` và tạo PR qua `gh pr create`.
