# Technical Design Spec: FE-38 Chế độ Học Flashcard Lật Thẻ 3D & Phát âm

**Ticket:** FE-38: StudyModes — Chế độ Học Flashcard Lật Thẻ 3D & Phát âm  
**Module:** `studymodes`  
**Branch:** `feat/FE-38-flashcard-flip-mode`  
**Pull Request:** `[FE] FE-38 - Chế độ Học Flashcard Lật Thẻ 3D & Phát âm`  
**Labels:** `module: studymodes`, `type: feature`, `priority: high`  
**Backend API tương ứng:** `Màn hình Flashcard app/module/[id]`

---

## 1. Intent & The Why

Chế độ học Flashcard (Thẻ ghi nhớ) là phương pháp cốt lõi giúp học viên ghi nhớ từ vựng tiếng Anh theo cơ chế lật thẻ 2 chiều (Spaced Repetition / Active Recall) với phiên âm quốc tế IPA, nghĩa tiếng Việt, câu ví dụ thực tế và audio phát âm chuẩn giọng bản xứ.

Trước đây:
1. Màn hình flashcard trong [`features/exam/components/ExamFlashcard.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ExamFlashcard.tsx) chỉ phát âm khi chuyển sang từ mới (nếu bật toggle `autoPlayAudio`), nhưng chưa tự động phát âm khi người dùng lật thẻ ra mặt sau để nghe đọc từ.
2. Thao tác đánh dấu "Đã nhớ" / "Chưa nhớ" trong [`features/exam/hooks/useExamSession.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/hooks/useExamSession.tsx) mới chỉ lưu vào state bộ nhớ cục bộ, chỉ đẩy lên API qua bộ đếm thời gian 30s định kỳ. Nếu người dùng thoát trang ngay sau khi học, tiến trình các từ vừa đánh dấu có thể bị mất.
3. Trang [`app/module/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/module/[id]/page.tsx) chỉ redirect tĩnh sang `/test/[id]`, chưa hỗ trợ giữ lại tham số query `?mode=flashcard` để đưa người dùng trực tiếp vào phòng học flashcard `/exam/[id]?mode=flashcard`.

Mục tiêu của **FE-38** là:
- Nâng cấp hiệu ứng lật thẻ 3D mượt mà và tự động phát âm audio chuẩn khi lật mặt sau trong `ExamFlashcard.tsx`.
- Gọi hàm lưu tiến trình `saveExamProgress` ngay lập tức mỗi khi người dùng đánh dấu trạng thái "Đã nhớ" hoặc "Cần ôn lại" trong `useExamSession.tsx`.
- Cập nhật định tuyến thông minh trong `app/module/[id]/page.tsx` để chuyển tiếp chính xác sang phòng học `/exam/[id]?mode=flashcard`.
- Đảm bảo 100% kiểm thử pass, 0 lỗi TypeScript và không truy vấn Firestore client SDK.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Cập nhật [features/exam/components/ExamFlashcard.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ExamFlashcard.tsx):
  - Bổ sung hiệu ứng lật thẻ 3D mượt mà (3D perspective `1200px`, `transform-style: preserve-3d`, backface-visibility hidden).
  - Tự động kích hoạt `onPlayAudio()` khi thẻ được lật từ mặt trước sang mặt sau (`isCardFlipped` chuyển từ `false` sang `true`).
- Cập nhật [features/exam/hooks/useExamSession.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/hooks/useExamSession.tsx):
  - Trong `handleFlashcardGrade(memorized: boolean)`: kích hoạt gọi `saveExamProgress(testId, ...)` lên Backend REST API `POST /api/v1/exam-progress` ngay khi người dùng đánh dấu trạng thái "Đã nhớ" / "Chưa nhớ".
- Cập nhật [app/module/[id]/page.tsx](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/module/[id]/page.tsx):
  - Phân tích `searchParams`: Nếu `mode === "flashcard"`, chuyển hướng ngay sang `/exam/[id]?mode=flashcard`. Nếu có các mode khác hoặc không có mode, chuyển tiếp giữ nguyên query parameters.
- Viết bộ kiểm thử đơn vị trong [tests/flashcard-mode.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/flashcard-mode.test.ts) bao phủ logic grading, auto-save tiến trình và redirect routing.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ tính điểm bài thi TOEIC mô phỏng (Simulation Mode) trong phòng thi.
- Không thay đổi cấu trúc bảng ma trận 7 Part đề thi TOEIC.

### 2.3 Anti-Goals
- **Không nhân bản mã nguồn (Zero code duplication):** Không viết lại một trang flashcard độc lập ~600 dòng riêng biệt gây phân mảnh trải nghiệm và vượt trần PR.
- **Không truy vấn trực tiếp Firestore** (`collection(db, "exam_progress")` hay `setDoc`).
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm (dự kiến ~120 lines diff).

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines (dự kiến ~120 lines), tổng số files ≤ 15.
- **Backend API Endpoint:** `POST /api/v1/exam-progress` qua hàm `saveExamProgress()`.
- **Keyboard & Gestures:** Duy trì đầy đủ phím tắt Space (lật thẻ), phím Mũi tên Trái (Chưa nhớ), Mũi tên Phải (Đã nhớ), phím Z (Undo) và cử chỉ vuốt chạm Swipe trên thiết bị di động.
- **Zero Firebase:** 100% không còn lệnh gọi Firestore trong toàn bộ luồng lưu tiến trình flashcard.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Centralized Architecture — Tối ưu trực tiếp tại `ExamFlashcard.tsx`, `useExamSession.tsx` & Chuyển hướng thông minh từ `/module/[id]`
- **Mô tả:**
  - Nâng cấp `ExamFlashcard.tsx`: Kích hoạt phát âm khi lật mặt sau (`isCardFlipped: false -> true`) và tinh chỉnh CSS 3D flip.
  - Nâng cấp `useExamSession.tsx`: Lưu ngay tiến trình học vào Backend qua `saveExamProgress` khi gọi `handleFlashcardGrade`.
  - Cập nhật `app/module/[id]/page.tsx`: Chuyển tiếp `/module/[id]?mode=flashcard` trực tiếp đến `/exam/[id]?mode=flashcard`.
- **Ưu điểm:**
  - Tận dụng 100% hệ thống phím tắt, swipe, timer, progress bar sẵn có.
  - Tránh trùng lặp code, trải nghiệm người dùng nhất quán tuyệt đối.
  - Diff sản phẩm cực kỳ tinh gọn (~120 dòng).

### Phương án 2: Dựng màn hình Flashcard độc lập riêng biệt tại `app/module/[id]/page.tsx`
- **Mô tả:** Viết lại một component trang học flashcard từ đầu tại URL `/module/[id]`.
- **Lý do loại bỏ:** Gây trùng lặp mã nguồn nặng nề (>600 dòng), làm phình to diff PR và khó bảo trì đồng bộ với phòng học chính.

---

## 5. Detailed Technical Specifications

### 5.1 Tự động phát âm khi lật mặt sau (`features/exam/components/ExamFlashcard.tsx`)

```typescript
// Tự động phát âm khi lật sang mặt sau của thẻ
const prevFlippedRef = useRef(isCardFlipped);
useEffect(() => {
  if (!prevFlippedRef.current && isCardFlipped) {
    onPlayAudio();
  }
  prevFlippedRef.current = isCardFlipped;
}, [isCardFlipped, onPlayAudio]);
```

### 5.2 Lưu tiến trình ngay khi đánh dấu trạng thái (`features/exam/hooks/useExamSession.tsx`)

Trong hàm `handleFlashcardGrade(memorized: boolean)`:
```typescript
// Lưu tiến trình học tức thì lên Backend API
const nextUserAnswers = { ...userAnswers, [currentQ.id]: memorized ? 1 : 0 };
const start = sessionStartTimeRef.current || Date.now();
const timeSpent = Math.max(1, Math.round((Date.now() - start) / 1000));

void saveExamProgress(testId, {
  userAnswers: nextUserAnswers,
  flaggedQuestions,
  currentQuestionIndex: nextIdx,
  timeLeft,
  timeSpentSeconds: timeSpent,
  studyMode: activeMode,
});
```

### 5.3 Chuyển hướng thông minh (`app/module/[id]/page.tsx`)

```typescript
import { redirect } from "next/navigation";

export default async function ModuleRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string; [key: string]: string | undefined }>;
}) {
  const resolved = await params;
  const resolvedQuery = searchParams ? await searchParams : {};
  const queryStr = new URLSearchParams(resolvedQuery as any).toString();
  const suffix = queryStr ? `?${queryStr}` : "";

  if (resolvedQuery.mode === "flashcard") {
    redirect(`/exam/${encodeURIComponent(resolved.id)}${suffix}`);
  }

  redirect(`/test/${encodeURIComponent(resolved.id)}${suffix}`);
}
```

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/flashcard-mode.test.ts`)**
   - Test logic đánh giá thẻ (memorized / review) và lưu vào `userAnswers`.
   - Test gọi hàm `saveExamProgress` ngay khi bấm Đã nhớ/Chưa nhớ.
   - Test logic chuyển tiếp router thông minh theo `mode=flashcard`.
2. **Task 2: Implement Flashcard Flip Audio & Immediate Progress Sync**
   - Cập nhật `features/exam/components/ExamFlashcard.tsx` để phát âm khi lật mặt sau.
   - Cập nhật `features/exam/hooks/useExamSession.tsx` để gọi `saveExamProgress` ngay trong `handleFlashcardGrade`.
   - Cập nhật `app/module/[id]/page.tsx` hỗ trợ query parameters và chuyển tiếp sang `/exam/[id]?mode=flashcard`.
3. **Task 3: Full Verification & Pull Request Creation**
   - Chạy toàn bộ test suite (`npm test`) và `npx tsc --noEmit`.
   - Kiểm tra `git grep` 0 Firestore calls trong luồng flashcard.
   - Kiểm tra PR limits (≤ 15 files, ≤ 400 lines diff).
   - Mở Pull Request qua `gh pr create`.
