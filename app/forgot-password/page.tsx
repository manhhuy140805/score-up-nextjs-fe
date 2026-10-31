"use client";

import React, { Suspense } from "react";
import { useRouter } from "next/navigation";
import AuthModal from "@/components/AuthModal";

function ForgotPasswordContent() {
  const router = useRouter();

  const handleClose = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const handleSuccess = () => {
    router.push("/login");
  };

  return (
    <main className="w-full min-h-screen bg-slate-50 flex items-stretch">
      <AuthModal
        isOpen={true}
        initialMode="forgot"
        syncUrl={true}
        variant="page"
        onClose={handleClose}
        onSuccess={handleSuccess}
      />
    </main>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-xs text-slate-400">
          Đang tải...
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
