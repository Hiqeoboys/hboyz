'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const DURATION_MS = 600;
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Bergerak dari nilai sebelumnya ke `value`. `null` sebelum animasi mulai, supaya angka 0 tidak sempat terbaca sebagai data. */
export function useCountUp(value: number): number | null {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState<number | null>(null);
  const current = useRef(0);

  useBrowserLayoutEffect(() => {
    const from = current.current;
    if (reduced || from === value) {
      current.current = value;
      setShown(value);
      return;
    }
    setShown(from);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / DURATION_MS);
      current.current = t === 1 ? value : Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    // Browser menghentikan animasi di halaman yang tidak tampil; angka awal tidak boleh tertinggal di sana
    const settle = setTimeout(() => {
      cancelAnimationFrame(frame);
      current.current = value;
      setShown(value);
    }, DURATION_MS + 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [value, reduced]);

  return shown;
}
