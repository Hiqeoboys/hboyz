'use client';

import { ArrowRight } from 'lucide-react';
import { inputClass } from '@/components/admin/AdminDrawer';

export const MIN_REASON_LENGTH = 3;

export interface ReviewItem {
  label: string;
  /** Nama kolom di database. */
  name?: string;
  /** Kosong untuk baris baru, yang belum punya nilai lama. */
  before?: string;
  after: string;
}

/** Langkah Tinjau: perubahan `Sebelum → Sesudah` dan alasan yang ikut tercatat di log audit. */
export function ChangeReview({
  items,
  reason,
  onReason,
  reasonPlaceholder,
}: {
  items: ReviewItem[];
  reason: string;
  onReason: (reason: string) => void;
  reasonPlaceholder: string;
}) {
  const creating = items.every((item) => item.before === undefined);
  return (
    <div className="space-y-6">
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">Perubahan yang akan disimpan</caption>
        <thead>
          <tr className="border-b border-white/15 text-xs text-slateMuted">
            <th scope="col" className="w-[30%] py-2 pr-3 font-semibold">
              Kolom
            </th>
            {!creating && (
              <th scope="col" className="py-2 pr-3 font-semibold">
                Sebelum
              </th>
            )}
            <th scope="col" className={creating ? 'py-2 font-semibold' : 'py-2 pl-6 font-semibold'}>
              {creating ? 'Nilai' : 'Sesudah'}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10 align-top">
          {items.map((item) => (
            <tr key={item.name ?? item.label}>
              <th scope="row" className="py-3 pr-3 font-semibold text-frost break-words">
                {item.label}
                {item.name && (
                  <span className="block text-xs font-mono font-normal text-slateMuted break-all">
                    {item.name}
                  </span>
                )}
              </th>
              {!creating && (
                <td className="py-3 pr-3 whitespace-pre-wrap break-words text-slateMuted">{item.before}</td>
              )}
              <td className="relative py-3 whitespace-pre-wrap break-words text-frost">
                {creating ? (
                  item.after
                ) : (
                  <span className="block pl-6">
                    <ArrowRight className="absolute left-0 top-3.5 w-4 h-4 text-alabaster" aria-hidden="true" />
                    {item.after}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ReasonField reason={reason} onReason={onReason} placeholder={reasonPlaceholder} />
    </div>
  );
}

export function ReasonField({
  reason,
  onReason,
  placeholder,
}: {
  reason: string;
  onReason: (reason: string) => void;
  placeholder: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="change-reason" className="block text-sm font-semibold text-frost">
        Alasan
      </label>
      <input
        id="change-reason"
        type="text"
        required
        maxLength={500}
        value={reason}
        onChange={(event) => onReason(event.target.value)}
        placeholder={placeholder}
        aria-describedby="change-reason-hint"
        className={inputClass}
      />
      <p id="change-reason-hint" className="text-xs text-slateMuted">
        Wajib, minimal {MIN_REASON_LENGTH} karakter. Tersimpan permanen di log audit bersama nama Anda.
      </p>
    </div>
  );
}
