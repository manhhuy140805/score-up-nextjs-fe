# Design Spec: Hệ Thống Sinh Đáp Án Nhiễu Hybrid (Thuật Toán + AI)

* **Tài liệu**: `docs/superpowers/specs/2026-10-19-hybrid-distractor-generation-design.md`
* **Trạng thái**: Approved
* **Ngày tạo**: 2026-10-19
* **Tác giả**: Antigravity & User

---

## 1. Bối Cảnh & Mục Tiêu

### 1.1. Bối Cảnh
Trong các bài thi trắc nghiệm từ vựng TOEIC (Việt ➔ Anh và Anh ➔ Việt), mỗi câu hỏi yêu cầu 1 đáp án đúng và 3 đáp án gây nhiễu (**distractors**). Các đáp án gây nhiễu chất lượng cần thỏa mãn:
1. **Cùng từ loại (Part of Speech - POS)**: Danh từ đi với danh từ, động từ đi với động từ.
2. **Không chung họ từ (Different Word Families)**: Không dùng các từ biến thể ngữ pháp của từ đúng (ví dụ: `collaborate` không dùng `collaboration` hay `collaborative` làm đáp án bẫy ngữ nghĩa).
3. **Mặt chữ hoặc âm thanh dễ gây nhầm lẫn (Look-alike / Confusable Words)**: Ưu tiên các cặp từ bẫy kinh điển trong TOEIC (như `access / assess / excess`, `adapt / adopt / adept`, `expand / expend / extend`...).

Trước đây:
- Người dùng nhập thủ công phải tự nghĩ 3 từ nhiễu rất mất thời gian.
- Nếu dùng AI sinh toàn bộ, việc gọi LLM cho từng từ gây tốn kém token và độ trễ mạng không đáng có.

### 1.2. Mục Tiêu Thiết Kế
1. **Tiết kiệm token tối đa (90% - 100%)**:
   - 75% – 85% từ vựng phổ thông được sinh tức thì (0ms, 0 Token) nhờ engine thuật toán local.
   - Chỉ gọi AI cho những từ mà thuật toán local không tìm đủ 3 từ bẫy đạt chuẩn.
2. **Trải nghiệm linh hoạt (Optional & Non-intrusive UI)**:
   - Thẻ từ vựng mặc định vẫn giữ 2 hàng thoáng đãng, không bị rườm rà.
   - Bổ sung dải mở rộng Hàng 3 cho phép xem, sửa hoặc bấm nút tự động điền 3 đáp án nhiễu.
3. **Không gián đoạn luồng làm bài (Runtime Fallback)**:
   - Nếu người dùng tạo học phần nhanh mà không nhập đáp án nhiễu, hệ thống khi vào thi sẽ tự động sinh ngầm on-the-fly trên máy học viên.

---

## 2. Kiến Trúc 3 Tầng (Three-Tier Architecture)

```mermaid
flowchart TD
    subgraph UI ["Giao diện Thẻ Từ Vựng (CreateModuleModal.tsx)"]
        A["Nút [⚡ Tự động sinh] trên Thẻ"]
    end

    subgraph Service ["Hybrid Distractor Service (Client/Server)"]
        B["Tầng 1: Thuật toán Local (distractorGenerator.ts)"]
        C{"Đã tìm đủ 3 từ bẫy chất lượng?"}
        D["Điền vào 3 ô input (0 Token, 0ms)"]
        E["Tầng 2: Gọi API Route (/api/ai/generate-distractors)"]
        F["Groq AI Qwen 3.8 27B sinh phần còn thiếu"]
    end

    subgraph Runtime ["Phòng thi & Luyện tập (modeTransform.ts)"]
        G["Tầng 3: Tự sinh On-The-Fly lúc làm bài trắc nghiệm (0 Token)"]
    end

    A --> B
    B --> C
    C -- "Đủ (>= 3 từ)" --> D
    C -- "Thiếu (< 3 từ)" --> E
    E --> F
    F --> D
    D -. "Nếu người dùng bỏ qua bước tạo" .-> G
```

### 2.1. Tầng 1: Local Algorithmic Engine (0 Token - 0ms)
Tận dụng và hoàn thiện module [`features/exam/utils/distractorGenerator.ts`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/exam/utils/distractorGenerator.ts):
1. **Confusable Dictionary**: Tra cứu trực tiếp từ điển `TOEIC_LOOKALIKE_WORDS` (hơn 100 nhóm từ bẫy TOEIC kinh điển).
2. **In-Module Sibling Pool**: Quét các từ vựng khác trong cùng học phần đang soạn thảo có cùng `pos` (`normalizePos`).
3. **Core Oxford Business Dictionary**: Quét ngân hàng 401 từ vựng kinh doanh chuẩn hóa (`CORE_DICTIONARY_ENTRIES`).
4. **Bộ lọc họ từ (`isSameWordFamily`)**: Sử dụng Lemmatizer và phân tích hậu tố (suffixes) để loại trừ triệt để các biến thể cùng gốc từ.
5. **Xếp hạng Levenshtein**: Chọn các từ có khoảng cách ký tự biên tập từ 1 đến 3 và độ dài tương đương.

