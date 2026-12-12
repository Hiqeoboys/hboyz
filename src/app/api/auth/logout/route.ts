import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  REFRESH_COOKIE,
  clearSessionCookies,
  getServerApiBaseUrl,
} from '@/lib/api/server';

export async function POST() {
  const baseUrl = getServerApiBaseUrl();
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value?.trim();

  if (baseUrl && refreshToken) {
    await fetch(`${baseUrl}/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => {});
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
