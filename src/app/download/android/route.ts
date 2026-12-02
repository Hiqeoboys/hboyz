import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const apkUrl = (process.env.NEXT_PUBLIC_ANDROID_APK_URL ?? '').trim();

  if (apkUrl) {
    try {
      const parsed = new URL(apkUrl);
      const isAllowedProtocol =
        parsed.protocol === 'https:' ||
        (process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:');

      if (isAllowedProtocol) {
        // Temporary 307 + no-store so browsers never cache outdated APK release links.
        return NextResponse.redirect(parsed.toString(), {
          status: 307,
          headers: {
            'Cache-Control': 'no-store',
          },
        });
      }
    } catch {
      // Fall through to friendly fallback page if env URL is malformed.
    }
  }

  return NextResponse.redirect(new URL('/unduh?apk=belum-tersedia', request.url), {
    status: 307,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
