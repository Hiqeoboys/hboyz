import { redirect } from 'next/navigation';
import { getAdminAuthState } from '@/lib/admin/auth';
import { getBffHmacSecret, isServerApiConfigured } from '@/lib/api/server';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminAccessDenied } from '@/components/admin/AdminAccessDenied';
import { AdminMfaGate } from '@/components/admin/AdminMfaGate';

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  auth_failed: 'Autentikasi OAuth gagal. Silakan coba masuk lagi.',
  session_expired: 'Sesi admin telah berakhir. Silakan masuk kembali.',
  unauthorized: 'Sesi tidak valid. Masuk menggunakan akun operasional resmi.',
  forbidden: 'Akun Anda tidak memiliki izin akses panel operasional.',
  api_unconfigured: 'Konfigurasi HIQEO_API_BASE_URL pada server belum aktif.',
  bff_unconfigured: 'Konfigurasi BFF_HMAC_SECRET pada server belum lengkap.',
};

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

  if (auth.status === 'mfa_required') {
    return (
      <AdminMfaGate
        userEmail={auth.user.email}
        mfaEnrolled={auth.mfaEnrolled}
      />
    );
  }

  if (auth.status === 'forbidden') {
    return <AdminAccessDenied userEmail={auth.userEmail} role={auth.role} />;
  }

  const rawCode = typeof params.error === 'string' ? params.error.trim().toLowerCase() : '';
  const initialError = LOGIN_ERROR_MESSAGES[rawCode] ?? null;
  const serverApiReady = isServerApiConfigured();
  const bffSecretReady =
    process.env.NODE_ENV !== 'production' || getBffHmacSecret().length > 0;

  return (
    <AdminLoginForm
      apiReady={serverApiReady && bffSecretReady}
      missingBffSecret={serverApiReady && !bffSecretReady}
      initialError={initialError}
    />
  );
}
