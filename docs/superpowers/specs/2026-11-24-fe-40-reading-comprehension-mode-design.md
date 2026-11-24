# Technical Design Spec: FE-40 Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode)

**Ticket:** FE-40: StudyModes — Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode)  
**Module:** `studymodes`  
**Branch:** `feat/FE-40-reading-comprehension-mode`  
**Pull Request:** `[FE] FE-40 - Chế độ Học Bài đọc Hiểu TOEIC (Reading Mode)`  
**Labels:** `module: studymodes`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `PUT /api/v1/study-modules/:id/reading-articles`

---

## 1. Intent & The Why

Chế độ học Bài đọc hiểu (Reading Mode) là phương thức học nâng cao giúp học viên quan sát từ vựng mục tiêu được áp dụng trong ngữ cảnh thực tế của đề thi TOEIC Part 7 (Email, Thông báo, Bài báo, Bản tin nội bộ).
1. **Quan sát từ vựng trong ngữ cảnh tự nhiên (Contextual Immersion):** Học viên không học từ vựng rời rạc mà nắm bắt cách kết hợp từ (collocations), ngữ cảnh câu và sắc thái ngữ nghĩa.
2. **Kiểm tra khả năng đọc hiểu tức thì (Active Comprehension Check):** Việc bổ sung các câu hỏi trắc nghiệm đọc hiểu (Comprehension Questions) đi kèm ngay cạnh bài đọc mô phỏng chuẩn xác bài thi TOEIC Part 7, giúp học sinh rèn luyện kỹ năng đọc lướt (skimming) và quét thông tin (scanning) mà không bị mỏi tay cuộn trang liên tục.
3. **Đồng bộ Backend REST API & Loại bỏ Firebase SDK:** Thay thế toàn bộ mã nguồn Firestore cũ (`getDoc`, `setDoc` trên collection `user_modules`) bằng REST API chuẩn hóa `PUT /api/v1/study-modules/:id/reading-articles`.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **Backend API Integration:**
  - Xây dựng hàm `saveStudyModuleReadingArticleApi` trong [`services/study-module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts) gọi `PUT /api/v1/study-modules/:id/reading-articles`.
  - Cập nhật [`services/module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts) để chuyển tiếp qua hàm REST API mới, xóa bỏ hoàn toàn các lệnh gọi Firestore `doc`, `getDoc`, `setDoc` trong luồng lưu bài đọc.
- **Giao diện Split-Screen Two-Column Layout:**
  - Cập nhật [`app/test/[id]/reading/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/test/[id]/reading/page.tsx) hỗ trợ hiển thị 2 cột trên Desktop (`lg:grid lg:grid-cols-12 gap-6`):
    - **Cột trái (60% - `lg:col-span-7`):** Đoạn văn bài đọc với từ vựng in đậm nổi bật (`mark.font-bold`), hỗ trợ cuộn độc lập, giữ nguyên thanh công cụ phát âm câu và popover tra từ tức thì (`ContextualLookupPopover`).
    - **Cột phải (40% - `lg:col-span-5`):** Khối Tab tiện lợi chuyển đổi linh hoạt giữa:
      - **Tab [Câu hỏi đọc hiểu]:** Component [`ReadingComprehensionQuestions.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/reading/components/ReadingComprehensionQuestions.tsx) hiển thị các câu hỏi Part 7, chọn đáp án A/B/C/D, nút nộp bài kiểm tra đáp án và giải thích chi tiết. Nếu bài đọc chưa có câu hỏi, hiển thị Empty State lịch sự.
      - **Tab [Từ vựng bài đọc ({total})]:** Tích hợp [`ReadingSidebar.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/reading/components/ReadingSidebar.tsx) để tra cứu nhanh danh sách từ vựng, nghe phát âm và theo dõi trạng thái đã gặp.
    - **Mobile:** Tự động xếp chồng dọc (Bài đọc phía trên, Câu hỏi/Từ vựng phía dưới) mượt mà.
- **Điều hướng thông minh:**
  - Cập nhật [`app/module/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/module/[id]/page.tsx): Khi `mode === "reading"`, chuyển hướng trực tiếp sang `/test/${encodeURIComponent(resolved.id)}/reading${suffix}`.
