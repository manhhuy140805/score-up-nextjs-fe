# BỘ TICKETS YÊU CẦU CHỨC NĂNG FRONTEND SCORE UP TOEIC
## Chuyển đổi Kiến trúc sang Frontend Độc lập & Tích hợp Backend API (FE - BE Decoupling)

> **Mã quy chuẩn:** `FE-{NUMBER}` theo Agile / Conventional Specification  
> **Backend Source of Truth:** `https://github.com/Han3107/score-up-toeic-be` (`/api/v1/*`)  
> **Mục tiêu:** Thay thế 100% các kết nối trực tiếp Firebase Client SDK bằng REST API và Socket.io Gateway từ Backend riêng biệt.

---

## 1. BẢNG TIẾN ĐỘ & PHÂN CHIA NHIỆM VỤ

### 1.1. Lập trình viên: HUY (Domain: Foundation, Auth, User Profile, Notifications, Chat, Admin)

| Mã Ticket   | Tên chức năng                                                                              | Độ ưu tiên | Phụ thuộc        | Ticket có thể làm song song      | Hoàn thành |
| :---------- | :----------------------------------------------------------------------------------------- | :--------: | :--------------- | :------------------------------- | :--------: |
| **`FE-01`** | [Hạ tầng API Client Trung tâm & Interceptors](./assignments-huy.md#fe-01-api-client)        |   **P0**   | • Không có       | • `BE-22` (Backend)              |   - [ ]    |
| **`FE-02`** | [Chuyển đổi AuthContext & Authentication Flows](./assignments-huy.md#fe-02-authentication) |   **P0**   | • `FE-01`        | • `FE-07`<br>• `FE-08`           |   - [ ]    |
| **`FE-03`** | [Hồ sơ Cá nhân, Cài đặt & Dashboard Học tập](./assignments-huy.md#fe-03-users-profile)     |   **P1**   | • `FE-02`        | • `FE-04`<br>• `FE-08`<br>• `FE-09` |   - [ ]    |
| **`FE-04`** | [Thông báo REST API & WebSocket Realtime](./assignments-huy.md#fe-04-notifications)        |   **P2**   | • `FE-02`        | • `FE-03`<br>• `FE-09`<br>• `FE-10` |   - [ ]    |
| **`FE-05`** | [Kết bạn, Tin nhắn & Chat Realtime](./assignments-huy.md#fe-05-social-chat)                |   **P1**   | • `FE-02`<br>• `BE-22` | • `FE-09`<br>• `FE-10`<br>• `FE-11` |   - [ ]    |
| **`FE-06`** | [Admin Portal & Giám sát Khảo thí Dashboard](./assignments-huy.md#fe-06-admin-portal)      |   **P1**   | • `FE-02`        | • `FE-09`<br>• `FE-10`<br>• `FE-12` |   - [ ]    |

### 1.2. Lập trình viên: HAN (Domain: Tools, Tests, Exams, Modules, Bookmarks, AI)

| Mã Ticket   | Tên chức năng                                                                              | Độ ưu tiên | Phụ thuộc        | Ticket có thể làm song song      | Hoàn thành |
| :---------- | :----------------------------------------------------------------------------------------- | :--------: | :--------------- | :------------------------------- | :--------: |
| **`FE-07`** | [Tiện ích Từ điển, Phiên âm IPA & Dịch thuật](./assignments-han.md#fe-07-tools-utilities)   |   **P1**   | • `FE-01`        | • `FE-02` (Song song với Auth)   |   - [ ]    |
| **`FE-08`** | [Danh mục & Thư viện Đề thi TOEIC](./assignments-han.md#fe-08-categories-tests)            |   **P1**   | • `FE-01`        | • `FE-02`<br>• `FE-07`           |   - [ ]    |
| **`FE-09`** | [Làm bài thi, Auto-save & Nộp bài Chấm điểm](./assignments-han.md#fe-09-exam-taking)       |   **P0**   | • `FE-02`<br>• `FE-08` | • `FE-03`<br>• `FE-04`<br>• `FE-10` |   - [ ]    |
| **`FE-10`** | [Thư mục Học tập & Học phần Flashcards](./assignments-han.md#fe-10-folders-study-modules)  |   **P0**   | • `FE-02`        | • `FE-03`<br>• `FE-04`<br>• `FE-09` |   - [ ]    |
| **`FE-11`** | [Hệ thống Dấu trang (Bookmarks)](./assignments-han.md#fe-11-bookmarks-system)             |   **P1**   | • `FE-10`        | • `FE-03`<br>• `FE-05`<br>• `FE-06` |   - [ ]    |
| **`FE-12`** | [AI Generator (Distractor & TOEIC Reading)](./assignments-han.md#fe-12-ai-services)        |   **P1**   | • `FE-10`        | • `FE-04`<br>• `FE-05`<br>• `FE-06` |   - [ ]    |

### 1.3. Phối hợp Chung (Huy & Han)

| Mã Ticket   | Tên chức năng                                                                              | Độ ưu tiên | Phụ thuộc        | Ticket có thể làm song song      | Hoàn thành |
| :---------- | :----------------------------------------------------------------------------------------- | :--------: | :--------------- | :------------------------------- | :--------: |
| **`FE-13`** | [Gỡ bỏ Firebase Client SDK & E2E Verification](./all-tickets-specification.md#fe-13-cleanup-e2e) |   **P0**   | • `FE-01` -> `FE-12` | • Không có (Giai đoạn cuối)      |   - [ ]    |

---

## 2. MA TRẬN THỰC THI SONG SONG (PARALLEL EXECUTION PHASES)

```text
Chặng 1 (Hạ tầng nền tảng):
  - HUY: FE-01 (API Client & Interceptors)
  - Song song BE: Huy triển khai BE-22 (Firebase Chat Adapter)

Chặng 2 (Auth & Modules Độc lập):
  - HUY: FE-02 (AuthContext & JWT Login/Register)
  - HAN: FE-07 (Tools Tra từ/Dịch) & FE-08 (Categories & Tests) [Chạy song song ngay khi FE-01 xong]

Chặng 3 (Tính năng nghiệp vụ cốt lõi - Chạy song song độc lập):
  - HUY: FE-03 (Profile & Stats) ──> FE-04 (Notifications) ──> FE-05 (Chat Realtime) ──> FE-06 (Admin)
  - HAN: FE-09 (Exam & Auto-save) ──> FE-10 (Folders & Modules) ──> FE-11 (Bookmarks) ──> FE-12 (AI Generator)

Chặng 4 (Nghiệm thu & Tinh gọn):
  - HUY & HAN: FE-13 (Gỡ bỏ Firebase package, dọn dẹp route handlers & chạy build E2E)
```

---

## 3. QUY CHUẨN ĐẶT TÊN NHÁNH & PULL REQUEST

- **Branch Naming:**
  - Feature: `feat/{TICKET-ID}-{short-description}` (Ví dụ: `feat/FE-02-auth-jwt-migration`)
  - Fix: `fix/{TICKET-ID}-{short-description}`
  - Docs: `docs/{TICKET-ID}-{short-description}`
- **Pull Request Naming:**
  - `[FE] {TICKET-ID} - {Description}` (Ví dụ: `[FE] FE-02 - AuthContext & Authentication Flows Migration`)
- **PR Size Threshold:**
  - Tối đa ≤ 15 files hoặc ≤ 400 lines diff mỗi PR (không tính file lock / icons tự sinh).
  - Khuyến nghị Squash and Merge vào `main`.