### 2.2. Tầng 2: AI Fallback API Route (`/api/ai/generate-distractors`)
Chỉ được kích hoạt khi Tầng 1 tìm được `< 3` từ bẫy:
* **Endpoint**: `POST /api/ai/generate-distractors`
* **Request Body**:
  ```typescript
  interface GenerateDistractorsRequest {
    word: string;
    pos?: string;
    meaning?: string;
    count: number; // Số lượng từ còn thiếu (1, 2 hoặc 3)
    existingDistractors?: string[]; // Các từ đã tìm được từ Tầng 1
  }
  ```
* **Mô hình AI**: Sử dụng Groq SDK với model `GROQ_AI_MODELS.TEXT_REASONING` (`qwen/qwen3.8-27b`) cực nhanh và chi phí token siêu thấp.
* **Micro-Prompt**:
  ```text
  You are an expert TOEIC test creator.
  Generate exactly {count} tricky English distractor words for the target word "{word}" (Part of speech: {pos}, Meaning: {meaning}).
  STRICT RULES:
  1. Distractors MUST have the same part of speech ({pos}).
  2. Distractors MUST NOT be in the same word family as "{word}" (do not use derivations or inflections like -tion, -ing, -ed, -ly of the same root).
  3. Distractors should look or sound similar, or be common confusable words in TOEIC exams.
  4. Distractors must NOT be in: [{existingDistractors}].
  Output ONLY a valid JSON array of {count} strings. Example: ["word1", "word2"]
  ```
* **Response Body**:
  ```typescript
  interface GenerateDistractorsResponse {
    success: boolean;
    distractors: string[];
    tier: "local" | "ai" | "hybrid";
    error?: string;
  }
  ```

### 2.3. Tầng 3: Runtime Fallback (Lúc Luyện Thi)
Trong [`features/exam/utils/modeTransform.ts`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/exam/utils/modeTransform.ts):
* Khi học phần được đưa vào chế độ thi trắc nghiệm (`buildViEnMcQuestion` / `buildEnViMcQuestion`):
  - Nếu `q.distractors` đã có sẵn `>= 3` từ -> Sử dụng trực tiếp.
  - Nếu `q.distractors` rỗng hoặc `< 3` từ -> Tự động chạy `generateEnglishDistractors` / `generateVietnameseDistractors` lấy từ vựng trong pool của đề thi để bù đủ 4 lựa chọn A, B, C, D.

---

## 3. Thiết Kế Giao Diện (UI Layout Trên Thẻ Từ Vựng)

Vị trí áp dụng: [`features/my-space/components/CreateModuleModal.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/my-space/components/CreateModuleModal.tsx) (cả chế độ **Thủ công** và **Excel**).

### 3.1. Trạng Thái Thu Gọn (Mặc Định)
Dưới ô ví dụ của mỗi thẻ, có một nút bấm nhỏ tinh tế:
```tsx
<div className="flex items-center justify-between pt-1">
  <button
    type="button"
    onClick={() => toggleExpandDistractors(row.id)}
    className="text-[11px] font-medium text-slate-500 hover:text-blue-600 transition-colors flex items-center gap-1 cursor-pointer"
  >
    <Sparkles size={12} className={hasDistractors ? "text-amber-500" : "text-slate-400"} />
    <span>
      {hasDistractors
        ? `Đáp án nhiễu: ${row.distractors.join(", ")}`
        : "+ Thêm đáp án nhiễu (tùy chọn)"}
    </span>
  </button>
</div>
```

### 3.2. Trạng Thái Mở Rộng (Hàng Thứ 3)
Khi người dùng bấm mở rộng, một dải phụ hiện ra ngay dưới ô ví dụ:
* **3 ô Input riêng biệt**:
  - `Nhiễu 1 *` (Placeholder: `Từ bẫy 1...`)
  - `Nhiễu 2 *` (Placeholder: `Từ bẫy 2...`)
  - `Nhiễu 3 *` (Placeholder: `Từ bẫy 3...`)
* **Thanh công cụ phụ**:
  - Nút **`[⚡ Tự động điền]`**: Kích hoạt service Hybrid. Hiển thị spinner khi đang tải.
  - Nút **`[Thu gọn]`**: Đóng hàng lại, lưu giữ các giá trị đã nhập.

---

## 4. Kế Hoạch Triển Khai (Implementation Steps)

1. **Bước 1**: Xây dựng service tổng hợp `features/exam/services/hybridDistractorService.ts`:
   - Hàm `getOrGenerateDistractors(word, pos, meaning, siblingPool)`: chạy Tầng 1 trước, nếu thiếu thì gọi API Tầng 2.
2. **Bước 2**: Tạo API Route `app/api/ai/generate-distractors/route.ts`:
   - Kết nối Groq SDK, tích hợp rate limit và prompt safety.
3. **Bước 3**: Cập nhật Component Thẻ Từ Vựng trong [`CreateModuleModal.tsx`](file:///home/manhhuy/1.WorkSpace/6.ScoreUp-FireBase/score-up-nextjs-firebase/features/my-space/components/CreateModuleModal.tsx):
   - Thêm state mở rộng hàng nhiễu theo từng thẻ (`expandedDistractorRowIds`).
   - Kết nối 3 ô input vào trường `distractors: string[]`.
   - Gắn nút `⚡ Tự động điền` kích hoạt hybrid service.
4. **Bước 4**: Kiểm thử toàn diện:
   - Chạy `npx tsc --noEmit` & `npx eslint`.
   - Kiểm tra các trường hợp từ có trong từ điển look-alike (0 token).
   - Kiểm tra trường hợp từ hiếm phải gọi fallback AI.
