import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import { ScoryCompanionWidget } from "@/features/mascot";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScoreUp TOEIC - Thư Viện Đề Thi & Luyện Từ Vựng TOEIC Master",
  description: "ScoreUp TOEIC - Thư viện đề thi trắc nghiệm TOEIC chuẩn cấu trúc và công cụ luyện tập từ vựng, ngữ pháp toàn diện.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png"
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo.png" type="image/png" sizes="any" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,600&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
      </head>
      <body suppressHydrationWarning>
        <AuthProvider>
          {children}
          <ScoryCompanionWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
