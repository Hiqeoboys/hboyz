import React from 'react';

export function AdminKpiGridSkeleton() {
  return (
    <section
      aria-label="Memuat metrik operasional"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl bg-surface border border-white/10 p-5 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="h-3 w-28 rounded bg-white/10" />
            <div className="h-4 w-4 rounded bg-white/10" />
          </div>
          <div className="mt-4 h-8 w-16 rounded bg-white/15" />
          <div className="mt-3 h-3 w-36 rounded bg-white/5" />
        </div>
      ))}
    </section>
  );
}

export function AdminRecentEventsSkeleton() {
  return (
    <section
      aria-label="Memuat kejadian terbaru"
      className="rounded-2xl bg-surface border border-white/10 overflow-hidden animate-pulse"
    >
      <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-56 rounded bg-white/15" />
          <div className="h-3 w-72 rounded bg-white/5" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-11 w-28 rounded-lg bg-white/5 border border-white/10" />
          <div className="h-11 w-24 rounded-lg bg-white/5 border border-white/10" />
        </div>
      </div>

      <div className="divide-y divide-white/10">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <div className="h-5 w-16 rounded bg-white/10" />
                <div className="h-5 w-20 rounded bg-white/10" />
                <div className="h-3 w-28 rounded bg-white/5" />
              </div>
              <div className="h-4 w-64 max-w-full rounded bg-white/15" />
              <div className="h-3 w-40 rounded bg-white/5" />
            </div>
            <div className="h-3 w-16 rounded bg-white/5 shrink-0" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function AdminOverviewSkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 animate-pulse">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-alabaster/30" />
          <div className="h-8 w-64 max-w-full rounded bg-white/15" />
        </div>
        <div className="h-3 w-32 rounded bg-white/10" />
      </div>

      <AdminKpiGridSkeleton />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl bg-surface border border-white/10 p-5 space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="h-3 w-36 rounded bg-white/10" />
                <div className="h-4 w-16 rounded bg-white/10" />
              </div>
              <div className="h-5 w-48 rounded bg-white/15" />
              <div className="h-3 w-full rounded bg-white/5" />
              <div className="h-3 w-4/5 rounded bg-white/5" />
            </div>
            <div className="h-11 w-full rounded-xl bg-obsidian/60 border border-white/10" />
          </div>
        ))}
      </div>

      <AdminRecentEventsSkeleton />
    </div>
  );
}

export function AdminTableContentSkeleton({ showStats = false }: { showStats?: boolean }) {
  return (
    <div className="space-y-6 animate-pulse">
      {showStats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl bg-surface border border-white/10 p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-28 rounded bg-white/10" />
                <div className="h-4 w-8 rounded bg-white/10" />
              </div>
              <div className="mt-3 h-8 w-16 rounded bg-white/15" />
              <div className="mt-2.5 h-3 w-44 rounded bg-white/5" />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl bg-surface border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-11 w-24 rounded-xl bg-obsidian/60 border border-white/10"
            />
          ))}
        </div>
        <div className="h-11 w-full md:w-72 rounded-xl bg-obsidian border border-white/10" />
      </div>

      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        <div className="h-11 border-b border-white/10 bg-obsidian/40 px-4 flex items-center gap-6">
          <div className="h-3 w-20 rounded bg-white/10" />
          <div className="h-3 w-28 rounded bg-white/10" />
          <div className="h-3 w-32 rounded bg-white/10" />
          <div className="h-3 w-24 rounded bg-white/10 ml-auto" />
        </div>
        <div className="divide-y divide-white/10">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="px-4 py-4 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="h-4 w-56 max-w-full rounded bg-white/15" />
                <div className="h-3 w-36 rounded bg-white/5" />
              </div>
              <div className="h-6 w-20 rounded-md bg-white/10 shrink-0" />
              <div className="h-6 w-24 rounded-md bg-white/10 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminTableSkeleton({ showStats = false }: { showStats?: boolean }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 animate-pulse">
        <div className="space-y-2">
          <div className="h-3 w-32 rounded bg-alabaster/30" />
          <div className="h-8 w-64 max-w-full rounded bg-white/15" />
        </div>
        <div className="h-3 w-28 rounded bg-white/10" />
      </div>

      <AdminTableContentSkeleton showStats={showStats} />
    </div>
  );
}

export function AdminStatisticsSkeleton() {
  return (
    <div role="status" aria-label="Menghitung statistik" className="space-y-6 animate-pulse">
      <div className="h-[460px] rounded-2xl border border-white/10 bg-surface" />
      <div className="h-[340px] rounded-2xl border border-white/10 bg-surface" />
      <div className="h-[380px] rounded-2xl border border-white/10 bg-surface" />
    </div>
  );
}
