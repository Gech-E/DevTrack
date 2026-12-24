'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, FolderKanban, ShieldCheck, Target } from 'lucide-react';
import { APP_NAME } from '@devtrack/shared';

import { SiteFooter } from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/auth-provider';

const highlights = [
  {
    icon: Target,
    title: 'Clear learning goals',
    description: 'Set target dates, track progress, and link goals directly to hands-on projects.',
  },
  {
    icon: FolderKanban,
    title: 'Focused project boards',
    description: 'Organize work across list and board views with priorities, notes, and due dates.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & secure by default',
    description: 'HttpOnly cookie sessions, rotating refresh tokens, and full account control.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center text-[var(--muted)]">
        Loading…
      </main>
    );
  }

  if (user) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="brand flex items-center gap-2 text-lg font-semibold">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
          {APP_NAME}
        </span>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/register">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="relative flex-1 overflow-hidden">
        <div className="hero-glow" aria-hidden />
        <div className="mx-auto flex w-full max-w-5xl flex-col justify-center px-6 pt-14 pb-20 sm:pt-20">
          <p className="brand animate-fade-up text-sm tracking-[0.28em] text-[var(--accent)] uppercase">
            Developer growth workspace
          </p>
          <h1 className="brand animate-fade-up mt-4 max-w-3xl text-5xl font-semibold tracking-tight sm:text-7xl">
            Learn with intention.
          </h1>
          <p
            className="animate-fade-up mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]"
            style={{ animationDelay: '70ms' }}
          >
            A calm workspace for developer growth — turn learning goals into projects, break them
            into actionable tasks, and track real progress in one place.
          </p>
          <div
            className="animate-fade-up mt-8 flex flex-wrap gap-3"
            style={{ animationDelay: '120ms' }}
          >
            <Button asChild size="lg">
              <Link href="/register">Create free account</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>

          <div
            className="animate-fade-up mt-16 grid gap-4 sm:grid-cols-3"
            style={{ animationDelay: '180ms' }}
          >
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="panel p-5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)]/15 text-[var(--accent)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" /> No clutter or noisy feeds
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" /> Fast keyboard-friendly UI
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" /> Self-hostable with Docker
            </span>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
