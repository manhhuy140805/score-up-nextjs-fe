# Technical Design Spec: FE-53 Hiệu ứng Hạt lửa & Chuỗi Streak Linh vật Scory trong Chế độ Học

**Ticket:** FE-53: Learn — Hiệu ứng Hạt lửa & Chuỗi Streak Linh vật Scory trong Chế độ Học  
**Module:** `learn`  
**Branch:** `feat/FE-53-learn-gamification-streak`  
**Pull Request:** `[FE] FE-53 - Hiệu ứng Hạt lửa & Chuỗi Streak Linh vật Scory trong Chế độ Học`  
**Labels:** `module: learn`, `type: feature`, `priority: medium`  
**Backend API liên quan:** `GET /api/v1/tests/:id`, `GET /api/v1/study-modules/:id`

---

## 1. Intent & The Why

Chế độ học thích ứng (Adaptive Quizlet Learn Flow - `/test/[id]/learn`) là một trong những tính năng cốt lõi giúp học viên ghi nhớ từ vựng dài hạn thông qua thuật toán lặp lại ngắt quãng (Spaced Repetition).
Dự án mẫu (`score-up-nextjs-firebase`) trên branch `feat/redesign-learn-mode` đã bổ sung các thành phần gamification vượt trội:
1. **Chuỗi streak trực quan (`consecutiveStreak`):** Theo dõi số lượng câu trả lời đúng liên tiếp của học viên trong phiên học.
2. **Hiệu ứng hạt lửa Canvas (`ScoryEmberCanvas`):** Khi đạt chuỗi đúng $\ge 3$, màn hình kích hoạt hiệu ứng các hạt tàn lửa bay lơ lửng từ dưới lên tạo cảm giác hưng phấn cho người học.
3. **Huy hiệu lửa và Mascot Companion (`ScoryStreakBadge`):** Hiển thị ngọn lửa hoạt họa cạnh linh vật Scory, kèm âm thanh chúc mừng milestone tại các mốc 5, 10, 15 câu đúng liên tiếp.
4. **Màn hình Tổng kết Vòng chi tiết (`LearnRoundSummary`):** Hiển thị đầy đủ thông tin từ loại (danh từ, động từ...), phiên âm IPA, câu ví dụ kèm bản dịch và nút nghe phát âm native/TTS.

Trong `score-up-toeic-fe`, các tính năng gamification và hiệu ứng Ember Canvas này chưa được tích hợp, màn hình tổng kết vòng còn sơ sài.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **Tích hợp ScoryStreakBadge & ScoryEmberCanvas:**
  - Sao chép và hoàn thiện `features/learn/components/ScoryStreakBadge.tsx` và `features/learn/components/ScoryEmberCanvas.tsx`.
  - Hiển thị Canvas hạt lửa lơ lửng nhẹ nhàng, tối ưu hiệu năng không làm đơ giật DOM khi streak $\ge 3$.
- **Cập nhật Hook `useLearnSession`:**
  - Bổ sung state `consecutiveStreak` (tăng khi đúng, reset về 0 khi sai/skip) và `lastStreakBroken` (ghi nhận khi chuỗi $\ge 2$ bị đứt).
  - Tích hợp hàm phát âm thanh `playStreakMilestoneSound` tại các mốc 5, 10, 15.
- **Nâng cấp `LearnRoundSummary`:**
  - Hiển thị linh vật Scory ăn mừng khi hoàn thành vòng hoàn hảo (`isPerfectRound`).
  - Mỗi thẻ từ vựng trong danh sách vòng hiển thị: Từ tiếng Anh, huy hiệu từ loại (Noun -> danh từ, Verb -> động từ...), phiên âm IPA, câu ví dụ tiếng Anh kèm dịch tiếng Việt và nút phát âm.

### 2.2 Non-Goals
- Không thay đổi thuật toán phân loại 3 bucket (`not_studied` -> `familiar` -> `mastered`).

### 2.3 Anti-Goals
- Không gây nghẽn CPU/GPU do animation hạt lửa; Canvas tự động hủy requestAnimationFrame khi component unmount hoặc streak < 3.

---

## 3. Implementation Details

### 3.1 Ember Particle Engine (`ScoryEmberCanvas.tsx`)
Sử dụng HTML5 Canvas 2D Context với mảng 40 hạt particle:
- Mỗi hạt có tọa độ `x`, `y`, vận tốc bay lên `vy` (-0.8 đến -2.2 px/frame), độ mờ `opacity` và bán kính `size`.
- Màu sắc pha trộn giữa vàng cam `#FFB800` và đỏ cam `#FF4500`.
- Hạt tự động tái sinh ở đáy màn hình khi bay vượt qua mép trên.

### 3.2 Streak Badge (`ScoryStreakBadge.tsx`)
- Hiển thị ngọn lửa SVG với hiệu ứng nhấp nháy ánh sáng.
- Đi kèm con số chuỗi streak và câu cổ vũ ngắn: `"3 câu đúng liên tiếp!"`, `"5 câu! Siêu đỉnh!"`.

---

## 4. Verification & Testing

1. **Test chuỗi đúng:** Trả lời đúng 3 câu liên tiếp -> Kiểm tra xuất hiện `ScoryStreakBadge` và hiệu ứng hạt lửa bay lên.
2. **Test mốc milestone:** Trả lời đúng câu thứ 5 -> Phát âm thanh chúc mừng milestone.
3. **Test đứt chuỗi:** Trả lời sai câu thứ 6 -> Streak về 0, hiệu ứng hạt lửa tắt.
4. **Test Round Summary:** Kết thúc vòng học -> Hiển thị đầy đủ phiên âm IPA, từ loại tiếng Việt và phát âm ví dụ.
