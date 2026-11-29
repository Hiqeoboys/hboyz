import { redirect } from 'next/navigation';
import { getAdminAuthState } from '@/lib/admin/auth';
import { AdminAccessDenied } from '@/components/admin/AdminAccessDenied';
import { AdminShell } from '@/components/admin/AdminShell';

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const auth = await getAdminAuthState();

  if (auth.status === 'unconfigured') {
    return (
      <main className="min-h-screen bg-obsidian flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-white/10 p-7">
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-sosCrimson">
            Server Misconfiguration
          </p>
          <h1 className="mt-2 text-xl font-extrabold text-frost">
            Supabase Belum Dikonfigurasi
          </h1>
          <p className="mt-2 text-sm text-slateMuted leading-relaxed">
            Lengkapi variabel <code className="font-mono text-frost">NEXT_PUBLIC_SUPABASE_URL</code>{' '}
            dan <code className="font-mono text-frost">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> sebelum membuka panel admin.
          </p>
        </div>
      </main>
    );
  }

  if (auth.status === 'unauthenticated') {
    redirect('/admin/login');
  }

  if (auth.status === 'forbidden') {
    return <AdminAccessDenied userEmail={auth.userEmail} role={auth.role} />;
  }

  return <AdminShell profile={auth.profile}>{children}</AdminShell>;
}
