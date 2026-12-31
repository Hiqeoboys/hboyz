import { JsonLd } from '@/components/JsonLd';
import { ShowcaseMultiTab } from '@/components/ShowcaseMultiTab';
import { SiteFooter } from '@/components/SiteFooter';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Cara Kerja Peta, Pelacakan GPS, dan SOS Offline',
  description:
    'Coba simulasi peta jalur offline, rekaman tanjakan dan pace, protokol SOS tanpa internet, dan Kartu Pendakian Hiqeo langsung di browser.',
  path: '/eksplorasi',
});

export default function EksplorasiPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <JsonLd crumbs={[{ name: 'Eksplorasi', path: '/eksplorasi' }]} />
      <ShowcaseMultiTab />
      <SiteFooter />
    </main>
  );
}
