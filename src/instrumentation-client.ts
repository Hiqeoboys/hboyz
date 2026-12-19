import * as Sentry from '@sentry/nextjs';
import { scrubSentryEvent, scrubSentryTransaction } from '@/lib/sentry-scrub';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    ignoreErrors: [
      'Failed to fetch',
      'NetworkError',
      'Load failed',
      'ResizeObserver loop',
      'AbortError',
      /ResizeObserver loop limit exceeded/i,
    ],
    beforeSend: (event, hint) => scrubSentryEvent(event, hint),
    beforeSendTransaction: (event) => scrubSentryTransaction(event),
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
