'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, BatteryCharging, EyeOff, Lock, MapPin, PhoneCall, Radio, ShieldAlert } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { GPX_CATALOG } from '@/data/gpx-catalog';
import { RINJANI_GPX_DATA } from '@/data/rinjani-gpx';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { PRISM } from '@/config/palette';
import { cn } from '@/lib/utils';

type ShowcaseTabId = 'gpx' | 'tracking' | 'sos' | 'kartu';
type PowerProfileId = 'normal' | 'hemat' | 'kritis';
type SosModeId = 'online' | 'offline';
type KartuLayoutId = 'profil' | 'metrik' | 'peta';

interface ShowcaseSpec {
  label: string;
  value: string;
  detail: string;
}

interface ShowcaseTab {
  id: ShowcaseTabId;
  tabLabel: string;
  categoryLabel: string;
  headline: string;
  body: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  specs: readonly [ShowcaseSpec, ShowcaseSpec, ShowcaseSpec, ShowcaseSpec];
}

const ROUTE_COUNT = GPX_CATALOG.length;

const SHOWCASE_TABS: readonly ShowcaseTab[] = [
  {
    id: 'gpx',
    tabLabel: 'Peta Jalur GPX',
    categoryLabel: 'Navigasi offline',
    headline: 'Peta jalur siap dipakai di tengah kabut',
    body: `Simpan kontur topografi dan ${ROUTE_COUNT} jalur GPX resmi ke ponsel sebelum berangkat. Posisi ketinggian, arah puncak, dan peringatan keluar jalur tetap aktif tanpa jaringan seluler.`,
    primaryCtaLabel: `Jelajahi ${ROUTE_COUNT} Peta Offline`,
    primaryCtaHref: '/peta-offline',
    secondaryCtaLabel: 'Lihat Protokol SOS',
    secondaryCtaHref: '/protokol-sos',
    specs: [
      {
        label: 'Koleksi rute',
        value: `${ROUTE_COUNT} jalur gunung`,
        detail: 'Tersebar dari Aceh hingga Maluku',
      },
      {
        label: 'Navigasi offline',
        value: 'Kontur penuh',
        detail: 'Tetap terbaca dalam mode pesawat',
      },
      {
        label: 'Penjaga jalur',
        value: 'Batas 50 m',
        detail: 'Peringatan otomatis saat melenceng',
      },
      {
        label: 'Data rute',
        value: 'GPX terverifikasi',
        detail: 'Lengkap dengan pos dan titik sumber air',
      },
    ],
  },
  {
    id: 'tracking',
    tabLabel: 'Tracking & Analitik',
    categoryLabel: 'Telemetri pendakian',
    headline: 'Baca ritme tanjakan dan batas stamina',
    body: 'Hiqeo merekam jarak, kecepatan vertikal, dan perubahan pace di setiap kemiringan medan tanpa kuota internet. Pengguna Hiqeo Plus memperoleh metrik VAM, beban latihan ACWR, dan pergeseran kelelahan.',
    primaryCtaLabel: 'Lihat Paket Hiqeo Plus',
    primaryCtaHref: '/langganan',
    secondaryCtaLabel: 'Buka Peta Offline',
    secondaryCtaHref: '/peta-offline',
    specs: [
      {
        label: 'Profil daya',
        value: 'Normal, Hemat, Kritis',
        detail: 'Menyesuaikan daya baterai secara adaptif',
      },
      {
        label: 'Segmentasi medan',
        value: '3 zona kemiringan',
        detail: 'Menanjak, datar, dan menurun',
      },
      {
        label: 'Analisis performa',
        value: 'VAM, ACWR & Drift',
        detail: 'Tersedia penuh di paket Hiqeo Plus',
      },
      {
        label: 'Rekam mandiri',
        value: 'Tanpa sinyal',
        detail: 'Tersimpan aman langsung di perangkat',
      },
    ],
  },
  {
    id: 'sos',
    tabLabel: 'SOS Hybrid',
    categoryLabel: 'Keselamatan darurat',
    headline: 'Protokol darurat saat sinyal ada maupun hilang',
    body: 'Geser tuas SOS untuk mengirim koordinat ke sesama pendaki Hiqeo dalam radius 5 km dan kontak darurat saat terhubung internet. Ketika jaringan data terputus, akses panggilan bebas pulsa 112, Basarnas 115, dan draf SMS koordinat.',
    primaryCtaLabel: 'Pelajari Protokol SOS',
    primaryCtaHref: '/protokol-sos',
    secondaryCtaLabel: 'Buka Peta Offline',
    secondaryCtaHref: '/peta-offline',
    specs: [
      {
        label: 'Pemicu aman',
        value: 'Tuas geser SOS',
        detail: 'Mencegah sinyal darurat tertekan di saku',
      },
      {
        label: 'Siaran terdekat',
        value: 'Radius 5 km',
        detail: 'Menjangkau pendaki dan kontak darurat',
      },
      {
        label: 'Saluran bebas pulsa',
        value: '112 & Basarnas 115',
        detail: 'Aktif meski paket internet tidak tersedia',
      },
      {
        label: 'Cadangan teks',
        value: 'SMS koordinat GPS',
        detail: 'Membawa lintang, bujur, dan elevasi akhir',
      },
    ],
  },
  {
    id: 'kartu',
    tabLabel: 'Kartu Riwayat',
    categoryLabel: 'Dokumentasi perjalanan',
    headline: 'Ringkas perjalanan jadi kartu siap bagikan',
    body: 'Ubah catatan pendakian menjadi kartu visual rasio 4:5 dengan tiga pilihan tata letak. Aktifkan penyamaran titik awal dan akhir untuk menjaga privasi lokasi basecamp sebelum mengunggah ke media sosial.',
    primaryCtaLabel: 'Unduh Aplikasi Hiqeo',
    primaryCtaHref: '/unduh',
    secondaryCtaLabel: 'Buka Peta Offline',
    secondaryCtaHref: '/peta-offline',
    specs: [
      {
        label: 'Rasio kanvas',
        value: 'Potret 4:5',
        detail: 'Siap unggah dengan detail tajam',
      },
      {
        label: 'Pilihan gaya',
        value: '3 tata letak',
        detail: 'Profil elevasi, fokus metrik, dan peta rute',
      },
      {
        label: 'Privasi basecamp',
        value: 'Samarkan ujung rute',
        detail: 'Menjaga lokasi awal dan titik pulang',
      },
      {
        label: 'Simpan cepat',
        value: 'Langsung ke galeri',
        detail: 'Siap pakai tanpa penyuntingan tambahan',
      },
    ],
  },
];

interface KeyWaypointPlacement {
  name: string;
  shortLabel: string;
  side: 'left' | 'right';
  calloutX: number;
  calloutY: number;
}

