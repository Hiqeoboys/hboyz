export type LegalDocKey = 'privacy' | 'terms' | 'cookies';

export interface LegalDocumentMeta {
  key: LegalDocKey;
  label: string;
  href: string;
  summary: string;
}

export const LEGAL_CONFIG = {
  effectiveDate: '12 Desember 2026',
  lastUpdated: '12 Desember 2026',
  brandName: 'Hiqeo',
  legalEntity: 'PT. SOL INVICTUS TERRA',
  privacyEmail: 'privacy@hiqeo.com',
  supportEmail: 'support@hiqeo.com',
  legalAddress: 'Jalan Gagak IV, Cipadung, Cibiru, Bandung, Jawa Barat',
  websiteUrl: 'https://hiqeo.com',
  websiteDomain: 'hiqeo.com',
  // Kecamatan Cibiru berada dalam wilayah administratif Kota Bandung -> Pengadilan Negeri Bandung.
  jurisdictionCourt: 'Pengadilan Negeri Bandung',
  responseTarget: '3 x 24 jam',
  complexRequestWindow: '30 hari kalender',
  accountPurgeWindow: '30 hingga 45 hari kalender',
  routes: {
    privacy: '/privasi',
    terms: '/syarat',
    cookies: '/cookie',
    deleteAccount: '/privasi#hapus-akun',
    safetyWarning: '/syarat#peringatan-keselamatan',
    manageCookies: '/cookie#kelola-cookie',
  },
} as const;

export const LEGAL_DOCUMENTS: readonly LegalDocumentMeta[] = [
  {
    key: 'privacy',
    label: 'Kebijakan Privasi',
    href: LEGAL_CONFIG.routes.privacy,
    summary:
      'Penjelasan pengumpulan, pemrosesan, pelindungan, dan penghapusan data pribadi sesuai UU No. 27 Tahun 2022 (UU PDP) serta standar peninjauan toko aplikasi.',
  },
  {
    key: 'terms',
    label: 'Syarat & Ketentuan',
    href: LEGAL_CONFIG.routes.terms,
    summary:
      'Aturan pemakaian aplikasi navigasi gunung Hiqeo, peringatan keselamatan lapangan dan batasan SOS, paket Hiqeo Plus, serta tata tertib komunitas.',
  },
  {
    key: 'cookies',
    label: 'Kebijakan Cookie',
    href: LEGAL_CONFIG.routes.cookies,
    summary:
      'Daftar cookie sesi, penyimpanan peramban, dan diagnostik teknis yang berjalan di hiqeo.com beserta cara mengaturnya.',
  },
] as const;
