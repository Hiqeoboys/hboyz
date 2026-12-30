'use client';

import React, { useState } from 'react';
import { useCountUp } from '@/hooks/useCountUp';
import { cn } from '@/lib/utils';

export function CountUp({ value, format }: { value: number; format: (value: number) => string }) {
  const shown = useCountUp(value);
  return (
    <span className="tabular-nums">
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true" className={shown === null ? 'opacity-0' : undefined}>
        {format(shown ?? value)}
      </span>
    </span>
  );
}

/** Batas atas sumbu dan langkahnya, dibulatkan ke 1, 2, atau 5 kali pangkat sepuluh. */
function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, ([1, 2, 5, 10].find((m) => m * power >= rough) ?? 10) * power);
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

function Tooltip({ at, title, lines }: { at: number; title: string; lines: string[] }) {
  return (
    <div
      aria-hidden="true"
      style={{ left: `clamp(84px, ${at}%, calc(100% - 84px))` }}
      className="pointer-events-none absolute top-0 z-10 w-max max-w-[168px] -translate-x-1/2 rounded-lg border border-white/15 bg-card px-3 py-2 text-xs shadow-lg shadow-black/40"
    >
      <div className="font-bold tabular-nums text-frost">{lines[0]}</div>
      <div className="text-slateMuted">{title}</div>
      {lines.slice(1).map((line) => (
        <div key={line} className="tabular-nums text-slateMuted">
          {line}
        </div>
      ))}
    </div>
  );
}

function PlotFrame({
  ticks,
  formatTick,
  xLabels,
  children,
}: {
  ticks: number[];
  formatTick: (value: number) => string;
  xLabels: React.ReactNode;
  children: React.ReactNode;
}) {
  const top = ticks[ticks.length - 1] || 1;
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3">
      <div className="relative h-56 min-w-10" aria-hidden="true">
        {ticks.map((tick) => (
          <span
            key={tick}
            style={{ bottom: `${(tick / top) * 100}%` }}
            className="absolute right-0 translate-y-1/2 whitespace-nowrap text-[11px] tabular-nums text-slateMuted"
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>
      <div className="relative h-56 min-w-0">
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            style={{ bottom: `${(tick / top) * 100}%` }}
            className={cn('absolute inset-x-0 h-px', tick === 0 ? 'bg-white/20' : 'bg-white/[0.07]')}
          />
        ))}
        {children}
      </div>
      <div className="col-start-2 mt-2 text-[11px] text-slateMuted" aria-hidden="true">
        {xLabels}
      </div>
    </div>
  );
}

export interface ChartPoint {
  key: string;
  /** Nama lengkap, untuk tooltip dan pembaca layar. */
  label: string;
  /** Nama pendek di sumbu. */
  tick: string;
  /** `null` berarti belum dicatat, bukan nol. */
  value: number | null;
  detail?: string;
}