const KEY_WAYPOINT_PLACEMENTS: readonly KeyWaypointPlacement[] = [
  {
    name: 'Basecamp Sembalun',
    shortLabel: 'Basecamp',
    side: 'right',
    calloutX: 562,
    calloutY: 48,
  },
  {
    name: 'Pos 2',
    shortLabel: 'Pos 2',
    side: 'left',
    calloutX: 332,
    calloutY: 118,
  },
  {
    name: 'Pos 4',
    shortLabel: 'Pos 4',
    side: 'right',
    calloutX: 432,
    calloutY: 192,
  },
  {
    name: 'Pelawangan Sembalun',
    shortLabel: 'Pelawangan',
    side: 'left',
    calloutX: 234,
    calloutY: 232,
  },
  {
    name: 'Puncak Rinjani',
    shortLabel: 'Puncak',
    side: 'right',
    calloutX: 406,
    calloutY: 330,
  },
];

const intFmt = new Intl.NumberFormat('id-ID');

function GpxMapShowcaseVisual() {
  const [selectedName, setSelectedName] = useState<string>('Pelawangan Sembalun');

  const keyWaypoints = useMemo(() => {
    return KEY_WAYPOINT_PLACEMENTS.map((placement) => {
      const wpt =
        RINJANI_GPX_DATA.waypoints.find((item) => item.name === placement.name) ??
        RINJANI_GPX_DATA.waypoints[0];
      return {
        ...wpt,
        ...placement,
      };
    });
  }, []);

  const activeWpt =
    keyWaypoints.find((w) => w.name === selectedName) ??
    keyWaypoints[3];

  const chartPoints = useMemo(() => {
    const series = RINJANI_GPX_DATA.elevationSeries;
    const minEle = Math.min(...series.map((s) => s.eleM));
    const maxEle = Math.max(...series.map((s) => s.eleM));
    const span = Math.max(1, maxEle - minEle);

    const pts = series.map((pt) => {
      const cx = pt.frac * 600;
      const cy = 82 - ((pt.eleM - minEle) / span) * 66;
      return { ...pt, cx, cy };
    });

    const activeX = activeWpt.distFraction * 600;
    const activeY = 82 - ((activeWpt.eleM - minEle) / span) * 66;

    const splitIdx = Math.max(
      1,
      pts.findIndex((p) => p.frac >= activeWpt.distFraction),
    );
    const activeSlice = pts.slice(0, splitIdx + 1);
    const activePath =
      activeSlice.length > 0
        ? `M ${activeSlice.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' L ')}`
        : '';

    const wptMarkers = keyWaypoints.map((w) => ({
      ...w,
      cx: w.distFraction * 600,
      cy: 82 - ((w.eleM - minEle) / span) * 66,
    }));

    return {
      fullLine: `M ${pts.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' L ')}`,
      fullArea: `M ${pts.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' L ')} L 600,92 L 0,92 Z`,
      activePath,
      activeX,
      activeY,
      wptMarkers,
    };
  }, [activeWpt, keyWaypoints]);

  // Split trail polyline up to active waypoint for highlighted progress trace
  const highlightedMapTrail = useMemo(() => {
    const pts = RINJANI_GPX_DATA.trailPoints;
    const endIdx = Math.max(
      2,
      Math.round(activeWpt.distFraction * (pts.length - 1)) + 1,
    );
    return pts
      .slice(0, endIdx)
      .map((pair) => `${pair[0]},${pair[1]}`)
      .join(' ');
  }, [activeWpt.distFraction]);

  return (
    <div className="relative w-full rounded-[20px] bg-surface border border-white/[0.09] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      {/* Dedicated Top Route Header Strip (Prevents GPX path colliding with floating label) */}
      <div className="border-b border-white/[0.08] bg-obsidian px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-alabaster shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-frost truncate">
            Gunung Rinjani, Via Sembalun
          </span>
        </div>
        <span className="text-xs font-mono tabular-nums text-slateMuted shrink-0">
          {RINJANI_GPX_DATA.distanceLabel}
        </span>
      </div>

      {/* Top Topographic Map Canvas */}
      <div className="relative w-full h-[252px] sm:h-[296px] bg-obsidian">
        <svg
          className="w-full h-full"
          viewBox="0 0 800 380"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Peta kontur jalur Gunung Rinjani via Sembalun"
        >
          <defs>
            <radialGradient id="rinjaniAmbientGlow" cx="46%" cy="54%" r="48%">
              <stop offset="0%" stopColor={PRISM.primary} stopOpacity="0.09" />
              <stop offset="70%" stopColor={PRISM.background} stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="800" height="380" fill={PRISM.background} />
          <rect width="800" height="380" fill="url(#rinjaniAmbientGlow)" />

          {/* Fine natural topographic contour rings centered on Rinjani ridge & caldera */}
          <g fill="none" stroke="rgba(245,247,250,0.085)" strokeWidth="1">
            <path d="M 110,275 C 145,175 235,95 365,80 C 485,68 585,115 638,195 C 685,265 635,342 520,360 C 375,380 180,350 110,275 Z" />
            <path d="M 155,265 C 185,180 262,115 366,104 C 466,94 548,134 590,200 C 626,258 585,322 486,338 C 362,356 212,326 155,265 Z" />
            <path
              stroke="rgba(245,247,250,0.12)"
              d="M 205,254 C 232,188 292,138 368,130 C 442,122 504,154 536,204 C 562,248 532,300 452,314 C 354,328 242,304 205,254 Z"
            />
            <path
              stroke="rgba(245,247,250,0.15)"
              d="M 248,246 C 272,198 316,164 368,158 C 418,152 460,178 480,214 C 496,246 472,282 414,292 C 344,304 268,284 248,246 Z"
            />
            <path
              stroke="rgba(244,241,234,0.16)"
              d="M 288,240 C 304,210 330,188 364,184 C 396,180 422,198 434,222 C 444,244 426,268 388,274 C 342,282 298,266 288,240 Z"
            />
          </g>

          {/* Leader lines from trail points to non-overlapping outer callout anchors (sm+) */}
          <g className="hidden sm:inline" strokeWidth="1" strokeLinecap="round">
            {keyWaypoints.map((wpt) => {
              const isSelected = wpt.name === activeWpt.name;
              const elbowX = wpt.side === 'right' ? wpt.calloutX - 10 : wpt.calloutX + 10;
              return (
                <polyline
                  key={`leader-${wpt.name}`}
                  points={`${wpt.x},${wpt.y} ${elbowX},${wpt.calloutY} ${wpt.calloutX},${wpt.calloutY}`}
                  fill="none"
                  stroke={isSelected ? 'rgba(244,241,234,0.72)' : 'rgba(245,247,250,0.18)'}
                  strokeDasharray={isSelected ? undefined : '2 3'}
                />
              );
            })}
          </g>

          {/* Base full GPX path */}
          <polyline
            points={RINJANI_GPX_DATA.trailPolyline}
            fill="none"
            stroke="rgba(244,241,234,0.28)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active progress GPX segment */}
          <polyline
            points={highlightedMapTrail}
            fill="none"
            stroke={PRISM.primary}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle minor trail nodes (Pos 1, Pos 3) */}
          {RINJANI_GPX_DATA.waypoints
            .filter((w) => w.name === 'Pos 1' || w.name === 'Pos 3')
            .map((w) => (
              <circle
                key={`minor-${w.name}`}
                cx={w.x}
                cy={w.y}
                r="3"
                fill={PRISM.background}
                stroke="rgba(244,241,234,0.55)"
                strokeWidth="1.5"
              />
            ))}

          {/* Interactive trail dots on SVG */}
          {keyWaypoints.map((wpt) => {
            const isSelected = wpt.name === activeWpt.name;
            return (
              <g
                key={`dot-${wpt.name}`}
                transform={`translate(${wpt.x}, ${wpt.y})`}
                onClick={() => setSelectedName(wpt.name)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx="0"
                    cy="0"
                    r="11"
                    fill="rgba(244,241,234,0.16)"
                    stroke="rgba(244,241,234,0.45)"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx="0"
                  cy="0"
                  r={isSelected ? 5.5 : wpt.isSummit ? 4.8 : 4}
                  fill={isSelected || wpt.isSummit ? PRISM.primary : PRISM.background}
                  stroke={isSelected ? PRISM.textPrimary : PRISM.primary}
                  strokeWidth={isSelected ? '2' : '1.6'}
                />
              </g>
            );
          })}

          {/* Minimal bottom-right compass indicator */}
          <g transform="translate(744, 326)" aria-hidden="true">
            <circle
              cx="16"
              cy="16"
              r="14"
              fill="rgba(8,11,18,0.85)"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            <path d="M 16,7 L 19.5,16 L 16,14.5 L 12.5,16 Z" fill={PRISM.primary} />
            <path d="M 16,25 L 19.5,16 L 16,17.5 L 12.5,16 Z" fill={PRISM.textSecondary} />
          </g>
        </svg>

        {/* Interactive Non-Overlapping Desktop/Tablet Callout Pills (hidden on xs, clean row below) */}
        <div className="hidden sm:block absolute inset-0 pointer-events-none">
          {keyWaypoints.map((wpt) => {
            const isSelected = wpt.name === activeWpt.name;
            const leftPct = (wpt.calloutX / 800) * 100;
            const topPct = (wpt.calloutY / 380) * 100;
            const positionStyle: React.CSSProperties =
              wpt.side === 'right'
                ? { left: `${leftPct}%`, top: `${topPct}%`, transform: 'translateY(-50%)' }
                : { right: `${100 - leftPct}%`, top: `${topPct}%`, transform: 'translateY(-50%)' };

            return (
              <button
                key={`pill-${wpt.name}`}
                type="button"
                style={positionStyle}
                aria-pressed={isSelected}
                onMouseEnter={() => setSelectedName(wpt.name)}
                onFocus={() => setSelectedName(wpt.name)}
                onClick={() => setSelectedName(wpt.name)}
                className={cn(
                  'pointer-events-auto absolute z-10 min-h-[28px] px-2.5 py-1 rounded-lg border text-[11px] leading-none flex items-center gap-2 whitespace-nowrap tabular-nums transition-all',
                  isSelected
                    ? 'bg-secondary border-alabaster/70 text-frost shadow-[0_6px_18px_rgba(0,0,0,0.5)]'
                    : 'bg-obsidian/[0.92] border-white/[0.12] text-slateMuted hover:text-frost hover:border-white/30'
                )}
              >
                <span className={cn('font-semibold', isSelected ? 'text-alabaster' : 'text-frost')}>
                  {wpt.name}
                </span>
                <span className="text-[10px] font-mono text-slateMuted">
                  {intFmt.format(wpt.eleM)} m
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Compact Waypoint Switcher (wraps cleanly on 360-430px screens with zero clipping) */}
      <div className="sm:hidden border-t border-white/[0.08] bg-obsidian px-3 py-2.5 flex flex-wrap items-center gap-1.5">
        {keyWaypoints.map((wpt) => {
          const isSelected = wpt.name === activeWpt.name;
          return (
            <button
              key={`mob-wpt-${wpt.name}`}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedName(wpt.name)}
              className={cn(
                'min-h-[34px] px-2.5 py-1 rounded-lg border text-[11.5px] font-medium whitespace-nowrap tabular-nums transition-colors',
                isSelected
                  ? 'bg-alabaster/[0.15] border-alabaster/60 text-frost'
                  : 'bg-surface border-white/10 text-slateMuted'
              )}
            >
              {wpt.shortLabel} · {intFmt.format(wpt.eleM)} m
            </button>
          );
        })}
      </div>

      {/* Docked Interactive Elevation Profile */}
      <div className="border-t border-white/[0.08] bg-obsidian px-4 sm:px-5 py-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-alabaster shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-[13px] font-semibold text-frost truncate">
              {activeWpt.name}
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 text-xs font-mono tabular-nums text-slateMuted">
            <span>
              <strong className="text-frost">{intFmt.format(activeWpt.eleM)}</strong> mdpl
            </span>
            <span>
              <strong className="text-frost">{activeWpt.distKm.toFixed(1).replace('.', ',')}</strong> km
            </span>
            <span className="text-alabaster">
              +{intFmt.format(activeWpt.gainFromStartM)} m
            </span>
          </div>
        </div>

        <svg
          className="w-full h-[64px] overflow-visible"
          viewBox="0 0 600 94"
          preserveAspectRatio="none"
          aria-label="Profil elevasi interaktif Gunung Rinjani"
        >
          {/* Baseline */}
          <line x1="0" y1="90" x2="600" y2="90" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          {/* Full terrain fill & trace */}
          <path d={chartPoints.fullArea} fill="rgba(244,241,234,0.08)" />
          <path d={chartPoints.fullLine} fill="none" stroke="rgba(155,166,184,0.38)" strokeWidth="1.5" />
          {/* Highlighted climb up to active waypoint */}
          {chartPoints.activePath && (
            <path d={chartPoints.activePath} fill="none" stroke={PRISM.primary} strokeWidth="2.4" strokeLinecap="round" />
          )}
          {/* Vertical marker at active waypoint */}
          <line
            x1={chartPoints.activeX}
            y1={chartPoints.activeY}
            x2={chartPoints.activeX}
            y2="90"
            stroke="rgba(244,241,234,0.55)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          {/* Clickable waypoint nodes along curve */}
          {chartPoints.wptMarkers.map((marker) => {
            const isSelected = marker.name === activeWpt.name;
            return (
              <g
                key={`chart-node-${marker.name}`}
                onClick={() => setSelectedName(marker.name)}
                className="cursor-pointer"
              >
                <circle cx={marker.cx} cy={marker.cy} r="10" fill="transparent" />
                <circle
                  cx={marker.cx}
                  cy={marker.cy}
                  r={isSelected ? 4.5 : 3}
                  fill={isSelected ? PRISM.primary : PRISM.background}
                  stroke={isSelected ? PRISM.textPrimary : 'rgba(244,241,234,0.75)'}
                  strokeWidth={isSelected ? '2' : '1.4'}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface PowerProfileSpec {
  id: PowerProfileId;
  label: string;
  gpsInterval: string;
  syncInterval: string;
  enduranceLabel: string;
  endurancePct: number;
  note: string;
}

const POWER_PROFILES: readonly PowerProfileSpec[] = [
  {
    id: 'normal',
    label: 'Normal',
    gpsInterval: '1 detik',
    syncInterval: '60 detik',
    enduranceLabel: '~10 jam',
    endurancePct: 46,
    note: 'Presisi penuh untuk navigasi jalur teknis',
  },
  {
    id: 'hemat',
    label: 'Hemat',
    gpsInterval: '1 detik',
    syncInterval: '3 menit',
    enduranceLabel: '~14 jam',
    endurancePct: 68,
    note: 'Akurasi rute terjaga dengan efisiensi sinkronisasi',
  },
  {
    id: 'kritis',
    label: 'Kritis',
    gpsInterval: '5 detik',
    syncInterval: '10 menit',
    enduranceLabel: '~22 jam',
    endurancePct: 94,
    note: 'Prioritas daya tahan baterai di sisa di bawah 20%',
  },
];

const VAM_BARS = [
  { label: '0-2', pct: 48 },
  { label: '2-4', pct: 62 },
  { label: '4-6', pct: 74 },
  { label: '6-8', pct: 86 },
  { label: '8-10', pct: 95 },
  { label: '10-12', pct: 78 },
];

const TELEMETRY_ZONES = [
  { label: 'Pos 1', distKm: 3.2, eleM: 1423, slopeLabel: '+11%', pace: "18'40\"/km", color: PRISM.zoneClimb },
  { label: 'Pos 3', distKm: 6.3, eleM: 1789, slopeLabel: '+14%', pace: "21'15\"/km", color: PRISM.zoneClimb },
  { label: 'Pelawangan', distKm: 8.8, eleM: 2613, slopeLabel: '+26%', pace: "26'50\"/km", color: PRISM.zoneClimb },
  { label: 'Puncak', distKm: 12.8, eleM: 3726, slopeLabel: '+28%', pace: "29'20\"/km", color: PRISM.primary },
];

function TrackingShowcaseVisual() {
  const [powerId, setPowerId] = useState<PowerProfileId>('hemat');
  const [zoneIdx, setZoneIdx] = useState<number>(2);

  const activePower = POWER_PROFILES.find((p) => p.id === powerId) ?? POWER_PROFILES[1];
  const activeSegment = TELEMETRY_ZONES[zoneIdx] ?? TELEMETRY_ZONES[2];

  const segments = useMemo(() => {
    const series = RINJANI_GPX_DATA.elevationSeries;
    const minE = Math.min(...series.map((s) => s.eleM));
    const maxE = Math.max(...series.map((s) => s.eleM));
    const span = Math.max(1, maxE - minE);

    const coords = series.map((pt, i) => {
      const x = pt.frac * 560;
      const y = 84 - ((pt.eleM - minE) / span) * 68;
      // Pace proxy curve reacting inversely to steep grades
      const paceY = 26 + Math.min(48, Math.max(6, Math.abs(pt.gradePct) * 1.35 + (i / series.length) * 14));
      return { ...pt, x, y, paceY };
    });

    const strokeSegs = [];
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      const color =
        b.zone === 'uphill' ? PRISM.zoneClimb : b.zone === 'downhill' ? PRISM.zoneDescent : PRISM.zoneFlat;
      strokeSegs.push({
        key: i,
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        color,
      });
    }

    const paceLine = `M ${coords.map((c) => `${c.x.toFixed(1)},${c.paceY.toFixed(1)}`).join(' L ')}`;
    const areaPath = `M ${coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' L ')} L 560,92 L 0,92 Z`;

    return { strokeSegs, paceLine, areaPath };
  }, []);

  return (
    <div className="relative w-full rounded-[20px] bg-surface border border-white/[0.09] overflow-hidden p-4 sm:p-5 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      {/* Header + Slope Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-frost">Telemetri Pendakian</div>
          <div className="text-xs text-slateMuted tabular-nums">
            Simulasi rute Rinjani · {RINJANI_GPX_DATA.distanceLabel}
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slateMuted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-zoneClimb" aria-hidden="true" />
            <span>Menanjak</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-zoneFlat" aria-hidden="true" />
            <span>Datar</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-zoneDescent" aria-hidden="true" />
            <span>Menurun</span>
          </span>
        </div>
      </div>

      {/* Multi-Segment Elevation & Pace Telemetry Graph */}
      <div className="rounded-xl bg-obsidian border border-white/[0.07] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div className="flex items-center gap-1.5">
            {TELEMETRY_ZONES.map((z, idx) => (
              <button
                key={z.label}
                type="button"
                aria-pressed={zoneIdx === idx}
                onClick={() => setZoneIdx(idx)}
                className={cn(
                  'min-h-[28px] px-2.5 rounded-md text-[11px] font-medium transition-colors',
                  zoneIdx === idx
                    ? 'bg-white/10 text-frost'
                    : 'text-slateMuted hover:text-frost'
                )}
              >
                {z.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-slateMuted">
            <span>
              Elev <strong className="text-frost">{intFmt.format(activeSegment.eleM)} m</strong>
            </span>
            <span>
              Kemiringan <strong className="text-zoneClimb">{activeSegment.slopeLabel}</strong>
            </span>
            <span>
              Pace <strong className="text-alabaster">{activeSegment.pace}</strong>
            </span>
          </div>
        </div>

        <svg
          className="w-full h-[84px] overflow-visible"
          viewBox="0 0 560 94"
          preserveAspectRatio="none"
          aria-label="Grafik elevasi multi-segmen dan kurva pace"
        >
          <path d={segments.areaPath} fill="rgba(242,166,90,0.06)" />
          {/* Dashed Pace Curve */}
          <path
            d={segments.paceLine}
            fill="none"
            stroke="rgba(245,247,250,0.34)"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          {/* Multi-color Slope-coded Elevation Trace */}
          {segments.strokeSegs.map((seg) => (
            <line
              key={seg.key}
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke={seg.color}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>

      {/* 3 Precision Telemetry Instruments (Data Visualizations, Zero Empty Prose Boxes) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* VAM Instrument */}
        <div className="rounded-xl bg-secondary p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-slateMuted">Kecepatan VAM</span>
            <span className="text-[11px] font-mono text-alabaster tabular-nums">Zona tanjak</span>
          </div>
          <div className="font-sans font-bold text-xl text-frost tabular-nums">
            462 <span className="text-xs font-medium text-slateMuted">m/jam</span>
          </div>
          <div className="flex items-end gap-1.5 h-6 pt-1" aria-hidden="true">
            {VAM_BARS.map((bar, idx) => (
              <div
                key={bar.label}
                className="flex-1 rounded-sm transition-all"
                style={{
                  height: `${bar.pct}%`,
                  backgroundColor: idx >= 3 ? PRISM.primary : 'rgba(155,166,184,0.28)',
                }}
              />
            ))}
          </div>
        </div>

        {/* ACWR Gauge */}
        <div className="rounded-xl bg-secondary p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-slateMuted">Beban ACWR</span>
            <span className="text-[11px] font-medium text-emeraldCheck">Optimal</span>
          </div>
          <div className="font-sans font-bold text-xl text-frost tabular-nums">
            1,08 <span className="text-xs font-medium text-slateMuted">7 vs 28 hr</span>
          </div>
          <div className="space-y-1">
            <div className="relative h-2 rounded-full bg-secondary overflow-hidden flex">
              <div className="w-[30%] bg-white/10" />
              <div className="w-[45%] bg-emeraldCheck/45" />
              <div className="w-[25%] bg-zoneClimb/45" />
              <span
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-1.5 rounded-full bg-frost shadow"
                style={{ left: '54%' }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slateMuted tabular-nums">
              <span>0,8</span>
              <span>1,3</span>
              <span>1,5+</span>
            </div>
          </div>
        </div>

        {/* Fatigue Drift Split Bar */}
        <div className="rounded-xl bg-secondary p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-slateMuted">Fatigue Drift</span>
            <span className="text-[11px] font-mono text-frost tabular-nums">+7,4%</span>
          </div>
          <div className="space-y-1.5 text-[11px] tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slateMuted">Paruh 1</span>
              <span className="font-mono text-frost">24&apos;10&quot;/km</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full bg-alabaster w-[76%]" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slateMuted">Paruh 2</span>
              <span className="font-mono text-frost">25&apos;58&quot;/km</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full bg-zoneClimb w-[82%]" />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Power Profile Simulator */}
      <div className="rounded-xl bg-obsidian border border-white/[0.07] p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <BatteryCharging className="w-4 h-4 text-alabaster shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-frost">Simulasi Profil Daya</span>
          </div>
          <div
            role="radiogroup"
            aria-label="Pilih profil daya GPS"
            className="inline-flex items-center gap-1 rounded-full bg-secondary p-1 self-start sm:self-auto"
          >
            {POWER_PROFILES.map((profile) => {
              const selected = profile.id === activePower.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPowerId(profile.id)}
                  className={cn(
                    'min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors',
                    selected
                      ? profile.id === 'kritis'
                        ? 'bg-warning/20 text-warningText'
                        : 'bg-alabaster text-ctaInk'
                      : 'text-slateMuted hover:text-frost'
                  )}
                >
                  {profile.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
          <div>
            <div className="text-[11px] text-slateMuted">Sampling GPS</div>
            <div className="font-mono font-bold text-frost">{activePower.gpsInterval}</div>
          </div>
          <div>
            <div className="text-[11px] text-slateMuted">Interval sinkron</div>
            <div className="font-mono font-bold text-frost">{activePower.syncInterval}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slateMuted">Estimasi tahan</div>
            <div className="font-mono font-bold text-alabaster">{activePower.enduranceLabel}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                activePower.id === 'kritis' ? 'bg-zoneClimb' : 'bg-alabaster'
              )}
              style={{ width: `${activePower.endurancePct}%` }}
            />
          </div>
          <p className="text-[11px] text-slateMuted">{activePower.note}</p>
        </div>
      </div>
    </div>
  );
}

function SosShowcaseVisual() {
  const [sosMode, setSosMode] = useState<SosModeId>('online');
  const reducedMotion = usePrefersReducedMotion();

  const flowSteps =
    sosMode === 'online'
      ? [
          {
            step: '1',
            title: 'Koordinat GPS terkunci',
            detail: '-8,3881°, 116,4427° · 2.613 mdpl',
            active: true,
          },
          {
            step: '2',
            title: 'Siaran radius 5 km aktif',
            detail: 'Notifikasi darurat terkirim ke pengguna Hiqeo terdekat',
            active: true,
          },
          {
            step: '3',
            title: 'Kontak darurat diberitahu',
            detail: 'Tautan koordinat langsung menuju kontak keluarga',
            active: true,
          },
        ]
      : [
          {
            step: '1',
            title: 'Titik lokasi terakhir tersimpan',
            detail: '-8,3881°, 116,4427° · 2.613 mdpl',
            active: true,
          },
          {
            step: '2',
            title: 'Panggilan bebas pulsa 112 & 115',
            detail: 'Dial langsung ke layanan darurat nasional dan Basarnas',
            active: true,
          },
          {
            step: '3',
            title: 'Draf SMS koordinat GPS siap kirim',
            detail: 'Mengirim posisi dan ketinggian lewat SMS standar',
            active: true,
          },
        ];

  return (
    <div className="relative w-full rounded-[20px] bg-surface border border-white/[0.09] overflow-hidden p-4 sm:p-5 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      {/* Header + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-warningText shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold text-frost">Alur Eskalasi SOS</span>
        </div>
        <div
          role="radiogroup"
          aria-label="Pilih skenario konektivitas SOS"
          className="inline-flex items-center gap-1 rounded-full bg-obsidian border border-white/10 p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={sosMode === 'online'}
            onClick={() => setSosMode('online')}
            className={cn(
              'min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors',
              sosMode === 'online' ? 'bg-alabaster/20 text-alabaster' : 'text-slateMuted hover:text-frost'
            )}
          >
            Mode Online
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={sosMode === 'offline'}
            onClick={() => setSosMode('offline')}
            className={cn(
              'min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors',
              sosMode === 'offline' ? 'bg-warning/20 text-warningText' : 'text-slateMuted hover:text-frost'
            )}
          >
            Mode Offline
          </button>
        </div>
      </div>

      {/* Main Split: Beacon Stage + Escalation Steps */}
      <div className="grid grid-cols-1 sm:grid-cols-[1.05fr_1fr] gap-4 items-center">
        {/* Topographic Radar Beacon / Cellular Fallback */}
        <div className="relative rounded-2xl bg-obsidian border border-white/[0.07] p-3 aspect-[4/3] sm:aspect-square max-h-[250px] w-full mx-auto flex items-center justify-center overflow-hidden">
          {sosMode === 'online' ? (
            <svg
              viewBox="0 0 260 220"
              className="w-full h-full"
              aria-label="Visualisasi jangkauan siaran darurat radius 5 km"
            >
              {/* Subtle topographic contours */}
              <g fill="none" stroke="rgba(245,247,250,0.08)" strokeWidth="1">
                <path d="M 35,165 C 55,105 98,68 148,65 C 195,62 228,96 236,138 C 242,175 204,198 145,200 C 86,202 25,192 35,165 Z" />
                <path d="M 62,155 C 76,112 108,85 144,82 C 180,80 202,106 208,136 C 212,162 182,178 142,180 C 98,182 54,172 62,155 Z" />
              </g>

              {/* Concentric 1km, 3km, 5km radius rings */}
              <circle cx="130" cy="112" r="88" fill="none" stroke="rgba(244,241,234,0.22)" strokeDasharray="3 4" />
              <circle cx="130" cy="112" r="58" fill="none" stroke="rgba(244,241,234,0.32)" />
              <circle cx="130" cy="112" r="30" fill="rgba(224,112,92,0.08)" stroke="rgba(224,112,92,0.45)" />

              {/* Calm single expanding pulse ring when motion allowed */}
              {!reducedMotion && (
                <circle
                  cx="130"
                  cy="112"
                  r="42"
                  fill="none"
                  stroke={PRISM.warning}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                >
                  <animate attributeName="r" from="16" to="86" dur="3.4s" repeatCount="indefinite" />
                  <animate attributeName="stroke-opacity" from="0.55" to="0" dur="3.4s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Nearby Hiqeo responder nodes inside 5 km */}
              <g>
                <circle cx="84" cy="76" r="4" fill={PRISM.primary} />
                <circle cx="186" cy="88" r="4" fill={PRISM.primary} />
                <circle cx="164" cy="164" r="4" fill={PRISM.primary} />
                <line x1="130" y1="112" x2="84" y2="76" stroke="rgba(244,241,234,0.35)" strokeWidth="1" />
                <line x1="130" y1="112" x2="186" y2="88" stroke="rgba(244,241,234,0.35)" strokeWidth="1" />
                <line x1="130" y1="112" x2="164" y2="164" stroke="rgba(244,241,234,0.35)" strokeWidth="1" />
              </g>

              {/* Center locked SOS beacon */}
              <circle cx="130" cy="112" r="7" fill={PRISM.warning} stroke={PRISM.background} strokeWidth="2.5" />

              {/* Ring scale labels */}
              <text x="130" y="18" textAnchor="middle" fill={PRISM.textSecondary} fontSize="9.5" fontFamily="var(--font-space-mono), monospace">
                Radius 5 km · Pelawangan Sembalun
              </text>
              <text x="192" y="128" fill={PRISM.primary} fontSize="8.5" fontFamily="var(--font-space-mono), monospace">
                3 perangkat
              </text>
            </svg>
          ) : (
            <div className="w-full h-full flex flex-col justify-between p-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-slateMuted">
                <span>Tanpa internet</span>
                <span className="text-warningText">Seluler / SMS</span>
              </div>
              <div className="space-y-2 my-auto">
                <div className="rounded-xl bg-secondary border border-white/10 px-3 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-frost">Basarnas 115</div>
                    <div className="text-[11px] text-slateMuted">Panggilan pencarian &amp; pertolongan</div>
                  </div>
                  <PhoneCall className="w-4 h-4 text-warningText shrink-0" aria-hidden="true" />
                </div>
                <div className="rounded-xl bg-secondary border border-white/10 px-3 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-frost">Darurat Nasional 112</div>
                    <div className="text-[11px] text-slateMuted">Bebas pulsa operator</div>
                  </div>
                  <Radio className="w-4 h-4 text-alabaster shrink-0" aria-hidden="true" />
                </div>
              </div>
              <div className="rounded-lg bg-secondary px-2.5 py-2 text-[10.5px] font-mono text-slateMuted tabular-nums">
                SMS: HIQEO SOS -8.3881, 116.4427 (2613m)
              </div>
            </div>
          )}
        </div>

        {/* Clean 3-Step Vertical Escalation Flow */}
        <div className="space-y-3.5 py-1">
          {flowSteps.map((item, idx) => (
            <div key={item.title} className="relative flex items-start gap-3">
              {idx < flowSteps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute left-[13px] top-7 bottom-[-16px] w-px bg-white/[0.12]"
                />
              )}
              <span
                className={cn(
                  'relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 tabular-nums',
                  idx === 0
                    ? 'bg-warning/20 text-warningText border border-warning/40'
                    : 'bg-secondary text-alabaster border border-alabaster/35'
                )}
              >
                {item.step}
              </span>
              <div className="min-w-0 pt-0.5">
                <div className="text-xs sm:text-[13px] font-semibold text-frost">
                  {item.title}
                </div>
                <div className="mt-0.5 text-[11.5px] text-slateMuted leading-snug tabular-nums">
                  {item.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const KARTU_LAYOUT_OPTIONS: readonly { id: KartuLayoutId; label: string; hint: string }[] = [
  { id: 'profil', label: 'Profil Elevasi', hint: 'Menampilkan kurva tanjakan dari kaki hingga puncak' },
  { id: 'metrik', label: 'Fokus Metrik', hint: 'Menyorot angka elevasi dan jarak dengan tipografi besar' },
  { id: 'peta', label: 'Peta Rute', hint: 'Menampilkan lintasan 2D GPX di atas kontur gelap' },
];

function KartuShowcaseVisual() {
  const [layout, setLayout] = useState<KartuLayoutId>('profil');
  const [hideEndpoints, setHideEndpoints] = useState<boolean>(false);

  // Real Rinjani 2D coordinates scaled nicely inside 180x140 canvas for Kartu 'Peta Rute'
  const miniRoute = useMemo(() => {
    const pts = RINJANI_GPX_DATA.trailPoints;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);

    const mapped = pts.map(([x, y]) => {
      const mx = 18 + ((x - minX) / w) * 144;
      const my = 14 + ((y - minY) / h) * 108;
      return [Number(mx.toFixed(1)), Number(my.toFixed(1))] as const;
    });

    const startTrim = Math.floor(mapped.length * 0.16);
    const endTrim = Math.ceil(mapped.length * 0.86);
    const fullStr = mapped.map((p) => `${p[0]},${p[1]}`).join(' ');
    const safeStr = mapped
      .slice(startTrim, endTrim)
      .map((p) => `${p[0]},${p[1]}`)
      .join(' ');

    return {
      fullStr,
      safeStr,
      startPt: mapped[0],
      endPt: mapped[mapped.length - 1],
      safeStartPt: mapped[startTrim],
      safeEndPt: mapped[endTrim - 1],
    };
  }, []);

  return (
    <div className="relative w-full rounded-[20px] bg-surface border border-white/[0.09] overflow-hidden p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Centerpiece Live 4:5 Shareable Card */}
        <div className="relative w-[224px] sm:w-[238px] aspect-[4/5] rounded-[18px] overflow-hidden border border-white/20 shadow-[0_22px_50px_rgba(0,0,0,0.65)] shrink-0 bg-obsidian">
          <img
            src="/images/hero-mountain.jpg"
            alt="Latar puncak gunung pada kartu riwayat Hiqeo"
            width={1376}
            height={768}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-obsidian/55 to-obsidian/95"
          />

          {/* Subtle Topographic Watermark Layer */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 300"
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
          >
            <g fill="none" stroke={PRISM.textPrimary} strokeWidth="0.7">
              <path d="M -20,210 C 40,165 110,150 185,175 C 230,190 250,210 265,230" />
              <path d="M -10,235 C 55,190 120,175 190,200 C 235,215 255,235 270,255" />
            </g>
          </svg>

          <div className="relative z-10 h-full p-4 flex flex-col justify-between">
            {/* Card Header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-alabaster">Gunung Rinjani</div>
                <div className="text-[10.5px] text-frost/80">
                  {hideEndpoints ? 'Jalur disamarkan' : 'Via Sembalun'}
                </div>
              </div>
              <span className="text-[11px] font-bold tracking-[0.06em] text-frost/90">Hiqeo</span>
            </div>

            {/* Center Dynamic Composition based on selected 3 layouts */}
            <div className="my-auto">
              {layout === 'profil' && (
                <div className="space-y-2">
                  <svg viewBox="0 0 200 78" className="w-full h-[76px]" aria-hidden="true">
                    <path
                      d="M 8,66 L 34,62 L 62,55 L 92,48 L 120,38 L 148,26 L 172,18 L 192,10"
                      fill="none"
                      stroke={hideEndpoints ? 'rgba(245,247,250,0.22)' : PRISM.primary}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeDasharray={hideEndpoints ? '4 4' : undefined}
                    />
                    {hideEndpoints && (
                      <path
                        d="M 42,60 L 62,55 L 92,48 L 120,38 L 148,26 L 164,20"
                        fill="none"
                        stroke={PRISM.primary}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    )}
                    <circle
                      cx={hideEndpoints ? 164 : 192}
                      cy={hideEndpoints ? 20 : 10}
                      r="3.5"
                      fill={PRISM.primary}
                    />
                  </svg>
                  <div className="text-[10px] font-mono text-frost/75 tabular-nums flex justify-between">
                    <span>{hideEndpoints ? 'Awal tersembunyi' : '1.060 m'}</span>
                    <span>{hideEndpoints ? 'Akhir tersembunyi' : '3.726 m'}</span>
                  </div>
                </div>
              )}

              {layout === 'metrik' && (
                <div className="py-2 space-y-1 text-left">
                  <div className="text-[11px] text-frost/75">Elevasi puncak</div>
                  <div className="font-sans font-extrabold text-[34px] leading-none tracking-tight text-frost tabular-nums">
                    3.726 <span className="text-sm font-semibold text-alabaster">mdpl</span>
                  </div>
                  <div className="pt-2 flex items-center gap-2 text-[11px] text-frost/80 tabular-nums">
                    <span>Gradien rata-rata +21%</span>
                  </div>
                </div>
              )}

              {layout === 'peta' && (
                <div className="rounded-xl bg-obsidian/75 border border-white/10 p-2">
                  <svg viewBox="0 0 180 130" className="w-full h-[108px]" aria-hidden="true">
                    {hideEndpoints && (
                      <polyline
                        points={miniRoute.fullStr}
                        fill="none"
                        stroke="rgba(245,247,250,0.2)"
                        strokeWidth="2"
                        strokeDasharray="3 4"
                      />
                    )}
                    <polyline
                      points={hideEndpoints ? miniRoute.safeStr : miniRoute.fullStr}
                      fill="none"
                      stroke={PRISM.primary}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={hideEndpoints ? miniRoute.safeStartPt[0] : miniRoute.startPt[0]}
                      cy={hideEndpoints ? miniRoute.safeStartPt[1] : miniRoute.startPt[1]}
                      r="3.5"
                      fill={PRISM.textPrimary}
                    />
                    <circle
                      cx={hideEndpoints ? miniRoute.safeEndPt[0] : miniRoute.endPt[0]}
                      cy={hideEndpoints ? miniRoute.safeEndPt[1] : miniRoute.endPt[1]}
                      r="4"
                      fill={PRISM.primary}
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* Card Footer Metrics */}
            <div className="pt-2.5 border-t border-white/15 space-y-1.5">
              <div className="grid grid-cols-3 gap-1 tabular-nums">
                <div>
                  <div className="text-[9.5px] text-frost/70">Jarak</div>
                  <div className="text-xs font-bold text-frost">12,8 km</div>
                </div>
                <div>
                  <div className="text-[9.5px] text-frost/70">Tanjakan</div>
                  <div className="text-xs font-bold text-frost">+2.643 m</div>
                </div>
                <div className="text-right">
                  <div className="text-[9.5px] text-frost/70">Puncak</div>
                  <div className="text-xs font-bold text-alabaster">3.726 m</div>
                </div>
              </div>
              {hideEndpoints && (
                <div className="flex items-center gap-1.5 text-[10px] text-alabaster">
                  <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Titik awal &amp; akhir disamarkan</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Studio Controls Panel */}
        <div className="flex-1 w-full space-y-5">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-frost">Pilih tata letak kartu</div>
            <div
              role="radiogroup"
              aria-label="Tata letak kartu riwayat"
              className="grid grid-cols-1 gap-2"
            >
              {KARTU_LAYOUT_OPTIONS.map((opt) => {
                const selected = layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setLayout(opt.id)}
                    className={cn(
                      'min-h-[44px] w-full px-3.5 py-2 rounded-xl border text-left transition-colors',
                      selected
                        ? 'bg-secondary border-alabaster/65 text-frost'
                        : 'bg-obsidian border-white/[0.08] text-slateMuted hover:text-frost hover:border-white/20'
                    )}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-slateMuted mt-0.5">{opt.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1 border-t border-white/[0.08] space-y-3">
            <button
              type="button"
              role="switch"
              aria-checked={hideEndpoints}
              onClick={() => setHideEndpoints((prev) => !prev)}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl bg-obsidian border border-white/[0.08] hover:border-white/20 px-3.5 py-2.5 text-left transition-colors"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <EyeOff className="w-4 h-4 text-alabaster shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-frost">
                    Sembunyikan titik awal &amp; akhir
                  </div>
                  <div className="text-[11px] text-slateMuted">
                    Melindungi koordinat basecamp saat dibagikan
                  </div>
                </div>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  'w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center',
                  hideEndpoints ? 'bg-alabaster justify-end' : 'bg-white/15 justify-start'
                )}
              >
                <span className="w-5 h-5 rounded-full bg-obsidian shadow" />
              </span>
            </button>

            <p className="text-[11px] text-slateMuted tabular-nums">
              Pratinjau langsung kanvas potret 4:5 (1080 x 1350 piksel).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShowcaseMultiTab() {
  const reducedMotion = usePrefersReducedMotion();
  const [activeTabId, setActiveTabId] = useState<ShowcaseTabId>('gpx');
  const visualRef = useRef<HTMLDivElement | null>(null);
  const textColRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const firstRenderRef = useRef(true);

  const activeIndex = SHOWCASE_TABS.findIndex((t) => t.id === activeTabId);
  const activeTab = SHOWCASE_TABS[activeIndex] ?? SHOWCASE_TABS[0];

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (reducedMotion) return;

    if (visualRef.current) {
      gsap.fromTo(
        visualRef.current,
        { clipPath: 'inset(0 100% 0 0)', opacity: 0.7 },
        { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.55, ease: 'power3.out' }
      );
    }

    if (textColRef.current) {
      const items = textColRef.current.querySelectorAll('[data-stagger]');
      gsap.fromTo(
        items,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, stagger: 0.06, ease: 'power2.out' }
      );
    }
  }, [activeTabId, reducedMotion]);

  const handleTabKeyDown = (event: React.KeyboardEvent, idx: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = (idx + 1) % SHOWCASE_TABS.length;
      setActiveTabId(SHOWCASE_TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = (idx - 1 + SHOWCASE_TABS.length) % SHOWCASE_TABS.length;
      setActiveTabId(SHOWCASE_TABS[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveTabId(SHOWCASE_TABS[0].id);
      tabRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = SHOWCASE_TABS.length - 1;
      setActiveTabId(SHOWCASE_TABS[last].id);
      tabRefs.current[last]?.focus();
    }
  };

  return (
    <section
      aria-label="Eksplorasi Modul Hiqeo"
      className="w-full max-w-[1400px] mx-auto px-5 sm:px-8 md:px-14 pt-24 md:pt-28 pb-10 md:pb-12 lg:min-h-[calc(100svh-1px)] flex flex-col justify-between gap-7 lg:gap-8"
    >
      {/* Editorial Horizontal Tabs (wraps cleanly on narrow mobile so no tab label clips) */}
      <div
        role="tablist"
        aria-label="Pilih modul fitur Hiqeo"
        className="w-full flex flex-wrap sm:flex-nowrap items-center gap-x-5 gap-y-1 sm:gap-8 md:gap-10 sm:overflow-x-auto border-b border-white/[0.10] pb-0 no-scrollbar"
      >
        {SHOWCASE_TABS.map((tab, idx) => {
          const selected = tab.id === activeTabId;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`showcase-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`showcase-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTabId(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                'relative shrink-0 min-h-[44px] pb-2.5 pt-1 font-sans font-bold text-[15px] sm:text-[21px] md:text-[24px] tracking-[-0.02em] transition-colors',
                selected ? 'text-frost' : 'text-slateMuted/75 hover:text-frost'
              )}
            >
              <span>{tab.tabLabel}</span>
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-alabaster"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Layout (43% Left Copy / 57% Right Interactive Stage) */}
      <div
        id={`showcase-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`showcase-tab-${activeTab.id}`}
        className="grid grid-cols-1 lg:grid-cols-[43%_57%] gap-7 lg:gap-12 items-center my-auto"
      >
        <div ref={textColRef} className="flex flex-col justify-center gap-4 lg:pr-4">
          <div data-stagger className="text-[13px] font-medium text-alabaster">
            {activeTab.categoryLabel}
          </div>

          <h1
            data-stagger
            className="font-sans font-extrabold text-[30px] sm:text-[38px] md:text-[42px] leading-[1.07] tracking-[-0.028em] text-frost"
          >
            {activeTab.headline}
          </h1>

          <p data-stagger className="text-[15px] leading-[1.6] text-slateMuted max-w-[50ch]">
            {activeTab.body}
          </p>

          <div data-stagger className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <TransitionLink
              href={activeTab.primaryCtaHref}
              className="min-h-[46px] px-6 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk font-bold text-[14px] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{activeTab.primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>

            <TransitionLink
              href={activeTab.secondaryCtaHref}
              className="min-h-[46px] px-6 rounded-full bg-transparent hover:bg-white/[0.05] text-frost font-medium text-[14px] border border-white/[0.20] hover:border-white/[0.38] inline-flex items-center justify-center transition-colors"
            >
              <span>{activeTab.secondaryCtaLabel}</span>
            </TransitionLink>
          </div>
        </div>

        {/* Interactive Stage */}
        <div ref={visualRef} className="w-full">
          {activeTabId === 'gpx' && <GpxMapShowcaseVisual />}
          {activeTabId === 'tracking' && <TrackingShowcaseVisual />}
          {activeTabId === 'sos' && <SosShowcaseVisual />}
          {activeTabId === 'kartu' && <KartuShowcaseVisual />}
        </div>
      </div>

      {/* Minimalist Editorial Specification Row */}
      <div className="w-full border-t border-white/[0.10] pt-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5 lg:gap-y-0 lg:divide-x lg:divide-white/[0.10]">
          {activeTab.specs.map((spec, idx) => (
            <div
              key={spec.label}
              className={cn(
                'flex flex-col justify-between gap-1',
                idx === 0 ? 'lg:pr-6' : idx === 3 ? 'lg:pl-6' : 'lg:px-6'
              )}
            >
              <span className="text-[12px] font-medium text-slateMuted">
                {spec.label}
              </span>
              <span className="font-sans font-bold text-[19px] sm:text-[22px] tracking-tight text-frost leading-tight tabular-nums">
                {spec.value}
              </span>
              <span className="text-[12px] text-slateMuted/85">{spec.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
