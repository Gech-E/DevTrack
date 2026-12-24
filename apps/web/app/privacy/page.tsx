import Link from 'next/link';
import type { Metadata } from 'next';
import { APP_NAME } from '@devtrack/shared';

import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
        <Link href="/" className="text-sm text-[var(--accent)] hover:underline">
          ← Back to {APP_NAME}
        </Link>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight">Privacy Policy</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--foreground)]/90">
          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">What we collect</h2>
            <p className="text-[var(--muted)]">
              {APP_NAME} stores only the information needed to run your account and workspace: your
              name, email address, securely hashed password (bcrypt), and the projects, tasks, and
              learning goals you create.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Cookies & sessions</h2>
            <p className="text-[var(--muted)]">
              We use strictly necessary <code>httpOnly</code> cookies to keep you signed in and
              rotate refresh tokens securely. We do not use third-party advertising cookies or
              cross-site tracking.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">How we protect your data</h2>
            <p className="text-[var(--muted)]">
              Passwords are never stored in plain text. Refresh and password-reset tokens are stored
              only as SHA-256 hashes. Every project, task, and learning goal query is scoped to your
              authenticated account.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Deleting your data</h2>
            <p className="text-[var(--muted)]">
              You can permanently delete your account and all associated projects, tasks, learning
              goals, and active sessions at any time from your account settings page.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Contact</h2>
            <p className="text-[var(--muted)]">
              {contactEmail ? (
                <>
                  Questions about privacy? Reach us at{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[var(--accent)] hover:underline"
                  >
                    {contactEmail}
                  </a>
                  .
                </>
              ) : (
                'Contact the operator of this DevTrack instance for privacy inquiries.'
              )}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
