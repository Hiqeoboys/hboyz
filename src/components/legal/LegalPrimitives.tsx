import React from 'react';
import { ShieldAlert, ShieldCheck, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LegalSectionProps {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
}

export function LegalSection({ id, number, title, children }: LegalSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-28 pt-8 sm:pt-10 border-t border-white/10 first:pt-0 first:border-t-0 space-y-4"
    >
      <h2
        id={headingId}
        className="font-sans font-bold text-[clamp(1.25rem,2vw,1.5rem)] leading-[1.3] tracking-[-0.015em] text-frost flex flex-wrap items-baseline gap-x-3 gap-y-1"
      >
        <span className="font-mono text-sm font-bold text-alabaster shrink-0">{number}</span>
        <span>{title}</span>
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

interface LegalSubSectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

export function LegalSubSection({ id, title, children }: LegalSubSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <div id={id} className="scroll-mt-28 pt-2 space-y-3">
      <h3
        id={headingId}
        className="font-sans font-semibold text-[1.0625rem] sm:text-[1.125rem] leading-[1.4] text-frost"
      >
        {title}
      </h3>
      <div className="space-y-3.5">{children}</div>
    </div>
  );
}

export function LegalParagraph({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn('text-[15px] sm:text-[16px] leading-[1.78] text-slateMuted', className)}>
      {children}
    </p>
  );
}

interface LegalListProps {
  items: readonly React.ReactNode[];
  ordered?: boolean;
  className?: string;
}

export function LegalList({ items, ordered = false, className }: LegalListProps) {
  const ListTag = ordered ? 'ol' : 'ul';

  return (
    <ListTag
      className={cn(
        'space-y-2.5 pl-5 text-[15px] sm:text-[16px] leading-[1.75] text-slateMuted',
        ordered ? 'list-decimal' : 'list-disc',
        className,
      )}
    >
      {items.map((item, idx) => (
        <li key={idx} className="pl-1 marker:text-slateMuted">
          {item}
        </li>
      ))}
    </ListTag>
  );
}

interface LegalTableProps {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly React.ReactNode[])[];
  minWidthClass?: string;
}

export function LegalTable({
  caption,
  headers,
  rows,
  minWidthClass = 'min-w-[600px]',
}: LegalTableProps) {
  return (
    <div className="space-y-2 pt-1">
      <div
        className="w-full overflow-x-auto rounded-xl border border-white/15 bg-surface"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table className={cn('w-full border-collapse text-left', minWidthClass)}>
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface border-b border-white/15">
            <tr>
              {headers.map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="px-4 py-3.5 text-xs font-semibold text-frost tracking-[0.02em] align-bottom"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-white/[0.02] transition-colors">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={cn(
                      'px-4 py-3.5 text-sm leading-relaxed align-top break-words',
                      cellIndex === 0 ? 'font-semibold text-frost' : 'text-slateMuted',
                    )}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {minWidthClass !== 'min-w-0' && (
        <p className="md:hidden text-xs text-slateMuted">
          Geser tabel ke samping untuk membaca seluruh kolom.
        </p>
      )}
    </div>
  );
}

interface LegalCalloutProps {
  id?: string;
  variant: 'danger' | 'action' | 'info';
  label: string;
  title: string;
  children: React.ReactNode;
}

export function LegalCallout({ id, variant, label, title, children }: LegalCalloutProps) {
  const Icon =
    variant === 'danger' ? ShieldAlert : variant === 'action' ? UserX : ShieldCheck;

  const containerStyle =
    variant === 'danger'
      ? 'bg-warning/[0.14] border border-warning/45 border-l-4 border-l-warning'
      : variant === 'action'
        ? 'bg-surface border border-alabaster/40 border-l-4 border-l-alabaster'
        : 'bg-surface border border-white/15';

  const labelStyle = variant === 'danger' ? 'text-warningText' : 'text-alabaster';
  const bodyStyle = variant === 'danger' ? 'text-frost' : 'text-slateMuted';

  return (
    <aside
      id={id}
      aria-label={title}
      className={cn('scroll-mt-28 rounded-2xl p-5 sm:p-6 space-y-3.5', containerStyle)}
    >
      <div className="space-y-1.5">
        <div className={cn('inline-flex items-center gap-2 text-xs font-semibold', labelStyle)}>
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </div>
        <h3 className="font-sans font-bold text-lg sm:text-xl leading-snug text-frost">{title}</h3>
      </div>
      <div className={cn('space-y-3 text-[15px] leading-[1.75]', bodyStyle)}>{children}</div>
    </aside>
  );
}
