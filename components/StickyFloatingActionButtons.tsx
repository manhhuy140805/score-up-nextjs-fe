"use client";

import React, { useState, useEffect } from "react";
import { Phone, MessageCircle, Mail, ArrowUp } from "lucide-react";

export default function StickyFloatingActionButtons() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 pointer-events-none">
      
      {/* Floating Action Buttons Column */}
      <div className="flex flex-col gap-3 pointer-events-auto">
        
        {/* 1. NÚT ZALO / CHAT HỖ TRỢ (Functional Light Blue #0084FF) */}
        <a
          href="https://zalo.me"
          target="_blank"
          rel="noopener noreferrer"
          className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[var(--color-func-blue)] text-white shadow-lg hover:scale-110 hover:shadow-xl transition-all duration-200"
          aria-label="Chat Zalo Tư Vấn"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="absolute right-14 whitespace-nowrap bg-[var(--color-primary)] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none shadow-md">
            Chat Zalo 24/7
          </span>
        </a>

        {/* 2. NÚT GỌI ĐIỆN / HOTLINE (Soft Amber #F59E0B) */}
        <a
          href="tel:0987654321"
          className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[var(--color-func-amber)] text-white shadow-lg hover:scale-110 hover:shadow-xl transition-all duration-200 animate-pulse"
          aria-label="Gọi hotline tư vấn"
        >
          <Phone className="w-5 h-5" />
          <span className="absolute right-14 whitespace-nowrap bg-[var(--color-primary)] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none shadow-md">
            Hotline: 0987.654.321
          </span>
        </a>

        {/* 3. NÚT EMAIL / GỬI YÊU CẦU (Accent Yellow #FFB800) */}
        <a
          href="#consultation"
          className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[var(--color-accent)] text-[var(--color-primary)] shadow-lg hover:scale-110 hover:shadow-xl transition-all duration-200"
          aria-label="Gửi yêu cầu học tập"
        >
          <Mail className="w-5 h-5 stroke-[2.5]" />
          <span className="absolute right-14 whitespace-nowrap bg-[var(--color-primary)] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none shadow-md">
            Gửi yêu cầu tư vấn
          </span>
        </a>

        {/* 4. NÚT CUỘN LÊN ĐẦU TRANG */}
        {showScrollTop && (
          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-800/80 hover:bg-slate-900 text-white shadow-md hover:scale-105 transition-all duration-200 self-center mt-1"
            aria-label="Cuộn lên đầu trang"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

      </div>
    </div>
  );
}
