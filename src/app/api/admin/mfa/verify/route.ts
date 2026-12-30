import { NextResponse } from 'next/server';
import { generateCsrfToken } from '@/lib/api/bffSignature';
import {
  applyAdminCsrfCookie,
  applyAdminSessionCookie,
  verifyCsrfDoubleSubmit,
} from '@/lib/api/security';
import { serverApiFetch } from '@/lib/api/server';

/** 401 codes that mean the sign-in itself is gone, so no MFA code can succeed. */
const SESSION_ENDED_CODES = new Set([
  'AUTH_REQUIRED',
  'ACCOUNT_NOT_FOUND',
  'SESSION_REVOKED',
  'INVALID_OR_EXPIRED_TOKEN',
  'ADMIN_SESSION_REQUIRED',
]);

export async function POST(request: Request) {
  const csrf = verifyCsrfDoubleSubmit(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason }, { status: 403 });
  }

  let body: { code?: string; method?: 'totp' | 'passkey' };
  try {
    body = (await request.json()) as { code?: string; method?: 'totp' | 'passkey' };
  } catch {
    return NextResponse.json({ error: 'Payload verifikasi MFA tidak valid.' }, { status: 400 });
  }

  const code = (body.code ?? '').trim();
  const method = body.method === 'passkey' ? 'passkey' : 'totp';
  if (method === 'totp' && !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: 'Kode TOTP harus terdiri dari 6 digit angka.' },
      { status: 400 },
    );
  }

  const res = await serverApiFetch<{
    ok?: boolean;
    mfaVerified?: boolean;
    adminSessionToken?: string;
    expiresInSec?: number;
    message?: string;
  }>('/v1/admin/auth/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ code, method }),
  });

  if (!res.ok || !res.data?.mfaVerified) {
    return NextResponse.json(
      {
        error: res.data?.message || res.errorMessage || 'Kode MFA tidak valid.',
        sessionEnded: SESSION_ENDED_CODES.has(res.errorCode ?? ''),
      },
      { status: res.status || 401 },
    );
  }

  const response = NextResponse.json({ ok: true, mfaVerified: true });
  response.headers.set('Cache-Control', 'no-store');
  if (res.data.adminSessionToken) {
    applyAdminSessionCookie(response, res.data.adminSessionToken, res.data.expiresInSec ?? 60 * 60 * 8);
  }
  applyAdminCsrfCookie(response, generateCsrfToken());
  return response;
}
