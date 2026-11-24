# Technical Design Spec: FE-39 Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ (Match Game)

**Ticket:** FE-39: StudyModes — Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ  
**Module:** `studymodes`  
**Branch:** `feat/FE-39-quiz-matching-game-mode`  
**Pull Request:** `[FE] FE-39 - Chế độ Học Trắc nghiệm (Quiz) & Trò chơi Ghép thẻ`  
**Labels:** `module: studymodes`, `type: feature`, `priority: medium`  
**Backend API tương ứng:** `Màn hình Quiz/Match app/module/[id]`

---

## 1. Intent & The Why

Bên cạnh phương pháp Flashcard truyền thống, tính năng học thông qua Gamification (**Trò chơi Ghép thẻ - Match Game**) và **Quiz Trắc nghiệm phản xạ có bấm giờ (Timed Quiz)** đóng vai trò then chốt:
1. **Rèn luyện phản xạ từ vựng tức thì (Instant Recall):** Áp lực thời gian 10–15s mỗi câu buộc học viên nhận diện nghĩa và từ loại ngay lập tức, mô phỏng chuẩn xác áp lực thời gian Part 5 TOEIC.
2. **Tăng độ hứng thú & gắn kết (Gamification):** Trò chơi ghép thẻ với đồng hồ mili-giây và hiệu ứng ghép thẻ tạo động lực đua top thời gian và ôn tập nhiều lượt mà không nhàm chán.
3. **Đồng bộ tiến trình tự động (Seamless Progress Tracking):** Tiến trình hoàn thành trò chơi hoặc bài quiz được đồng bộ tức thì lên Backend REST API qua `saveExamProgress()` mà không phụ thuộc vào Firebase SDK.

Hiện tại:
- Tuyến [`app/module/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/module/[id]/page.tsx) chỉ chuyển tiếp `mode=flashcard` sang `/exam/[id]`, chưa hỗ trợ `mode=match` và `mode=quiz`.
- Khối [`components/StudyModesSection.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/components/StudyModesSection.tsx) chưa có các thẻ học trực quan để vào thẳng Match Game và Timed Quiz.
- Cần bổ sung component bảng ghép thẻ [`features/exam/components/ExamMatchGame.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ExamMatchGame.tsx) và component/cơ chế Quiz phản xạ nhanh trong [`features/exam/components/ExamQuestionCard.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/exam/components/ExamQuestionCard.tsx).

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **Mở rộng Type System:** Bổ sung chính thức `'quiz' | 'match'` vào `StudyMode` trong [`types/index.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/types/index.ts) và danh sách `VALID_MODES`, `MODE_LABELS`.
- **Điều hướng thông minh:** Cập nhật [`app/module/[id]/page.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/app/module/[id]/page.tsx) để chuyển tiếp `mode=match` và `mode=quiz` sang `/exam/[id]?mode=match` và `/exam/[id]?mode=quiz`.
- **Thẻ chế độ học tập:** Bổ sung 2 thẻ trong [`components/StudyModesSection.tsx`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/components/StudyModesSection.tsx):
  - *Ghép thẻ (Match Game)*: icon Gamepad2 / Puzzle, badge "Trò chơi", mô tả ghép cặp từ vựng với định nghĩa chạy đua với thời gian.
  - *Trắc nghiệm phản xạ (Quiz)*: icon Zap / HelpCircle, badge "Tính giờ", mô tả trắc nghiệm 4 đáp án 12s/câu rèn phản xạ cao độ.
- **Trò chơi Ghép thẻ (`ExamMatchGame.tsx`):**
  - Trích xuất tối đa 6 cặp (12 thẻ) từ vựng - định nghĩa cho mỗi lượt chơi; hỗ trợ co giãn linh hoạt khi học phần có `< 6` từ (ví dụ 3–5 từ tương ứng 6–10 thẻ).
  - Xáo trộn ngẫu nhiên trên bảng lưới responsive.
  - Chọn thẻ 1 -> Chọn thẻ 2:
    - Nếu khớp: Đổi màu xanh lá cây, hiệu ứng pulse/mờ đi, âm thanh chúc mừng, tăng số cặp đã ghép.
    - Nếu sai: Báo đỏ rung thẻ (~500ms) rồi tự động bỏ chọn cả 2 thẻ.
  - Đồng hồ bấm giờ mili-giây chạy liên tục từ khi bắt đầu.
  - Màn hình chiến thắng riêng: Hiển thị thời gian hoàn thành (ví dụ `14.2s`), số lỗi ghép sai, nút "Chơi lại" (bốc ngẫu nhiên 6 từ mới từ pool học phần) và nút "Quay lại học phần".
  - Tự động gọi `saveExamProgress()` lưu tiến trình ngay khi hoàn thành bàn chơi.
