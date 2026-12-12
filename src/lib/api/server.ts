import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';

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
  response.cookies.set(ACCESS_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  response.cookies.set(REFRESH_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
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
  let refreshedTokens: SessionTokens | undefined;

  if (!accessToken && refreshToken) {
    const refreshed = await refreshTokensWithApi(baseUrl, refreshToken);
    if (refreshed) {
      accessToken = refreshed.accessToken;
      refreshedTokens = refreshed;
    }
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const performRequest = async (token: string): Promise<Response> => {
    const headers = new Headers(init.headers);
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(`${baseUrl}${cleanPath}`, {
      ...init,
      headers,
      cache: 'no-store',
    });
  };

  let res = await performRequest(accessToken);

  if (res.status === 401 && refreshToken && !refreshedTokens) {
    const refreshed = await refreshTokensWithApi(baseUrl, refreshToken);
    if (refreshed) {
      refreshedTokens = refreshed;
      accessToken = refreshed.accessToken;
      res = await performRequest(accessToken);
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
