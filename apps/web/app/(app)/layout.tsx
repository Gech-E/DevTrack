import { AppHeader, RequireAuth } from '@/components/app-shell';
import { SiteFooter } from '@/components/site-footer';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <div className="flex min-h-screen flex-col">
        <AppHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </RequireAuth>
  );
}
