import { NextResponse } from 'next/server';
import { applySessionCookies, getServerApiBaseUrl } from '@/lib/api/server';

const SAFE_NEXT_PATH_REGEX = /^\/(?!\/)[a-zA-Z0-9/_-]*$/;

function resolveCanonicalOrigin(requestUrl: URL): string {
  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? '';
  if (rawSiteUrl) {
    try {
      const parsed = new URL(rawSiteUrl);
      if (
        parsed.protocol === 'https:' ||
        (parsed.protocol === 'http:' && parsed.hostname === 'localhost')
      ) {
        return parsed.origin;
      }
    } catch {
      // Fall back to requestUrl origin below
    }
  }
  return requestUrl.origin;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = resolveCanonicalOrigin(requestUrl);
  const code = requestUrl.searchParams.get('code')?.trim() ?? '';
  const nextRaw = requestUrl.searchParams.get('next') ?? '/langganan';
  const nextPath = SAFE_NEXT_PATH_REGEX.test(nextRaw) ? nextRaw : '/langganan';
  const failTarget = nextPath.startsWith('/admin')
    ? '/admin/login?error=auth_failed'
    : '/?error=auth_failed';

  const baseUrl = getServerApiBaseUrl();
  if (!code || !baseUrl) {
    return NextResponse.redirect(`${origin}${failTarget}`);
  }

  try {
    const exchangeRes = await fetch(`${baseUrl}/v1/auth/oauth/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
      cache: 'no-store',
    });

    if (!exchangeRes.ok) {
      return NextResponse.redirect(`${origin}${failTarget}`);
    }

    const tokens = (await exchangeRes.json()) as {
      accessToken?: string;
      refreshToken?: string;
    };
    if (!tokens.accessToken || !tokens.refreshToken) {
      return NextResponse.redirect(`${origin}${failTarget}`);
    }

    const response = NextResponse.redirect(`${origin}${nextPath}`);
    applySessionCookies(response, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    return response;
  } catch {
    return NextResponse.redirect(`${origin}${failTarget}`);
  }
}
