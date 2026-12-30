'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { BarChart, CountUp, DonutChart, LineChart, type ChartPoint } from '@/components/admin/charts';
import { PRISM } from '@/config/palette';
import { formatAdminTimestamp, type AdminStats, type PlanCategory } from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const number = new Intl.NumberFormat('id-ID');
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 });
const formatCount = (value: number) => number.format(value);
const formatUsers = (value: number) => `${number.format(value)} pengguna`;
const formatRupiah = (value: number) => rupiah.format(value);
const formatRupiahTick = (value: number) => (value === 0 ? '0' : compact.format(value));

/** Bulan dan hari dari server sudah dalam WIB, jadi di sini diperlakukan sebagai UTC agar tidak bergeser lagi. */
const utcFormat = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...options });
  return (date: string) => formatter.format(new Date(`${date.length === 7 ? `${date}-01` : date}T00:00:00Z`));
};
const monthLong = utcFormat({ month: 'long', year: 'numeric' });
const monthShort = utcFormat({ month: 'short' });
const dayLong = utcFormat({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const dayShort = utcFormat({ day: 'numeric', month: 'short' });

function addMonths(month: string, count: number): string {
  const [year = 0, index = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + count, 1)).toISOString().slice(0, 7);
}

function addDays(day: string, count: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
}

const daysInMonth = (month: string) => new Date(Date.parse(`${addMonths(month, 1)}-01T00:00:00Z`) - 1).getUTCDate();

/** Hari kalender WIB saat angka dihitung. */
const wibDay = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);

// Urutan dan warna sudah diperiksa untuk segmen yang bersebelahan; warna menempel pada paket, bukan pada peringkatnya
const CATEGORIES: Record<PlanCategory, { label: string; color: string }> = {
  ticket: { label: 'Tiket Sekali Naik', color: PRISM.warning },
  monthly: { label: 'Bulanan', color: PRISM.zoneFlat },
  student: { label: 'Pelajar & Mahasiswa', color: PRISM.zoneClimb },
  annual: { label: 'Tahunan', color: PRISM.zoneDescent },
  lifetime: { label: 'Seumur Hidup', color: PRISM.primary },
  other: { label: 'Paket lain', color: PRISM.textSecondary },
};

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-white/10 bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-frost">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Method({ children }: { children: React.ReactNode }) {
  return (
    <details className="group -mb-3 mt-5 text-sm text-slateMuted">
      <summary className="inline-flex min-h-[44px] list-none items-center gap-1.5 font-semibold hover:text-frost [&::-webkit-details-marker]:hidden">
        Cara angka ini dihitung
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="max-w-3xl space-y-2 pb-1 leading-relaxed">{children}</div>
    </details>
  );
}

function Delta({
  current,
  previous,
  against,
  format = formatCount,
  missing = 'Belum ada pembanding',
}: {
  current: number;
  previous: number | null;
  against: string;
  format?: (value: number) => string;
  missing?: string;
}) {
  if (previous === null) return <span className="text-slateMuted">{missing}</span>;
  if (previous === 0) return <span className="text-slateMuted">Belum ada pembanding: {against} masih 0</span>;
  if (current === previous) return <span className="text-slateMuted">Sama dengan {against}</span>;
  const up = current > previous;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="text-slateMuted">
      <span className={cn('whitespace-nowrap font-semibold tabular-nums', up ? 'text-emeraldCheck' : 'text-warningText')}>
        <Icon className="inline h-4 w-4 align-[-3px]" aria-hidden="true" />
        {up ? 'Naik' : 'Turun'} {percent.format(Math.abs(current - previous) / previous)}
      </span>{' '}
      dari <span className="tabular-nums">{format(previous)}</span> pada {against}
    </span>
  );
}

const PERIODS = [
  { key: 'month', label: 'Per bulan' },
  { key: 'year', label: 'Per tahun' },
  { key: 'all', label: 'Semua waktu' },
] as const;
type Period = (typeof PERIODS)[number]['key'];

