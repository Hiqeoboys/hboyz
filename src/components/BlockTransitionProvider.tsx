'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import gsap from 'gsap';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/lib/utils';

interface BlockTransitionContextValue {
  navigate: (href: string) => void;
  isTransitioning: boolean;
}

const BlockTransitionContext = createContext<BlockTransitionContextValue>({
  navigate: () => {},
  isTransitioning: false,
});

export function useBlockTransition() {
  return useContext(BlockTransitionContext);
}

const BLOCK_COUNT = 24; // 6 cols x 4 rows on desktop, 4 cols x 6 rows on mobile

export function BlockTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reducedMotion = usePrefersReducedMotion();

  const [active, setActive] = useState(false);
  const blocksRef = useRef<Array<HTMLDivElement | null>>([]);
  const isRunningRef = useRef(false);
  const pendingHrefRef = useRef<string | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const sweepOut = useCallback(() => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    const els = blocksRef.current.filter((el): el is HTMLDivElement => el !== null);
    if (els.length === 0) {
      isRunningRef.current = false;
      pendingHrefRef.current = null;
      setActive(false);
      return;
    }

    gsap.killTweensOf(els);
    gsap.to(els, {
      scaleY: 0,
      transformOrigin: 'top center',
      duration: 0.36,
      stagger: { amount: 0.22, from: 'end' },
      ease: 'power3.inOut',
      onComplete: () => {
        isRunningRef.current = false;
        pendingHrefRef.current = null;
        setActive(false);
      },
    });
  }, []);

  useEffect(() => {
    if (pendingHrefRef.current !== null) {
      sweepOut();
    }
  }, [pathname, sweepOut]);

  useEffect(() => {
    return () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
    };
  }, []);

  const navigate = useCallback(
    (href: string) => {
      const [targetPathPart, hashPart] = href.split('#');
      const targetPath = targetPathPart || '/';
      if (targetPath === pathname && hashPart) {
        const targetEl = document.getElementById(hashPart);
        if (targetEl) {
          targetEl.scrollIntoView({
            behavior: reducedMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        }
        window.history.replaceState(null, '', href);
        return;
      }
      if (targetPath === pathname && !href.includes('#')) {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }

      if (reducedMotion || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        if (href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
          window.open(href, '_blank', 'noopener,noreferrer');
        } else {
          router.push(href);
        }
        return;
      }

      if (isRunningRef.current) return;
      isRunningRef.current = true;
      pendingHrefRef.current = targetPath;
      setActive(true);

      requestAnimationFrame(() => {
        const els = blocksRef.current.filter((el): el is HTMLDivElement => el !== null);
        if (els.length === 0) {
          isRunningRef.current = false;
          pendingHrefRef.current = null;
          setActive(false);
          router.push(href);
          return;
        }

        gsap.killTweensOf(els);
        gsap.set(els, { scaleY: 0, transformOrigin: 'top center' });
        gsap.to(els, {
          scaleY: 1,
          duration: 0.34,
          stagger: { amount: 0.2, from: 'start' },
          ease: 'power3.inOut',
          onComplete: () => {
            router.push(href);
            // Fallback in case Next router resolves without pathname change (e.g. hash)
            safetyTimerRef.current = window.setTimeout(() => {
              sweepOut();
            }, 650);
          },
        });
      });
    },
    [pathname, reducedMotion, router, sweepOut]
  );

  return (
    <BlockTransitionContext.Provider value={{ navigate, isTransitioning: active }}>
      {children}
      <div
        aria-hidden="true"
        className={cn(
          'fixed inset-0 z-[100] grid grid-cols-4 md:grid-cols-6 grid-rows-6 md:grid-rows-4 pointer-events-none',
          active ? 'visible' : 'invisible'
        )}
      >
        {Array.from({ length: BLOCK_COUNT }).map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              blocksRef.current[i] = el;
            }}
            className="w-full h-full bg-[#080B12] border-[0.5px] border-white/[0.04] origin-top"
            style={{ transform: 'scaleY(0)' }}
          />
        ))}
      </div>
    </BlockTransitionContext.Provider>
  );
}

interface TransitionLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
}

export function TransitionLink({ href, onClick, children, ...rest }: TransitionLinkProps) {
  const { navigate } = useBlockTransition();

  return (
    <a
      href={href}
      onClick={(event) => {
        if (onClick) onClick(event);
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }
        event.preventDefault();
        navigate(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
