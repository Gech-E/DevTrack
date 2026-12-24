import Link from 'next/link';
import type { Metadata } from 'next';
import { APP_NAME } from '@devtrack/shared';

import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
        <Link href="/" className="text-sm text-[var(--accent)] hover:underline">
          ← Back to {APP_NAME}
        </Link>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight">Terms of Service</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--foreground)]/90">
          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Using {APP_NAME}</h2>
            <p className="text-[var(--muted)]">
              {APP_NAME} is provided to help you organize personal learning goals, projects, and
              tasks. You are responsible for keeping your account credentials confidential and for
              all activity that occurs under your account.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Your content</h2>
            <p className="text-[var(--muted)]">
              You retain ownership of all projects, tasks, and notes you store in {APP_NAME}. You
              grant us permission solely to store, display, and back up that data to operate the
              service for you.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Acceptable use</h2>
            <p className="text-[var(--muted)]">
              Do not attempt to access other users&apos; accounts, bypass rate limits, disrupt the
              service, or store unlawful content.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Availability & termination</h2>
            <p className="text-[var(--muted)]">
              We strive to keep the service reliable but provide it on an &ldquo;as is&rdquo; basis
              without warranties. You may stop using the service and delete your account at any time
              from Settings.
            </p>
          </section>

          <section className="panel space-y-2 p-6">
            <h2 className="text-lg font-semibold">Contact</h2>
            <p className="text-[var(--muted)]">
              {contactEmail ? (
                <>
                  Questions about these terms? Contact{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[var(--accent)] hover:underline"
                  >
                    {contactEmail}
                  </a>
                  .
                </>
              ) : (
                'Contact the operator of this DevTrack instance for terms inquiries.'
              )}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
