'use client';

import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/lib/utils';

interface PriceOdometerProps {
  /** Formatted numeric part without currency prefix, e.g. "0", "7.900", "79.000", "149.000" */
  value: string;
  prefix?: string;
  className?: string;
  prefixClassName?: string;
}

interface DigitColumnProps {
  digit: number;
  animateOnMount: boolean;
  reducedMotion: boolean;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const CELL_HEIGHT_EM = 1.2;

function DigitColumn({ digit, animateOnMount, reducedMotion }: DigitColumnProps) {
  const [displayDigit, setDisplayDigit] = useState<number>(() =>
    animateOnMount && !reducedMotion ? 0 : digit,
  );

  useEffect(() => {
    if (reducedMotion || !animateOnMount) {
      setDisplayDigit(digit);
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      setDisplayDigit(digit);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [digit, animateOnMount, reducedMotion]);

  return (
    <span
      className="inline-block overflow-hidden align-middle tabular-nums select-none"
      style={{
        height: `${CELL_HEIGHT_EM}em`,
        lineHeight: `${CELL_HEIGHT_EM}em`,
        width: '0.66em',
      }}
    >
      <span
        className={cn(
          'flex flex-col p-0 m-0 gap-0 will-change-transform',
          !reducedMotion &&
            'transition-transform duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
        )}
        style={{
          height: `${CELL_HEIGHT_EM * 10}em`,
          transform: `translate3d(0, -${displayDigit * 10}%, 0)`,
        }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="flex items-center justify-center shrink-0 p-0 m-0 select-none"
            style={{
              height: `${CELL_HEIGHT_EM}em`,
              minHeight: `${CELL_HEIGHT_EM}em`,
              lineHeight: 1,
            }}
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Vertical odometer price display matching Stitch Screens 5 & 6.
 * Uses identical cell/track em geometry and pure CSS transform transitions to avoid digit drift.
 */
export function PriceOdometer({
  value,
  prefix = 'Rp',
  className,
  prefixClassName,
}: PriceOdometerProps) {
  const reducedMotion = usePrefersReducedMotion();
  const prevValueRef = useRef<string>(value);
  const hasInteracted = prevValueRef.current !== value;

  useEffect(() => {
    prevValueRef.current = value;
  }, [value]);

  const chars = value.split('');

  return (
    <span
      className={cn(
        'inline-flex items-baseline font-mono tabular-nums tracking-tight leading-[1.2]',
        className,
      )}
    >
      <span className="sr-only">
        {prefix} {value}
      </span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {prefix ? (
          <span
            className={cn(
              'mr-2.5 text-[0.42em] font-medium tracking-normal text-slateMuted',
              prefixClassName,
            )}
          >
            {prefix}
          </span>
        ) : null}
        {/* Zero-width baseline strut keeps external suffixes & Rp aligned cleanly */}
        <span
          className="inline-block w-0 overflow-visible select-none"
          style={{ lineHeight: `${CELL_HEIGHT_EM}em` }}
        >
          &#8203;
        </span>
        <span
          className="self-center inline-flex items-center"
          style={{
            height: `${CELL_HEIGHT_EM}em`,
            lineHeight: `${CELL_HEIGHT_EM}em`,
          }}
        >
          {chars.map((char, index) => {
            const rightKey = chars.length - 1 - index;
            if (char >= '0' && char <= '9') {
              return (
                <DigitColumn
                  key={`slot-${rightKey}`}
                  digit={Number(char)}
                  animateOnMount={hasInteracted}
                  reducedMotion={reducedMotion}
                />
              );
            }
            return (
              <span
                key={`sep-${rightKey}`}
                className="inline-flex items-center justify-center align-middle px-[0.04em]"
                style={{
                  height: `${CELL_HEIGHT_EM}em`,
                  lineHeight: `${CELL_HEIGHT_EM}em`,
                }}
              >
                {char}
              </span>
            );
          })}
        </span>
      </span>
    </span>
  );
}
