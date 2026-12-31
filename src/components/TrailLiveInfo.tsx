import type { PublicMountainTrail } from '@/lib/mountains-public';

const STATUS: Readonly<Record<string, string>> = {
  open: 'Buka',
  restricted: 'Dibatasi',
  closed: 'Tutup',
};
const DIFFICULTY: Readonly<Record<string, string>> = {
  pemula: 'Pemula',
  menengah: 'Menengah',
  mahir: 'Mahir',
};
const BOOKING: Readonly<Record<string, string>> = {
  online: 'Online',
  onsite: 'Di basecamp',
  both: 'Online atau di basecamp',
};
const GUIDE: Readonly<Record<string, string>> = {
  optional: 'Tidak wajib',
  recommended: 'Disarankan',
  mandatory: 'Wajib',
};

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

function withNote(value: string, note: string | null | undefined): string {
  return note?.trim() ? `${value}. ${note.trim()}` : value;
}

function checkedOn(verifiedAt: string | null): string {
  return verifiedAt && !Number.isNaN(Date.parse(verifiedAt))
    ? `Dicek ${dateFormat.format(new Date(verifiedAt))}. `
    : '';
}

/** Pembatasan jalur menyangkut keselamatan, jadi tampil di atas halaman dan bukan hanya di rincian jalur. */
export function TrailRestriction({ via, info }: { via: string; info: PublicMountainTrail }) {
  if (info.trail_status !== 'restricted' && info.trail_status !== 'closed') return null;

  return (
    <p className="mt-6 rounded-2xl bg-zoneClimb/10 border border-zoneClimb/35 px-5 py-4 text-sm text-frost leading-relaxed">
      <strong className="font-bold">
        Jalur {via} {info.trail_status === 'closed' ? 'sedang ditutup' : 'sedang dibatasi'}.
      </strong>{' '}
      {info.trail_status_note?.trim() ? `${info.trail_status_note.trim()}. ` : ''}
      {checkedOn(info.verified_at)}
      Konfirmasi lagi ke pengelola sebelum berangkat.
    </p>
  );
}

/** Info yang mudah berubah, jadi selalu disertai tanggal cek dan tidak masuk ke JSON-LD. */
export function TrailLiveInfo({ info }: { info: PublicMountainTrail }) {
  const requirements = Array.isArray(info.requirements)
    ? info.requirements.filter((item): item is string => typeof item === 'string')
    : [];
  const fee = info.htm_estimate?.trim().replace(/\.\s+(?=\d)/g, '.');

  const rows: { label: string; value: React.ReactNode }[] = [
    STATUS[info.trail_status] && {
      label: 'Status jalur',
      value: withNote(STATUS[info.trail_status], info.trail_status_note),
    },
    fee && { label: 'Tiket masuk', value: withNote(fee, info.htm_note) },
    info.difficulty_level &&
      DIFFICULTY[info.difficulty_level] && {
        label: 'Tingkat kesulitan',
        value: DIFFICULTY[info.difficulty_level],
      },
    info.guide_policy &&
      GUIDE[info.guide_policy] && { label: 'Pemandu', value: GUIDE[info.guide_policy] },
    info.booking_type &&
      BOOKING[info.booking_type] && { label: 'Pendaftaran', value: BOOKING[info.booking_type] },
    requirements.length > 0 && { label: 'Syarat', value: requirements.join(', ') },
  ].filter((row) => typeof row === 'object' && row !== null);

  if (rows.length === 0) return null;

  return (
    <div className="rounded-[20px] bg-surface p-5 sm:p-6">
      <h3 className="text-lg font-bold text-frost">Izin, tiket, dan syarat</h3>
      <dl className="mt-4 space-y-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[116px_1fr] gap-4">
            <dt className="text-slateMuted">{row.label}</dt>
            <dd className="text-frost leading-relaxed break-words">{row.value}</dd>
          </div>
        ))}
      </dl>
      {info.booking_url?.startsWith('https://') && (
        <a
          href={info.booking_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 min-h-[44px] inline-flex items-center text-sm font-semibold text-frost underline underline-offset-4 hover:text-slateMuted transition-colors"
        >
          {info.booking_label?.trim() || 'Daftar online'}
          <span className="sr-only"> (membuka situs pengelola di tab baru)</span>
        </a>
      )}
      <p className="mt-3 text-xs text-slateMuted leading-relaxed">
        {checkedOn(info.verified_at)}
        Konfirmasi lagi ke pengelola sebelum berangkat.
      </p>
    </div>
  );
}
