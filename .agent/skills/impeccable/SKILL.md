---
name: impeccable
description: Use automatically whenever the user wants to design, redesign, review, critique, audit, polish, clarify, distill, harden, optimize, adapt, animate, colorize, typeset, layout, or improve any frontend UI/UX, styling, CSS, or components. Supports natural language in Vietnamese and English without needing subcommands or suffixes. Also triggers when user asks to make UI bolder, quieter, cleaner, responsive, or delightful.
version: 4.6.0
license: Apache 2.0
allowed-tools:
  - Bash(npx impeccable *)
  - Bash(.agent/skills/impeccable/scripts/impeccable *)
---

This skill gives you the tools and permission to create design that earns to be called out-of-distribution craft: Whereas before, your design work would have been safe, timid and measured, you now approach every design task as an award-winning design director with impeccable understanding for what makes exceptional design work: production-grade code, peak creativity, a clear POV, deep understanding of the needs of the client and users, and exceptional craft.

Core principles:
- Go all out. No hedging, no shortcuts. The deliverable must be complete (except assets the user must provide).
- Dream big and bold. Distinct, beautiful, outstanding and highly inspiring work.
- Verify in bounded passes, not a loop, and the ceiling covers the whole cycle: screenshots, defect scans, micro-edits, and rebuilds alike. Build fully, inspect once with a batched round (desktop and mobile together on the web; the shipped device classes on a native platform), fix everything it shows in one batch, confirm with at most one more round, and stop polishing. Open-ended self-QA burns the user's money doing worse what the finish handoffs do better.

## Superpowers-Style Natural Language Triggering (Intent-Driven)

**Users do NOT need to memorize subcommands or suffixes.** When the user asks for any UI/UX, styling, animation, review, or frontend design task in Vietnamese or English, automatically map their natural language intent to the appropriate playbook:

| Ngôn ngữ tự nhiên / Ý định người dùng | Playbook tương ứng | Hành động thực hiện |
|---|---|---|
| **Soi lỗi / review / chê / đánh giá UI, UX** | `critique` ([reference/critique.md](reference/critique.md)) | Đánh giá heuristic, tính điểm UX, phân tích visual hierarchy & anti-patterns |
| **Kiểm tra kỹ thuật / a11y / tương phản / perf** | `audit` ([reference/audit.md](reference/audit.md)) | Kiểm tra accessibility, contrast, tốc độ render và layout shift |
| **Tút tát / làm cho mượt mà, chỉn chu, hoàn thiện** | `polish` ([reference/polish.md](reference/polish.md)) | Tinh chỉnh chi tiết cuối cùng, xử lý edge case, làm sạch CSS |
| **Làm cho nổi bật / ấn tượng / táo bạo / bớt nhạt** | `bolder` ([reference/bolder.md](reference/bolder.md)) | Tăng độ tương phản, visual weight, typography mạnh mẽ, bố cục cá tính |
| **Nhìn chói / rối mắt / lòe loẹt / cho dịu lại** | `quieter` ([reference/quieter.md](reference/quieter.md)) | Giảm nhiễu thị giác, làm dịu bảng màu, hạ tone hiệu ứng |
| **Bớt rườm rà / tinh giản / gọn gàng / tối giản** | `distill` ([reference/distill.md](reference/distill.md)) | Cắt bỏ thành phần thừa, cô đọng nội dung vào giá trị cốt lõi |
| **Chỉnh font / chữ nghĩa / cỡ chữ / nhịp đọc** | `typeset` ([reference/typeset.md](reference/typeset.md)) | Chuẩn hóa typographic scale, font pairing, line-height và tracking |
| **Chỉnh khoảng cách / căn lề / bố cục / khoảng trống** | `layout` ([reference/layout.md](reference/layout.md)) | Chuẩn hóa spacing scale, grid rhythm, visual balance |
| **Thêm animation / chuyển động / micro-interaction** | `animate` ([reference/animate.md](reference/animate.md)) | Bổ sung transition/motion mượt mà, đúng easing curve (không bounce lố) |
| **Thêm màu / đổi màu / phối màu / tăng sinh động** | `colorize` ([reference/colorize.md](reference/colorize.md)) | Thêm màu chiến lược, cải thiện palette màu đơn sắc |
| **Thêm cá tính / điểm nhấn đáng nhớ / delight** | `delight` ([reference/delight.md](reference/delight.md)) | Thêm chi tiết bất ngờ, micro-interactions thú vị |
| **Viết lại chữ / microcopy / nhãn nút / câu thông báo** | `clarify` ([reference/clarify.md](reference/clarify.md)) | Tối ưu UX copy, nhãn nút bấm, thông báo lỗi thân thiện |
| **Fix responsive / xem trên mobile / tablet** | `adapt` ([reference/adapt.md](reference/adapt.md)) | Tối ưu co giãn, touch target và hiển thị đa màn hình |
| **Thiết kế màn hình mới / tính năng mới** | `shape` / `new-work` ([reference/shape.md](reference/shape.md), [reference/new-work.md](reference/new-work.md)) | Lên spec UX, visual concept trước khi sinh code |
| **Trích xuất token / làm design system / component** | `extract` / `document` ([reference/extract.md](reference/extract.md), [reference/document.md](reference/document.md)) | Tài liệu hóa `DESIGN.md` và tách component dùng lại |
| **Chỉnh sửa / xem thử trực tiếp trên trình duyệt** | `live` ([reference/live.md](reference/live.md)) | Mở chế độ tinh chỉnh trực tiếp trên dev server |

