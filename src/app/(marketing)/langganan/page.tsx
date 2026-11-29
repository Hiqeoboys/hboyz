import type { Metadata } from 'next';
import { PricingExperience } from '@/components/PricingExperience';

export const metadata: Metadata = {
  title: 'Langganan Hiqeo Plus',
  description:
    'Bandingkan paket Hiqeo Free, Starter 3 Hari, Pelajar, dan Tahunan dengan sinkronisasi akun Google dan Apple.',
};

export default function LanggananPage() {
  return <PricingExperience />;
}
