/**
 * Tiện ích cuộn trang cho Exam & Test
 */

/**
 * Cuộn lên đầu trang ngay lập tức mà không có hiệu ứng cuộn (smooth scroll),
 * ngay cả khi CSS toàn cục có `html { scroll-behavior: smooth }`.
 */
export const scrollToTopInstant = (): void => {
  if (typeof window === "undefined") return;

  const root = document.documentElement;
  const prevScrollBehavior = root.style.scrollBehavior;

  // Tạm thời vô hiệu hóa smooth scrolling trên thẻ html
  root.style.scrollBehavior = "auto";
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  root.scrollTop = 0;
  document.body.scrollTop = 0;

  // Khôi phục lại cấu hình gốc sau khi đã render/jump
  requestAnimationFrame(() => {
    root.style.scrollBehavior = prevScrollBehavior;
  });
};
