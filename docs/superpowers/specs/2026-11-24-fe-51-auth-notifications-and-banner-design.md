# Technical Design Spec: FE-51 Chuẩn hóa Thông báo Lỗi Xác thực & Banner Linh vật Scory

**Ticket:** FE-51: Auth — Chuẩn hóa Thông báo Lỗi Xác thực & Banner Linh vật Scory  
**Module:** `auth`  
**Branch:** `feat/FE-51-auth-notifications-and-banner`  
**Pull Request:** `[FE] FE-51 - Chuẩn hóa Thông báo Lỗi Xác thực & Banner Linh vật Scory`  
**Labels:** `module: auth`, `type: feature`, `priority: high`  
**Backend API liên quan:** `POST /api/v1/auth/login`, `POST /api/v1/auth/send-register-otp`, `POST /api/v1/auth/verify-register-otp`, `POST /api/v1/auth/register`

---

## 1. Intent & The Why

Trong quá trình chuyển đổi từ Firebase Auth sang NestJS Backend API, hệ thống xử lý lỗi trên giao diện `AuthModal.tsx` vẫn đang bắt các mã lỗi chuỗi cũ của Firebase (`auth/invalid-credential`, `auth/user-not-found`). Khi Backend trả về các mã lỗi REST HTTP như `INVALID_CREDENTIALS` (401), `UNPROCESSABLE_ENTITY` (422), `ACCOUNT_LOCKED` (403), `EMAIL_ALREADY_EXISTS` (409), giao diện người dùng bị rơi vào nhánh fallback hiển thị chuỗi kỹ thuật thô (`"Unprocessable Entity"`, `"INVALID_CREDENTIALS"`) hoặc tiếng Anh thô thay vì các câu thông báo tiếng Việt chuẩn mực, thân thiện của dự án mẫu.

Ngoài ra, toàn bộ phần nội dung tiêu đề và thông điệp chào mừng ở Cột trái của khung đăng nhập hiện đang hiển thị bằng tiếng Anh (`"Welcome back!"`, `"Join ScoreUp!"`), chưa đồng bộ với nhận diện thương hiệu tiếng Việt và lời thoại sinh động của linh vật Scory.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- **Chuẩn hóa Error Mapper tiếng Việt:**
  - Bắt trọn vẹn các mã lỗi và mã trạng thái HTTP từ `AppException` và phản hồi Backend.
  - Sai tài khoản/mật khẩu -> `"Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."`
  - Tài khoản bị khóa (`ACCOUNT_LOCKED`) -> `"Tài khoản của bạn đã bị khóa bởi Quản trị viên."` (kèm lý do khóa cụ thể nếu có trong payload `details`).
  - Đăng ký email đã tồn tại (`EMAIL_ALREADY_EXISTS`) -> `"Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác."`
  - Thử quá nhiều lần (`RATE_LIMIT_EXCEEDED` / HTTP 429) -> `"Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút."`
  - Lỗi OTP (`INVALID_OTP`, `OTP_EXPIRED`, `OTP_MAX_ATTEMPTS_EXCEEDED`) -> Thông báo cụ thể số lần thử còn lại hoặc yêu cầu lấy mã mới.
- **Việt hóa toàn diện Cột trái Banner & Bong bóng thoại Linh vật Scory:**
  - `login`: Tiêu đề `"Chào mừng trở lại! 👋"`, mô tả `"Đăng nhập để tiếp tục lộ trình ôn thi và chinh phục mục tiêu TOEIC hôm nay."`, bong bóng Scory: `"Sẵn sàng bứt phá 900+ TOEIC! 🚀"`.
  - `register`: Tiêu đề `"Gia nhập ScoreUp! 🎓"`, mô tả `"Tạo tài khoản nhanh trong 30 giây để bắt đầu rèn luyện từ vựng và giải đề."`, bong bóng Scory: `"Chọn Avatar & Nickname ở bước kế tiếp! ✨"`.
  - `forgot`: Tiêu đề `"Khôi phục mật khẩu 🔐"`, mô tả `"Nhập email hoặc tên đăng nhập để nhận mã xác thực OTP an toàn."`, bong bóng Scory: `"Bảo mật tài khoản 2 lớp 🛡️"`.
  - `setup-profile`: Tiêu đề `"Chọn Avatar Của Bạn"`, mô tả `"Chọn giới tính & màu nền yêu thích"`.