- **Kiểm thử đơn vị:**
  - Viết test suite trong [`tests/reading-mode.test.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/reading-mode.test.ts) kiểm thử API `PUT /api/v1/study-modules/:id/reading-articles`, cơ chế chấm câu hỏi đọc hiểu và logic redirect routing.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ tính điểm bài thi TOEIC 7 Part chuẩn.
- Không thay đổi API sinh bài đọc bằng AI của Groq.

### 2.3 Anti-Goals
- **Không phân mảnh sang phòng thi riêng:** Giữ trải nghiệm đọc - làm câu hỏi trong cùng màn hình split-screen để người học vừa đối chiếu bài đọc vừa làm câu hỏi.
- **Không sử dụng Firebase Client SDK:** 100% các thao tác lưu bài đọc học phần đều thông qua Backend REST API.
- **Không vượt quá giới hạn PR:** Tối đa ≤ 15 files và ≤ 400 lines diff mã nguồn sản phẩm (dự kiến ~220–250 lines diff).

---

## 3. Constraints

- **PR Limits:** ≤ 15 files, ≤ 400 lines diff mã nguồn sản phẩm.
- **Backend API:** `PUT /api/v1/study-modules/:id/reading-articles`.
- **Zero Firebase:** Tuyệt đối không import hoặc gọi Firestore Client SDK trong luồng lưu bài đọc học phần.
- **Responsive:** Hiển thị linh hoạt 2 cột trên màn hình rộng ($\ge 1024\text{px}$) và 1 cột cuộn liên tục trên thiết bị di động.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Split-Screen 2 cột trực tiếp tại `app/test/[id]/reading/page.tsx` & Tích hợp REST API `PUT /reading-articles`
- **Mô tả:**
  - Dựng component `ReadingComprehensionQuestions.tsx` đặt tại cột bên phải màn hình đọc, tích hợp tab chuyển đổi giữa Câu hỏi và Từ vựng.
  - Cột bên trái hiển thị toàn bộ bài đọc với từ vựng in đậm nổi bật và hỗ trợ tra từ tức thì.
  - Cập nhật API client kết nối trực tiếp đến `PUT /api/v1/study-modules/:id/reading-articles`.
- **Ưu điểm:**
  - Trải nghiệm liền mạch chuẩn Part 7 TOEIC trên máy tính (vừa xem bài đọc vừa làm câu hỏi mà không cần cuộn trang).
  - Tận dụng toàn bộ hạ tầng tra từ và âm thanh sẵn có.
  - Diff rất gọn (~220–250 dòng), đáp ứng tiêu chí PR nhỏ gọn.

### Phương án 2: Chuyển câu hỏi sang phòng thi `/exam/[id]?mode=reading`
- **Mô tả:** Tách riêng màn hình bài đọc ở `/reading` và màn hình câu hỏi ở `/exam`.
- **Lý do loại bỏ:** Làm đứt gãy luồng học tập, mất tính năng tra từ tức thì khi đang làm bài và làm tăng diff PR quá mức cần thiết.

---

## 5. Detailed Technical Specifications

### 5.1 Backend REST API Client (`services/study-module.service.ts`)

```typescript
export async function saveStudyModuleReadingArticleApi(
  moduleId: string,
  article: ReadingArticle,
  level: ReadingLevel = "A1-B2"
): Promise<boolean> {
  if (!moduleId || !moduleId.trim()) return false;
  const cleanId = moduleId.trim();
  const updatedAt = new Date().toISOString();
  const articleWithLevel: ReadingArticle = {
    ...article,
    level,
    updatedAt,
  };

  const payload = {
    readingArticle: articleWithLevel,
    level,
  };

  const res = await api.put<{ success: boolean; data?: any }>(
    `/study-modules/${encodeURIComponent(cleanId)}/reading-articles`,
    payload
  );

  return Boolean(res?.success || res?.data);
}
```

Trong `services/module.service.ts`:
```typescript
export async function saveStudyModuleReadingArticle(
  moduleId: string,
  article: ReadingArticle,
  level: ReadingLevel = "A1-B2"
): Promise<boolean> {
  return saveStudyModuleReadingArticleApi(moduleId, article, level);
}
```

### 5.2 Component Câu hỏi Đọc hiểu (`ReadingComprehensionQuestions.tsx`)

- **Props:**
  - `questions: Question[]`: Danh sách câu hỏi đọc hiểu (trích xuất từ `mcQuestions` hoặc `questions`).
  - `passageTitle?: string`: Tiêu đề bài đọc để hiển thị ngữ cảnh câu hỏi.
- **State:**
  - `userAnswers: Record<number, number>`: Lưu đáp án học viên chọn (0=A, 1=B, 2=C, 3=D).
  - `isSubmitted: boolean`: Trạng thái đã nộp bài kiểm tra.
- **Hành vi:**
  - Người dùng chọn đáp án cho từng câu hỏi.
  - Nút "Kiểm tra đáp án":
    - Đánh dấu màu xanh lá cho đáp án đúng, màu đỏ cho đáp án học viên chọn sai.
    - Hiển thị khối giải thích (`explanation`) cho từng câu hỏi.
    - Hiển thị điểm số đạt được (ví dụ `3/4 câu đúng`).
  - Nút "Làm lại": Xóa lựa chọn và cho phép làm lại từ đầu.
  - Empty State: Khi không có câu hỏi, hiển thị thông báo "Bài đọc này chưa có câu hỏi đọc hiểu đi kèm." với giao diện sạch sẽ.

### 5.3 Bố cục Split-Screen (`app/test/[id]/reading/page.tsx`)

```tsx
<div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6">
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
    {/* CỘT TRÁI: ĐOẠN VĂN BÀI ĐỌC (60%) */}
    <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
      {/* Article Header & In đậm từ vựng mục tiêu */}
      ...
    </div>

    {/* CỘT PHẢI: TABS CÂU HỎI & TỪ VỰNG (40%) */}
    <div className="lg:col-span-5 sticky top-24 space-y-4">
      {/* Tab Switcher: [Câu hỏi đọc hiểu] | [Từ vựng ({vocabs.length})] */}
      {rightTab === "questions" ? (
        <ReadingComprehensionQuestions questions={session.questions} />
      ) : (
        <ReadingSidebar ... />
      )}
    </div>
  </div>
</div>
```

### 5.4 Điều hướng thông minh (`app/module/[id]/page.tsx`)

```typescript
if (resolvedQuery.mode === "reading") {
  redirect(`/test/${encodeURIComponent(resolved.id)}/reading${suffix}`);
}
```

---

## 6. Verification & Quality Gates

- **Unit Tests:** Đạt 100% pass trên [`tests/reading-mode.test.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/reading-mode.test.ts) và toàn bộ bộ test cũ.
- **Type Checking:** `npx tsc --noEmit` đạt 0 lỗi TypeScript.
- **Zero Firebase:** Xác nhận `saveStudyModuleReadingArticle` chuyển 100% sang Backend REST API.
- **PR Diff Size:** Đảm bảo `git diff --stat origin/main` ≤ 15 files và ≤ 400 lines diff.
