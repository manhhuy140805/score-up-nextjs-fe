# Technical Design Spec: FE-55 Đồng bộ Trạng thái Độ thuộc Từ vựng trong Học phần

**Ticket:** FE-55: Learn — Đồng bộ Trạng thái Độ thuộc Từ vựng trong Học phần  
**Module:** `learn` / `study-modules`  
**Branch:** `feat/FE-55-learn-mastery-persistence`  
**Pull Request:** `[FE] FE-55 - Đồng bộ Trạng thái Độ thuộc Từ vựng trong Học phần`  
**Labels:** `module: learn`, `type: feature`, `priority: medium`  
**Backend API liên quan:** `GET /api/v1/study-modules/:id/mastery`, `PUT /api/v1/study-modules/:id/mastery`

---

## 1. Intent & The Why

Trong chế độ học thích ứng (Learn Flow), mỗi từ vựng được xếp vào một trong ba trạng thái làm chủ:
- `not_studied`: Chưa học.
- `familiar`: Đang ghi nhớ (đúng 1 lần).
- `mastered`: Đã thành thạo (đúng 2 lần liên tiếp).

Hiện tại ở `score-up-toeic-fe`, tiến trình này chỉ được lưu trong bộ nhớ tạm (`useState`) của phiên học hoặc lưu cục bộ trên trình duyệt. Khi người dùng làm mới trang (refresh) hoặc chuyển sang điện thoại/thiết bị khác, trạng thái độ thuộc từ vựng bị mất và học viên phải học lại từ đầu.
Tính năng này kết nối Frontend với Backend API để lưu trữ bền vững trạng thái từng từ vựng vào tài khoản người dùng trên cơ sở dữ liệu MongoDB.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **API Client Method:**
  - Viết hàm `fetchModuleMastery(moduleId: string)` và `updateModuleMastery(moduleId: string, masteryMap: Record<string, WordMasteryStage>)` trong `services/study-module.service.ts`.
- **Khôi phục tiến độ khi mở Chế độ Học:**
  - Trong `useLearnSession.ts`, khi khởi tạo session, gọi `fetchModuleMastery` để nạp trạng thái các từ đã học trước đó.
  - Phân bổ các từ vựng vào đúng các hàng đợi (`notStudiedQueue`, `familiarQueue`, `masteredQueue`).
- **Tự động lưu sau mỗi vòng (Auto-sync per Round):**
  - Khi hoàn thành mỗi vòng học (tại phase `round_summary`), tự động gửi payload cập nhật lên Backend trong background mà không chặn luồng thao tác của người dùng.

### 2.2 Non-Goals
- Không áp dụng lưu độ thuộc từ cho các đề thi TOEIC Full 200 câu công khai (chỉ áp dụng cho Study Modules từ vựng).

### 2.3 Anti-Goals
- Không gửi API request sau từng câu hỏi đơn lẻ để tránh spam mạng; chỉ đồng bộ khi kết thúc vòng học.

---

## 3. Implementation Details

### 3.1 DTO Contract
```typescript
export interface ModuleMasteryPayload {
  moduleId: string;
  items: Array<{
    word: string;
    stage: "not_studied" | "familiar" | "mastered";
    correctCount: number;
    incorrectCount: number;
    lastStudiedAt: string;
  }>;
}
```

### 3.2 Tích hợp vào `useLearnSession`
- Tại hàm `finalizeRound`:
  ```typescript
  if (moduleId && user) {
    void studyModuleService.updateMastery(moduleId, currentMasteryMap);
  }
  ```

---

## 4. Verification & Testing

1. **Test học một số từ:** Học 5 từ lên trạng thái `familiar`, hoàn thành vòng 1.
2. **Test đồng bộ Backend:** Kiểm tra network tab có request `PUT /api/v1/study-modules/:id/mastery` thành công 200 OK.
3. **Test phục hồi:** F5 tải lại trang -> Xác nhận hệ thống hiển thị đúng số từ đã `familiar` mà không bị reset về 0.
