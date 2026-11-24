# Design Spec: FE-28 Exam — Tự động Lưu Tiến trình Thi (Auto-Save) & Khôi phục

**Date**: 2026-11-24  
**Status**: DRAFT FOR APPROVAL  
**Branch**: `feat/FE-28-exam-progress-autosave`  
**PR**: `[FE] FE-28 - Tự động Lưu Tiến trình Thi (Auto-Save) & Khôi phục`  
**Assignee**: Han  
**Backend API**: `PUT /api/v1/exam-progress/:testId`, `GET /api/v1/exam-progress/:testId`, `DELETE /api/v1/exam-progress/:testId`  

---

## 1. Intent & The Why

Trong kỳ thi TOEIC thực tế kéo dài 120 phút, học viên có thể gặp các sự cố bất ngờ: mất kết nối internet, vô tình đóng tab hoặc tải lại trình duyệt, hết pin hoặc sập nguồn máy tính. Nếu không có cơ chế tự động lưu tiến trình:
- Toàn bộ 200 câu hỏi học viên đã chọn sẽ bị mất sạch, gây ức chế tột độ cho người học.
- Thời gian làm bài bị reset về ban đầu, làm sai lệch tính công bằng của kỳ thi.

Backend NestJS (`score-up-toeic-be`) đã có module chuyên trách `exam-progress` với 3 endpoints chuẩn REST:
- `PUT /api/v1/exam-progress/:testId`: Lưu tạm tiến trình làm bài.
- `GET /api/v1/exam-progress/:testId`: Truy vấn tiến trình đã lưu của người dùng.
- `DELETE /api/v1/exam-progress/:testId`: Dọn dẹp tiến trình khi nộp bài hoặc reset.

Hiện trạng:
- File `services/exam.service.ts` vẫn còn logic cũ sử dụng trực tiếp Firebase Firestore SDK (`collection(db, "exam_progress")`, `setDoc`, `getDoc`, `deleteDoc`).
- Hook `useExamSession.tsx` chưa liên kết lưu tạm tiến trình lên Backend.
- Cần xây dựng service chuyên biệt `services/exam-progress.service.ts`, gỡ bỏ hoàn toàn Firebase Client SDK và tích hợp cơ chế auto-save (debounce 1.5s + interval 30s) kèm ConfirmModal khôi phục vào `useExamSession.tsx`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **G-1**: Xây dựng `services/exam-progress.service.ts` kết nối 3 endpoints Backend: `PUT`, `GET`, `DELETE` qua `apiClient` từ `lib/api-client.ts`.
- **G-2**: Tích hợp cơ chế fallback an toàn sang `localStorage` (`exam_progress_${testId}`) khi mất mạng hoặc người dùng chưa đăng nhập.
- **G-3**: Loại bỏ 100% các lệnh Firestore (`setDoc`, `getDoc`, `deleteDoc`) trên collection `exam_progress` trong `services/exam.service.ts` bằng cách ủy nhiệm sang service mới.
- **G-4**: Nâng cấp `features/exam/hooks/useExamSession.tsx`:
  - Khôi phục tiến trình khi mount: Kiểm tra `getExamProgress(testId)`, hiển thị `ConfirmModal` hỏi học viên chọn "Tiếp tục làm bài" hay "Làm lại từ đầu".
  - Tự động lưu (Auto-Save): Debounce 1.5s khi tick chọn đáp án/cắm cờ và interval 30s lưu đồng hồ đếm ngược.
  - Dọn dẹp tiến trình: Gọi `clearExamProgress(testId)` khi nộp bài hoặc chọn làm lại từ đầu.
- **G-5**: Tuân thủ kích thước PR: ≤ 15 files, diff sản phẩm ≤ 400 dòng (dự kiến ~180–220 dòng).
- **G-6**: Viết bộ Unit test TDD trong `tests/exam-progress.test.ts` kiểm thử 100% các hàm lưu, nạp, xóa và fallback offline.

### Non-Goals
- Không can thiệp vào logic chấm điểm và lưu kết quả bài thi cuối cùng (`POST /api/v1/exam-results` thuộc ticket `FE-29`).
- Không sửa đổi mã nguồn Backend NestJS.

### Anti-Goals
- Không gửi request PUT lên Backend mỗi mili-giây khi người dùng liên tục click đổi đáp án; bắt buộc phải có debounce 1.5s để chống spam network.
- Không tự ý đè/áp đặt bài thi cũ lên người học mà không hỏi xác nhận; học viên phải có quyền chủ động quyết định làm tiếp hay thi lại từ đầu.

---

## 3. Constraints & PR Sizing

- **File Count Limit**: ≤ 15 files (dự kiến ~4 files: `services/exam-progress.service.ts`, `services/exam.service.ts`, `features/exam/hooks/useExamSession.tsx`, `tests/exam-progress.test.ts`).
- **Product Code Diff Limit**: ≤ 400 lines (dự kiến ~180–220 lines).
- **Decoupling**: 0 direct queries to Firebase `exam_progress` collection.
- **Type Safety**: `npx tsc --noEmit` đạt 0 lỗi.
- **Test Coverage**: 100% pass với unit tests mới.

---

## 4. Approaches & Selected Direction

