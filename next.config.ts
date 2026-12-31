import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';
import { buildCspHeader } from './src/lib/api/csp';

const resolvedApiUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.HIQEO_API_BASE_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

const resolvedPublicEnv: Record<string, string> = {};
if (resolvedApiUrl && !resolvedApiUrl.includes('YOUR_')) {
  resolvedPublicEnv.NEXT_PUBLIC_API_BASE_URL = resolvedApiUrl;
}

// Keep fallback CSP identical to `src/middleware.ts` so static assets, prefetches, and
// edge responses never emit a stricter/conflicting policy.
const contentSecurityPolicy = buildCspHeader();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  transpilePackages: ['three'],
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.hiqeo.com' }],
        destination: 'https://hiqeo.com/:path*',
        permanent: true,
      },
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
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        ],
      },
      {
        source: '/:section(admin|api|auth|download)/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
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

  // Never serve raw client source maps publicly after uploading them to Sentry
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },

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
