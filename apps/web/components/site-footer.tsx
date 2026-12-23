import Link from 'next/link';
import { APP_NAME } from '@devtrack/shared';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-black/15">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs text-[var(--muted)]">
        <p>
          © {new Date().getFullYear()} {APP_NAME}. Built for focused developer growth.
        </p>
        <nav className="flex items-center gap-4" aria-label="Footer">
          <Link href="/privacy" className="transition-colors hover:text-[var(--foreground)]">
            Privacy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-[var(--foreground)]">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
