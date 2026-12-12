'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, FileText, Mail } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { SiteFooter } from '@/components/SiteFooter';
import {
  LEGAL_CONFIG,
  LEGAL_DOCUMENTS,
  type LegalDocKey,
} from '@/lib/legal-config';
import { cn } from '@/lib/utils';

export interface LegalTocItem {
  id: string;
  number: string;
  title: string;
}

export interface LegalQuickJump {
  id: string;
  label: string;
  tone?: 'accent' | 'danger';
}

interface LegalLayoutProps {
  activeDoc: LegalDocKey;
  title: string;
  summary: string;
  toc: readonly LegalTocItem[];
  quickJump?: LegalQuickJump;
  children: React.ReactNode;
}

export function LegalLayout({
  activeDoc,
  title,
  summary,
  toc,
  quickJump,
  children,
}: LegalLayoutProps) {
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(toc[0]?.id ?? '');
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMobileTocOpen(false);
    setActiveId(toc[0]?.id ?? '');
  }, [activeDoc, toc]);

  useEffect(() => {
    if (!mobileTocOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileTocOpen(false);
        toggleBtnRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileTocOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || toc.length === 0) return;

    const ids = new Set(toc.map((item) => item.id));
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash && ids.has(hash)) {
        setActiveId(hash);
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);

    const elements = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return () => window.removeEventListener('hashchange', applyHash);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-112px 0px -65% 0px',
        threshold: 0,
      },
    );

    elements.forEach((el) => observer.observe(el));

    return () => {
      window.removeEventListener('hashchange', applyHash);
      observer.disconnect();
    };
  }, [toc]);

  const activeSection = toc.find((item) => item.id === activeId) ?? toc[0];
  const relatedDocuments = LEGAL_DOCUMENTS.filter((doc) => doc.key !== activeDoc);

  const scrollToSection = (id: string) => {
    setActiveId(id);
    setMobileTocOpen(false);
    const target = document.getElementById(id);
    if (target) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    }
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian flex flex-col justify-between">
      <main className="flex-1 pt-24 pb-16 sm:pt-28 sm:pb-20 md:pt-32 md:pb-24 px-4 sm:px-6 md:px-10">
        {/* Document Header */}
        <header className="max-w-[1160px] mx-auto pb-8 sm:pb-10 border-b border-white/12">
          <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-surface px-2.5 py-1 text-xs font-medium text-alpineTeal">
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Dokumen Legal Resmi · {LEGAL_CONFIG.brandName}</span>
          </div>

          <h1 className="mt-4 font-sans font-extrabold text-[clamp(1.875rem,3.6vw,2.75rem)] leading-[1.12] tracking-[-0.025em] text-frost max-w-3xl">
            {title}
          </h1>

          <p className="mt-3 text-[15px] sm:text-base text-[#C2CBD8] leading-relaxed max-w-2xl">
            {summary}
          </p>

          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-[13px] text-slateMuted">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <dt>Berlaku efektif:</dt>
              <dd className="font-mono text-frost">{LEGAL_CONFIG.effectiveDate}</dd>
            </div>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <dt>Pembaruan terakhir:</dt>
              <dd className="font-mono text-frost">{LEGAL_CONFIG.lastUpdated}</dd>
            </div>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <dt>Pengelola:</dt>
              <dd className="text-frost">{LEGAL_CONFIG.legalEntity}</dd>
            </div>
          </dl>

          {/* Quick-Switch Document Tabs */}
          <nav
            aria-label="Navigasi dokumen legal"
            className="mt-6 flex flex-wrap gap-2"
          >
            {LEGAL_DOCUMENTS.map((doc) => {
              const isCurrent = doc.key === activeDoc;
              return (
                <TransitionLink
                  key={doc.key}
                  href={doc.href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center transition-colors',
                    isCurrent
                      ? 'bg-alabaster text-ctaInk font-bold'
                      : 'bg-surface text-[#C2CBD8] border border-white/15 hover:text-frost hover:border-white/35',
                  )}
                >
                  {doc.label}
                </TransitionLink>
              );
            })}
          </nav>
        </header>

        {/* Body Grid: Responsive TOC + Reading Column */}
        <div className="max-w-[1160px] mx-auto pt-8 sm:pt-10 grid grid-cols-1 lg:grid-cols-[264px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)] gap-8 lg:gap-12 xl:gap-14 items-start">
          {/* Mobile & Tablet TOC Accordion (< lg) */}
          <div className="lg:hidden min-w-0">
            <button
              ref={toggleBtnRef}
              type="button"
              aria-expanded={mobileTocOpen}
              aria-controls="legal-mobile-toc"
              onClick={() => setMobileTocOpen((prev) => !prev)}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-surface border border-white/15 hover:border-white/30 flex items-center justify-between gap-3 text-left transition-colors"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-frost">
                  Daftar Isi ({toc.length} bagian)
                </span>
                {activeSection && (
                  <span className="block text-xs text-slateMuted truncate mt-0.5">
                    {activeSection.number}. {activeSection.title}
                  </span>
                )}
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-slateMuted shrink-0 transition-transform duration-200 motion-reduce:transition-none',
                  mobileTocOpen && 'rotate-180 text-frost',
                )}
                aria-hidden="true"
              />
            </button>

            <nav
              id="legal-mobile-toc"
              aria-label="Daftar isi dokumen"
              hidden={!mobileTocOpen}
              className="mt-2 rounded-xl bg-surface border border-white/15 p-3 space-y-3"
            >
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {toc.map((item) => {
                  const isActive = item.id === activeId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={isActive ? 'location' : undefined}
                        onClick={() => scrollToSection(item.id)}
                        className={cn(
                          'w-full text-left min-h-[44px] px-3 py-2 rounded-lg text-[13px] leading-snug flex items-start gap-2.5 transition-colors',
                          isActive
                            ? 'bg-white/[0.08] text-frost font-semibold'
                            : 'text-[#C2CBD8] hover:text-frost hover:bg-white/[0.04]',
                        )}
                      >
                        <span className="font-mono text-xs text-alpineTeal shrink-0 pt-0.5">
                          {item.number}
                        </span>
                        <span>{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {quickJump && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => scrollToSection(quickJump.id)}
                    className={cn(
                      'w-full min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center text-center transition-colors',
                      quickJump.tone === 'danger'
                        ? 'bg-[#1C1217] border border-sosCrimson/45 text-[#FCA5A5] hover:border-sosCrimson'
                        : 'bg-[#0D121D] border border-alpineTeal/40 text-alpineTeal hover:border-alpineTeal',
                    )}
                  >
                    {quickJump.label}
                  </button>
                </div>
              )}
            </nav>
          </div>

          {/* Desktop Sticky Sidebar TOC (lg+) */}
          <aside className="hidden lg:block lg:sticky lg:top-24 min-w-0">
            <nav
              aria-label="Daftar isi dokumen"
              className="max-h-[calc(100vh-7.5rem)] overflow-y-auto pr-2 space-y-4"
            >
              <p className="text-xs font-semibold text-slateMuted">Daftar Isi</p>

              <ul className="border-l border-white/12 space-y-0.5">
                {toc.map((item) => {
                  const isActive = item.id === activeId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={isActive ? 'location' : undefined}
                        onClick={() => scrollToSection(item.id)}
                        className={cn(
                          'w-full text-left -ml-px border-l-2 min-h-[40px] py-2 pl-3.5 pr-2 text-[13px] leading-snug flex items-start gap-2.5 rounded-r-lg transition-colors',
                          isActive
                            ? 'border-alpineTeal bg-white/[0.04] text-frost font-semibold'
                            : 'border-transparent text-[#C2CBD8] hover:text-frost hover:border-white/30',
                        )}
                      >
                        <span className="font-mono text-[11px] text-alpineTeal shrink-0 pt-0.5">
                          {item.number}
                        </span>
                        <span>{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {quickJump && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection(quickJump.id)}
                    className={cn(
                      'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center text-center transition-colors',
                      quickJump.tone === 'danger'
                        ? 'bg-[#1C1217] border border-sosCrimson/45 text-[#FCA5A5] hover:border-sosCrimson'
                        : 'bg-[#0D121D] border border-alpineTeal/40 text-alpineTeal hover:border-alpineTeal',
                    )}
                  >
                    {quickJump.label}
                  </button>
                </div>
              )}
            </nav>
          </aside>

          {/* Main Prose Content Column */}
          <article className="min-w-0 max-w-3xl space-y-10">
            {children}

            {/* Related Legal Documents & Direct Legal Contact */}
            <section
              aria-labelledby="related-legal-heading"
              className="pt-8 sm:pt-10 border-t border-white/12 space-y-5"
            >
              <div className="space-y-1">
                <h2
                  id="related-legal-heading"
                  className="font-sans font-bold text-lg text-frost"
                >
                  Dokumen Legal Terkait &amp; Kontak Resmi
                </h2>
                <p className="text-sm text-slateMuted">
                  Tinjau dokumen hukum Hiqeo lainnya atau hubungi tim kami untuk klarifikasi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedDocuments.map((doc) => (
                  <TransitionLink
                    key={doc.key}
                    href={doc.href}
                    className="min-h-[88px] rounded-2xl bg-surface border border-white/12 hover:border-white/30 p-5 flex flex-col justify-between gap-2 transition-colors"
                  >
                    <span className="font-sans font-bold text-base text-frost">{doc.label}</span>
                    <span className="text-xs leading-relaxed text-[#C2CBD8]">{doc.summary}</span>
                  </TransitionLink>
                ))}
              </div>

              <div className="rounded-2xl bg-[#0D121D] border border-white/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-alpineTeal">
                    <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Saluran Resmi {LEGAL_CONFIG.brandName}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#C2CBD8]">
                    {LEGAL_CONFIG.legalEntity}, {LEGAL_CONFIG.legalAddress}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <a
                    href={`mailto:${LEGAL_CONFIG.privacyEmail}`}
                    className="min-h-[44px] px-4 rounded-xl bg-alabaster hover:bg-white text-ctaInk text-xs sm:text-sm font-bold inline-flex items-center transition-colors"
                  >
                    {LEGAL_CONFIG.privacyEmail}
                  </a>
                  <a
                    href={`mailto:${LEGAL_CONFIG.supportEmail}`}
                    className="min-h-[44px] px-4 rounded-xl border border-white/20 hover:border-white/40 text-frost text-xs sm:text-sm font-semibold inline-flex items-center transition-colors"
                  >
                    {LEGAL_CONFIG.supportEmail}
                  </a>
                </div>
              </div>
            </section>
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
