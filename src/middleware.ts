import { NextResponse, type NextRequest } from 'next/server';
import { generateCspNonce, generateCsrfToken } from '@/lib/api/bffSignature';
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

function resolveOrigin(rawUrl: string | undefined, fallback: string): string {
  if (!rawUrl?.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || (process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:')) {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }
  return fallback;
}

function buildNonceCsp(nonce: string): string {
  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.HIQEO_API_BASE_URL ||
    'https://api.hiqeo.com';
  const apiOrigin = resolveOrigin(apiBase, 'https://api.hiqeo.com');
  const apiWsOrigin = apiOrigin.replace(/^http/, 'ws');
  const r2Origin = resolveOrigin(
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_PUBLIC_BASE_URL,
    'https://cdn.hiqeo.app',
  );

  // Also permit public R2 custom download host if configured via NEXT_PUBLIC_ANDROID_APK_URL
  let extraConnect = '';
  const apkUrl = process.env.NEXT_PUBLIC_ANDROID_APK_URL?.trim();
  if (apkUrl) {
    try {
      const apkOrigin = new URL(apkUrl).origin;
      if (apkOrigin !== r2Origin && apkOrigin.startsWith('https://')) {
        extraConnect = ` ${apkOrigin}`;
      }
    } catch {
      // ignore invalid apk url
    }
  }

  const sentryConnect = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()
    ? ' https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io'
    : '';

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `img-src 'self' data: blob: ${r2Origin}`,
    `connect-src 'self' ${apiOrigin} ${apiWsOrigin} ${r2Origin}${extraConnect}${sentryConnect}`,
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
  ];

  if (process.env.NODE_ENV === 'production') {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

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
  const nonce = generateCspNonce();
  const csp = buildNonceCsp(nonce);

  // Strip spoofed internal headers and propagate fresh per-request CSP nonce
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('x-middleware-subrequest');
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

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
     * Apply CSP nonce & security headers to all routes except static assets and Sentry tunnel (/monitoring).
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
