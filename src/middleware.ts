import { NextResponse, type NextRequest } from 'next/server';
import { generateCsrfToken } from '@/lib/api/bffSignature';
import { buildCspHeader } from '@/lib/api/csp';
import {
  ADMIN_CSRF_COOKIE,
  applyAdminCsrfCookie,
  verifyStrictOriginHeaders,
} from '@/lib/api/security';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  applySessionCookies,
  getServerApiBaseUrl,
  refreshTokensWithApi,
} from '@/lib/api/server';

function applySecurityHeaders(response: NextResponse, csp: string): void {
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=63072000; includeSubDomains; preload',
  );
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const csp = buildCspHeader();

  // Strip spoofed internal middleware header (defense-in-depth)
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('x-middleware-subrequest');

  const isAdminPath = pathname.startsWith('/admin') || pathname.startsWith('/api/admin');
  const isAdminApiPath = pathname.startsWith('/api/admin');

  // Enforce strict Origin/Referer early on mutating admin API routes
  if (
    isAdminApiPath &&
    request.method !== 'GET' &&
    request.method !== 'HEAD' &&
    request.method !== 'OPTIONS'
  ) {
    const originCheck = verifyStrictOriginHeaders(request.headers, request.url, {
      method: request.method,
    });
    if (!originCheck.ok) {
      const denied = NextResponse.json(
        { error: originCheck.reason },
        { status: 403 },
      );
      applySecurityHeaders(denied, csp);
      return denied;
    }
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  applySecurityHeaders(response, csp);

  if (isAdminPath) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!request.cookies.get(ADMIN_CSRF_COOKIE)?.value) {
      applyAdminCsrfCookie(response, generateCsrfToken());
    }
  }

  // Refresh short-lived access token seamlessly on admin/auth routes
  const needsSessionRefresh =
    isAdminPath || pathname.startsWith('/auth');
  if (needsSessionRefresh) {
    const baseUrl = getServerApiBaseUrl();
    if (baseUrl) {
      const accessToken = request.cookies.get(ACCESS_COOKIE)?.value?.trim();
      const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value?.trim();
      if (!accessToken && refreshToken) {
        const refreshed = await refreshTokensWithApi(baseUrl, refreshToken);
        if (refreshed) {
          applySessionCookies(response, refreshed);
        }
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Apply CSP & security headers to all routes except static assets and Sentry tunnel (/monitoring).
     */
    {
      source: '/((?!_next/static|_next/image|monitoring|favicon\\.ico|favicon\\.png|icon-.*\\.png|apple-touch-icon\\.png|manifest\\.json|robots\\.txt|sitemap\\.xml).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
