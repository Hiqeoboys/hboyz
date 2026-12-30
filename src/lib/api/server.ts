import { cookies, headers as nextHeaders } from 'next/headers';
import type { NextResponse } from 'next/server';
import { signBffRequest } from './bffSignature';
import { ADMIN_SESSION_COOKIE } from './security';

export const ACCESS_COOKIE = 'hiqeo_access_token';
export const REFRESH_COOKIE = 'hiqeo_refresh_token';

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ServerApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage?: string;
  errorCode?: string;
  refreshedTokens?: SessionTokens;
}

export function getServerApiBaseUrl(): string {
  const raw = (
    process.env.HIQEO_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  if (!raw || raw.includes('YOUR_')) return '';
  return raw;
}

export function getBffHmacSecret(): string {
  const raw = (process.env.BFF_HMAC_SECRET || '').trim();
  if (!raw || raw.startsWith('change_me')) return '';
  return raw;
}

export function isServerApiConfigured(): boolean {
  return getServerApiBaseUrl().length > 0;
}

export function applySessionCookies(response: NextResponse, tokens: SessionTokens): void {
  const isProd = process.env.NODE_ENV === 'production';
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 60 * 60,
  });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookies(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === 'production';
  response.cookies.set(ACCESS_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 0,
  });
  response.cookies.set(REFRESH_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 0,
  });
}

