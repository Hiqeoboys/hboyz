'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Activity, ArrowRight, Radio, Route, ShieldAlert } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { RINJANI_GPX_DATA } from '@/data/rinjani-gpx';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/lib/utils';

type ShowcaseTabId = 'gpx' | 'tracking' | 'sos' | 'kartu';

interface ShowcaseSpec {
  label: string;
  value: string;
  detail: string;
}

interface ShowcaseTab {
  id: ShowcaseTabId;
  tabLabel: string;
  indexTag: string;
  headline: string;
  body: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  specs: readonly [ShowcaseSpec, ShowcaseSpec, ShowcaseSpec, ShowcaseSpec];
}

const SHOWCASE_TABS: readonly ShowcaseTab[] = [
  {
    id: 'gpx',
    tabLabel: 'Peta Jalur GPX',
    indexTag: '01 · MODUL NAVIGASI',
    headline: 'Peta Jalur GPX Siap Tanpa Sinyal',
    body: 'Simpan peta topografi dan jalur resmi langsung ke perangkat sebelum naik gunung. Detektor jalur, posisi elevasi, dan kompas tetap akurat di tengah kabut tanpa koneksi internet.',
    primaryCtaLabel: 'Buka Peta Offline',
    primaryCtaHref: '/peta-offline',
    secondaryCtaLabel: 'Pelajari Protokol SOS',
    secondaryCtaHref: '/protokol-sos',
    specs: [
      {
        label: 'KOLEKSI JALUR',
        value: `${RINJANI_GPX_DATA.totalCatalogRoutes} GPX`,
        detail: 'Gunung populer Indonesia',
      },
      {
        label: 'AREA PER PAKET',
        value: '250 km2',
        detail: 'Batas unduhan peta offline',
      },
      {
        label: 'RENTANG ZOOM',
        value: '8 - 16',
        detail: 'Kontur topografi detail',
      },
      {
        label: 'ALERT KELUAR JALUR',
        value: '> 50 m',
        detail: 'Peringatan 3 titik GPS',
      },
    ],
  },
  {
    id: 'tracking',
    tabLabel: 'Tracking & Analitik',
    indexTag: '02 · MODUL PERFORMA',
    headline: 'Rekam Jejak & Analitik Medan Terukur',
    body: 'Pantau jarak, waktu bergerak, dan pace menanjak atau menurun secara real-time di SQLite perangkat. Pelanggan Hiqeo Plus memperoleh analisis VAM, ACWR, dan drift kelelahan.',
    primaryCtaLabel: 'Lihat Paket Plus',
    primaryCtaHref: '/langganan',
    secondaryCtaLabel: 'Buka Peta Offline',
    secondaryCtaHref: '/peta-offline',
    specs: [
      {
        label: 'PROFIL DAYA',
        value: '3 Level',
        detail: 'Normal, Hemat, dan Kritis',
      },
      {
        label: 'KELAS KEMIRINGAN',
        value: '3 Zona',
        detail: 'Menanjak, Datar, Menurun',
      },
      {
        label: 'ANALITIK PLUS',
        value: 'VAM & ACWR',
        detail: 'Beban naik & fatigue drift',
      },
      {
        label: 'PENYIMPANAN',
        value: 'SQLite Lokal',
        detail: 'Tersimpan aman tanpa sinyal',
      },
    ],
  },
  {
    id: 'sos',
    tabLabel: 'SOS Hybrid',
    indexTag: '03 · MODUL KESELAMATAN',
    headline: 'Sinyal Darurat Hybrid Online & Offline',
    body: 'Geser slider SOS untuk mengirim notifikasi darurat ke pengguna Hiqeo radius 5 km dan kontak darurat saat online. Saat tanpa internet, langsung akses panggilan bebas pulsa 112 / Basarnas 115 serta opsi SMS koordinat GPS.',
    primaryCtaLabel: 'Pelajari Protokol SOS',
    secondaryCtaLabel: 'Buka Peta Offline',
    primaryCtaHref: '/protokol-sos',
    secondaryCtaHref: '/peta-offline',
    specs: [
      {
        label: 'AKTIVASI',
        value: 'Geser SOS',
        detail: 'Slider darurat anti salah sentuh',
      },
      {
        label: 'MODE ONLINE',
        value: 'Radius 5 km',
        detail: 'Notifikasi pengguna & kontak darurat',
      },
      {
        label: 'MODE OFFLINE',
        value: '112 & 115',
        detail: 'Panggilan bebas pulsa & Basarnas',
      },
      {
        label: 'CADANGAN GPS',
        value: 'SMS Lokasi',
        detail: 'Kirim koordinat GPS tanpa internet',
      },
    ],
  },
  {
    id: 'kartu',
    tabLabel: 'Kartu Riwayat',
    indexTag: '04 · MODUL DOKUMENTASI',
    headline: 'Kartu Pendakian Siap Simpan & Bagikan',
    body: 'Ubah sesi selesai menjadi kartu grafis 4:5 resolusi 1080x1350 dengan tiga tata letak (Profil, Tengah, Peta), lengkap dengan sakelar sembunyikan titik awal dan akhir demi privasi.',
    primaryCtaLabel: 'Unduh Aplikasi',
    primaryCtaHref: '/unduh',
    secondaryCtaLabel: 'Buka Peta Offline',
    secondaryCtaHref: '/peta-offline',
    specs: [
      {
        label: 'EKSPOR GAMBAR',
        value: '1080x1350',
        detail: 'PNG transparan rasio 4:5',
      },
      {
        label: 'GAYA KARTU',
        value: '3 Tata Letak',
        detail: 'Profil, Tengah, dan Peta',
      },
      {
        label: 'PRIVASI RUTE',
        value: 'Masking Titik',
        detail: 'Sembunyikan awal & akhir',
      },
      {
        label: 'PENYIMPANAN',
        value: 'Pictures/Hiqeo',
        detail: 'Simpan PNG langsung ke galeri',
      },
    ],
  },
];

