import { GPX_CATALOG } from './gpx-catalog';

export type HiqeoPlanId = 'free' | 'starter' | 'pelajar' | 'tahunan';

export interface PlanBenefitItem {
  title: string;
  subtitle: string;
}

export interface HiqeoPlanDefinition {
  id: HiqeoPlanId;
  tabLabel: string;
  name: string;
  priceAmountIdr: number;
  priceDisplay: string;
  periodLabel: string;
  note: string;
  benefits: readonly PlanBenefitItem[];
}

export const HIQEO_PLANS: readonly HiqeoPlanDefinition[] = [
  {
    id: 'free',
    tabLabel: 'Free',
    name: 'Hiqeo Free',
    priceAmountIdr: 0,
    priceDisplay: '0',
    periodLabel: '/ selamanya',
    note: 'Gratis selamanya untuk keselamatan dasar',
    benefits: [
      {
        title: '1 peta offline aktif',
        subtitle: 'Unduh kontur topografi dan jalur GPX satu gunung sebelum naik',
      },
      {
        title: 'Tracking Hiking & Jogging',
        subtitle: 'Rekam jarak, durasi bergerak, elevasi, dan pace tanpa kuota data',
      },
      {
        title: 'Backtracking jalur otomatis',
        subtitle: 'Panduan balik mengikuti jejak rekaman GPS sendiri saat berkabut',
      },
      {
        title: 'SOS Hybrid radius 5 km & 112',
        subtitle:
          'Notifikasi darurat radius 5 km saat online serta akses 112, Basarnas 115, dan SMS GPS saat offline',
      },
    ],
  },
  {
    id: 'starter',
    tabLabel: 'Starter',
    name: 'Hiqeo Plus Starter',
    priceAmountIdr: 7900,
    priceDisplay: '7.900',
    periodLabel: '3 hari tanpa berlangganan',
    note: 'Pas untuk satu perjalanan akhir pekan',
    benefits: [
      {
        title: 'Durasi Hiqeo Plus 3 Hari',
        subtitle: 'Akses langsung aktif selama 72 jam penuh tanpa perpanjangan otomatis',
      },
      {
        title: 'Peta offline tanpa batas',
        subtitle: 'Simpan lebih dari satu gunung selama paket aktif',
      },
      {
        title: 'Cuaca rute per pos & puncak',
        subtitle: 'Prakiraan suhu, peluang hujan, dan peringatan angin tiap pos',
      },
      {
        title: 'Estimasi & logistik itinerary',
        subtitle: 'Kalkulasi waktu tempuh, kebutuhan air minum, dan kalori per pos',
      },
    ],
  },
  {
    id: 'pelajar',
    tabLabel: 'Pelajar',
    name: 'Hiqeo Plus Pelajar',
    priceAmountIdr: 79000,
    priceDisplay: '79.000',
    periodLabel: '/ tahun',
    note: 'Akses penuh untuk pelajar & mahasiswa',
    benefits: [
      {
        title: 'Cuaca rute per pos',
        subtitle: 'Prakiraan suhu, hujan, dan angin tiap pos tersimpan untuk mode offline',
      },
      {
        title: 'Estimasi & logistik',
        subtitle: 'Waktu tempuh Naismith & Tobler, kebutuhan air minum, serta kalori',
      },
      {
        title: 'Analitik VAM & ACWR',
        subtitle: 'Beban tanjakan, turunan, dan fatigue drift antar paruh pendakian',
      },
      {
        title: 'Rekap tahunan',
        subtitle: 'Ringkasan capaian puncak dan elevasi tahunan siap dibagikan',
      },
      {
        title: 'Komunitas & Leaderboard',
        subtitle: 'Buat komunitas pendaki, berbagi info jalur, dan peringkat tahunan',
      },
      {
        title: 'Border profil eksklusif',
        subtitle: 'Bingkai khusus pelanggan aktif Hiqeo Plus di leaderboard & grup',
      },
    ],
  },
  {
    id: 'tahunan',
    tabLabel: 'Tahunan',
    name: 'Hiqeo Plus Tahunan',
    priceAmountIdr: 149000,
    priceDisplay: '149.000',
    periodLabel: '/ tahun',
    note: 'Akses penuh seluruh fitur Hiqeo Plus',
    benefits: [
      {
        title: 'Cuaca rute per pos',
        subtitle: 'Prakiraan suhu, hujan, dan angin tiap pos tersimpan untuk mode offline',
      },
      {
        title: 'Estimasi & logistik',
        subtitle: 'Waktu tempuh Naismith & Tobler, kebutuhan air minum, serta kalori',
      },
      {
        title: 'Analitik VAM & ACWR',
        subtitle: 'Beban tanjakan, turunan, dan fatigue drift antar paruh pendakian',
      },
      {
        title: 'Rekap tahunan',
        subtitle: 'Ringkasan capaian puncak dan elevasi tahunan siap dibagikan',
      },
      {
        title: 'Komunitas & Leaderboard',
        subtitle: 'Buat komunitas pendaki, berbagi info jalur, dan peringkat tahunan',
      },
      {
        title: 'Border profil eksklusif',
        subtitle: 'Bingkai khusus pelanggan aktif Hiqeo Plus di leaderboard & grup',
      },
    ],
  },
];

