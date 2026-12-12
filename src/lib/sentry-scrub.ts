import type { ErrorEvent, EventHint } from '@sentry/nextjs';

const REDACTED = '[REDACTED]';

const SENSITIVE_EXACT_KEYS = new Set([
  'password',
  'passwd',
  'pwd',
  'secret',
  'private_key',
  'privatekey',
  'passphrase',
  'token',
  'fcm',
  'fcm_token',
  'authorization',
  'cookie',
  'cookies',
  'jwt',
  'bearer',
  'apikey',
  'api_key',
  'refresh_token',
  'access_token',
  'id_token',
  'session_id',
  'chat_message',
  'message_content',
  'chat_content',
  'message_excerpt',
  'reply_to_content',
  'content_snippet',
  'message_body',
  'text_message',
  'content',
  'emergency_message',
  'email',
  'phone',
  'phone_e164',
  'lat',
  'lon',
  'lng',
  'latitude',
  'longitude',
  'birth_date',
  'student_id_number',
]);

const SENSITIVE_FRAGMENTS = [
  'password',
  'passwd',
  'secret',
  'private_key',
  'privatekey',
  'passphrase',
  'fcm_token',
  'fcmtoken',
  'access_token',
  'refresh_token',
  'id_token',
  'api_key',
  'apikey',
  'authorization',
  'cookie',
  'chat_message',
  'message_content',
  'chat_content',
  'message_excerpt',
  'reply_to_content',
  'content_snippet',
  'message_body',
  'text_message',
  'emergency_message',
  'email',
  'phone_e164',
  'birth_date',
  'student_id',
];

const BEARER_REGEX = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_REGEX = /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+/g;
const LEGACY_SECRET_KEY_REGEX = /\b(?:sb_secret|sbp)_[A-Za-z0-9_-]+/g;
const DISCORD_WEBHOOK_REGEX = /https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/[0-9]+\/[A-Za-z0-9_-]+/gi;
const TELEGRAM_BOT_REGEX = /\bbot\d{6,}:[A-Za-z0-9_-]{20,}/g;
const OAUTH_CODE_REGEX = /([?&]code=)[^&\s#]+/gi;
const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const E164_PHONE_REGEX = /\+[1-9][0-9]{7,14}\b/g;
const KV_SECRET_REGEX =
  /(password|passwd|pwd|secret|fcm_?token|access_?token|refresh_?token|id_?token|api_?key|authorization|token|code)(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,&;']+)/gi;

function isSensitiveKey(rawKey: string): boolean {
  const normalized = rawKey.trim().toLowerCase().replace(/-/g, '_');
  if (!normalized) return false;
  if (SENSITIVE_EXACT_KEYS.has(normalized)) return true;
  if (
    normalized.endsWith('_token') ||
    normalized.endsWith('_secret') ||
    normalized.endsWith('_password')
  ) {
    return true;
  }
  return SENSITIVE_FRAGMENTS.some((fragment) => normalized.includes(fragment));
}

export function scrubText(input: string): string {
  return input
    .replace(BEARER_REGEX, `Bearer ${REDACTED}`)
    .replace(JWT_REGEX, '[REDACTED_JWT]')
    .replace(LEGACY_SECRET_KEY_REGEX, '[REDACTED_SECRET]')
    .replace(DISCORD_WEBHOOK_REGEX, '[REDACTED_WEBHOOK]')
    .replace(TELEGRAM_BOT_REGEX, '[REDACTED_BOT_TOKEN]')
    .replace(OAUTH_CODE_REGEX, `$1${REDACTED}`)
    .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
    .replace(E164_PHONE_REGEX, '[REDACTED_PHONE]')
    .replace(KV_SECRET_REGEX, `$1$2${REDACTED}`);
}

function scrubDynamic(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return scrubText(value);
  if (Array.isArray(value)) return value.map((item) => scrubDynamic(item));
  if (typeof value === 'object') {
    return scrubRecord(value as Record<string, unknown>);
  }
  return value;
}

export function scrubRecord(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input)) {
    out[key] = isSensitiveKey(key) ? REDACTED : scrubDynamic(val);
  }
  return out;
}

function scrubStringMap(input: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(input)) {
    out[key] = isSensitiveKey(key) ? REDACTED : scrubText(val);
  }
  return out;
}

function scrubQueryString(query: string): string {
  if (!query) return query;
  const prefixed = query.startsWith('?') ? query : `?${query}`;
  const scrubbed = scrubText(prefixed);
  return query.startsWith('?') ? scrubbed : scrubbed.slice(1);
}

function scrubUrl(url: string): string {
  const idx = url.indexOf('?');
  if (idx < 0) return scrubText(url);
  return `${scrubText(url.slice(0, idx))}?${scrubQueryString(url.slice(idx + 1))}`;
}

export function scrubSentryTransaction<T extends {
  user?: ErrorEvent['user'];
  request?: ErrorEvent['request'];
  tags?: ErrorEvent['tags'];
  extra?: ErrorEvent['extra'];
  contexts?: ErrorEvent['contexts'];
  breadcrumbs?: ErrorEvent['breadcrumbs'];
}>(event: T): T {
  scrubSentryEvent(event as unknown as ErrorEvent);
  return event;
}

export function scrubSentryEvent(event: ErrorEvent, _hint?: EventHint): ErrorEvent {
  if (event.user) {
    const cleanId = event.user.id ? String(event.user.id).trim() : '';
    const cleanUsername = event.user.username ? String(event.user.username).trim() : '';
    if (!cleanId && !cleanUsername) {
      delete event.user;
    } else {
      event.user = {
        ...(cleanId ? { id: cleanId } : {}),
        ...(cleanUsername ? { username: cleanUsername } : {}),
      };
    }
  }

  if (event.request) {
    event.request = {
      ...event.request,
      url: event.request.url ? scrubUrl(event.request.url) : undefined,
      query_string:
        typeof event.request.query_string === 'string'
          ? scrubQueryString(event.request.query_string)
          : event.request.query_string,
      cookies: undefined,
      headers: event.request.headers ? scrubStringMap(event.request.headers) : undefined,
      env: event.request.env ? scrubStringMap(event.request.env) : undefined,
      data: event.request.data !== undefined ? scrubDynamic(event.request.data) : undefined,
    };
  }

  if (event.tags) {
    const nextTags: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(event.tags)) {
      if (isSensitiveKey(k)) {
        nextTags[k] = REDACTED;
      } else if (typeof v === 'string') {
        nextTags[k] = scrubText(v);
      } else if (typeof v === 'number' || typeof v === 'boolean') {
        nextTags[k] = v;
      }
    }
    event.tags = nextTags;
  }

  if (event.extra) {
    event.extra = scrubRecord(event.extra);
  }

  if (event.contexts) {
    for (const [key, value] of Object.entries(event.contexts)) {
      if (!value) continue;
      if (isSensitiveKey(key)) {
        event.contexts[key] = { value: REDACTED };
      } else {
        event.contexts[key] = scrubRecord(value);
      }
    }
  }

  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map((crumb) => ({
      ...crumb,
      message: crumb.message ? scrubText(crumb.message) : crumb.message,
      data: crumb.data ? scrubRecord(crumb.data) : crumb.data,
    }));
  }

  if (event.message) {
    event.message = scrubText(event.message);
  }

  if (event.exception?.values) {
    event.exception.values = event.exception.values.map((ex) => ({
      ...ex,
      value: ex.value ? scrubText(ex.value) : ex.value,
    }));
  }

  return event;
}
