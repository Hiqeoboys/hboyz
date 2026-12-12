'use client';

import React from 'react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { SITE_CONFIG } from '@/config/site';

const PRODUCT_LINKS = [
  { label: 'Fitur', href: '/#fitur' },
  { label: 'Katalog Gunung', href: '/#gunung' },
  { label: 'Harga', href: '/#harga' },
  { label: 'Unduh APK', href: '/#unduh' },
] as const;

const COMPANY_LINKS = [
  { label: 'Tentang Hiqeo', href: '/tentang', external: false },
  { label: 'Kebijakan Privasi', href: '/privasi', external: false },
  { label: 'Syarat & Ketentuan', href: '/syarat', external: false },
  { label: 'Kebijakan Cookie', href: '/cookie', external: false },
  { label: 'Kontak', href: `mailto:${SITE_CONFIG.contactEmail}`, external: true },
] as const;

const SOCIAL_LINKS = [
  { label: 'Instagram', href: SITE_CONFIG.social.instagram },
  { label: 'X', href: SITE_CONFIG.social.x },
  { label: 'LinkedIn', href: SITE_CONFIG.social.linkedin },
] as const;

const LINK_CLASS =
  'min-h-[44px] py-1.5 sm:py-0 inline-flex items-center text-[13px] sm:text-sm leading-snug text-frost/90 hover:text-white transition-colors';

export function SiteFooter() {
  return (
    <footer className="relative w-full min-h-[640px] md:min-h-[84vh] overflow-hidden bg-obsidian flex flex-col justify-between">
      {/* Full-bleed atmospheric foothills & basecamp sunrise */}
      <img
        src="/images/footer-foothills.jpg"
        alt="Edelweiss di Gunung Gede"
        aria-hidden="true"
        width={2752}
        height={1536}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover object-[60%_75%] md:object-[50%_65%] pointer-events-none select-none"
      />

      {/* Seamless transition from Obsidian (#080B12) into the open scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[72%] md:h-[62%] bg-gradient-to-b from-[#080B12] via-[#080B12]/65 md:via-[#080B12]/55 to-transparent"
      />
      {/* Full-height smooth mobile scrim (from-black/85 via-black/55 to-black/15) preventing seam & protecting links over petals */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 md:inset-x-0 md:top-0 md:bottom-auto md:h-[42%] bg-gradient-to-b from-black/85 via-black/55 to-black/15 md:from-[#080B12]/65 md:via-[#080B12]/30 md:to-transparent"
      />

      {/* Upper Editorial Band (Nubo-inspired layout: Brand Top-Left, 3 Columns Top-Right) */}
      <div className="relative z-10 w-full max-w-[1312px] mx-auto px-5 sm:px-6 md:px-16 pt-12 md:pt-24 pb-4 md:pb-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-7 sm:gap-10 lg:gap-16">
          {/* Top Left: Brand, 2-line tagline, subtle copyright */}
          <div className="max-w-[320px] space-y-2.5 sm:space-y-4">
            <TransitionLink
              href="/"
              aria-label="Kembali ke beranda Hiqeo"
              className="inline-flex items-center min-h-[44px] rounded-full pr-2"
            >
              <HiqeoBrandMark size="md" />
            </TransitionLink>

            <p className="text-sm sm:text-[15px] text-frost/90 leading-relaxed">
              Sinyal boleh hilang. Arah jangan.
            </p>

            <p className="pt-0.5 sm:pt-1 text-xs font-mono text-frost/75">© 2026 Hiqeo</p>
          </div>

          {/* Top Right: 3 airy link columns */}
          <nav
            aria-label="Navigasi footer Hiqeo"
            className="grid grid-cols-3 gap-x-3 sm:gap-x-10 md:gap-x-14 lg:gap-x-16 gap-y-6"
          >
            <div>
              <h2 className="text-sm font-bold text-frost mb-2">Produk</h2>
              <ul className="flex flex-col">
                {PRODUCT_LINKS.map((item) => (
                  <li key={item.href}>
                    <TransitionLink href={item.href} className={LINK_CLASS}>
                      {item.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-bold text-frost mb-2">Perusahaan</h2>
              <ul className="flex flex-col">
                {COMPANY_LINKS.map((item) => (
                  <li key={item.label}>
                    {item.external ? (
                      <a href={item.href} className={LINK_CLASS}>
                        {item.label}
                      </a>
                    ) : (
                      <TransitionLink href={item.href} className={LINK_CLASS}>
                        {item.label}
                      </TransitionLink>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-bold text-frost mb-2">Sosial</h2>
              <ul className="flex flex-col">
                {SOCIAL_LINKS.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={LINK_CLASS}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>
      </div>

      {/* Expansive lower space left completely clear for foothills silhouette & golden hour */}
      <div
        aria-hidden="true"
        className="relative z-10 flex-1 min-h-[280px] sm:min-h-[340px] md:min-h-[400px]"
      />
    </footer>
  );
}
