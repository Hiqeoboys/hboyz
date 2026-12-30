'use client';

import { inputClass } from '@/components/admin/AdminDrawer';
import type { Draft } from '@/lib/admin/dbValues';
import type { AdminDbColumnDescriptor } from '@/lib/admin/types';
import { cn } from '@/lib/utils';

export const dbFieldId = (name: string) => `db-field-${name}`;

const TYPE_LABELS: Record<AdminDbColumnDescriptor['type'], string> = {
  uuid: 'UUID',
  text: 'teks',
  boolean: 'ya/tidak',
  integer: 'bilangan bulat',
  number: 'angka',
  timestamptz: 'waktu WIB',
  enum: 'pilihan',
  text_list: 'daftar JSON',
};

const NULL_OPTION = '\u0000';

export function DbFieldInput({
  col,
  draft,
  error,
  creating,
  onChange,
}: {
  col: AdminDbColumnDescriptor;
  draft: Draft;
  error?: string;
  creating: boolean;
  onChange: (draft: Draft) => void;
}) {
  const id = dbFieldId(col.name);
  const choices = col.writeValues ?? col.enumValues;
  const described = `${id}-hint${error ? ` ${id}-error` : ''}`;
  const shared = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described };
  const text = typeof draft === 'string' ? draft : '';
  const isSwitch = col.type === 'boolean' && !col.nullable;
  const isSelect = Boolean(choices) || (col.type === 'boolean' && col.nullable);

  let control;
  if (isSwitch) {
    control = (
      <button
        {...shared}
        type="button"
        role="switch"
        aria-checked={draft === true}
        aria-labelledby={`${id}-label`}
        onClick={() => onChange(draft !== true)}
        className="min-h-[44px] inline-flex items-center gap-3 rounded-xl pr-2 text-sm text-frost"
      >
        <span
          aria-hidden="true"
          className={cn(
            'relative h-7 w-12 rounded-full border transition-colors',
            draft === true ? 'bg-alabaster border-alabaster' : 'bg-obsidian border-white/30',
          )}
        >
          <span
            className={cn(
              'absolute left-0.5 top-0.5 h-[22px] w-[22px] rounded-full transition-transform',
              draft === true ? 'translate-x-5 bg-ctaInk' : 'bg-slateMuted',
            )}
          />
        </span>
        {draft === true ? 'Ya' : 'Tidak'}
      </button>
    );
  } else if (isSelect) {
    // Nilai yang hanya boleh ditulis sistem lain tetap terlihat, tetapi tidak bisa dipilih lagi.
    const current = typeof draft === 'string' && draft && !choices?.includes(draft) ? draft : null;
    const options = choices ?? ['true', 'false'];
    control = (
      <select
        {...shared}
        value={draft === null ? NULL_OPTION : String(draft)}
        onChange={(event) => {
          const next = event.target.value;
          if (next === NULL_OPTION) onChange(null);
          else onChange(choices ? next : next === 'true');
        }}
        className={inputClass}
      >
        {creating && choices && (
          <option value="">{col.requiredOnCreate ? 'Pilih' : 'Nilai bawaan database'}</option>
        )}
        {col.nullable && !(creating && choices) && <option value={NULL_OPTION}>NULL (kosong)</option>}
        {current && (
          <option value={current} disabled>
            {current}
          </option>
        )}
        {options.map((option) => (
          <option key={option} value={option}>
            {choices ? option : option === 'true' ? 'Ya' : 'Tidak'}
          </option>
        ))}
      </select>
    );
  } else if (col.type === 'text_list' || (col.type === 'text' && (col.maxLength ?? 0) >= 500 && !col.httpsOnly)) {
    control = (
      <textarea
        {...shared}
        value={text}
        disabled={draft === null}
        onChange={(event) => onChange(event.target.value)}
        rows={col.type === 'text_list' ? Math.min(12, Math.max(4, text.split('\n').length)) : 4}
        spellCheck={col.type === 'text'}
        placeholder={col.type === 'text_list' ? '["Pos 1", "Pos 2"]' : undefined}
        className={cn(inputClass, 'py-2.5 leading-relaxed', col.type === 'text_list' && 'font-mono')}
      />
    );
  } else {
    const numeric = col.type === 'integer' || col.type === 'number';
    control = (
      <input
        {...shared}
        type={col.type === 'timestamptz' ? 'datetime-local' : 'text'}
        step={col.type === 'timestamptz' ? 1 : undefined}
        inputMode={col.type === 'integer' ? 'numeric' : col.type === 'number' ? 'decimal' : undefined}
        value={text}
        disabled={draft === null}
        onChange={(event) => onChange(event.target.value)}
        placeholder={col.httpsOnly ? 'https://' : undefined}
        autoComplete="off"
        className={cn(inputClass, (numeric || col.type === 'uuid') && 'font-mono tabular-nums')}
      />
    );
  }

  const limits = [
    col.maxLength !== null && !choices && `maks. ${col.maxLength} karakter`,
    col.min !== null && col.max !== null && `${col.min} sampai ${col.max}`,
  ].filter(Boolean);

  return (
    <div className="space-y-1.5">
      <div className="flex items-end justify-between gap-3">
        <label id={`${id}-label`} htmlFor={isSwitch ? undefined : id} className="text-sm font-semibold text-frost">
          {col.label}
          {creating && col.requiredOnCreate && <span className="font-normal text-slateMuted"> (wajib)</span>}
        </label>
        {!creating && col.nullable && !isSelect && (
          <label className="-my-2 min-h-[44px] inline-flex items-center gap-2 text-xs font-mono text-slateMuted cursor-pointer">
            <input
              type="checkbox"
              checked={draft === null}
              onChange={(event) => onChange(event.target.checked ? null : '')}
              aria-label={`${col.label}: isi NULL`}
              className="w-4 h-4 accent-alabaster"
            />
            NULL
          </label>
        )}
      </div>
      {control}
      <p id={`${id}-hint`} className="text-xs text-slateMuted">
        <span className="font-mono">{col.name}</span>
        {`, ${[TYPE_LABELS[col.type], ...limits].join(', ')}`}
      </p>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-warningText">
          {error}
        </p>
      )}
    </div>
  );
}
