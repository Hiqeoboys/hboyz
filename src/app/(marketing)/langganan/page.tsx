import { JsonLd } from '@/components/JsonLd';
import { PricingExperience } from '@/components/PricingExperience';
import { MOBILE_APP } from '@/lib/jsonld';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Harga Hiqeo Plus dan Paket Pelajar',
  description:
    'Gratis Rp 0, Starter Rp 7.900 untuk 3 hari, Pelajar Rp 79.000 per tahun, dan Tahunan Rp 149.000 per tahun. Bandingkan isi setiap paket Hiqeo.',
  path: '/langganan',
});

export default function LanggananPage() {
  return (
    <main>
      <JsonLd crumbs={[{ name: 'Harga', path: '/langganan' }]} nodes={[MOBILE_APP]} />
      <PricingExperience />
    </main>
  );
}