- **Đồng bộ nhãn nút bấm & thông báo trạng thái:**
  - Nút Đăng nhập: `"Đăng Nhập Vào Hệ Thống"` kèm icon `ArrowRight`, trạng thái chờ: `"Đang xử lý thông tin..."` kèm spinner `Loader2`.
  - Nút Đăng ký: `"Tiếp Tục Chọn Avatar & Nickname"` kèm icon `ArrowRight`.
  - Đổi mật khẩu thành công: Chuyển về màn hình đăng nhập với banner xanh lá `"Mật khẩu đã được thay đổi thành công! Vui lòng đăng nhập bằng mật khẩu mới."`.

### 2.2 Non-Goals
- Không thay đổi nghiệp vụ mã hóa mật khẩu bcrypt và phiên đăng nhập JWT trên Backend.

### 2.3 Anti-Goals
- Không để lọt bất kỳ chuỗi lỗi kỹ thuật tiếng Anh hoặc mã HTTP raw (`401`, `422`, `500`) lên giao diện người dùng.

---

## 3. Detailed Component & Implementation Design

### 3.1 Error Mapping Function (`lib/auth-errors.ts`)
```typescript
export function mapAuthErrorMessage(err: unknown): string {
  const errorObj = err as {
    code?: string;
    message?: string;
    status?: number;
    response?: { data?: { code?: string; message?: string; details?: Array<{ reason?: string; issue?: string }> } };
  };

  const code = errorObj?.code || errorObj?.response?.data?.code || "";
  const rawMsg = errorObj?.message || errorObj?.response?.data?.message || "";

  if (
    code === "INVALID_CREDENTIALS" ||
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found" ||
    rawMsg.includes("notFound") ||
    rawMsg.includes("incorrectPassword") ||
    rawMsg.includes("Unprocessable Entity")
  ) {
    return "Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác.";
  }

  if (code === "ACCOUNT_LOCKED" || code === "auth/user-disabled" || rawMsg.includes("bị khóa")) {
    const reason = errorObj?.response?.data?.details?.[0]?.reason;
    return reason ? `Tài khoản của bạn đã bị khóa. Lý do: ${reason}` : "Tài khoản của bạn đã bị khóa bởi Quản trị viên.";
  }

  if (code === "RATE_LIMIT_EXCEEDED" || code === "auth/too-many-requests" || errorObj?.status === 429) {
    return "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.";
  }

  if (code === "EMAIL_ALREADY_EXISTS" || code === "auth/email-already-in-use" || rawMsg.includes("đã được sử dụng")) {
    return "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.";
  }

  if (code === "INVALID_OTP") {
    const issue = errorObj?.response?.data?.details?.[0]?.issue;
    return issue || "Mã OTP không chính xác. Vui lòng kiểm tra lại.";
  }

  if (code === "OTP_EXPIRED") {
    return "Mã xác thực đã hết hạn. Vui lòng yêu cầu mã OTP mới.";
  }

  if (code === "OTP_MAX_ATTEMPTS_EXCEEDED") {
    return "Đã nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã mới.";
  }

  return rawMsg && !rawMsg.includes("Axios") && !rawMsg.includes("HTTP")
    ? rawMsg
    : "Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng kiểm tra lại kết nối mạng.";
}
```

### 3.2 Cấu hình Banner tiếng Việt chuẩn trong `AuthModal.tsx`
Thay thế `SCORY_BANNER_CONFIG` và khối render `banner-text-${mode}` thành các hằng số tiếng Việt chuẩn xác theo dự án mẫu.

---

## 4. Verification & Testing

1. **Test Đăng nhập sai mật khẩu**: Nhập tài khoản hợp lệ với mật khẩu sai -> Xác nhận giao diện hiển thị chính xác dòng chữ đỏ `"Email (hoặc Tên đăng nhập) hoặc mật khẩu không chính xác."`.
2. **Test Đăng nhập tài khoản bị khóa**: Tạo/khóa tài khoản test và đăng nhập -> Hiển thị thông báo bị khóa kèm lý do.
3. **Test Đăng ký email trùng**: Nhập email đã tồn tại -> Hiển thị `"Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác."`.
4. **Test Banner & Mascot**: Chuyển đổi giữa 4 tab (Login, Register, Forgot, Setup Profile) -> Kiểm tra tiêu đề tiếng Việt và bong bóng thoại linh vật Scory hiển thị mượt mà.
