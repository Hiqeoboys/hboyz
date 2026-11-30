import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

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
  const code = requestUrl.searchParams.get('code');
  const nextRaw = requestUrl.searchParams.get('next') ?? '/langganan';
  const nextPath = SAFE_NEXT_PATH_REGEX.test(nextRaw) ? nextRaw : '/langganan';

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        const failTarget = nextPath.startsWith('/admin')
          ? '/admin/login?error=auth_failed'
          : '/?error=auth_failed';
        return NextResponse.redirect(`${origin}${failTarget}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}${nextPath}`);
}
