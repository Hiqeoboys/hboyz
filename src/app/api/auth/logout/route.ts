import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  clearAdminCookies,
  verifyStrictOriginHeaders,
} from '@/lib/api/security';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  getServerApiBaseUrl,
  revokeAdminSessionWithApi,
} from '@/lib/api/server';

export async function POST(request: Request) {
  const originCheck = verifyStrictOriginHeaders(request.headers, request.url, {
    method: 'POST',
  });
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason }, { status: 403 });
  }

  const baseUrl = getServerApiBaseUrl();
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value?.trim();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value?.trim();
  const adminSessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value?.trim();

  if (adminSessionToken) {
    await revokeAdminSessionWithApi({
      adminSessionToken,
      accessToken,
      cfAccessJwt: request.headers.get('cf-access-jwt-assertion'),
    });
  }

  if (baseUrl && refreshToken) {
    await fetch(`${baseUrl}/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => {});
  }

  const response = NextResponse.json({ ok: true });
  response.headers.set('Cache-Control', 'no-store');
  clearSessionCookies(response);
  clearAdminCookies(response);
  return response;
}