1. **Phương án 1 (ĐƯỢC CHỌN) — Dedicated `services/exam-progress.service.ts` + Tích hợp `useExamSession.tsx`:**
   - Xây dựng service riêng biệt cho `exam-progress`, kết nối Backend REST API và có fallback `localStorage`.
   - Ủy nhiệm các hàm cũ trong `services/exam.service.ts` sang service mới để xóa sổ Firebase Client SDK.
   - Tích hợp auto-save (debounce 1.5s + interval 30s) và ConfirmModal khôi phục vào `useExamSession`.
   - *Lý do chọn:* Tách bạch trách nhiệm, tuân thủ kiến trúc service modular của dự án, dễ viết unit test độc lập và diff gọn gàng.

2. **Phương án 2 — Nhồi REST API trực tiếp vào `services/exam.service.ts`:**
   - *Hạn chế:* `exam.service.ts` là file legacy cồng kềnh, khó viết unit test mock API sạch và không theo chuẩn module hóa.

3. **Phương án 3 — Lưu purely Client-side `localStorage`:**
   - *Hạn chế:* Vi phạm yêu cầu ticket (thiếu liên thông Backend `exam-progress`), mất dữ liệu khi đổi thiết bị.

---

## 5. Technical Architecture & Data Contract

### 5.1. Backend Contract (`score-up-toeic-be`)
- **PUT `/api/v1/exam-progress/:testId`**:
  - Request Body:
    ```ts
    export interface SaveExamProgressDto {
      userAnswers: Record<number, string | number>;
      flaggedQuestions?: Record<number, boolean>;
      currentIndex?: number;
      timeLeft?: number;              // Thời gian còn lại (giây)
      timeSpentSeconds?: number;      // Thời gian đã làm (giây)
      studyMode?: string;
    }
    ```
  - Response: `{ success: true, data: ExamProgress }`
- **GET `/api/v1/exam-progress/:testId`**:
  - Response: `{ success: true, data: ExamProgress | null }`
- **DELETE `/api/v1/exam-progress/:testId`**:
  - Response: `{ success: true, message: "Progress cleared" }`

### 5.2. Service Layer (`services/exam-progress.service.ts`)
```ts
export async function saveExamProgress(
  testId: string,
  progress: SaveExamProgressDto
): Promise<boolean> {
  // 1. Lưu dự phòng LocalStorage ngay lập tức
  saveProgressToLocal(testId, progress);

  // 2. Gửi request PUT lên Backend REST API
  try {
    await api.put(`/exam-progress/${encodeURIComponent(testId.trim())}`, progress);
    return true;
  } catch (err) {
    console.warn("Failed to save progress to backend API, cached locally:", err);
    return false;
  }
}

export async function getExamProgress(testId: string): Promise<ExamProgress | null> {
  // 1. Thử tải từ Backend REST API
  try {
    const res = await api.get<ExamProgress>(`/exam-progress/${encodeURIComponent(testId.trim())}`);
    if (res && (Object.keys(res.userAnswers || {}).length > 0 || (res.timeLeft && res.timeLeft > 0))) {
      return res;
    }
  } catch (err) {
    console.warn("Failed to fetch progress from backend API, checking local cache:", err);
  }

  // 2. Fallback sang LocalStorage
  return getProgressFromLocal(testId);
}

export async function clearExamProgress(testId: string): Promise<boolean> {
  clearProgressFromLocal(testId);
  try {
    await api.delete(`/exam-progress/${encodeURIComponent(testId.trim())}`);
    return true;
  } catch (err) {
    console.warn("Failed to clear progress on backend API:", err);
    return false;
  }
}
```

### 5.3. Hook Layer (`features/exam/hooks/useExamSession.tsx`)
- **Khôi phục (Resume Check)**:
  - Khi mount và đã tải xong `testData`: Gọi `getExamProgress(testId)`.
  - Nếu tìm thấy tiến trình hợp lệ (có ít nhất 1 đáp án hoặc `timeLeft` khác ban đầu):
    - Mở `ConfirmModal`:
      - Tiêu đề: "Khôi phục bài thi đang làm dở"
      - Nội dung: "Hệ thống phát hiện bạn có bài thi chưa hoàn thành (đã làm X câu, thời gian còn lại Y). Bạn có muốn tiếp tục làm bài không?"
      - Nút "Tiếp tục": Áp dụng `userAnswers`, `flaggedQuestions`, `currentQuestionIndex`, `timeLeft`.
      - Nút "Làm lại từ đầu": Gọi `clearExamProgress(testId)` và reset sạch sẽ.
- **Tự động lưu (Auto-Save)**:
  - Debounce 1.5s mỗi khi `userAnswers` hoặc `flaggedQuestions` thay đổi.
  - Interval 30s định kỳ lưu `timeLeft` và `timeSpentSeconds`.
- **Dọn dẹp**:
  - Khi người dùng nộp bài (`handleSubmitSimulation` / `handleSubmitTestSheet`), tự động gọi `clearExamProgress(testId)`.

---

## 6. Implementation Steps

1. **Step 1**: Tạo nhánh `feat/FE-28-exam-progress-autosave` từ `origin/main`.
2. **Step 2**: Viết Unit Test cho `services/exam-progress.service.ts` trong `tests/exam-progress.test.ts`.
3. **Step 3**: Cài đặt `services/exam-progress.service.ts` và refactor `services/exam.service.ts` ủy nhiệm hoàn toàn sang service mới (xóa 100% Firestore).
4. **Step 4**: Tích hợp auto-save (debounce 1.5s + interval 30s) và ConfirmModal khôi phục vào `features/exam/hooks/useExamSession.tsx`.
5. **Step 5**: Kiểm thử Typecheck (`npx tsc --noEmit`), chạy toàn bộ test suite (`npm test`), và kiểm tra diff git (≤ 15 files, ≤ 400 lines diff).
