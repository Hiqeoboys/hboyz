'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, Battery, MapPin, Search } from 'lucide-react';
import { DeliveryStatusBadge, SosStatusBadge } from '@/components/admin/AdminBadges';
import {
  formatAdminTimestamp,
  formatCoordinates,
  formatProfileLabel,
  type ProfileLite,
  type SosAlertRow,
  type SosStatus,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const STATUS_FILTERS: Array<{ value: 'all' | SosStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'resolved', label: 'Resolved' },
];

export function SosAuditTable({
  alerts,
  profilesMap,
  loadError,
}: {
  alerts: SosAlertRow[];
  profilesMap: Record<string, ProfileLite>;
  loadError: string | null;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | SosStatus>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alerts.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      const hiker = formatProfileLabel(profilesMap[row.user_id], row.user_id).toLowerCase();
      return (
        hiker.includes(q) ||
        (row.mountain_name ?? '').toLowerCase().includes(q) ||
        (row.area_label ?? '').toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q)
      );
    });
  }, [alerts, profilesMap, statusFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-sosCrimson">
            Emergency Audit Trail
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
            Hybrid SOS Audit Log
          </h1>
        </div>
        <div className="text-xs font-mono text-slateMuted">
          {filtered.length} / {alerts.length} aktivasi
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 flex items-center gap-3 text-xs text-frost"
        >
          <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
          <span>Gagal memuat view sos_alerts: {loadError}</span>
        </div>
      )}

      <div className="rounded-2xl bg-surface border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                'min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors',
                statusFilter === f.value
                  ? 'bg-alpineTeal/15 text-alpineTeal border-alpineTeal/35'
                  : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari gunung, pendaki, ID SOS..."
            aria-label="Cari log SOS"
            className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slateMuted">
            Belum ada catatan aktivasi SOS untuk filter yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.1em] text-slateMuted bg-obsidian/40">
                  <th className="py-3.5 px-4">Waktu Diterima</th>
                  <th className="py-3.5 px-4">Pendaki</th>
                  <th className="py-3.5 px-4">Koordinat &amp; Pin Peta</th>
                  <th className="py-3.5 px-4">Baterai</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4">Pengiriman Notif</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((row) => {
                  const hiker = profilesMap[row.user_id];
                  const coordsText = formatCoordinates(Number(row.lat), Number(row.lng));
                  const mapUrl = `https://www.google.com/maps?q=${row.lat},${row.lng}`;
                  return (
                    <tr key={row.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs text-frost">
                          {formatAdminTimestamp(row.received_at)}
                        </div>
                        <div className="font-mono text-[11px] text-slateMuted mt-0.5">
                          {row.id.slice(0, 8)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-semibold text-frost whitespace-nowrap">
                          {formatProfileLabel(hiker, row.user_id)}
                        </div>
                        {(row.mountain_name || row.area_label) && (
                          <div className="text-xs text-slateMuted truncate max-w-[200px] mt-0.5">
                            {row.mountain_name || row.area_label}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-obsidian border border-white/10 hover:border-alpineTeal/40 font-mono text-xs text-alpineTeal transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{coordsText}</span>
                        </a>
                        {row.accuracy_m !== null && (
                          <div className="font-mono text-[11px] text-slateMuted mt-1">
                            Akurasi ±{row.accuracy_m}m
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs">
                        {row.battery_pct !== null ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5',
                              row.battery_pct <= 15 ? 'text-sosCrimson' : 'text-frost'
                            )}
                          >
                            <Battery className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{row.battery_pct}%</span>
                          </span>
                        ) : (
                          <span className="text-slateMuted">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-slateMuted">
                        {row.sos_mode}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <DeliveryStatusBadge status={row.delivery_status} />
                          <span className="font-mono text-[11px] text-slateMuted">
                            {row.dispatch_count} relay
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <SosStatusBadge status={row.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