/** Harga satu kalimat untuk JSON-LD dan llms.txt, misalnya "Rp 79.000, per tahun". */
export function planPriceText(plan: HiqeoPlanDefinition): string {
  return `Rp ${plan.priceDisplay}, ${plan.periodLabel.replace('/ tahun', 'per tahun').replace('/ ', '')}`;
}

export interface MountainFeatureSpec {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface MountainFeaturePin {
  id: string;
  shortTitle: string;
  indexLabel: string;
  category: string;
  title: string;
  access: string;
  description: string;
  specs: readonly [MountainFeatureSpec, MountainFeatureSpec, MountainFeatureSpec];
  sparklinePath: string;
  cameraOffset: readonly [number, number, number];
}

export const MOUNTAIN_FEATURE_PINS: readonly MountainFeaturePin[] = [
  {
    id: '01',
    shortTitle: 'Peta Offline & 3D Terrain',
    indexLabel: '01 / 05',
    category: 'NAVIGASI OFFLINE',
    title: 'Peta Offline & 3D Terrain',
    access: 'Gratis untuk 1 peta aktif, tanpa batas dengan Hiqeo Plus',
    description:
      'Unduh paket peta topografi dan jalur GPX ke memori HP sebelum pendakian. Kompas dan peringatan keluar jalur tetap aktif saat sinyal hilang.',
    specs: [
      { label: 'JALUR GPX', value: `${GPX_CATALOG.length} Rute` },
      { label: 'ZOOM PETA', value: '10-15' },
      { label: 'KELUAR JALUR', value: '> 40 m', highlight: true },
    ],
    sparklinePath: 'M0 34 C 36 30, 72 22, 114 24 C 154 26, 186 10, 224 14 C 266 18, 300 6, 340 10',
    cameraOffset: [0.7, 5.1, 11.4],
  },
  {
    id: '02',
    shortTitle: 'Cuaca Rute Per Pos',
    indexLabel: '02 / 05',
    category: 'TELEMETRI CUACA',
    title: 'Cuaca Rute Per Pos',
    access: 'Hiqeo Plus',
    description:
      'Prakiraan suhu per elevasi dengan laju atmosfer -0,65 C tiap 100 m kenaikan, kecepatan angin puncak, serta peringatan risiko hipotermia.',
    specs: [
      { label: 'LAPSE RATE', value: '-0,65°/100m' },
      { label: 'ALERT SUHU', value: '< 8°C', highlight: true },
      { label: 'SUMBER', value: 'Open-Meteo' },
    ],
    sparklinePath: 'M0 26 C 50 14, 98 30, 148 16 C 198 4, 244 22, 294 12 C 316 8, 330 16, 340 14',
    cameraOffset: [1.0, 4.9, 11.7],
  },
  {
    id: '03',
    shortTitle: 'Estimasi & Logistik',
    indexLabel: '03 / 05',
    category: 'PERENCANAAN',
    title: 'Estimasi & Logistik',
    access: 'Hiqeo Plus',
    description:
      'Hitung waktu tiba tiap pos menggunakan Naismith Rule dan fungsi kemiringan Tobler, disesuaikan dengan beban carrier serta kebutuhan air dan kalori.',
    specs: [
      { label: 'MODEL LAJU', value: 'Naismith' },
      { label: 'BEBAN TAS', value: '3 Kelas' },
      { label: 'LOGISTIK', value: 'Air & kkal', highlight: true },
    ],
    sparklinePath: 'M0 32 C 48 28, 92 18, 140 20 C 192 22, 236 8, 286 10 C 312 13, 326 20, 340 23',
    cameraOffset: [0.3, 5.3, 11.9],
  },
  {
    id: '04',
    shortTitle: 'Tracking & Backtracking',
    indexLabel: '04 / 05',
    category: 'REKAM JEJAK',
    title: 'Tracking & Backtracking',
    access: 'Gratis',
    description:
      'Rekam rute Hiking dan Jogging langsung ke SQLite perangkat tanpa ketergantungan jaringan, lengkap dengan profil daya dan navigasi balik jejak.',
    specs: [
      { label: 'DATA LOKAL', value: 'SQLite' },
      { label: 'PROFIL DAYA', value: '3 Level', highlight: true },
      { label: 'PANDUAN', value: 'Backtrack' },
    ],
    sparklinePath: 'M0 24 C 42 12, 86 28, 136 26 C 186 22, 226 10, 276 16 C 306 18, 324 8, 340 10',
    cameraOffset: [-0.9, 5.0, 11.5],
  },
  {
    id: '05',
    shortTitle: 'SOS Hybrid 5 km & 112',
    indexLabel: '05 / 05',
    category: 'KESELAMATAN DARURAT',
    title: 'SOS Hybrid 5 km & 112',
    access: 'Gratis',
    description:
      'Geser slider SOS untuk mengirim notifikasi darurat ke pengguna Hiqeo radius 5 km dan kontak darurat saat online. Saat tanpa internet, langsung akses panggilan bebas pulsa 112 / Basarnas 115 serta opsi SMS koordinat GPS.',
    specs: [
      { label: 'ONLINE', value: 'Radius 5 km' },
      { label: 'OFFLINE', value: '112 & 115', highlight: true },
      { label: 'AKSI', value: 'Geser SOS' },
    ],
    sparklinePath: 'M0 30 C 60 30, 100 20, 150 20 C 200 20, 230 6, 272 6 C 302 6, 320 14, 340 14',
    cameraOffset: [-1.2, 4.8, 11.5],
  },
];
