import { NextResponse } from 'next/server';
import { generateCsrfToken } from '@/lib/api/bffSignature';
import {
  applyAdminCsrfCookie,
  applyAdminSessionCookie,
  verifyStrictOriginHeaders,
} from '@/lib/api/security';
import {
  applySessionCookies,
  createAdminSessionWithApi,
  getServerApiBaseUrl,
} from '@/lib/api/server';
import type { HiqeoUser } from '@/lib/api/types';

export async function POST(request: Request) {
  const originCheck = verifyStrictOriginHeaders(request.headers, request.url, {
    method: 'POST',
  });
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason }, { status: 403 });
  }

  const baseUrl = getServerApiBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      { error: 'HIQEO_API_BASE_URL belum dikonfigurasi di server.' },
      { status: 503 },
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  const email = (body.email ?? '').trim();
  const password = body.password ?? '';
  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email dan kata sandi wajib diisi.' },
      { status: 400 },
    );
  }

  try {
    const res = await fetch(`${baseUrl}/v1/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    });

    const data = (await res.json().catch(() => null)) as {
      accessToken?: string;
      refreshToken?: string;
      user?: HiqeoUser;
      message?: string;
    } | null;

    if (!res.ok || !data?.accessToken || !data?.refreshToken) {
      return NextResponse.json(
        { error: data?.message || 'Email atau kata sandi salah.' },
        { status: res.status || 401 },
      );
    }

    const isPrivileged =
      data.user?.role === 'admin' || data.user?.role === 'moderator';
    let mfaRequired = false;
    let mfaEnrolled = false;
    let adminSessionToken: string | undefined;
    let adminSessionTtl = 60 * 60 * 8;

    if (isPrivileged) {
      const adminSess = await createAdminSessionWithApi({
        accessToken: data.accessToken,
        cfAccessJwt: request.headers.get('cf-access-jwt-assertion'),
      });
      if (!adminSess.ok) {
        return NextResponse.json(
          { error: adminSess.errorMessage || 'Gagal menginisialisasi sesi admin aman.' },
          { status: 503 },
        );
      }
      adminSessionToken = adminSess.adminSessionToken;
      adminSessionTtl = adminSess.expiresInSec ?? adminSessionTtl;
      mfaRequired = Boolean(adminSess.mfaRequired && !adminSess.mfaVerified);
      mfaEnrolled = Boolean(adminSess.mfaEnrolled);
    }

    const response = NextResponse.json({
      ok: true,
      user: data.user ?? null,
      mfaRequired,
      mfaEnrolled,
    });
    response.headers.set('Cache-Control', 'no-store');
    applySessionCookies(response, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
    if (adminSessionToken) {
      applyAdminSessionCookie(response, adminSessionToken, adminSessionTtl);
      applyAdminCsrfCookie(response, generateCsrfToken(), adminSessionTtl);
    }
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Koneksi ke server autentikasi gagal.' },
      { status: 502 },
    );
  }
}
