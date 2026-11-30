'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export function AdminCursorPager({
  basePath,
  queryParams,
  hasPrevious,
  nextCursor,
  pageCount,
  itemLabel,
}: {
  basePath: string;
  queryParams?: Record<string, string | undefined>;
  hasPrevious: boolean;
  nextCursor: string | null;
  pageCount: number;
  itemLabel: string;
}) {
  if (!hasPrevious && !nextCursor) return null;

  const buildHref = (cursor: string | null) => {
    const sp = new URLSearchParams();
    if (queryParams) {
      for (const [k, v] of Object.entries(queryParams)) {
        if (v && v !== 'all') sp.set(k, v);
      }
    }
    if (cursor) sp.set('before', cursor);
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="rounded-2xl bg-surface border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs font-mono text-slateMuted">
        Menampilkan {pageCount} {itemLabel} (maks. 50/halaman)
      </div>
      <div className="flex items-center gap-2">
        {hasPrevious && (
          <Link
            href={buildHref(null)}
            prefetch={false}
            className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-obsidian/70 text-xs font-semibold text-frost hover:border-alpineTeal/40 inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Terbaru</span>
          </Link>
        )}
        {nextCursor && (
          <Link
            href={buildHref(nextCursor)}
            prefetch={false}
            className="min-h-[44px] px-3.5 rounded-xl border border-alpineTeal/35 bg-alpineTeal/15 text-xs font-semibold text-alpineTeal hover:bg-alpineTeal/20 inline-flex items-center gap-1.5 transition-colors"
          >
            <span>50 Berikutnya</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
