'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { PRISM } from '@/config/palette';

const CONTOUR_LINES = [
  'M -40 720 Q 260 660 560 690 T 1180 650 T 1520 710',
  'M -40 640 Q 280 570 600 610 T 1160 560 T 1520 630',
  'M -40 560 Q 300 490 620 530 T 1140 470 T 1520 550',
  'M -40 480 Q 320 400 640 450 T 1120 390 T 1520 470',
  'M -40 400 Q 340 320 650 370 T 1100 310 T 1520 390',
  'M -40 320 Q 360 250 670 290 T 1080 235 T 1520 310',
  'M -40 240 Q 380 180 690 215 T 1060 165 T 1520 230',
];

// Berjalan sebelum layar digambar, jadi kunjungan berikutnya tidak sempat menampilkan tirai.
const SHOW_ONCE_SCRIPT = `try{if(!sessionStorage.getItem('hiqeo-intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sessionStorage.setItem('hiqeo-intro','1');document.documentElement.dataset.intro=''}}catch(e){}`;

export function TopographicPreloader() {
  const [visible, setVisible] = useState(true);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const pathsRef = useRef<Array<SVGPathElement | null>>([]);
  const brandRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const root = document.documentElement;
    if (root.dataset.intro === undefined) {
      setVisible(false);
      return;
    }

    const curtain = curtainRef.current;
    if (!curtain) {
      setVisible(false);
      return;
    }

    const ctx = gsap.context(() => {
      const lines = pathsRef.current.filter((el): el is SVGPathElement => el !== null);
      const tl = gsap.timeline({
        onComplete: () => {
          delete root.dataset.intro;
          setVisible(false);
        },
      });

      gsap.set(lines, { y: 120, opacity: 0 });
      if (brandRef.current) {
        gsap.set(brandRef.current, { opacity: 0, y: 12 });
      }

      tl.to(lines, {
        y: -40,
        opacity: 0.45,
        duration: 0.72,
        stagger: 0.055,
        ease: 'power2.out',
      });

      if (brandRef.current) {
        tl.to(
          brandRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            ease: 'power2.out',
          },
          '-=0.45'
        );
      }

      tl.to(curtain, {
        yPercent: -100,
        duration: 0.72,
        delay: 0.12,
        ease: 'power3.inOut',
      });
    }, curtainRef);

    return () => {
      ctx.revert();
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SHOW_ONCE_SCRIPT }} />
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="intro-curtain fixed inset-0 z-[9999] bg-obsidian opacity-100 items-center justify-center overflow-hidden pointer-events-none"
      >
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {CONTOUR_LINES.map((d, idx) => (
            <path
              key={d}
              ref={(el) => {
                pathsRef.current[idx] = el;
              }}
              d={d}
              stroke={idx === 3 ? PRISM.primary : PRISM.textPrimary}
              strokeWidth={idx % 3 === 0 ? 1.6 : 1}
              strokeOpacity={idx === 3 ? 0.65 : 0.35}
              style={{ opacity: 0 }}
            />
          ))}
        </svg>

        <div ref={brandRef} style={{ opacity: 0 }} className="relative z-10 flex flex-col items-center gap-3">
          <HiqeoBrandMark size="md" />
          <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-slateMuted">
            NAVIGASI GUNUNG OFFLINE
          </span>
        </div>
      </div>
    </>
  );
}
