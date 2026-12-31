import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { HIQEO_PLANS, type HiqeoPlanId } from '@/data/hiqeo-content';
import { cn } from '@/lib/utils';

interface TierSummary {
  id: HiqeoPlanId;
  badge: string;
  name: string;
  period: string;
  description: string;
  bullets: readonly string[];
  ctaLabel: string;
  href: string;
  highlighted?: boolean;
}

const HOME_PRICING_TIERS: readonly TierSummary[] = [
  {
    id: 'free',
    badge: 'DASAR',
    name: 'Gratis',
    period: '/ selamanya',
    description: 'Semua fitur keselamatan dan navigasi inti tetap terbuka tanpa langganan.',
    bullets: [
      '1 peta offline aktif',
      'Tracking Hiking & Jogging tanpa kuota',
      'Kembali ke Jalur (backtracking 1 ketukan)',
      'SOS Hybrid 5 km, 112/115 & SMS GPS',
    ],
    ctaLabel: 'Unduh Gratis',
    href: '/unduh',
  },
  {
    id: 'starter',
    badge: 'TRIP SINGKAT',
    name: 'Starter',
    period: '/ 3 hari (sekali bayar)',
    description: 'Aktif penuh 72 jam untuk satu pendakian akhir pekan tanpa perpanjangan otomatis.',
    bullets: [
      'Peta offline tanpa batas selama 72 jam',
      'Prakiraan cuaca tiap pos & puncak offline',
      'Estimasi durasi Naismith & kebutuhan air',
      'Tanpa tagihan berulang otomatis',
    ],
    ctaLabel: 'Detail Paket Starter',
    href: '/langganan',
  },
  {
    id: 'pelajar',
    badge: 'KHUSUS PELAJAR',
    name: 'Paket Pelajar',
    period: '/ tahun',
    description:
      'Potongan tarif tahunan dengan verifikasi email sekolah atau kampus, atau foto kartu pelajar.',
    bullets: [
      'Seluruh fitur Hiqeo Plus selama 12 bulan',
      'Cuaca per pos & estimasi logistik lengkap',
      'Analitik tanjakan VAM & beban ACWR',
      'Komunitas pendaki & rekap tahunan',
    ],
    ctaLabel: 'Lihat Paket Pelajar',
    href: '/langganan',
  },
  {
    id: 'tahunan',
    badge: 'LENGKAP',
    name: 'Paket Tahunan',
    period: '/ tahun',
    description: 'Akses penuh seluruh fitur cuaca, perencanaan rute, dan analitik pendakian setahun.',
    bullets: [
      'Cuaca rute per pos tersimpan offline',
      'Kalkulasi itinerary berdasarkan beban tas',
      'Analitik performa VAM, ACWR & fatigue drift',
      'Rekap tahunan puncak & komunitas pendaki',
    ],
    ctaLabel: 'Lihat Paket Tahunan',
    href: '/langganan',
    highlighted: true,
  },
];

export function PricingOverviewSection() {
  return (
    <section
      id="harga"
      aria-labelledby="harga-heading"
      className="scroll-mt-24 bg-obsidian border-b border-white/[0.06] py-20 sm:py-24 px-5 sm:px-8 lg:px-16"
    >
      <div className="max-w-[1312px] mx-auto space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-[620px]">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slateMuted">
              HARGA TRANSPARAN
            </p>
            <h2
              id="harga-heading"
              className="mt-2.5 font-sans font-extrabold text-[30px] sm:text-[42px] leading-[1.08] tracking-[-0.03em] text-frost"
            >
              Navigasi aman tetap gratis. Plus untuk analisis penuh.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slateMuted max-w-[360px] leading-relaxed">
            Tidak ada biaya tersembunyi untuk fitur Kembali ke Jalur maupun SOS darurat.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {HOME_PRICING_TIERS.map((tier) => (
            <article
              key={tier.id}
              className={cn(
                'rounded-[24px] bg-surface border p-6 flex flex-col justify-between gap-6 transition-all hover:-translate-y-0.5',
                tier.highlighted
                  ? 'border-alabaster/45 hover:border-alabaster/70'
                  : 'border-white/10 hover:border-white/25'
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slateMuted">
                    {tier.badge}
                  </span>
                  {tier.id === 'pelajar' && (
                    <span className="font-mono text-[10px] uppercase text-slateMuted">
                      .AC.ID / .SCH.ID
                    </span>
                  )}
                </div>

                <h3 className="mt-2 font-sans font-extrabold text-xl text-frost">{tier.name}</h3>

                <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-mono text-3xl font-bold text-frost">
                    Rp {HIQEO_PLANS.find((plan) => plan.id === tier.id)?.priceDisplay}
                  </span>
                  <span className="font-mono text-xs text-slateMuted">{tier.period}</span>
                </div>

                <p className="mt-3 text-xs sm:text-sm text-slateMuted leading-relaxed">
                  {tier.description}
                </p>

                <ul className="mt-5 pt-5 border-t border-white/10 space-y-2.5">
                  {tier.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-xs sm:text-sm text-frost/90">
                      <Check
                        className="w-4 h-4 text-emeraldCheck shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <TransitionLink
                href={tier.href}
                className={cn(
                  'min-h-[46px] px-5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors',
                  tier.highlighted
                    ? 'bg-alabaster hover:bg-alabaster/90 text-ctaInk'
                    : 'bg-obsidian/80 border border-white/15 hover:border-white/35 text-frost'
                )}
              >
                <span>{tier.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </TransitionLink>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