function GpxMapShowcaseVisual() {
  const summitWpt = RINJANI_GPX_DATA.waypoints[RINJANI_GPX_DATA.waypoints.length - 1];

  return (
    <div className="relative w-full aspect-[16/10] lg:aspect-[16/9.5] lg:max-h-[390px] xl:max-h-[420px] rounded-[18px] bg-[#111622] border border-white/[0.14] overflow-hidden shadow-2xl">
      <div className="absolute inset-0 bg-[#0C101A]">
        <svg
          className="w-full h-full"
          viewBox="0 0 800 500"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Pratinjau jalur GPX Rinjani via Sembalun"
        >
          <defs>
            <radialGradient id="rinjaniMapGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.14" />
              <stop offset="65%" stopColor="#111622" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="800" height="500" fill="#0C101A" />
          <rect width="800" height="500" fill="url(#rinjaniMapGlow)" />

          {/* Coordinate grid lines */}
          <g stroke="rgba(255,255,255,0.035)" strokeWidth="1">
            <line x1="160" y1="0" x2="160" y2="500" />
            <line x1="320" y1="0" x2="320" y2="500" />
            <line x1="480" y1="0" x2="480" y2="500" />
            <line x1="640" y1="0" x2="640" y2="500" />
            <line x1="0" y1="125" x2="800" y2="125" />
            <line x1="0" y1="250" x2="800" y2="250" />
            <line x1="0" y1="375" x2="800" y2="375" />
          </g>

          {/* Subtle elevation contour bands around caldera & summit */}
          <g fill="none" stroke="rgba(238,242,247,0.12)" strokeWidth="1.1">
            <path d="M 140,390 C 170,310 240,210 340,185 C 430,165 510,200 560,260 C 600,310 570,385 480,415 C 370,445 210,435 140,390 Z" />
            <path d="M 185,365 C 215,305 265,235 345,215 C 415,198 475,225 515,275 C 545,315 515,370 445,390 C 355,412 245,400 185,365 Z" />
            <path
              stroke="rgba(238,242,247,0.18)"
              d="M 235,345 C 255,295 290,255 348,245 C 402,235 445,260 470,295 C 490,325 468,360 415,372 C 345,388 275,375 235,345 Z"
            />
          </g>

          {/* Real Rinjani GPX Track Polyline extracted from assets/gpx/RINJANI VIA SEMBALUN.gpx */}
          <polyline
            points={RINJANI_GPX_DATA.trailPolyline}
            fill="none"
            stroke="#2DD4BF"
            strokeOpacity="0.28"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={RINJANI_GPX_DATA.trailPolyline}
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Real GPX Waypoints */}
          {RINJANI_GPX_DATA.waypoints.map((wpt) => {
            if (wpt.name === 'Pos 1' || wpt.name === 'Pos 3') {
              return (
                <circle
                  key={wpt.name}
                  cx={wpt.x}
                  cy={wpt.y}
                  r="3.5"
                  fill="#080B12"
                  stroke="#2DD4BF"
                  strokeWidth="1.5"
                />
              );
            }
            return (
              <g key={wpt.name} transform={`translate(${wpt.x}, ${wpt.y})`}>
                <circle
                  cx="0"
                  cy="0"
                  r={wpt.isSummit ? 6.5 : 4.5}
                  fill={wpt.isSummit ? '#2DD4BF' : '#080B12'}
                  stroke={wpt.isSummit ? '#080B12' : '#2DD4BF'}
                  strokeWidth="2"
                />
                <rect
                  x="10"
                  y="-14"
                  width={wpt.isSummit ? 175 : 150}
                  height="22"
                  rx="5"
                  fill="#0B0F19"
                  stroke={wpt.isSummit ? '#2DD4BF' : 'rgba(255,255,255,0.16)'}
                  strokeWidth="1"
                />
                <text
                  x="18"
                  y="1"
                  fill={wpt.isSummit ? '#2DD4BF' : '#EEF2F7'}
                  fontFamily="var(--font-jakarta), sans-serif"
                  fontSize="10"
                  fontWeight="700"
                >
                  {wpt.name}
                </text>
                <text
                  x={wpt.isSummit ? 132 : 114}
                  y="1"
                  fill="#9BA6B8"
                  fontFamily="var(--font-space-mono), monospace"
                  fontSize="8.5"
                >
                  {wpt.eleM}m
                </text>
              </g>
            );
          })}

          {/* North indicator */}
          <g transform="translate(736, 26)">
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="rgba(11,15,25,0.85)"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
            />
            <path d="M 18,8 L 22,18 L 18,16 L 14,18 Z" fill="#2DD4BF" />
            <path d="M 18,28 L 22,18 L 18,20 L 14,18 Z" fill="#64748B" />
          </g>
        </svg>
      </div>

      {/* Matte top-left trail badge (NO backdrop-blur per Finding #4) */}
      <div className="absolute top-3.5 left-3.5 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0B0F19]/92 border border-white/15">
        <span className="w-2 h-2 rounded-full bg-alpineTeal" aria-hidden="true" />
        <span className="font-mono text-[10px] sm:text-[11px] text-frost font-bold tracking-wider">
          RINJANI VIA SEMBALUN
        </span>
        <span className="font-mono text-[10px] text-slateMuted">
          · {RINJANI_GPX_DATA.distanceLabel.toUpperCase()}
        </span>
      </div>

      {/* Matte bottom-left real elevation profile card */}
      <div className="hidden sm:block absolute bottom-3 left-3 z-20 w-[258px] rounded-xl bg-[#090D16]/94 border border-white/15 p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-alpineTeal font-bold">
            DATA GPX AKTUAL
          </span>
          <span className="font-mono text-[10px] text-slateMuted">
            {RINJANI_GPX_DATA.trackpointCount} TITIK
          </span>
        </div>

        <div className="pt-2.5">
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="font-mono text-[9px] uppercase tracking-wider text-slateMuted">
              PROFIL ELEVASI
            </span>
            <span className="font-mono text-[11.5px] font-bold text-frost">
              {RINJANI_GPX_DATA.startElevationM}m{' '}
              <span className="text-alpineTeal">
                -&gt; {summitWpt.eleM}m
              </span>
            </span>
          </div>

          <svg className="w-full h-9 overflow-visible" viewBox="0 0 240 36" fill="none">
            <path d={RINJANI_GPX_DATA.sparklineArea} fill="rgba(45,212,191,0.09)" />
            <path
              d={RINJANI_GPX_DATA.sparklineLine}
              stroke="#2DD4BF"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>

          <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-white/10 text-[10px] font-mono text-slateMuted">
            <div>
              TANJAKAN:{' '}
              <span className="text-frost font-bold">+{RINJANI_GPX_DATA.elevationGainM}m</span>
            </div>
            <div className="text-right">
              GRADIENT:{' '}
              <span className="text-frost font-bold">+{RINJANI_GPX_DATA.averageGradientPct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrackingShowcaseVisual() {
  return (
    <div className="relative w-full aspect-[16/10] lg:aspect-[16/9.5] lg:max-h-[390px] xl:max-h-[420px] rounded-[18px] bg-[#111622] border border-white/[0.14] overflow-hidden p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-alpineTeal" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-frost">
            ANALITIK VAM &amp; BEBAN PENDAKIAN
          </span>
        </div>
        <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-obsidian border border-white/15 text-slateMuted">
          SQLITE LOKAL
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 my-auto">
        <div className="rounded-xl bg-obsidian/80 border border-white/10 p-3.5">
          <span className="font-mono text-[10px] text-slateMuted uppercase">MENANJAK (&gt; 3%)</span>
          <div className="mt-1.5 font-mono font-bold text-lg sm:text-xl text-frost">
            VAM &amp; Pace
          </div>
          <p className="mt-1 text-[11px] text-slateMuted">
            Segmen ketinggian terfilter jeda &lt; 60 dtk
          </p>
        </div>
        <div className="rounded-xl bg-obsidian/80 border border-white/10 p-3.5">
          <span className="font-mono text-[10px] text-slateMuted uppercase">BEBAN ACWR</span>
          <div className="mt-1.5 font-mono font-bold text-lg sm:text-xl text-alpineTeal">
            7 vs 28 Hr
          </div>
          <p className="mt-1 text-[11px] text-slateMuted">
            Rasio beban akut terhadap kronis
          </p>
        </div>
        <div className="rounded-xl bg-obsidian/80 border border-white/10 p-3.5">
          <span className="font-mono text-[10px] text-slateMuted uppercase">FATIGUE DRIFT</span>
          <div className="mt-1.5 font-mono font-bold text-lg sm:text-xl text-frost">
            Paruh 1 vs 2
          </div>
          <p className="mt-1 text-[11px] text-slateMuted">
            Perbandingan laju paruh awal dan akhir
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-obsidian/70 border border-white/10 p-4 flex items-center justify-between text-xs font-mono">
        <span className="text-slateMuted">PROFIL DAYA ADAPTIF</span>
        <div className="flex items-center gap-3 text-frost">
          <span>Normal &gt;40%</span>
          <span className="text-slateMuted">/</span>
          <span>Hemat 20-40%</span>
          <span className="text-slateMuted">/</span>
          <span className="text-sosCrimson">Kritis &lt;20%</span>
        </div>
      </div>
    </div>
  );
}

function SosShowcaseVisual() {
  return (
    <div className="relative w-full aspect-[16/10] lg:aspect-[16/9.5] lg:max-h-[390px] xl:max-h-[420px] rounded-[18px] bg-[#111622] border border-white/[0.14] overflow-hidden p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-frost truncate">
            PROTOKOL SOS HYBRID ONLINE &amp; OFFLINE
          </span>
        </div>
        <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-sosCrimson/15 border border-sosCrimson/40 text-sosCrimson shrink-0">
          GESER SLIDER SOS
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-auto">
        <div className="rounded-xl bg-obsidian/85 border border-white/10 p-3.5 space-y-2.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slateMuted">
            ALUR HYBRID ONLINE &amp; OFFLINE
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2 text-emeraldCheck">
              <span>1. Notifikasi Radius 5 km + Kontak</span>
              <span className="font-mono shrink-0">ONLINE</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-frost">
              <span>2. Panggilan 112 &amp; Basarnas 115</span>
              <span className="font-mono shrink-0 text-alpineTeal">BEBAS PULSA</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-slateMuted">
              <span>3. Opsi SMS Koordinat GPS</span>
              <span className="font-mono shrink-0">OFFLINE</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-obsidian/85 border border-white/10 p-3.5 flex flex-col justify-between gap-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slateMuted">
            AKSES DARURAT TANPA INTERNET
          </div>
          <div className="space-y-1.5">
            <div className="h-8 rounded-full bg-surface border border-white/15 px-3 flex items-center justify-between text-xs font-mono">
              <span className="text-frost">Basarnas 115</span>
              <Radio className="w-3.5 h-3.5 text-slateMuted" aria-hidden="true" />
            </div>
            <div className="h-8 rounded-full bg-surface border border-white/15 px-3 flex items-center justify-between text-xs font-mono">
              <span className="text-frost">Darurat Nasional 112</span>
              <Radio className="w-3.5 h-3.5 text-slateMuted" aria-hidden="true" />
            </div>
            <div className="h-8 rounded-full bg-surface border border-white/15 px-3 flex items-center justify-between text-xs font-mono">
              <span className="text-frost">SMS Koordinat GPS</span>
              <Radio className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      <p className="font-mono text-[10px] text-slateMuted">
        Koordinat GPS nyata dibaca dari perangkat. Panggilan 112 / Basarnas 115 bebas pulsa dan opsi SMS membuka pesan siap kirim.
      </p>
    </div>
  );
}

function KartuShowcaseVisual() {
  return (
    <div className="relative w-full aspect-[16/10] lg:aspect-[16/9.5] lg:max-h-[390px] xl:max-h-[420px] rounded-[18px] bg-[#111622] border border-white/[0.14] overflow-hidden p-4 sm:p-5 flex items-center justify-between gap-6">
      <div className="flex-1 space-y-4">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-alpineTeal" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-frost">
            KARTU PENDAKIAN 4:5 (1080X1350)
          </span>
        </div>
        <div className="space-y-2 text-sm text-slateMuted">
          <p className="text-frost font-semibold">Tiga pilihan komposisi resmi:</p>
          <p>Profil Elevasi · Fokus Metrik Tengah · Rute 2D GPX</p>
          <p className="text-xs">
            Sakelar sembunyikan titik awal dan akhir melindungi koordinat basecamp sebelum disimpan ke Pictures/Hiqeo.
          </p>
        </div>
      </div>

      {/* Mini 4:5 Kartu Preview */}
      <div className="hidden sm:flex w-[180px] aspect-[4/5] rounded-2xl bg-gradient-to-b from-[#3F4765] via-[#27314A] to-[#111726] border border-white/20 p-4 flex-col justify-between shrink-0 shadow-xl">
        <div className="flex items-center justify-between text-[9px] font-mono text-frost/80">
          <span>RINJANI</span>
          <span>12,8 KM</span>
        </div>
        <svg viewBox="0 0 120 70" className="w-full h-16" fill="none" aria-hidden="true">
          <path
            d="M 8,62 L 28,50 L 52,44 L 74,28 L 96,22 L 112,8"
            stroke="#EEF2F7"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="112" cy="8" r="3" fill="#2DD4BF" />
        </svg>
        <div className="space-y-0.5">
          <div className="font-mono font-bold text-sm text-frost">+2.713 m</div>
          <div className="font-mono text-[9px] text-frost/70">HIQEO · KARTU RIWAYAT</div>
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
    }
  };

  return (
    <section
      aria-label="Eksplorasi Modul Hiqeo"
      className="w-full max-w-[1440px] mx-auto px-6 md:px-14 pt-20 md:pt-[84px] pb-6 md:pb-8 lg:min-h-[calc(100svh-1px)] flex flex-col justify-between gap-5 lg:gap-6"
    >
      {/* 4 Semantic Editorial Horizontal Tabs (Finding #1) */}
      <div
        role="tablist"
        aria-label="Pilih modul fitur Hiqeo"
        className="w-full flex items-center gap-6 md:gap-10 overflow-x-auto border-b border-white/[0.12] pb-0 no-scrollbar"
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
                'relative shrink-0 min-h-[44px] pb-2.5 pt-1 font-sans font-bold text-[18px] sm:text-[22px] md:text-[25px] tracking-[-0.02em] transition-colors',
                selected ? 'text-frost' : 'text-[#64748B] hover:text-slateMuted'
              )}
            >
              <span>{tab.tabLabel}</span>
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-alpineTeal"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Layout (44% Left / 56% Right) */}
      <div
        id={`showcase-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`showcase-tab-${activeTab.id}`}
        className="grid grid-cols-1 lg:grid-cols-[44%_56%] gap-6 lg:gap-10 items-center my-auto"
      >
        <div ref={textColRef} className="flex flex-col justify-center gap-3.5 md:gap-4 lg:pr-4">
          <div data-stagger className="font-mono text-[11px] uppercase tracking-[0.14em] text-slateMuted">
            {activeTab.indexTag}
          </div>

          <h1
            data-stagger
            className="font-sans font-extrabold text-[30px] sm:text-[36px] md:text-[38px] leading-[1.06] tracking-[-0.025em] text-frost"
          >
            {activeTab.headline}
          </h1>

          <p data-stagger className="text-[14.5px] md:text-[15px] leading-[1.55] text-slateMuted">
            {activeTab.body}
          </p>

          <div data-stagger className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <TransitionLink
              href={activeTab.primaryCtaHref}
              className="min-h-[46px] px-6 rounded-full bg-alabaster hover:bg-white text-ctaInk font-bold text-[14px] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{activeTab.primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>

            <TransitionLink
              href={activeTab.secondaryCtaHref}
              className="min-h-[46px] px-6 rounded-full bg-transparent hover:bg-white/[0.05] text-frost font-medium text-[14px] border border-white/[0.22] hover:border-white/[0.38] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{activeTab.secondaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>
          </div>
        </div>

        {/* Visual Showcase Frame (Zero caption underneath per skill House Rule 1) */}
        <div ref={visualRef} className="w-full">
          {activeTabId === 'gpx' && <GpxMapShowcaseVisual />}
          {activeTabId === 'tracking' && <TrackingShowcaseVisual />}
          {activeTabId === 'sos' && <SosShowcaseVisual />}
          {activeTabId === 'kartu' && <KartuShowcaseVisual />}
        </div>
      </div>

      {/* Bottom 4-Column Technical Spec Grid */}
      <div className="w-full border-t border-white/[0.12] pt-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-5 lg:gap-y-0 lg:divide-x lg:divide-white/[0.12]">
          {activeTab.specs.map((spec, idx) => (
            <div
              key={spec.label}
              className={cn(
                'flex flex-col justify-between gap-1',
                idx === 0 ? 'lg:pr-6' : idx === 3 ? 'lg:pl-6' : 'lg:px-6'
              )}
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slateMuted">
                {spec.label}
              </span>
              <span className="font-mono font-bold text-[20px] sm:text-[23px] tracking-tight text-frost leading-tight">
                {spec.value}
              </span>
              <span className="text-[12px] text-slateMuted">{spec.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
