import { NextResponse } from 'next/server';
import { getServerApiBaseUrl } from '@/lib/api/server';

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
  const providerRaw = (requestUrl.searchParams.get('provider') ?? '').trim().toLowerCase();
  const nextRaw = requestUrl.searchParams.get('next') ?? '/langganan';
  const nextPath = SAFE_NEXT_PATH_REGEX.test(nextRaw) ? nextRaw : '/langganan';
  const failTarget = nextPath.startsWith('/admin')
    ? '/admin/login?error=api_unconfigured'
    : '/?error=auth_failed';

  if (providerRaw !== 'google' && providerRaw !== 'apple') {
    return NextResponse.json({ error: 'Provider OAuth tidak didukung.' }, { status: 400 });
  }

  const baseUrl = getServerApiBaseUrl();
  if (!baseUrl) {
    const res = NextResponse.redirect(`${origin}${failTarget}`);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  const redirectTarget = `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
  const oauthStartUrl = `${baseUrl}/v1/auth/oauth/start?provider=${encodeURIComponent(providerRaw)}&redirect_to=${encodeURIComponent(redirectTarget)}`;
  const response = NextResponse.redirect(oauthStartUrl);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
