/**
 * Shared Content-Security-Policy builder used by both `next.config.ts` and `src/middleware.ts`.
 * Kept dependency-free so it runs identically in Node.js (build/server) and Next.js Edge Middleware.
 *
 * Uses explicit host allowlisting (without `'nonce-...'` or `'strict-dynamic'`) so statically
 * prerendered (SSG/ISR) App Router pages, Next.js inline hydration scripts, Google OAuth, and
 * Sentry Replay work reliably with zero console violations while still blocking `'unsafe-eval'`,
 * untrusted script hosts, framing, and object embeds.
 */

const DEFAULT_API_ORIGIN = 'https://api.hiqeo.com';
const DEFAULT_R2_ORIGIN = 'https://cdn.hiqeo.app';

function parseAllowedOrigin(rawUrl: string | undefined, isProd: boolean): string | null {
  if (!rawUrl?.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || (!isProd && parsed.protocol === 'http:')) {
      return parsed.origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function buildCspHeader(options?: { isProd?: boolean }): string {
  const isProd = options?.isProd ?? process.env.NODE_ENV === 'production';

  const apiHttpOrigins = new Set<string>([DEFAULT_API_ORIGIN]);
  for (const candidate of [
    process.env.NEXT_PUBLIC_API_BASE_URL,
    process.env.HIQEO_API_BASE_URL,
  ]) {
    const parsed = parseAllowedOrigin(candidate, isProd);
    if (parsed) {
      apiHttpOrigins.add(parsed);
    }
  }

  const apiWsOrigins = new Set<string>();
  for (const origin of apiHttpOrigins) {
    apiWsOrigins.add(origin.replace(/^http/, 'ws'));
  }

  const r2Origin =
    parseAllowedOrigin(
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_PUBLIC_BASE_URL,
      true,
    ) ?? DEFAULT_R2_ORIGIN;

  const extraConnectOrigins = new Set<string>();
  const apkOrigin = parseAllowedOrigin(process.env.NEXT_PUBLIC_ANDROID_APK_URL, true);
  if (apkOrigin && apkOrigin !== r2Origin) {
    extraConnectOrigins.add(apkOrigin);
  }

  const imgSources = [
    "'self'",
    'data:',
    'blob:',
    ...apiHttpOrigins,
    r2Origin,
    'https://*.googleusercontent.com',
    'https://accounts.google.com',
  ];

  const connectSources = [
    "'self'",
    ...apiHttpOrigins,
    ...apiWsOrigins,
    r2Origin,
    ...extraConnectOrigins,
    'https://accounts.google.com',
    'https://apis.google.com',
    'https://*.ingest.sentry.io',
    'https://*.ingest.us.sentry.io',
    'https://*.ingest.de.sentry.io',
  ];

  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com https://apis.google.com",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    `img-src ${imgSources.join(' ')}`,
    `connect-src ${connectSources.join(' ')}`,
    "frame-src 'self' https://accounts.google.com",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com https://appleid.apple.com",
  ];

  if (isProd) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}
