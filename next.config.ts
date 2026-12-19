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

const resolvedPublicR2Url = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  process.env.R2_PUBLIC_BASE_URL ||
  'https://cdn.hiqeo.app'
)
  .trim()
  .replace(/\/+$/, '');

let resolvedR2Origin = 'https://cdn.hiqeo.app';
try {
  const parsedR2 = new URL(resolvedPublicR2Url);
  if (parsedR2.protocol === 'https:') {
    resolvedR2Origin = parsedR2.origin;
  }
} catch {
  // Keep default public R2 origin when env is malformed.
}

const resolvedPublicEnv: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.HIQEO_API_BASE_URL) {
  resolvedPublicEnv.NEXT_PUBLIC_API_BASE_URL = resolvedApiUrl;
}

// Fallback CSP for static assets not executed through dynamic middleware.
// Dynamic page/API responses override this header with a per-request cryptographic nonce in src/middleware.ts.
const staticFallbackCsp = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  `img-src 'self' data: blob: ${resolvedR2Origin}`,
  `connect-src 'self' ${apiHttpSources} ${apiWsSources} ${resolvedR2Origin} https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io`,
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  'upgrade-insecure-requests',
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ['three'],
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: '/privacy',
        destination: '/privasi',
        permanent: true,
      },
      {
        source: '/privacy-policy',
        destination: '/privasi',
        permanent: true,
      },
      {
        source: '/kebijakan-privasi',
        destination: '/privasi',
        permanent: true,
      },
      {
        source: '/terms',
        destination: '/syarat',
        permanent: true,
      },
      {
        source: '/terms-of-service',
        destination: '/syarat',
        permanent: true,
      },
      {
        source: '/syarat-ketentuan',
        destination: '/syarat',
        permanent: true,
      },
      {
        source: '/syarat-dan-ketentuan',
        destination: '/syarat',
        permanent: true,
      },
      {
        source: '/cookies',
        destination: '/cookie',
        permanent: true,
      },
      {
        source: '/cookie-policy',
        destination: '/cookie',
        permanent: true,
      },
      {
        source: '/kebijakan-cookie',
        destination: '/cookie',
        permanent: true,
      },
    ];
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
          { key: 'Referrer-Policy', value: 'no-referrer' },
          {
            key: 'Permissions-Policy',
            value:
              'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
          },
          { key: 'Content-Security-Policy', value: staticFallbackCsp },
        ],
      },
    ];
  },
  ...(Object.keys(resolvedPublicEnv).length > 0 ? { env: resolvedPublicEnv } : {}),
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/sourcemaps/uploading/bundler-plugin-options/

  org: "hboyz",

  project: "sentry-hboyz",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  }
});
