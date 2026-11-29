import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { sendAdminAlertWebhook } from '@/lib/admin-webhook';

export const runtime = 'nodejs';

function verifyWebhookSecret(provided: string | null, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface SupabaseWebhookBody {
  type?: string;
  table?: string;
  record?: Record<string, unknown>;
}

export async function POST(request: Request) {
  const expectedSecret = process.env.ADMIN_WEBHOOK_SECRET?.trim() ?? '';
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'ADMIN_WEBHOOK_SECRET belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  const providedSecret = request.headers.get('x-hiqeo-webhook-secret');
  if (!verifyWebhookSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: SupabaseWebhookBody;
  try {
    body = (await request.json()) as SupabaseWebhookBody;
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