/** Tiap batang adalah tombol, jadi memilih dan membaca nilainya bisa lewat kursor, sentuhan, dan keyboard. */
export function BarChart({
  label,
  points,
  selectedKey,
  onSelect,
  format,
  formatTick,
}: {
  label: string;
  points: ChartPoint[];
  selectedKey: string;
  onSelect: (key: string) => void;
  format: (value: number) => string;
  formatTick: (value: number) => string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = axisTicks(Math.max(...points.map((p) => p.value ?? 0)));
  const top = ticks[ticks.length - 1] || 1;
  const hovered = active === null ? undefined : points[active];

  return (
    <PlotFrame
      ticks={ticks}
      formatTick={formatTick}
      xLabels={
        <div className="flex">
          {points.map((p) => (
            <span
              key={p.key}
              className={cn('flex-1 text-center', p.key === selectedKey && 'font-bold text-frost')}
            >
              {p.tick}
            </span>
          ))}
        </div>
      }
    >
      <div role="group" aria-label={label} className="absolute inset-0 flex">
        {points.map((p, i) => (
          // Kunci memakai posisi supaya batang bergerak dari nilai lama ke nilai baru saat periode diganti
          <button
            key={i}
            type="button"
            aria-pressed={p.key === selectedKey}
            aria-label={`${p.label}: ${format(p.value ?? 0)}${p.detail ? `, ${p.detail}` : ''}`}
            onClick={() => onSelect(p.key)}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="group flex h-full min-w-0 flex-1 justify-center rounded-md px-[2px] hover:bg-white/[0.04] focus-visible:-outline-offset-2"
          >
            <span className="relative block h-full w-full max-w-[24px] overflow-hidden">
              <span
                style={
                  {
                    transform: `translateY(${100 - ((p.value ?? 0) / top) * 100}%)`,
                    '--delay': `${i * 25}ms`,
                  } as React.CSSProperties
                }
                className={cn(
                  'absolute inset-0 rounded-t transition-[transform,background-color] duration-500 ease-out admin-bar-in',
                  p.key === selectedKey ? 'bg-alabaster' : 'bg-slateMuted/60 group-hover:bg-slateMuted',
                )}
              />
            </span>
          </button>
        ))}
      </div>
      {hovered && active !== null && (
        <Tooltip
          at={((active + 0.5) / points.length) * 100}
          title={hovered.label}
          lines={[format(hovered.value ?? 0), ...(hovered.detail ? [hovered.detail] : [])]}
        />
      )}
    </PlotFrame>
  );
}

export function LineChart({
  label,
  points,
  format,
  formatTick,
  stroke,
}: {
  label: string;
  points: ChartPoint[];
  format: (value: number) => string;
  formatTick: (value: number) => string;
  stroke: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = axisTicks(Math.max(...points.map((p) => p.value ?? 0)));
  const top = ticks[ticks.length - 1] || 1;
  const last = points.length - 1;
  const x = (i: number) => (last === 0 ? 100 : (i / last) * 100);
  const y = (value: number) => 100 - (value / top) * 100;

  const recorded = points.flatMap((p, i) => (p.value === null ? [] : [{ x: x(i), y: y(p.value) }]));
  const first = recorded[0];
  const end = recorded[recorded.length - 1];
  const line = recorded.map((p) => `${p.x},${p.y}`).join(' L');
  const index = active ?? last;
  const current = points[index];
  const describe = (p: ChartPoint) => (p.value === null ? 'belum dicatat' : format(p.value));

  const move = (next: number) => setActive(Math.min(last, Math.max(0, next)));

  return (
    <PlotFrame
      ticks={ticks}
      formatTick={formatTick}
      xLabels={
        <div className="flex justify-between">
          {[...new Set([0, Math.floor(last / 2), last])].map((i) => (
            <span key={i}>{points[i]?.tick}</span>
          ))}
        </div>
      }
    >
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={current ? `${current.label}: ${describe(current)}` : undefined}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          move(Math.round(((e.clientX - box.left) / box.width) * last));
        }}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((i) => i ?? last)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last }[e.key];
          if (next === undefined) return;
          e.preventDefault();
          move(next);
        }}
        className="absolute inset-0 touch-pan-y rounded-md"
      >
        {first && end && (
          <div className="absolute inset-0 admin-line-in">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full overflow-visible"
            >
              <path d={`M${first.x},100 L${line} L${end.x},100 Z`} fill={stroke} fillOpacity={0.1} />
              <path
                d={`M${line}`}
                fill="none"
                stroke={stroke}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <Dot x={end.x} y={end.y} color={stroke} />
          </div>
        )}
        {active !== null && current && (
          <>
            <span
              aria-hidden="true"
              style={{ left: `${x(active)}%` }}
              className="absolute inset-y-0 w-px bg-white/25"
            />
            {current.value !== null && <Dot x={x(active)} y={y(current.value)} color={stroke} />}
          </>
        )}
      </div>
      {active !== null && current && (
        <Tooltip
          at={x(active)}
          title={current.label}
          lines={[current.value === null ? 'Belum dicatat' : format(current.value), ...(current.detail ? [current.detail] : [])]}
        />
      )}
    </PlotFrame>
  );
}

function Dot({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, backgroundColor: color }}
      className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface"
    />
  );
}

/** Hiasan bagi pembaca layar: tabel di sampingnya memuat semua angkanya. */
export function DonutChart({
  segments,
  activeKey,
  onActive,
  children,
}: {
  segments: Array<{ key: string; value: number; color: string }>;
  activeKey: string | null;
  onActive: (key: string | null) => void;
  children: React.ReactNode;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);
  const gap = visible.length > 1 ? 0.5 : 0;
  let start = 0;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[220px]" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx={50} cy={50} r={42} fill="none" strokeWidth={10} className="stroke-white/[0.06]" />
        {visible.map((s) => {
          const share = (s.value / total) * 100;
          const offset = start;
          start += share;
          return (
            <circle
              key={s.key}
              cx={50}
              cy={50}
              r={42}
              fill="none"
              pathLength={100}
              stroke={s.color}
              strokeWidth={activeKey === s.key ? 13 : 10}
              strokeDasharray={`${Math.max(share - gap, 0.6)} 100`}
              strokeDashoffset={-offset}
              opacity={activeKey === null || activeKey === s.key ? 1 : 0.35}
              onPointerEnter={() => onActive(s.key)}
              onPointerLeave={() => onActive(null)}
              className="transition-[stroke-width,opacity,stroke-dasharray,stroke-dashoffset] duration-300 ease-out admin-arc-in"
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
