'use client';

import React from 'react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { TransitionLink } from '@/components/BlockTransitionProvider';

const FOOTER_LINKS = [
  { label: 'Beranda', href: '/' },
  { label: 'Fitur Utama', href: '/fitur' },
  { label: 'Eksplorasi', href: '/eksplorasi' },
  { label: 'Peta Offline', href: '/peta-offline' },
  { label: 'Protokol SOS', href: '/protokol-sos' },
  { label: 'Langganan', href: '/langganan' },
  { label: 'Unduh', href: '/unduh' },
] as const;

export function SiteFooter() {
  return (
    <footer className="w-full bg-obsidian border-t border-white/10 px-6 md:px-16 py-12">
      <div className="max-w-[1312px] mx-auto flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <HiqeoBrandMark />
            <p className="text-xs text-slateMuted leading-relaxed">
              Alat bantu navigasi pendakian offline. Hiqeo tidak menggantikan persiapan fisik,
              peralatan keselamatan, registrasi jalur resmi, atau tim SAR.
            </p>
          </div>

          <nav
            aria-label="Tautan halaman Hiqeo"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {FOOTER_LINKS.map((link) => (
              <TransitionLink
                key={link.href}
                href={link.href}
                className="text-sm text-slateMuted hover:text-frost transition-colors py-2"
              >
                {link.label}
              </TransitionLink>
            ))}
          </nav>
        </div>

        <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono text-slateMuted">
          <span>29 RUTE GPX INDONESIA · ANDROID &amp; IOS</span>
          <span>HIQEO 2.0 · OBSIDIAN &amp; ALPINE FROST</span>
        </div>
      </div>
    </footer>
  );
}