- **Chế độ Quiz Trắc nghiệm phản xạ (`mode=quiz`):**
  - Đếm ngược theo từng câu hỏi (12 giây/câu).
  - Thanh đếm ngược thời gian co dần trên đầu câu hỏi: màu xanh $\rightarrow$ vàng $\rightarrow$ đỏ nhấp nháy khi còn dưới 3 giây.
  - Khi hết giờ (Timeout): Tự động đánh dấu sai, nhấp nháy hiển thị đáp án đúng trong 1 giây để người học kịp ghi nhận rồi tự động chuyển sang câu tiếp theo.
  - Hỗ trợ chọn đáp án trước khi hết giờ: chấm điểm tức thì, hiển thị phản hồi và tự động chuyển câu tiếp theo.
  - Kết thúc bài quiz hiển thị màn hình tổng kết kết quả và lưu tiến trình qua `saveExamProgress()`.
- **Kiểm thử đơn vị:** Viết test suite trong [`tests/quiz-match-mode.test.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/quiz-match-mode.test.ts) bao phủ toàn bộ logic sinh thẻ, matching, timer per-question và redirect.

### 2.2 Non-Goals
- Không thay đổi bảng kết quả thi mô phỏng TOEIC 7 Part.
- Không thay đổi tiến trình chặng của Quizlet Learn (`/test/[id]/learn`).

### 2.3 Anti-Goals
- **Không nhân bản mã nguồn (Zero route duplication):** Tận dụng không gian toàn màn hình của `/exam/[id]`, không tạo các trang `/test/[id]/quiz` hay `/test/[id]/match` riêng biệt làm vượt ngưỡng PR diff.
- **Không truy vấn trực tiếp Firestore Client SDK:** 100% sử dụng REST API `saveExamProgress()`.
- **Không vượt quá giới hạn PR:** Tối đa ≤ 15 files và ≤ 400 lines diff (mục tiêu dự kiến ~240–280 lines diff).

---

## 3. Constraints

- **PR Limits:** ≤ 15 files, ≤ 400 lines diff mã nguồn sản phẩm.
- **Backend API:** `POST /api/v1/exam-progress` qua hàm `saveExamProgress()`.
- **Zero Firebase:** 100% không còn bất kỳ truy vấn Firestore SDK nào.
- **Responsiveness:** Tối ưu kích thước thẻ và bảng tương tác trên mobile, tablet và desktop.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Tích hợp trực tiếp tại `/exam/[id]` với component `ExamMatchGame.tsx` & mở rộng `useExamSession`
- **Mô tả:**
  - Dựng component bảng ghép thẻ chuyên biệt `ExamMatchGame.tsx` với state máy ghép thẻ và đồng hồ mili-giây.
  - Mở rộng `useExamSession.tsx` để xử lý `activeMode === "match"` và `activeMode === "quiz"` (với timer per-question 12s/câu).
  - Bổ sung entry points tại `StudyModesSection.tsx` và chuyển tiếp thông minh tại `app/module/[id]/page.tsx`.
- **Ưu điểm:**
  - Tận dụng `ExamHeader`, nút thoát an toàn, audio sound effects và layout toàn màn hình.
  - Diff tinh gọn (~250 dòng), đáp ứng hoàn hảo tiêu chí PR nhỏ gọn và chất lượng cao.

### Phương án 2: Tạo route con độc lập `/test/[id]/match` và `/test/[id]/quiz`
- **Mô tả:** Tạo 2 thư mục page mới với layout và fetch state độc lập.
- **Lý do loại bỏ:** Gây trùng lặp mã nguồn header/auth/loading/progress sync, khiến diff vượt quá 500–600 dòng, vi phạm trần PR.

---

## 5. Detailed Technical Specifications

### 5.1 Kiểu dữ liệu & Deck Generator

```typescript
export interface MatchCard {
  id: string; // `${q.id}_term` | `${q.id}_def`
  questionId: number;
  type: "term" | "def";
  text: string;
  isMatched: boolean;
}

export function generateMatchCards(questions: TransformedQuestion[], maxPairs = 6): MatchCard[] {
  const selected = questions.slice(0, Math.min(maxPairs, questions.length));
  const cards: MatchCard[] = [];

  selected.forEach((q) => {
    const term = q.targetWord || q.word || q.question;
    const def = q.targetMeaning || q.meaning || q.explanation || "";
    cards.push({
      id: `${q.id}_term`,
      questionId: q.id,
      type: "term",
      text: term,
      isMatched: false,
    });
    cards.push({
      id: `${q.id}_def`,
      questionId: q.id,
      type: "def",
      text: def,
      isMatched: false,
    });
  });

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return cards;
}
```

### 5.2 Trò chơi Ghép thẻ (`features/exam/components/ExamMatchGame.tsx`)

- **State:**
  - `cards: MatchCard[]`: Danh sách thẻ trên bàn cờ.
  - `selectedCard: MatchCard | null`: Thẻ đang chọn.
  - `wrongPair: [string, string] | null`: Cặp thẻ sai đang rung đỏ.
  - `matchedCardIds: Set<string>`: Danh sách ID thẻ đã ghép thành công.
  - `startTime: number`: Thời điểm bắt đầu chơi.
  - `elapsedMs: number`: Thời gian chơi trôi qua (cập nhật qua `requestAnimationFrame` hoặc `setInterval` 50ms).
  - `mistakesCount: number`: Số lần ghép sai.
  - `isVictory: boolean`: Đã ghép xong tất cả các thẻ.
- **Victory Screen:**
  - Hiển thị thời gian hoàn thành (ví dụ: `15.4s`), số lỗi (`2 lỗi`).
  - Nút "Chơi lại" (xáo trộn và chọn ngẫu nhiên bộ thẻ tiếp theo).
  - Nút "Quay lại học phần" (`router.back()` hoặc về `/test/[id]`).
  - Gọi `saveExamProgress()` lưu trạng thái hoàn thành.

### 5.3 Quiz trắc nghiệm phản xạ (`activeMode === "quiz"`)

- **Bộ đếm thời gian từng câu (Per-question Timer):**
  - Thời lượng: 12 giây / câu.
  - UI: Thanh tiến trình `QuizPerQuestionTimer` nằm ngay trên đầu câu hỏi, co dần từ 100% về 0% (xanh lá khi > 5s, vàng khi 3–5s, đỏ nhấp nháy khi < 3s).
  - Xử lý Timeout:
    - Khi hết 12 giây: Đánh dấu câu hiện tại là sai (`userAnswers[currentQ.id] = -1`), hiển thị viền xanh đáp án đúng trong 1 giây để người dùng nhận diện, sau đó tự động chuyển sang câu tiếp theo.
  - Khi người dùng bấm chọn đáp án trước khi hết giờ: Chấm điểm ngay lập tức, hiển thị feedback xanh/đỏ 0.8s rồi chuyển câu tiếp theo.

### 5.4 Điều hướng thông minh (`app/module/[id]/page.tsx`)

```typescript
if (
  resolvedQuery.mode === "flashcard" ||
  resolvedQuery.mode === "match" ||
  resolvedQuery.mode === "quiz"
) {
  redirect(`/exam/${encodeURIComponent(resolved.id)}${suffix}`);
}
```

### 5.5 Entry points (`components/StudyModesSection.tsx`)

Thêm 2 thẻ:
- `quiz`: Trắc nghiệm phản xạ (icon `Zap`, badge "Tính giờ", description "Trắc nghiệm 4 đáp án 12s/câu ép phản xạ tức thì.").
- `match`: Ghép thẻ (icon `Gamepad2`, badge "Trò chơi", description "Nối từ vựng với định nghĩa chạy đua với thời gian.").

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/quiz-match-mode.test.ts`)**
   - Test thuật toán sinh thẻ ghép `generateMatchCards` & xáo trộn.
   - Test logic xử lý cặp thẻ trùng / sai.
   - Test logic đếm ngược per-question timeout và auto-advance.
   - Test router redirect cho `mode=quiz` và `mode=match`.
2. **Task 2: Type System & Routing Integration**
   - Thêm `'quiz' | 'match'` vào `StudyMode` trong `types/index.ts`, `VALID_MODES`, `MODE_LABELS`.
   - Cập nhật `app/module/[id]/page.tsx` chuyển tiếp query params cho quiz & match.
   - Bổ sung 2 thẻ trong `components/StudyModesSection.tsx`.
3. **Task 3: Implement Match Game Component (`ExamMatchGame.tsx`)**
   - Xây dựng component bảng ghép thẻ responsive, đồng hồ bấm giờ mili-giây, âm thanh và màn hình chiến thắng.
   - Tích hợp gọi `saveExamProgress`.
4. **Task 4: Implement Timed Quiz Flow in `useExamSession.tsx` & `ExamQuestionCard.tsx`**
   - Thanh đếm ngược per-question 12s, auto-fail khi hết giờ và auto-advance.
5. **Task 5: Verification & Pull Request**
   - Chạy test suite, `npx tsc --noEmit`.
   - Kiểm tra giới hạn PR (≤ 15 files, ≤ 400 lines diff) và mở PR.
