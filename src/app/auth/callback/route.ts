import { NextResponse } from 'next/server';
import { generateCsrfToken } from '@/lib/api/bffSignature';
import { applyAdminCsrfCookie, applyAdminSessionCookie } from '@/lib/api/security';
import {
  applySessionCookies,
  createAdminSessionWithApi,
  getServerApiBaseUrl,
} from '@/lib/api/server';

const SAFE_NEXT_PATH_REGEX = /^\/(?!\/)[a-zA-Z0-9/_-]*$/;

function buildSameOriginBounceHtml(targetPath: string): string {
  const safePath = SAFE_NEXT_PATH_REGEX.test(targetPath) ? targetPath : '/admin';
  const jsTarget = JSON.stringify(safePath);
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="refresh" content="0;url=${safePath}">
  <title>Mengalihkan ke Hiqeo...</title>
  <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0d12;color:#f3f5f8;font-family:system-ui,-apple-system,sans-serif;font-size:14px}a{color:#38bdf8}</style>
</head>
<body>
  <p>Menyiapkan sesi aman... <a href="${safePath}">Lanjutkan</a></p>
  <script>window.location.replace(${jsTarget});</script>
</body>
</html>`;
}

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
      user?: { role?: string };
    };
    if (!tokens.accessToken || !tokens.refreshToken) {
      return NextResponse.redirect(`${origin}${failTarget}`);
    }

    const isPrivileged =
      tokens.user?.role === 'admin' ||
      tokens.user?.role === 'moderator';
    let adminSessionToken: string | null = null;
    let adminSessionTtl = 60 * 60 * 8;

    if (isPrivileged) {
      const adminSess = await createAdminSessionWithApi({
        accessToken: tokens.accessToken,
        cfAccessJwt: request.headers.get('cf-access-jwt-assertion'),
      });
      if (adminSess.ok && adminSess.adminSessionToken) {
        adminSessionToken = adminSess.adminSessionToken;
        adminSessionTtl = adminSess.expiresInSec ?? adminSessionTtl;
      } else if (nextPath.startsWith('/admin')) {
        const errCode = adminSess.errorMessage?.includes('BFF_HMAC_SECRET')
          ? 'bff_unconfigured'
          : 'auth_failed';
        return NextResponse.redirect(`${origin}/admin/login?error=${errCode}`);
      }
    }

    // Break the cross-site OAuth redirect chain before navigating to /admin so browsers
    // attach SameSite=Strict __Host-hiqeo_admin_session cookies on the immediate next request.
    const response = adminSessionToken
      ? new NextResponse(buildSameOriginBounceHtml(nextPath), {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        })
      : NextResponse.redirect(`${origin}${nextPath}`);

    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applySessionCookies(response, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    if (adminSessionToken) {
      applyAdminSessionCookie(response, adminSessionToken, adminSessionTtl);
      applyAdminCsrfCookie(response, generateCsrfToken(), adminSessionTtl);
    }

    return response;
  } catch {
    return NextResponse.redirect(`${origin}${failTarget}`);
  }
}
