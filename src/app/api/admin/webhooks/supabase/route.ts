import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { sendAdminAlertWebhook } from '@/lib/admin-webhook';

export const runtime = 'nodejs';

const MAX_HMAC_DRIFT_MS = 5 * 60 * 1000;

function timingSafeHashEqual(provided: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyWebhookAuth(
  request: Request,
  rawBody: string,
  expectedSecret: string
): boolean {
  if (!expectedSecret) return false;

  const tsHeader = request.headers.get('x-hiqeo-webhook-timestamp')?.trim();
  const sigHeader = request.headers.get('x-hiqeo-webhook-signature')?.trim();
  if (tsHeader && sigHeader) {
    const tsMs = Number(tsHeader) * 1000;
    if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > MAX_HMAC_DRIFT_MS) {
      return false;
    }
    const expectedHmac = crypto
      .createHmac('sha256', expectedSecret)
      .update(`${tsHeader}.${rawBody}`, 'utf8')
      .digest('hex');
    const cleanSig = sigHeader.replace(/^sha256=/i, '').toLowerCase();
    return timingSafeHashEqual(cleanSig, expectedHmac);
  }

  const providedSecret = request.headers.get('x-hiqeo-webhook-secret')?.trim();
  if (!providedSecret) return false;
  return timingSafeHashEqual(providedSecret, expectedSecret);
}

interface SupabaseWebhookBody {
  type?: string;
  table?: string;
  record?: Record<string, unknown>;
}

export async function POST(request: Request) {
  const expectedSecret = process.env.ADMIN_WEBHOOK_SECRET?.trim() ?? '';
  const rawBody = await request.text();

  if (!verifyWebhookAuth(request, rawBody, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: SupabaseWebhookBody;
  try {
    body = JSON.parse(rawBody) as SupabaseWebhookBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const table = String(body.table ?? '');
  const eventType = String(body.type ?? 'INSERT');
  const record = body.record ?? {};

  if (table === 'sos_events' && eventType === 'INSERT') {
    const result = await sendAdminAlertWebhook({
      event: 'sos_events.insert',
      severity: 'critical',
      title: 'SOS Baru Terpicu',
      summary: 'Aktivasi SOS Hybrid baru tercatat pada sistem darurat Hiqeo.',
      fields: {
        sos_id: String(record.id ?? '-'),
        user_id: String(record.author_id ?? record.user_id ?? '-'),
        mode: String(record.sos_mode ?? 'nearby'),
        mountain: String(record.mountain_name ?? record.area_label ?? '-'),
        coords:
          record.lat !== undefined && record.lon !== undefined
            ? `${Number(record.lat).toFixed(4)}, ${Number(record.lon).toFixed(4)}`
            : '-',
        battery:
          record.battery_pct !== undefined && record.battery_pct !== null
            ? `${record.battery_pct}%`
            : '-',
      },
    });
    return NextResponse.json({ ok: true, webhook: result });
  }

  if (
    (table === 'user_reports' || table === 'moderation_reports') &&
    eventType === 'INSERT'
  ) {
    const result = await sendAdminAlertWebhook({
      event: `${table}.insert`,
      severity: 'warning',
      title: 'Laporan Pengguna Baru',
      summary: String(record.reason ?? 'Laporan baru masuk antrean moderasi.'),
      fields: {
        report_id: String(record.id ?? '-'),
        category: String(record.category ?? record.report_type ?? 'account'),
        reporter_id: String(record.reporter_id ?? '-'),
      },
    });
    return NextResponse.json({ ok: true, webhook: result });
  }

  return NextResponse.json({ ok: true, ignored: true });
}
