"use client";

import { useEffect } from "react";

/**
 * Global reference counter for nested / stacked modals
 * Ensures that if multiple modals are opened concurrently,
 * background scrolling remains locked until the last modal closes.
 */
let lockCount = 0;
let originalBodyOverflow = "";
let originalHtmlOverflow = "";

export function useBodyScrollLock(isLocked: boolean = true): void {
  useEffect(() => {
    if (!isLocked || typeof window === "undefined") {
      return;
    }

    if (lockCount === 0) {
      originalBodyOverflow = document.body.style.overflow;
      originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }
    lockCount++;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      }
    };
  }, [isLocked]);
}

export default useBodyScrollLock;
