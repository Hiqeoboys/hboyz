import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

const resolvedSupabaseUrl = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  ''
).trim();

const resolvedSupabaseAnonKey = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

const resolvedPublicEnv: Record<string, string> = {};
if (resolvedSupabaseUrl) {
  resolvedPublicEnv.NEXT_PUBLIC_SUPABASE_URL = resolvedSupabaseUrl;
}
if (resolvedSupabaseAnonKey) {
  resolvedPublicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY = resolvedSupabaseAnonKey;
}

const nextConfig: NextConfig = {
  transpilePackages: ['three'],
  images: {
    unoptimized: true,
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
