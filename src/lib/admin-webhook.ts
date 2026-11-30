import * as Sentry from '@sentry/nextjs';

export interface AdminAlertPayload {
  event: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  summary: string;
  fields?: Record<string, string | number | boolean | null | undefined>;
}

/**
 * Mengirim notifikasi operasional ringan ke Discord atau Telegram melalui
 * `process.env.ADMIN_ALERT_WEBHOOK_URL` (opsional, server-only).
 *
 * Cara menghubungkan Supabase Database Webhook untuk ping instan SOS/Laporan baru:
 * 1. Buka Supabase Dashboard -> Database -> Webhooks -> Create Webhook.
 * 2. Buat webhook untuk tabel `public.sos_events` (Event: INSERT) dan `public.user_reports` (Event: INSERT).
 * 3. Arahkan HTTP Request `POST` ke `https://<domain-web>/api/admin/webhooks/supabase`.
 * 4. Tambahkan HTTP Header `x-hiqeo-webhook-secret` berisi nilai `ADMIN_WEBHOOK_SECRET`.
 * 5. Setel `ADMIN_ALERT_WEBHOOK_URL` (Discord Webhook URL atau Telegram Bot `sendMessage` URL)
 *    serta `ADMIN_ALERT_TELEGRAM_CHAT_ID` bila menggunakan bot Telegram.
 */
export async function sendAdminAlertWebhook(
  payload: AdminAlertPayload
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const rawUrl = process.env.ADMIN_ALERT_WEBHOOK_URL?.trim() ?? '';
  if (!rawUrl) {
    return { sent: false, skipped: true };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { sent: false, error: 'ADMIN_ALERT_WEBHOOK_URL tidak valid.' };
  }

  const host = parsedUrl.hostname.toLowerCase();
  const timestamp = new Date().toISOString();

  const normalizedFields = Object.entries(payload.fields ?? {})
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
    .map(([key, value]) => ({ name: key, value: String(value) }));

  let body: Record<string, unknown>;

  const isDiscordHost =
    host === 'discord.com' ||
    host === 'discordapp.com' ||
    host.endsWith('.discord.com') ||
    host.endsWith('.discordapp.com');

  if (isDiscordHost) {
    const color =
      payload.severity === 'critical'
        ? 0xf87171
        : payload.severity === 'warning'
          ? 0xfbbf24
          : 0x2dd4bf;

    body = {
      username: 'Hiqeo Ops Monitor',
      allowed_mentions: { parse: [] },
      embeds: [
        {
          title: escapeDiscordMarkdown(payload.title).slice(0, 240),
          description: escapeDiscordMarkdown(payload.summary).slice(0, 1500),
          color,
          fields: normalizedFields.slice(0, 10).map((f) => ({
            name: escapeDiscordMarkdown(f.name).slice(0, 100),
            value: escapeDiscordMarkdown(f.value).slice(0, 500),
            inline: true,
          })),
          timestamp,
        },
      ],
    };
  } else if (host === 'api.telegram.org') {
    const chatId =
      process.env.ADMIN_ALERT_TELEGRAM_CHAT_ID?.trim() ||
      parsedUrl.searchParams.get('chat_id') ||
      '';
    if (!chatId) {
      return {
        sent: false,
        error: 'ADMIN_ALERT_TELEGRAM_CHAT_ID diperlukan untuk webhook Telegram.',
      };
    }

    const lines = [
      `<b>${escapeHtml(payload.title)}</b>`,
      escapeHtml(payload.summary),
      ...normalizedFields.map(
        (f) => `<b>${escapeHtml(f.name)}:</b> <code>${escapeHtml(f.value)}</code>`
      ),
    ];

    body = {
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    };
  } else {
    body = {
      source: 'hiqeo-admin',
      event: payload.event,
      severity: payload.severity,
      title: payload.title,
      summary: payload.summary,
      fields: Object.fromEntries(normalizedFields.map((f) => [f.name, f.value])),
      timestamp,
    };
  }

  try {
    const res = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return { sent: false, error: `HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (error) {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    }
    return {
      sent: false,
      error: error instanceof Error ? error.message : 'Webhook request failed',
    };
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeDiscordMarkdown(text: string): string {
  return text.replace(/([\\`*_{}[\]()~>|@#])/g, '\\$1');
}
