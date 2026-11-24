# Technical Design Spec: FE-37 Khám phá Học phần Flashcard Cộng đồng

**Ticket:** FE-37: StudyModules — Khám phá Học phần Flashcard Cộng đồng  
**Module:** `studymodules`  
**Branch:** `feat/FE-37-community-study-modules-discovery`  
**Pull Request:** `[FE] FE-37 - Khám phá Học phần Flashcard Cộng đồng`  
**Labels:** `module: studymodules`, `type: feature`, `priority: low`  
**Backend API tương ứng:** `GET /api/v1/community/study-modules`

---

## 1. Intent & The Why

Tính năng **Khám phá Học phần Flashcard Cộng đồng** cho phép học viên khám phá và học tập từ hàng nghìn học phần từ vựng flashcard do cộng đồng người học TOEIC cùng đóng góp và chia sẻ công khai.

Trước đây:
1. Hàm `fetchCommunityModules()` nằm ở cuối [`services/module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts), chứa hơn 150 dòng code Firebase Client SDK nặng nề (`collection(db, "user_modules")`, `getDocs`, và vòng lặp $N+1$ gọi `getDoc(doc(db, "users", uId))` để bù tên tác giả thủ công).
2. Chưa có sự tích hợp với endpoint Backend chính thức `GET /api/v1/community/study-modules`.
3. Bộ lọc tìm kiếm trên trang `/community-tests` mới chỉ lọc theo tiêu đề và tên tác giả, chưa hỗ trợ tìm kiếm linh hoạt theo số lượng từ vựng (ví dụ gõ "50 từ", "20 từ", "100 từ" hoặc so khớp số lượng câu hỏi).

Mục tiêu của **FE-37** là:
- Kết nối thông suốt với REST API Backend qua endpoint: `GET /api/v1/community/study-modules`.
- Tích hợp hàm `fetchCommunityModules` vào [`services/study-module.service.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts), hỗ trợ query params `{ search, author, minVocab }`.
- Lưu cache `localStorage` (`scoreup_community_study_modules`) và fallback về danh sách học phần seed mẫu khi offline hoặc API lỗi.
- Xóa bỏ triệt để 100% các câu lệnh Firestore `collection(db, "user_modules")` và `getDoc(users)` trong `services/module.service.ts`, chuyển tiếp sang `study-module.service.ts`.
- Nâng cấp bộ lọc tìm kiếm trong [`features/community-tests/hooks/useCommunityTests.ts`](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/community-tests/hooks/useCommunityTests.ts) để hỗ trợ tìm kiếm tức thì 0ms theo cả tiêu đề, tác giả và số lượng từ vựng (nhận diện các cụm từ như `X từ`, `X câu`, hoặc số lượng từ).
- Đảm bảo 100% kiểm thử pass và không còn query Firestore nào trong luồng cộng đồng.

---

## 2. Goals, Non-Goals & Anti-Goals

### 2.1 Goals
- Mở rộng [services/study-module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/study-module.service.ts):
  - Định nghĩa interface `CommunityStudyModulesQueryParams { search?: string; author?: string; minVocab?: number; }`.
  - Triển khai `fetchCommunityModules(params?: CommunityStudyModulesQueryParams): Promise<UserStudyModule[]>`.
  - Gửi request REST `GET /api/v1/community/study-modules` kèm query params.
  - Tự động unwrap envelope `{ data: UserStudyModule[] }` hoặc mảng trực tiếp.
  - Tự động lưu kết quả vào cache `localStorage` (`scoreup_community_study_modules`).
  - Fallback về cache và các học phần seed mẫu (`getSampleModulesForSeedFolder`) khi API lỗi hoặc mất mạng.
  - Thêm `fetchCommunityModules` vào namespace `studyModuleService`.
- Cập nhật [services/module.service.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/module.service.ts):
  - Hàm `fetchCommunityModules(params?)` chuyển tiếp sang `study-module.service.ts`.
  - Xóa bỏ hoàn toàn hơn 150 dòng code Firestore $N+1$.
  - Re-export `fetchCommunityModules` và `CommunityStudyModulesQueryParams`.
- Cập nhật [services/index.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/services/index.ts):
  - Re-export `fetchCommunityModules` và `CommunityStudyModulesQueryParams`.