const orderText = (orders: number) => (orders === 0 ? 'Tidak ada transaksi' : `${number.format(orders)} transaksi`);

function RevenuePanel({ revenue, generatedAt }: { revenue: AdminStats['revenue']; generatedAt: string }) {
  const { currentMonth, months } = revenue;
  const currentYear = currentMonth.slice(0, 4);
  const [period, setPeriod] = useState<Period>('month');
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [windowEnd, setWindowEnd] = useState(currentMonth);

  const sum = (prefix: string) =>
    months
      .filter((m) => m.month.startsWith(prefix))
      .reduce(
        (t, m) => ({ amount: t.amount + m.amount, orders: t.orders + m.orders, refunded: t.refunded + m.refunded }),
        { amount: 0, orders: 0, refunded: 0 },
      );

  const firstMonth = months[0]?.month ?? currentMonth;
  const windowStart = addMonths(windowEnd, -11);
  const today = wibDay(generatedAt);
  const dayOfMonth = Number(today.slice(8));

  const shown = sum(period === 'month' ? month : period === 'year' ? year : '');
  const title =
    period === 'month' ? monthLong(month) : period === 'year' ? `Tahun ${year}` : `Sejak ${monthLong(firstMonth)}`;

  let comparison: React.ReactNode;
  if (period === 'month') {
    const previousMonth = addMonths(month, -1);
    const running = month === currentMonth;
    const until = Math.min(dayOfMonth, daysInMonth(previousMonth));
    comparison = (
      <Delta
        current={shown.amount}
        previous={running ? revenue.previousMonthToDate : sum(previousMonth).amount}
        against={running ? `1–${until} ${monthLong(previousMonth)}` : monthLong(previousMonth)}
        format={formatRupiah}
      />
    );
  } else if (period === 'year') {
    const previousYear = String(Number(year) - 1);
    const running = year === currentYear;
    comparison = (
      <Delta
        current={shown.amount}
        previous={running ? revenue.previousYearToDate : sum(previousYear).amount}
        against={running ? `1 Januari–${dayShort(today)} ${previousYear}` : `tahun ${previousYear}`}
        format={formatRupiah}
      />
    );
  } else if (months.length > 0) {
    const span = (Number(currentYear) - Number(firstMonth.slice(0, 4))) * 12 + Number(currentMonth.slice(5)) - Number(firstMonth.slice(5)) + 1;
    comparison = (
      <span className="tabular-nums text-slateMuted">
        Rata-rata {formatRupiah(shown.amount / span)} per bulan selama {formatCount(span)} bulan
      </span>
    );
  }

  const barPoint = (key: string, label: string, tick: string): ChartPoint => {
    const total = sum(key);
    return { key, label, tick, value: total.amount, detail: orderText(total.orders) };
  };

  let chart: React.ReactNode;
  if (period === 'month') {
    chart = (
      <BarChart
        label="Pendapatan 12 bulan, pilih satu bulan"
        points={Array.from({ length: 12 }, (_, i) => addMonths(windowStart, i)).map((m) =>
          barPoint(m, monthLong(m), monthShort(m)),
        )}
        selectedKey={month}
        onSelect={setMonth}
        format={formatRupiah}
        formatTick={formatRupiahTick}
      />
    );
  } else if (period === 'year') {
    const firstYear = Math.min(Number(firstMonth.slice(0, 4)), Number(currentYear) - 1);
    chart = (
      <BarChart
        label="Pendapatan per tahun, pilih satu tahun"
        points={Array.from({ length: Number(currentYear) - firstYear + 1 }, (_, i) => String(firstYear + i)).map((y) =>
          barPoint(y, `Tahun ${y}`, y),
        )}
        selectedKey={year}
        onSelect={setYear}
        format={formatRupiah}
        formatTick={formatRupiahTick}
      />
    );
  } else {
    const points: ChartPoint[] = [];
    let running = 0;
    for (let m = addMonths(firstMonth, -1); m <= currentMonth; m = addMonths(m, 1)) {
      const total = sum(m);
      running += total.amount;
      points.push({
        key: m,
        label: `sampai ${monthLong(m)}`,
        tick: `${monthShort(m)} ${m.slice(0, 4)}`,
        value: running,
        detail: `+${formatRupiah(total.amount)} bulan itu`,
      });
    }
    chart = (
      <LineChart
        label="Pendapatan yang terkumpul tiap bulan"
        points={points}
        format={formatRupiah}
        formatTick={formatRupiahTick}
        stroke={PRISM.primary}
      />
    );
  }

  const shiftWindow = (count: number) => {
    const next = addMonths(windowEnd, count);
    setWindowEnd(next > currentMonth ? currentMonth : next);
  };
  const pagerClass =
    'inline-flex h-11 w-11 items-center justify-center rounded-lg text-slateMuted hover:bg-white/5 hover:text-frost disabled:opacity-35 disabled:hover:bg-transparent transition-colors';

  return (
    <Panel
      title="Pendapatan"
      action={
        <div role="group" aria-label="Periode pendapatan" className="flex rounded-xl bg-obsidian/60 p-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={period === p.key}
              onClick={() => setPeriod(p.key)}
              className={cn(
                'min-h-[44px] rounded-lg px-3 text-sm font-semibold transition-colors sm:px-4',
                period === p.key ? 'bg-secondary text-frost' : 'text-slateMuted hover:text-frost',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="mt-6">
        <p className="text-sm text-slateMuted">{title}</p>
        <p className="mt-1 text-[2.5rem] font-extrabold leading-tight tracking-tight text-frost sm:text-6xl">
          <CountUp value={shown.amount} format={formatRupiah} />
        </p>
        <p className="mt-2 min-h-[1.5rem] text-sm">{comparison}</p>
        <p className="mt-1 text-sm tabular-nums text-slateMuted">
          {months.length === 0 ? (
            <>
              Belum ada transaksi berbayar yang tercatat. Catat pembayaran dari{' '}
              <Link
                href="/admin/database"
                prefetch={false}
                className="font-semibold text-frost underline underline-offset-4 hover:text-alabaster"
              >
                Database Explorer
              </Link>
              .
            </>
          ) : (
            <>
              {orderText(shown.orders)}
              {shown.refunded > 0 && `. Dikembalikan ${formatRupiah(shown.refunded)}, tidak dihitung di atas`}
            </>
          )}
        </p>
      </div>

      <div className="mt-6 flex min-h-[44px] flex-wrap items-center justify-between gap-x-4">
        <h3 className="text-sm text-slateMuted">
          {period === 'month' ? 'Pendapatan per bulan' : period === 'year' ? 'Pendapatan per tahun' : 'Pendapatan yang terkumpul'}
        </h3>
        {period === 'month' && firstMonth < addMonths(currentMonth, -11) && (
          <div className="flex items-center gap-1 text-sm tabular-nums text-slateMuted">
            <button
              type="button"
              aria-label="12 bulan sebelumnya"
              disabled={firstMonth >= windowStart}
              onClick={() => shiftWindow(-12)}
              className={pagerClass}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span>
              {monthShort(windowStart)} {windowStart.slice(0, 4)} – {monthShort(windowEnd)} {windowEnd.slice(0, 4)}
            </span>
            <button
              type="button"
              aria-label="12 bulan berikutnya"
              disabled={windowEnd >= currentMonth}
              onClick={() => shiftWindow(12)}
              className={pagerClass}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div className="mt-3">{chart}</div>

      <Method>
        <p>
          Hanya menjumlahkan nominal pembayaran yang tercatat di riwayat langganan, menurut bulan pembayaran dalam WIB.
          Harga paket tidak dipakai untuk menaksir. Langganan yang diberikan gratis bernilai Rp 0.
        </p>
        <p>
          Angkanya kotor, sebelum potongan Google, biaya Midtrans, dan pajak. Pembayaran yang dikembalikan dikurangkan
          dari bulan asalnya.
        </p>
        <p>
          Play Billing dan Midtrans belum terhubung, jadi saat ini isinya hanya pembayaran yang dicatat admin.
        </p>
      </Method>
    </Panel>
  );
}

function ActivePanel({ active, today }: { active: AdminStats['active']; today: string }) {
  const byDay = new Map(active.daily.map((d) => [d.day, d.users]));
  const points: ChartPoint[] = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29)).map((day) => ({
    key: day,
    label: dayLong(day),
    tick: dayShort(day),
    value: byDay.get(day) ?? null,
    detail: day === today ? 'Hari ini belum selesai' : undefined,
  }));
  const since = active.trackedSince ? dayShort(active.trackedSince) : null;
  const waiting = (days: number) =>
    since ? `Pembanding muncul setelah ${days} hari sejak ${since}` : 'Pencatatan harian belum dimulai';

  const metrics = [
    {
      label: 'Hari ini',
      value: active.dau,
      note:
        active.yesterday === null ? (
          <span className="text-slateMuted">{waiting(2)}</span>
        ) : (
          <>
            <span className="tabular-nums text-slateMuted">Kemarin {formatCount(active.yesterday)}. </span>
            <Delta
              current={active.yesterday}
              previous={active.dayBefore}
              against="hari sebelumnya"
              missing={waiting(3)}
            />
          </>
        ),
    },
    {
      label: '7 hari terakhir',
      value: active.wau,
      note: <Delta current={active.wau} previous={active.previousWau} against="7 hari sebelumnya" missing={waiting(14)} />,
    },
    {
      label: '30 hari terakhir',
      value: active.mau,
      note: <Delta current={active.mau} previous={active.previousMau} against="30 hari sebelumnya" missing={waiting(60)} />,
    },
  ];

  return (
    <Panel title="Pengguna aktif" action={<span className="text-sm tabular-nums text-slateMuted">dari {formatCount(active.total)} akun</span>}>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-12">
        <dl className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
          {metrics.map((m) => (
            <div key={m.label}>
              <dt className="text-sm text-slateMuted">{m.label}</dt>
              <dd>
                <span className="block text-3xl font-extrabold tracking-tight text-frost">
                  <CountUp value={m.value} format={formatCount} />
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed">{m.note}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="mb-5 text-sm text-slateMuted">Pengguna aktif per hari</h3>
          <LineChart
            label="Pengguna aktif per hari selama 30 hari, geser dengan tombol panah"
            points={points}
            format={formatUsers}
            formatTick={formatCount}
            stroke={PRISM.zoneFlat}
          />
        </div>
      </div>
      <Method>
        <p>
          Pengguna aktif adalah akun yang membuka aplikasi atau masuk pada hari itu, menurut WIB. Satu akun dihitung
          sekali per hari. Angka 7 dan 30 hari memakai waktu terakhir terlihat di profil.
        </p>
        <p>
          Riwayat harian {since ? `dicatat sejak ${since}` : 'belum dicatat'}. Hari sebelum itu dibiarkan kosong di
          grafik, bukan nol.
        </p>
      </Method>
    </Panel>
  );
}

function SubscribersPanel({ subscribers }: { subscribers: AdminStats['subscribers'] }) {
  const [active, setActive] = useState<PlanCategory | null>(null);
  const total = (key: 'active' | 'paid' | 'granted' | 'unrecorded') => subscribers.reduce((t, s) => t + s[key], 0);
  const highlighted = subscribers.find((s) => s.category === active);
  const cell = 'px-3 py-3 text-right tabular-nums';
  const dim = (value: number) => (value === 0 ? 'text-slateMuted' : 'text-frost');

  return (
    <Panel title="Langganan Plus">
      <div className="mt-6 grid items-center gap-8 xl:grid-cols-[220px_minmax(0,1fr)] xl:gap-12">
        <DonutChart
          segments={subscribers.map((s) => ({ key: s.category, value: s.active, color: CATEGORIES[s.category].color }))}
          activeKey={active}
          onActive={(key) => setActive(key as PlanCategory | null)}
        >
          <span className="text-4xl font-extrabold tracking-tight text-frost">
            <CountUp value={highlighted?.active ?? total('active')} format={formatCount} />
          </span>
          <span className="max-w-[8rem] text-xs text-slateMuted">
            {highlighted
              ? `${CATEGORIES[highlighted.category].label}, ${percent.format(highlighted.active / (total('active') || 1))}`
              : 'akun Plus aktif'}
          </span>
        </DonutChart>

        <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" tabIndex={0} role="group" aria-label="Rincian langganan per paket">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-xs text-slateMuted">
              <tr>
                <td />
                <th scope="colgroup" colSpan={4} className="px-3 pb-1 text-left font-semibold text-frost">
                  <span className="block border-b border-white/15 pb-1.5">Aktif sekarang</span>
                </th>
                <th scope="colgroup" colSpan={3} className="px-3 pb-1 text-left font-semibold text-frost">
                  <span className="block border-b border-white/15 pb-1.5">Pernah membayar</span>
                </th>
              </tr>
              <tr className="border-b border-white/10">
                <th scope="col" className="py-2 pr-3 text-left font-normal">Paket</th>
                {['Total', 'Berbayar', 'Gratis', 'Tanpa catatan', 'Pembeli', 'Beli lagi', 'Rasio'].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 text-right font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subscribers.map((s) => (
                <tr
                  key={s.category}
                  onPointerEnter={() => setActive(s.active > 0 ? s.category : null)}
                  onPointerLeave={() => setActive(null)}
                  className={cn('border-b border-white/[0.06] transition-colors', active === s.category && 'bg-white/[0.04]')}
                >
                  <th scope="row" className="py-3 pr-3 text-left font-semibold text-frost">
                    <span className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: CATEGORIES[s.category].color }}
                        className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                      />
                      {CATEGORIES[s.category].label}
                    </span>
                  </th>
                  <td className={cn(cell, 'font-bold', dim(s.active))}>{formatCount(s.active)}</td>
                  <td className={cn(cell, dim(s.paid))}>{formatCount(s.paid)}</td>
                  <td className={cn(cell, dim(s.granted))}>{formatCount(s.granted)}</td>
                  <td className={cn(cell, dim(s.unrecorded))}>{formatCount(s.unrecorded)}</td>
                  <td className={cn(cell, dim(s.buyers))}>{formatCount(s.buyers)}</td>
                  <td className={cn(cell, dim(s.repeatBuyers))}>{formatCount(s.repeatBuyers)}</td>
                  <td className={cn(cell, dim(s.repeatBuyers))}>
                    {s.buyers === 0 ? <span title="Belum ada pembeli">–</span> : percent.format(s.repeatBuyers / s.buyers)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold text-frost">
                <th scope="row" className="py-3 pr-3 text-left">Semua paket</th>
                <td className={cell}>{formatCount(total('active'))}</td>
                <td className={cell}>{formatCount(total('paid'))}</td>
                <td className={cell}>{formatCount(total('granted'))}</td>
                <td className={cell}>{formatCount(total('unrecorded'))}</td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <Method>
        <p>
          Aktif berarti status Plus di profil menyala dan belum kedaluwarsa, sama dengan yang dibaca aplikasi. Tanpa
          catatan berarti Plus menyala tetapi tidak ada baris di riwayat langganan.
        </p>
        <p>
          Beli lagi adalah pengguna dengan dua pembayaran atau lebih pada paket yang sama. Rasio membaginya dengan semua
          pembeli paket itu. Langganan gratis dan pembayaran yang dikembalikan tidak dihitung. Pembeli tidak dijumlahkan
          karena satu orang bisa membeli beberapa paket.
        </p>
      </Method>
    </Panel>
  );
}

type Mountain = AdminStats['mountains']['items'][number];

function MountainList({ title, items, max, empty }: { title: string; items: Mountain[]; max: number; empty: string }) {
  return (
    <div>
      <h3 className="text-sm text-slateMuted">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-slateMuted">{empty}</p>
      ) : (
        <ol className="mt-3 space-y-4">
          {items.map((m, i) => (
            <li key={m.name}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="min-w-0 font-semibold text-frost">{m.name}</span>
                <span className="shrink-0 tabular-nums text-slateMuted">
                  <span className="font-bold text-frost">{formatCount(m.hikes)}</span> pendakian,{' '}
                  {formatCount(m.hikers)} pendaki
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-r" aria-hidden="true">
                <div style={{ width: `${(m.hikes / max) * 100}%` }} className="h-full">
                  <div
                    style={{ '--delay': `${i * 60}ms` } as React.CSSProperties}
                    className="h-full origin-left rounded-r bg-zoneClimb admin-row-in"
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function MountainsPanel({ mountains }: { mountains: AdminStats['mountains'] }) {
  const climbed = mountains.items.filter((m) => m.hikes > 0);
  const never = mountains.items.filter((m) => m.hikes === 0);
  // Dua daftar ini tidak pernah memuat gunung yang sama, juga saat baru sedikit yang pernah didaki
  const top = climbed.slice(0, Math.min(5, Math.ceil(climbed.length / 2)));
  const bottom = climbed.slice(top.length).slice(-5).reverse();
  const max = climbed[0]?.hikes ?? 1;

  return (
    <Panel
      title="Gunung yang didaki"
      action={
        <span className="text-sm tabular-nums text-slateMuted">
          {formatCount(climbed.length)} dari {formatCount(mountains.items.length)} gunung di katalog
        </span>
      }
    >
      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
        <MountainList
          title="Paling sering"
          items={top}
          max={max}
          empty="Belum ada pendakian lebih dari 1 km yang direkam di gunung katalog."
        />
        <MountainList
          title="Paling jarang, minimal satu pendakian"
          items={bottom}
          max={max}
          empty={
            climbed.length === 1
              ? 'Baru satu gunung yang pernah didaki, jadi belum ada yang bisa dibandingkan.'
              : 'Daftar ini terisi setelah ada gunung yang didaki.'
          }
        />
      </div>

      {never.length > 0 && (
        <details className="group mt-6 border-t border-white/10 pt-2">
          <summary className="flex min-h-[44px] list-none items-center gap-1.5 text-sm font-semibold text-frost [&::-webkit-details-marker]:hidden">
            Belum pernah didaki ({formatCount(never.length)})
            <ChevronDown className="h-4 w-4 text-slateMuted transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 pb-2 pt-1 text-sm text-slateMuted sm:grid-cols-3 lg:grid-cols-4">
            {never.map((m) => (
              <li key={m.name}>{m.name}</li>
            ))}
          </ul>
        </details>
      )}

      <Method>
        <p>
          Menghitung pendakian lebih dari 1 km yang direkam dengan Hiqeo, sama dengan aturan Peringkat. Jogging dan impor
          tidak ikut.
        </p>
        <p className="tabular-nums">
          Tidak dihitung: {formatCount(mountains.tooShort)} pendakian 1 km atau kurang, dan{' '}
          {formatCount(mountains.unknownMountain)} pendakian di gunung yang tidak ada di katalog.
        </p>
      </Method>
    </Panel>
  );
}

export function StatisticsDashboard({ stats }: { stats: AdminStats }) {
  return (
    <div className="space-y-6">
      <p className="-mt-3 text-sm tabular-nums text-slateMuted">
        Dihitung {formatAdminTimestamp(stats.generatedAt)}, diperbarui paling cepat tiap 60 detik.
      </p>
      <RevenuePanel revenue={stats.revenue} generatedAt={stats.generatedAt} />
      <ActivePanel active={stats.active} today={wibDay(stats.generatedAt)} />
      <SubscribersPanel subscribers={stats.subscribers} />
      <MountainsPanel mountains={stats.mountains} />
    </div>
  );
}