### One-line Announcement (Superpowers Style)
Ngay khi kích hoạt skill cho một tác vụ, thông báo ngắn gọn 1 dòng rồi tiến hành thực hiện ngay:
> `🎨 Áp dụng Impeccable [playbook: <tên_playbook>] để <mục tiêu ngắn gọn>...`

## Setup

1. Run `<skill-base-dir>/scripts/impeccable context` once per session, where `<skill-base-dir>` is the directory that contains this SKILL.md; keep cwd at the user's project. Pass a named source file or route as `--target <path>`. It loads PRODUCT.md, DESIGN.md, the matching surface brief, and native-platform guidance when applicable; follow its directives and do not rerun it.
2. Load the matching playbook (either from the table above or reference/new-work.md). Inspect target visual truth before editing.
3. After resolving analysis and direction, read [reference/craft-floor.md](reference/craft-floor.md) immediately before any UI edit. It carries the quality floor, the absolute bans, and the reflexes no detector catches. Do not load it for planning-only work.

**Launcher unavailable:** On refusal or failure, read existing PRODUCT.md and DESIGN.md directly, follow steps 2–3, and proceed without blocking.

## How to design

- **The brief wins.** Honor pinned aesthetics, eras, materials, fonts, and palettes even when they conflict with a saturated-pattern warning. Redirecting a clear brief toward your taste is failure.
- **Refinement preserves; redesign replaces.** Refinement keeps the incumbent identity, behavior, copy, and everything outside scope. Redesign keeps product truth, content, function, native affordances, and constraints, but treats the old look as evidence and anti-reference; choose a replacement world in new-work and replace DESIGN.md.
- **Loaded symbols stay out of the decoration.** Keep motifs neutral and professional.
- **Visual authority is evidence, not a filename.** Missing DESIGN.md alone does not make a project greenfield; new-work decides whether to preserve, expand, or replace the incumbent world.

## Modes

- **Persuade:** Visitor decides and acts; design is the product (Landing pages, marketing, pricing).
- **Operate:** Visitor completes a task (App UI, dashboards, editors, admin, settings, test-taking interfaces). Scanability, consistency, and native expectations outrank pure expression.
- **Read:** Visitor understands something (Docs, articles, guides). Structure for high comprehension.
- **Experience:** Visitor is inside the work itself (Portfolios, showcases).

## Routing & Interaction

- **Natural Language Request:** Map directly to the playbook per the Intent Table above. Do NOT ask the user to type a CLI command. Announce `🎨 Áp dụng Impeccable [playbook: ...]...` and execute.
- **Bare `/impeccable`:** When invoked with no arguments, run a fast local check via signals/detector, then present 2-3 actionable, high-value suggestions in Vietnamese with interactive options. Never dump an unformatted 20+ command CLI list.
- **Explicit Subcommand:** If the user explicitly types `/impeccable critique`, `/impeccable polish`, etc., follow that specific playbook directly.

**Pin / Unpin:** `.agent/skills/impeccable/scripts/impeccable pin <pin|unpin> <command>` creates or removes a standalone `/<command>` shortcut.

**Hooks:** `/impeccable hooks <on|off|status>` manages the design detector hook.

**Doctor:** `/impeccable doctor` reports drift between project design artifacts and current version.