- Cập nhật [features/community-tests/hooks/useCommunityTests.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/features/community-tests/hooks/useCommunityTests.ts):
  - Bổ sung nhận diện tìm kiếm theo số lượng từ vựng (ví dụ regex `(\d+)\s*(từ|câu)?` hoặc so khớp `(t.questions || []).length`).
- Viết bộ kiểm thử đơn vị trong [tests/community-study-modules.test.ts](file:///D:/HK126/NoSQL/BTCK/score-up-nextjs-fe/tests/community-study-modules.test.ts) đạt 100% pass, 0 lỗi TypeScript, 0 Firestore calls.

### 2.2 Non-Goals
- Không thay đổi thiết kế thẻ `TestCard` hoặc giao diện hiển thị của các Part TOEIC.
- Không thay đổi logic chia sẻ công khai của thư mục hay học phần cá nhân.

### 2.3 Anti-Goals
- **Không truy vấn trực tiếp Firestore** (`collection(db, "user_modules")` hay `doc(db, "users")`).
- **Không phá vỡ chức năng tìm kiếm 0ms hiện có:** Thanh tìm kiếm trên `/community-tests` phải tiếp tục lọc tức thì mượt mà cho cả Thư mục, Học phần và Đề thi.
- **Không vượt quá giới hạn PR:** Tối đa 15 files và ≤ 400 lines diff đối với mã nguồn sản phẩm.

---

## 3. Constraints

- **PR Size Limits:** Product code diff ≤ 400 lines (dự kiến ~160 lines), tổng số files ≤ 15.
- **Backend API Endpoint:** `GET /api/v1/community/study-modules`.
- **Query Params:**
  - `search` (hoặc `q`): string
  - `author`: string
  - `minVocab`: number
- **Envelope Handling:** Hỗ trợ cả `{ data: UserStudyModule[] }` và mảng `UserStudyModule[]` trực tiếp.
- **Zero Firebase:** 100% không còn lệnh gọi `collection(db, "user_modules")` hay `doc(db, "users")` trong luồng khám phá học phần cộng đồng.

---

## 4. Approaches Considered

### Phương án 1 (Đã chọn): Clean Hybrid Architecture — Service Layer REST + Client-side Instant Filter
- **Mô tả:**
  - `services/study-module.service.ts` gửi request `GET /api/v1/community/study-modules` với đầy đủ query params theo chuẩn REST.
  - Khi tải về trang `/community-tests`, hook `useCommunityTests` lưu cache `localStorage` và thực hiện lọc Client-side 0ms theo tiêu đề, tác giả và số lượng từ vựng.
  - Khi mất kết nối hoặc API rỗng, fallback về cache hoặc học phần seed mẫu.
  - `services/module.service.ts` chuyển tiếp để đảm bảo 100% tương thích ngược và xóa sạch hơn 150 dòng code Firestore.
- **Ưu điểm:**
  - Tuân thủ chuẩn REST API của backend.
  - Trải nghiệm người dùng 0ms tuyệt đối trên thanh search chung của Thư viện cộng đồng.
  - Diff sản phẩm rất tinh gọn (~160 dòng).

### Phương án 2: Client Server-driven Search — Gọi lại API mỗi khi gõ từ khóa (Debounce 300ms)
- **Mô tả:** Mỗi lần người dùng gõ tìm kiếm, hook debounce 300ms rồi gọi lại `GET /community/study-modules?search=...`.
- **Lý do loại bỏ:** Ô tìm kiếm trên trang `/community-tests` dùng chung cho 3 loại thực thể (Thư mục, Học phần, Đề thi). Việc debounce gọi riêng học phần làm lệch nhịp hiển thị của Thư mục và Đề thi, gây giật lag và trải nghiệm không đồng nhất.

---

## 5. Detailed Technical Specifications

### 5.1 Service: `services/study-module.service.ts`

```typescript
export interface CommunityStudyModulesQueryParams {
  search?: string;
  author?: string;
  minVocab?: number;
}

const LOCAL_COMMUNITY_MODULES_KEY = "scoreup_community_study_modules";

function saveLocalCommunityModules(list: UserStudyModule[]): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_COMMUNITY_MODULES_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to cache community study modules in localStorage:", err);
  }
}

function getLocalCommunityModules(): UserStudyModule[] {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_COMMUNITY_MODULES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read community study modules from localStorage:", err);
  }
  return [];
}

/**
 * 7. NẠP DANH SÁCH HỌC PHẦN CỘNG ĐỒNG (FE-37)
 * Endpoint: GET /api/v1/community/study-modules
 */
export async function fetchCommunityModules(
  params?: CommunityStudyModulesQueryParams
): Promise<UserStudyModule[]> {
  try {
    const queryParams: Record<string, any> = {};
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.author?.trim()) queryParams.author = params.author.trim();
    if (params?.minVocab !== undefined && params.minVocab > 0) queryParams.minVocab = params.minVocab;

    const res = await api.get<any>("/community/study-modules", {
      params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
    });

    const list: UserStudyModule[] = Array.isArray(res) ? res : res?.data;

    if (Array.isArray(list) && list.length > 0) {
      saveLocalCommunityModules(list);
      return list;
    }
  } catch (err) {
    console.warn("Backend fetchCommunityModules failed, falling back to cache/seed:", err);
  }

  // Fallback 1: LocalStorage Cache
  const cached = getLocalCommunityModules();
  if (cached.length > 0) return cached;

  // Fallback 2: Default seed modules
  const seed1 = getSampleModulesForSeedFolder("community_folder_part5").map((m) => ({
    ...m,
    authorName: "ScoreUp Teacher",
    isPublic: true,
  }));
  const seed2 = getSampleModulesForSeedFolder("community_folder_vocab600").map((m) => ({
    ...m,
    authorName: "Alex Nguyễn",
    isPublic: true,
  }));
  return [...seed1, ...seed2];
}
```

### 5.2 Hook: `features/community-tests/hooks/useCommunityTests.ts`

Trong hàm lọc `filteredTests`:
```typescript
    return result.filter((t) => {
      const title = (t.title || "").toLowerCase();
      const author = (t.authorName || "").toLowerCase();
      const subtopic = (t.subtopic || "").toLowerCase();
      const lesson = (t.lesson || t.category || "").toLowerCase();
      const typeLabel = isVocabularyTest(t) ? "từ vựng" : "đề thi";

      const qNum = parseInt(q.replace(/\D/g, ""), 10);
      const questionCount = (t.questions || []).length || t.totalQuestions || 0;
      const matchesVocabCount = !isNaN(qNum) && qNum > 0 && questionCount >= qNum;

      return (
        title.includes(q) ||
        author.includes(q) ||
        subtopic.includes(q) ||
        lesson.includes(q) ||
        typeLabel.includes(q) ||
        matchesVocabCount
      );
    });
```

---

## 6. Implementation Plan Preview

1. **Task 1: Unit Tests First (`tests/community-study-modules.test.ts`)**
   - Test gọi `GET /community/study-modules` kèm query params `{ search, author, minVocab }`.
   - Test unwrapping response envelope `{ data: UserStudyModule[] }` và mảng trực tiếp.
   - Test lưu và nạp từ cache `localStorage`.
   - Test fallback về seed modules mẫu khi API lỗi và cache rỗng.
   - Test `fetchCommunityModules` chuyển tiếp trong `services/module.service.ts`.
2. **Task 2: Implement `fetchCommunityModules` in `study-module.service.ts` & Eradicate Firestore**
   - Triển khai `fetchCommunityModules` trong `services/study-module.service.ts`.
   - Chuyển tiếp `fetchCommunityModules` trong `services/module.service.ts`.
   - Xóa bỏ triệt để hơn 150 dòng Firestore trong `services/module.service.ts`.
   - Re-export trong `services/index.ts`.
   - Chạy `npm test` để xác nhận tests pass (Green).
3. **Task 3: Enhance Instant Filter in `useCommunityTests.ts`**
   - Cập nhật hàm lọc `filteredTests` trong `useCommunityTests.ts` để hỗ trợ tìm kiếm theo số lượng từ vựng.
   - Kiểm tra `npx tsc --noEmit`.
4. **Task 4: Full Verification & Pull Request Creation**
   - Chạy toàn bộ test suite và TypeScript check.
   - Kiểm tra `git grep` 0 Firestore calls trong luồng cộng đồng.
   - Kiểm tra PR limits (≤ 15 files, ≤ 400 lines diff).
   - Mở Pull Request qua `gh pr create`.
