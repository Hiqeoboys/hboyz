import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

const resolvedApiUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.HIQEO_API_BASE_URL ||
  'https://api.hiqeo.com'
)
  .trim()
  .replace(/\/+$/, '');

let resolvedApiOrigin = 'https://api.hiqeo.com';
let resolvedApiWsOrigin = 'wss://api.hiqeo.com';
try {
  const parsed = new URL(resolvedApiUrl);
  resolvedApiOrigin = parsed.origin;
  resolvedApiWsOrigin = `${parsed.protocol === 'https:' ? 'wss:' : 'ws:'}//${parsed.host}`;
} catch {
  // Keep production default origins when env value is malformed.
}

const apiHttpSources =
  resolvedApiOrigin === 'https://api.hiqeo.com'
    ? 'https://api.hiqeo.com'
    : `${resolvedApiOrigin} https://api.hiqeo.com`;
const apiWsSources =
  resolvedApiWsOrigin === 'wss://api.hiqeo.com'
    ? 'wss://api.hiqeo.com'
    : `${resolvedApiWsOrigin} wss://api.hiqeo.com`;

const resolvedPublicEnv: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.HIQEO_API_BASE_URL) {
  resolvedPublicEnv.NEXT_PUBLIC_API_BASE_URL = resolvedApiUrl;
}

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  `img-src 'self' data: blob: ${apiHttpSources} https://*.r2.dev https://*.googleusercontent.com`,
  `connect-src 'self' ${apiHttpSources} ${apiWsSources} https://*.r2.dev https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io`,
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
].join('; ');

const nextConfig: NextConfig = {
  transpilePackages: ['three'],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        ],
      },
    ];
  },
  ...(Object.keys(resolvedPublicEnv).length > 0 ? { env: resolvedPublicEnv } : {}),
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeReplayShadowDom: true,
    excludeReplayIframe: true,
    excludeReplayWorker: true,
  },
});
