import type { Metadata } from 'next';
import { ShowcaseMultiTab } from '@/components/ShowcaseMultiTab';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Eksplorasi Modul Hiqeo | Navigasi, Telemetri, SOS & Kartu Riwayat',
  description:
    'Jelajahi simulasi interaktif peta jalur GPX offline, telemetri tanjakan VAM dan ACWR, protokol SOS hybrid, dan studio kartu riwayat 4:5 Hiqeo.',
};

export default function EksplorasiPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <ShowcaseMultiTab />
      <SiteFooter />
    </main>
  );
}
