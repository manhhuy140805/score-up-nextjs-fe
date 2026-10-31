import Link from "next/link";
import Image from "next/image";

interface FooterProps {
  compact?: boolean;
}

export default function Footer({ compact = false }: FooterProps) {
  if (compact) {
    return (
      <footer className="bg-white border-t border-slate-100 py-5 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2.5">
            <Link href="/" className="inline-flex items-center gap-2 group">
              <Image
                src="/logo.png"
                alt="ScoreUp TOEIC"
                width={22}
                height={22}
                className="w-5 h-5 object-contain"
              />
              <span className="font-bold text-[#0B2F64] text-sm tracking-tight group-hover:text-[var(--color-primary-dark)]">
                ScoreUp TOEIC
              </span>
            </Link>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <p className="text-slate-400">© 2026 Mọi quyền được bảo lưu.</p>
          </div>

          <ul className="flex items-center justify-center gap-6 list-none p-0 m-0 text-slate-500 font-medium">
            <li>
              <Link href="/#test-library" className="hover:text-[var(--color-primary)] transition-colors">
                Thư viện đề
              </Link>
            </li>
            <li>
              <Link href="/my-space" className="hover:text-[var(--color-primary)] transition-colors">
                Không gian cá nhân
              </Link>
            </li>
            <li>
              <Link href="/community" className="hover:text-[var(--color-primary)] transition-colors">
                Cộng đồng
              </Link>
            </li>
          </ul>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-[var(--color-primary)] text-white border-t border-white/10 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/10">
          <Link href="/" className="inline-flex items-center group">
            <Image
              src="/logo-new.png"
              alt="ScoreUp TOEIC"
              width={130}
              height={38}
              className="h-8 sm:h-9 w-auto object-contain group-hover:scale-105 transition-transform"
            />
          </Link>

          <ul className="flex items-center gap-6 list-none p-0 m-0 text-sm text-white/80">
            <li>
              <Link href="/#test-library" className="hover:text-[var(--color-accent)] transition-colors">
                Thư viện đề
              </Link>
            </li>
            <li>
              <Link href="/my-space" className="hover:text-[var(--color-accent)] transition-colors">
                Không gian cá nhân
              </Link>
            </li>
            <li>
              <Link href="/community" className="hover:text-[var(--color-accent)] transition-colors">
                Bạn bè & Trò chuyện
              </Link>
            </li>
          </ul>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-white/60 gap-3">
          <p>© 2026 ScoreUp TOEIC Master (Firebase Edition). Mọi quyền được bảo lưu.</p>
          <p>Chúc bạn luyện TOEIC hiệu quả và tiến bộ mỗi ngày.</p>
        </div>
      </div>
    </footer>
  );
}
