'use client';

import React from 'react';
import Image from 'next/image';
import { Instagram } from 'lucide-react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils';

const PRODUCT_LINKS = [
  { label: 'Fitur', href: '/fitur' },
  { label: 'Daftar Gunung', href: '/gunung' },
  { label: 'Peta Offline', href: '/peta-offline' },
  { label: 'Protokol SOS', href: '/protokol-sos' },
  { label: 'Harga', href: '/langganan' },
  { label: 'Unduh APK', href: '/unduh' },
] as const;

const COMPANY_LINKS = [
  { label: 'Tentang Hiqeo', href: '/tentang', external: false },
  { label: 'Kebijakan Privasi', href: '/privasi', external: false },
  { label: 'Syarat & Ketentuan', href: '/syarat', external: false },
  { label: 'Kebijakan Cookie', href: '/cookie', external: false },
  { label: 'Kontak', href: `mailto:${SITE_CONFIG.contactEmail}`, external: true },
] as const;

/** Official Threads glyph; lucide-react does not ship one. */
function ThreadsIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { label: 'Instagram', href: SITE_CONFIG.social.instagram, Icon: Instagram },
  { label: 'Threads', href: SITE_CONFIG.social.threads, Icon: ThreadsIcon },
] as const;

const LINK_CLASS =
  'min-h-[44px] py-1.5 sm:py-0 inline-flex items-center text-[13px] sm:text-sm leading-snug text-frost/90 hover:text-white transition-colors';

export function SiteFooter() {
  return (
    <footer className="relative w-full min-h-[640px] md:min-h-[84vh] overflow-hidden bg-obsidian flex flex-col justify-between">
      {/* Full-bleed atmospheric foothills & basecamp sunrise */}
      <Image
        src="/images/footer-foothills.webp"
        alt=""
        width={1920}
        height={1080}
        sizes="(max-width: 767px) 80vh, 100vw"
        className="absolute inset-0 w-full h-full object-cover object-[60%_75%] md:object-[50%_65%] pointer-events-none select-none"
      />

      {/* Seamless transition from Obsidian (#080B12) into the open scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[72%] md:h-[62%] bg-gradient-to-b from-obsidian via-obsidian/65 md:via-obsidian/55 to-transparent"
      />
      {/* Full-height smooth mobile scrim (from-black/85 via-black/55 to-black/15) preventing seam & protecting links over petals */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 md:inset-x-0 md:top-0 md:bottom-auto md:h-[42%] bg-gradient-to-b from-black/85 via-black/55 to-black/15 md:from-obsidian/65 md:via-obsidian/30 md:to-transparent"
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
                      aria-label={item.label}
                      className={cn(LINK_CLASS, 'gap-2')}
                    >
                      <item.Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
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
