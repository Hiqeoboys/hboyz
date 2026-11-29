import type { Metadata } from 'next';
import { ShowcaseMultiTab } from '@/components/ShowcaseMultiTab';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Eksplorasi & Peta Offline | Hiqeo',
  description:
    'Pelajari modul Peta Jalur GPX, Tracking & Analitik, SOS Hybrid, dan Kartu Riwayat pada Hiqeo 2.0.',
};

export default function EksplorasiPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <ShowcaseMultiTab />
      <SiteFooter />
    </main>
  );
}