export async function refreshTokensWithApi(
  baseUrl: string,
  refreshToken: string,
): Promise<SessionTokens | null> {
  try {
    const res = await fetch(`${baseUrl}/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Partial<SessionTokens>;
    if (json.accessToken && json.refreshToken) {
      return {
        accessToken: json.accessToken,
        refreshToken: json.refreshToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function buildSignedAdminHeaders(input: {
  method: string;
  pathWithQuery: string;
  bodyText?: string;
  accessToken?: string;
  adminSessionToken?: string;
  cfAccessJwt?: string | null;
}): Promise<{ ok: true; headers: Headers } | { ok: false; message: string }> {
  const secret = getBffHmacSecret();
  if (!secret && process.env.NODE_ENV === 'production') {
    return {
      ok: false,
      message: 'BFF_HMAC_SECRET belum dikonfigurasi di server Next.js.',
    };
  }

  const out = new Headers({ Accept: 'application/json' });
  if (input.bodyText !== undefined && input.bodyText.length > 0) {
    out.set('Content-Type', 'application/json');
  }
  if (input.accessToken) {
    out.set('Authorization', `Bearer ${input.accessToken}`);
  }
  if (input.adminSessionToken) {
    out.set('X-Hiqeo-Admin-Session', input.adminSessionToken);
  }
  if (input.cfAccessJwt) {
    out.set('Cf-Access-Jwt-Assertion', input.cfAccessJwt);
  }
  if (secret) {
    const sigHeaders = await signBffRequest({
      method: input.method,
      pathWithQuery: input.pathWithQuery,
      body: input.bodyText ?? '',
      secret,
    });
    out.set('X-Hiqeo-Timestamp', sigHeaders['X-Hiqeo-Timestamp']);
    out.set('X-Hiqeo-Nonce', sigHeaders['X-Hiqeo-Nonce']);
    out.set('X-Hiqeo-Signature', sigHeaders['X-Hiqeo-Signature']);
  }

  return { ok: true, headers: out };
}

export async function createAdminSessionWithApi(input: {
  accessToken: string;
  cfAccessJwt?: string | null;
}): Promise<{
  ok: boolean;
  adminSessionToken?: string;
  expiresInSec?: number;
  mfaRequired?: boolean;
  mfaVerified?: boolean;
  mfaEnrolled?: boolean;
  errorMessage?: string;
}> {
  const baseUrl = getServerApiBaseUrl();
  if (!baseUrl) {
    return { ok: false, errorMessage: 'HIQEO_API_BASE_URL belum dikonfigurasi.' };
  }
  const path = '/v1/admin/auth/session';
  const bodyText = JSON.stringify({});
  const signed = await buildSignedAdminHeaders({
    method: 'POST',
    pathWithQuery: path,
    bodyText,
    accessToken: input.accessToken,
    cfAccessJwt: input.cfAccessJwt,
  });
  if (!signed.ok) {
    return { ok: false, errorMessage: signed.message };
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: signed.headers,
      body: bodyText,
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => null)) as {
      adminSessionToken?: string;
      expiresInSec?: number;
      mfaRequired?: boolean;
      mfaVerified?: boolean;
      mfaEnrolled?: boolean;
      message?: string;
    } | null;
    if (!res.ok || !json?.adminSessionToken) {
      return {
        ok: false,
        errorMessage: json?.message || `HTTP ${res.status}`,
      };
    }
    return {
      ok: true,
      adminSessionToken: json.adminSessionToken,
      expiresInSec: json.expiresInSec ?? 60 * 60 * 8,
      mfaRequired: Boolean(json.mfaRequired),
      mfaVerified: Boolean(json.mfaVerified),
      mfaEnrolled: Boolean(json.mfaEnrolled),
    };
  } catch {
    return { ok: false, errorMessage: 'Gagal membuat sesi admin pada server API.' };
  }
}

export async function revokeAdminSessionWithApi(input: {
  adminSessionToken: string;
  accessToken?: string;
  cfAccessJwt?: string | null;
}): Promise<void> {
  const baseUrl = getServerApiBaseUrl();
  if (!baseUrl || !input.adminSessionToken) return;
  const path = '/v1/admin/auth/logout';
  const bodyText = JSON.stringify({});
  const signed = await buildSignedAdminHeaders({
    method: 'POST',
    pathWithQuery: path,
    bodyText,
    accessToken: input.accessToken,
    adminSessionToken: input.adminSessionToken,
    cfAccessJwt: input.cfAccessJwt,
  });
  if (!signed.ok) return;

  await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: signed.headers,
    body: bodyText,
    cache: 'no-store',
  }).catch(() => {});
}

/** A rejected MFA code is also a 401. Retrying it would use up two attempts and rotate the tokens. */
async function isMfaRejection(res: Response): Promise<boolean> {
  const body = (await res.clone().json().catch(() => null)) as { code?: string } | null;
  return Boolean(body?.code?.startsWith('MFA_'));
}

export async function serverApiFetch<T = Record<string, unknown>>(
  path: string,
  init: RequestInit = {},
): Promise<ServerApiResult<T>> {
  const baseUrl = getServerApiBaseUrl();
  if (!baseUrl) {
    return {
      ok: false,
      status: 503,
      data: null,
      errorMessage: 'HIQEO_API_BASE_URL belum dikonfigurasi.',
    };
  }

  const cookieStore = await cookies();
  let accessToken = cookieStore.get(ACCESS_COOKIE)?.value?.trim() || '';
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value?.trim() || '';
  const adminSessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value?.trim() || '';
  let refreshedTokens: SessionTokens | undefined;

  if (!accessToken && refreshToken) {
    const refreshed = await refreshTokensWithApi(baseUrl, refreshToken);
    if (refreshed) {
      accessToken = refreshed.accessToken;
      refreshedTokens = refreshed;
    }
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const isAdminApiPath =
    cleanPath.startsWith('/v1/admin') || cleanPath.startsWith('/api/admin');
  const method = (init.method ?? 'GET').toUpperCase();
  const bodyText = typeof init.body === 'string' ? init.body : '';

  let cfAccessJwt: string | null = null;
  if (isAdminApiPath) {
    try {
      const reqHeaders = await nextHeaders();
      cfAccessJwt = reqHeaders.get('cf-access-jwt-assertion');
    } catch {
      cfAccessJwt = null;
    }
  }

  const performRequest = async (token: string): Promise<Response | { configError: string }> => {
    const headers = new Headers(init.headers);
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    if (isAdminApiPath) {
      const secret = getBffHmacSecret();
      if (!secret && process.env.NODE_ENV === 'production') {
        return { configError: 'BFF_HMAC_SECRET belum dikonfigurasi di server Next.js.' };
      }
      if (adminSessionToken && !headers.has('X-Hiqeo-Admin-Session')) {
        headers.set('X-Hiqeo-Admin-Session', adminSessionToken);
      }
      if (cfAccessJwt && !headers.has('Cf-Access-Jwt-Assertion')) {
        headers.set('Cf-Access-Jwt-Assertion', cfAccessJwt);
      }
      if (secret) {
        const sigHeaders = await signBffRequest({
          method,
          pathWithQuery: cleanPath,
          body: bodyText,
          secret,
        });
        headers.set('X-Hiqeo-Timestamp', sigHeaders['X-Hiqeo-Timestamp']);
        headers.set('X-Hiqeo-Nonce', sigHeaders['X-Hiqeo-Nonce']);
        headers.set('X-Hiqeo-Signature', sigHeaders['X-Hiqeo-Signature']);
      }
    }

    return fetch(`${baseUrl}${cleanPath}`, {
      ...init,
      method,
      headers,
      cache: 'no-store',
    });
  };

  let res = await performRequest(accessToken);
  if ('configError' in res) {
    return {
      ok: false,
      status: 503,
      data: null,
      errorMessage: res.configError,
      errorCode: 'BFF_NOT_CONFIGURED',
    };
  }

  if (res.status === 401 && refreshToken && !refreshedTokens && !(await isMfaRejection(res))) {
    const refreshed = await refreshTokensWithApi(baseUrl, refreshToken);
    if (refreshed) {
      refreshedTokens = refreshed;
      accessToken = refreshed.accessToken;
      const retried = await performRequest(accessToken);
      if ('configError' in retried) {
        return {
          ok: false,
          status: 503,
          data: null,
          errorMessage: retried.configError,
          errorCode: 'BFF_NOT_CONFIGURED',
        };
      }
      res = retried;
    }
  }

  if (refreshedTokens) {
    try {
      const isProd = process.env.NODE_ENV === 'production';
      cookieStore.set(ACCESS_COOKIE, refreshedTokens.accessToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/',
        maxAge: 60 * 60,
      });
      cookieStore.set(REFRESH_COOKIE, refreshedTokens.refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    } catch {
      // Server Components cannot mutate response cookies directly.
    }
  }

  let parsed: unknown = null;
  try {
    const text = await res.text();
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const errBody = parsed as { message?: string; error?: string; code?: string } | null;
    return {
      ok: false,
      status: res.status,
      data: (parsed as T | null) ?? null,
      errorMessage: errBody?.message || errBody?.error || `HTTP ${res.status}`,
      errorCode: errBody?.code,
      refreshedTokens,
    };
  }

  return {
    ok: true,
    status: res.status,
    data: parsed as T,
    refreshedTokens,
  };
}
