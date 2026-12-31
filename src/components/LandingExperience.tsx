'use client';

import React, { useEffect, useRef } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AppShowcaseSection } from '@/components/home/AppShowcaseSection';
import { CoreFeaturesSection } from '@/components/home/CoreFeaturesSection';
import { SiteFooter } from '@/components/SiteFooter';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/** `children` dirender di server supaya data katalog tidak ikut ke JavaScript beranda. */
export function LandingExperience({ children }: { children: React.ReactNode }) {
  const reducedMotion = usePrefersReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      if (heroRef.current) {
        ScrollTrigger.create({
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          pin: true,
          pinSpacing: false,
        });
      }

      const mockupEl = wrapperRef.current?.querySelector('[data-app-mockup]');
      if (mockupEl) {
        gsap.fromTo(
          mockupEl,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: mockupEl,
              start: 'top 86%',
              once: true,
            },
          }
        );
      }
    }, wrapperRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={wrapperRef} className="relative w-full bg-obsidian">
      {/* Screen 1: Full-Bleed Atmospheric Landing Hero */}
      <section
        ref={heroRef}
        aria-label="Beranda Hiqeo"
        className="relative w-full h-[100svh] min-h-[640px] max-h-[1080px] overflow-hidden bg-obsidian"
      >
        {/* Di ponsel foto dipotong menurut tinggi layar, jadi ukurannya mengikuti vh. */}
        <Image
          src="/images/hero-mountain.webp"
          alt="Gunung Merbabu"
          width={1920}
          height={1080}
          priority
          fetchPriority="high"
          sizes="(max-width: 767px) 80vh, 100vw"
          className="absolute inset-0 w-full h-full object-cover object-[39%_35%] md:object-center pointer-events-none select-none"
        />

        {/* Mobile portrait vertical scrims: subtle top navbar legibility, clear center peak, dark bottom behind H1 */}
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-obsidian/75 via-obsidian/30 to-transparent pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-obsidian via-obsidian/75 to-transparent pointer-events-none"
        />

        {/* Desktop obsidian tonal scrims preserving >7:1 bottom-left contrast while leaving right open */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/55 to-transparent opacity-90 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-y-0 left-0 md:w-3/4 bg-gradient-to-r from-obsidian/90 via-obsidian/40 to-transparent pointer-events-none"
        />

        {/* Bottom-left monumental editorial headline */}
        <div
          className="absolute left-6 right-6 bottom-10 md:left-16 md:right-auto md:bottom-16 max-w-[680px] z-10"
        >
          <h1 className="font-sans font-extrabold text-[44px] sm:text-[62px] lg:text-[84px] leading-[0.98] tracking-[-0.035em] text-frost flex flex-col">
            <span className="mb-3 md:mb-4 text-base sm:text-lg font-bold leading-snug tracking-normal">
              Aplikasi navigasi gunung offline
            </span>{' '}
            <span>Jelajahi</span>{' '}
            <span>Setiap Puncak</span>{' '}
            <span>Dengan Aman.</span>
          </h1>
        </div>
      </section>

      {/* Rising Overlap Content Sequence */}
      <div className="relative z-20 bg-obsidian shadow-[0_-32px_80px_rgba(8,11,18,0.95)]">
        <AppShowcaseSection />
        <CoreFeaturesSection />
        {children}
        <SiteFooter />
      </div>
    </div>
  );
}
