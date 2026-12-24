import { Suspense } from 'react';
import type { Metadata } from 'next';

import { ResetPasswordForm } from '@/features/auth/reset-password-form';

export const metadata: Metadata = {
  title: 'Reset password',
};

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
