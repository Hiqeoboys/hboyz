import * as Sentry from '@sentry/nextjs';
import { scrubSentryEvent, scrubSentryTransaction } from './src/lib/sentry-scrub';

const dsn = (process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || '').trim();

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    tracesSampleRate: 0.05,
    beforeSend: (event, hint) => scrubSentryEvent(event, hint),
    beforeSendTransaction: (event) => scrubSentryTransaction(event),
  });
}
