"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AuthModal from "@/components/AuthModal";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/my-space";

  const handleClose = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const handleSuccess = () => {
    router.push(redirectUrl);
  };

  return (
    <main className="w-full min-h-screen bg-slate-50 flex items-stretch">
      <AuthModal
        isOpen={true}
        initialMode="register"
        syncUrl={true}
        variant="page"
        onClose={handleClose}
        onSuccess={handleSuccess}
      />
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-xs text-slate-400">
          Đang tải...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
