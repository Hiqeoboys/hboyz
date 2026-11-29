import { redirect } from 'next/navigation';
import { getAdminAuthState } from '@/lib/admin/auth';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminAccessDenied } from '@/components/admin/AdminAccessDenied';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const auth = await getAdminAuthState();
  const params = await searchParams;

  if (auth.status === 'authorized') {
    redirect('/admin');
  }

  if (auth.status === 'forbidden') {
    return <AdminAccessDenied userEmail={auth.userEmail} role={auth.role} />;
  }

  return (
    <AdminLoginForm
      supabaseReady={isSupabaseConfigured()}
      initialError={params.error ?? null}
    />
  );
}
