import type { NextResponse } from 'next/server';
import { constantTimeEqual } from './bffSignature';

const IS_PROD = process.env.NODE_ENV === 'production';

export const ADMIN_SESSION_COOKIE = IS_PROD
  ? '__Host-hiqeo_admin_session'
  : 'hiqeo_admin_session';
export const ADMIN_CSRF_COOKIE = IS_PROD
  ? '__Host-hiqeo_admin_csrf'
  : 'hiqeo_admin_csrf';
export const ADMIN_CSRF_HEADER = 'x-hiqeo-csrf';

export function resolveAllowedSiteOrigins(requestUrl?: string): Set<string> {
  const origins = new Set<string>();
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];

  for (const raw of candidates) {
    if (!raw?.trim()) continue;
    try {
      const parsed = new URL(raw.trim());
      if (
        parsed.protocol === 'https:' ||
        (!IS_PROD && parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
      ) {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed env origin
    }
  }

  if (requestUrl) {
    try {
      const parsed = new URL(requestUrl);
      origins.add(parsed.origin);
    } catch {
      // Ignore malformed request URL
    }
  }

  if (!IS_PROD) {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
    origins.add('http://localhost:3001');
  }

  return origins;
}

export function verifyStrictOriginHeaders(
  hdrs: Headers,
  requestUrl?: string,
  opts: { allowMissingOriginOnSafeMethod?: boolean; method?: string } = {},
): { ok: true } | { ok: false; reason: string } {
  const secFetchSite = (hdrs.get('sec-fetch-site') ?? '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return { ok: false, reason: 'Cross-site request ditolak (Sec-Fetch-Site).' };
  }

  const allowed = resolveAllowedSiteOrigins(requestUrl);
  // Never trust client-spoofable X-Forwarded-Host; only allow direct Host header as fallback when no explicit site origin is configured.
  if (allowed.size === 0) {
    const host = (hdrs.get('host') || '').trim();
    const proto = IS_PROD ? 'https' : 'http';
    if (host) {
      try {
        allowed.add(new URL(`${proto}://${host}`).origin);
      } catch {
        // ignore invalid host header
      }
    }
  }

  const originHeader = hdrs.get('origin')?.trim();
  if (originHeader) {
    if (originHeader === 'null' || !allowed.has(originHeader)) {
      return { ok: false, reason: 'Header Origin tidak sesuai domain resmi.' };
    }
    return { ok: true };
  }

  const refererHeader = hdrs.get('referer')?.trim();
  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (!allowed.has(refOrigin)) {
        return { ok: false, reason: 'Header Referer tidak sesuai domain resmi.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Header Referer tidak valid.' };
    }
  }

  const method = (opts.method ?? 'POST').toUpperCase();
  if (opts.allowMissingOriginOnSafeMethod && (method === 'GET' || method === 'HEAD')) {
    return { ok: true };
  }

  return { ok: false, reason: 'Header Origin atau Referer wajib disertakan.' };
}

export function readCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function verifyCsrfDoubleSubmit(request: Request): { ok: true } | { ok: false; reason: string } {
  const originCheck = verifyStrictOriginHeaders(request.headers, request.url, {
    method: request.method,
  });
  if (!originCheck.ok) return originCheck;

  const headerToken = request.headers.get(ADMIN_CSRF_HEADER)?.trim() ?? '';
  const cookieToken =
    readCookieFromHeader(request.headers.get('cookie'), ADMIN_CSRF_COOKIE)?.trim() ?? '';

  if (headerToken.length < 32 || cookieToken.length < 32) {
    return { ok: false, reason: 'Token CSRF tidak ditemukan atau tidak valid.' };
  }
  if (!constantTimeEqual(headerToken, cookieToken)) {
    return { ok: false, reason: 'Verifikasi token CSRF gagal.' };
  }
  return { ok: true };
}

export function applyAdminSessionCookie(
  response: NextResponse,
  sessionToken: string,
  maxAgeSec = 60 * 60 * 8,
): void {
  response.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: maxAgeSec,
  });
}

export function applyAdminCsrfCookie(
  response: NextResponse,
  csrfToken: string,
  maxAgeSec = 60 * 60 * 8,
): void {
  response.cookies.set(ADMIN_CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: maxAgeSec,
  });
}

export function clearAdminCookies(response: NextResponse): void {
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  response.cookies.set(ADMIN_CSRF_COOKIE, '', {
    httpOnly: false,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
}
