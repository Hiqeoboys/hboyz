import { NextResponse, type NextRequest } from 'next/server';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  applySessionCookies,
  getServerApiBaseUrl,
  refreshTokensWithApi,
} from '@/lib/api/server';

export async function middleware(request: NextRequest) {
  const baseUrl = getServerApiBaseUrl();
  if (!baseUrl) {
    return NextResponse.next({ request });
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value?.trim();
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value?.trim();
  const response = NextResponse.next({ request });

  if (!accessToken && refreshToken) {
    const refreshed = await refreshTokensWithApi(baseUrl, refreshToken);
    if (refreshed) {
      applySessionCookies(response, refreshed);
    }
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/auth/:path*'],
};
