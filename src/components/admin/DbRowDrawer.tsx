'use client';

import React, { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { CreditCard, Trash2 } from 'lucide-react';
import {
  createAdminDbRowAction,
  deleteAdminDbRowAction,
  fetchAdminDbRowDetailAction,
  fetchAdminDbSchemaAction,
  updateAdminDbRowAction,
} from '@/app/admin/(dashboard)/actions';
import {
  AdminDrawer,
  DrawerAlert,
  DrawerLoading,
  loadFailed,
  inputClass,
  primaryButton,
  secondaryButton,
} from '@/components/admin/AdminDrawer';
import { ChangeReview, MIN_REASON_LENGTH, ReasonField } from '@/components/admin/ChangeReview';
import { DbFieldInput, dbFieldId } from '@/components/admin/DbFieldInput';
import { displayValue, parseDraft, sameValue, toDraft, type Draft } from '@/lib/admin/dbValues';
import type { AdminDbColumnDescriptor, AdminDbTableDescriptor } from '@/lib/admin/types';
import { cn } from '@/lib/utils';

type Row = Record<string, unknown>;
type Change = { col: AdminDbColumnDescriptor; before: unknown; after: unknown };
type Step = 'form' | 'review' | 'delete';

const CREATE_NOTES: Record<string, string> = {
  subscription_history:
    'Formulir ini hanya mencatat transaksi lama. Status Plus akun tidak berubah; untuk itu pakai Kelola langganan.',
};

function emptyDraft(col: AdminDbColumnDescriptor): Draft {
  if (col.type !== 'boolean') return '';
  return col.nullable ? null : col.name === 'is_active';
}

/** Detail satu baris: ubah, tinjau, lalu simpan. `rowId` null berarti menambah baris baru. */
export function DbRowDrawer({
  table,
  rowId,
  onClose,
  onSaved,
  onManageSubscription,
}: {
  table: AdminDbTableDescriptor;
  rowId: string | null;
  onClose: () => void;
  onSaved: (message: string) => void;
  onManageSubscription: (userId: string) => void;
}) {
  const creating = rowId === null;
  const fields = useMemo(
    () => table.columns.filter((col) => (creating ? col.creatable : table.canUpdate && col.editable)),
    [table, creating],
  );
  const initialDrafts = useCallback(
    (row: Row | null): Record<string, Draft> =>
      Object.fromEntries(fields.map((col) => [col.name, row ? toDraft(col, row[col.name]) : emptyDraft(col)])),
    [fields],
  );

  const [row, setRow] = useState<Row | null>(null);
  const [drafts, setDrafts] = useState(() => initialDrafts(null));
  const [step, setStep] = useState<Step>('form');
  const [changes, setChanges] = useState<Change[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [confirmText, setConfirmText] = useState('');
  // null: belum diketahui, dan penghapusan permanen menunggu sampai diketahui.
  const [cascades, setCascades] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    if (rowId === null) return;
    let current = true;
    void fetchAdminDbRowDetailAction({ table: table.name, id: rowId }).then((result) => {
      if (!current) return;
      if (!result.ok || !result.row) {
        setError(loadFailed(result.message));
        return;
      }
      setRow(result.row);
      setDrafts(initialDrafts(result.row));
    });
    return () => {
      current = false;
    };
  }, [table.name, rowId, initialDrafts]);

  const original = useMemo(() => initialDrafts(row), [initialDrafts, row]);
  const loading = !creating && !row && !error;
  const dirty = fields.some((col) => drafts[col.name] !== original[col.name]);
  const softDelete = table.deleteMode === 'soft';
  const deletePhrase = `DELETE ${table.name}:${rowId}`;
  const reasonReady = reason.trim().length >= MIN_REASON_LENGTH;

  const setDraft = (name: string, draft: Draft) => {
    setDrafts((prev) => ({ ...prev, [name]: draft }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const review = () => {
    const errors: Record<string, string> = {};
    const next: Change[] = [];
    for (const col of fields) {
      const draft = drafts[col.name];
      if (creating && (draft === '' || draft === null)) {
        if (col.requiredOnCreate) errors[col.name] = `${col.label} wajib diisi.`;
        continue;
      }
      if (!creating && draft === original[col.name]) continue;
      const parsed = parseDraft(col, draft);
      if (!parsed.ok) errors[col.name] = parsed.message;
      else if (creating || !sameValue(col, row?.[col.name], parsed.value)) {
        next.push({ col, before: row?.[col.name] ?? null, after: parsed.value });
      }
    }
    setFieldErrors(errors);
    setError(null);
    const firstError = fields.find((col) => errors[col.name]);
    if (firstError) {
      document.getElementById(dbFieldId(firstError.name))?.focus();
      return;
    }
    if (next.length === 0) {
      setError('Belum ada nilai yang berubah.');
      return;
    }
    setChanges(next);
    setStep('review');
  };

  const save = () =>
    startSaving(async () => {
      setError(null);
      const values = Object.fromEntries(changes.map(({ col, after }) => [col.name, after]));
      if (rowId === null) {
        const result = await createAdminDbRowAction({ table: table.name, values, reason });
        if (result.ok) onSaved(result.message ?? 'Baris baru tersimpan.');
        else setError(result.message ?? 'Gagal membuat baris baru.');
        return;
      }

      const result = await updateAdminDbRowAction({
        table: table.name,
        id: rowId,
        values,
        expected: Object.fromEntries(changes.map(({ col, before }) => [col.name, before])),
        reason,
      });
      if (result.ok && result.row) {
        const saved = result.row;
        // Trigger database boleh menetapkan nilai lain, misalnya kelayakan Peringkat.
        const adjusted = changes.filter(({ col, after }) => !sameValue(col, saved[col.name], after));
        onSaved(
          adjusted.length === 0
            ? (result.message ?? 'Perubahan tersimpan.')
            : `Tersimpan, tetapi aturan database menetapkan ${adjusted
                .map(({ col }) => `${col.label} menjadi ${displayValue(col, saved[col.name])}`)
                .join(', ')}.`,
        );
        return;
      }
      setError(result.message ?? 'Gagal menyimpan perubahan.');
      if (result.code === 'ROW_CHANGED' && result.row) {
        const latest = initialDrafts(result.row);
        for (const { col } of changes) latest[col.name] = drafts[col.name];
        setRow(result.row);
        setDrafts(latest);
        setStep('form');
      }
    });

  const openDelete = () => {
    setStep('delete');
    setReason('');
    setConfirmText('');
    setError(null);
    void fetchAdminDbSchemaAction(table.name).then((result) => {
      if (result.schema) {
        setCascades(result.schema.dependents.filter((d) => d.on_delete === 'c').map((d) => d.table));
      } else if (!softDelete) {
        setError(loadFailed(result.message ?? 'Daftar data terkait gagal dimuat'));
      }
    });
  };

  const remove = () =>
    startSaving(async () => {
      if (rowId === null) return;
      setError(null);
      const result = await deleteAdminDbRowAction({
        table: table.name,
        id: rowId,
        reason,
        confirmText: table.deleteMode === 'typed_confirm' ? confirmText : undefined,
      });
      if (result.ok) onSaved(result.message);
      else setError(result.message);
    });

  const subscriptionUserId =
    table.name === 'profiles'
      ? rowId
      : table.name === 'subscription_history' && typeof row?.user_id === 'string'
        ? row.user_id
        : null;

  let footer: React.ReactNode = null;
  if (step === 'review') {
    footer = (
      <>
        <button type="button" onClick={() => setStep('form')} disabled={saving} className={secondaryButton}>
          Kembali mengubah
        </button>
        <button type="button" onClick={save} disabled={saving || !reasonReady} className={primaryButton}>
          {saving ? 'Menyimpan...' : 'Simpan'}
        </button>
      </>
    );
  } else if (step === 'delete') {
    footer = (
      <>
        <button
          type="button"
          onClick={() => {
            setStep('form');
            setReason('');
            setError(null);
          }}
          disabled={saving}
          className={secondaryButton}
        >
          Batal
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={
            saving ||
            !reasonReady ||
            (!softDelete && cascades === null) ||
            (table.deleteMode === 'typed_confirm' && confirmText.trim() !== deletePhrase)
          }
          className={cn(primaryButton, 'bg-warning hover:bg-warning/90')}
        >
          {saving ? 'Memproses...' : (table.softDeleteLabel ?? 'Hapus permanen')}
        </button>
      </>
    );
  } else if ((creating || row) && fields.length > 0) {
    footer = (
      <button type="button" onClick={review} disabled={!creating && !dirty} className={primaryButton}>
        {creating ? 'Tinjau baris baru' : 'Tinjau perubahan'}
      </button>
    );
  }

  return (
    <AdminDrawer
      title={
        step === 'review'
          ? creating
            ? 'Tinjau baris baru'
            : 'Tinjau perubahan'
          : step === 'delete'
            ? (table.softDeleteLabel ?? 'Hapus baris')
            : creating
              ? 'Tambah baris'
              : fields.length > 0
                ? 'Ubah baris'
                : 'Detail baris'
      }
      subtitle={creating ? table.name : `${table.name} / ${rowId}`}
      dirty={dirty}
      busy={saving}
      onClose={onClose}
      footer={footer}
    >
      <div className="space-y-6">
        {error && <DrawerAlert>{error}</DrawerAlert>}
        {loading && <DrawerLoading>Memuat baris...</DrawerLoading>}

        {step === 'review' && (
          <ChangeReview
            items={changes.map(({ col, before, after }) => ({
              label: col.label,
              name: col.name,
              before: creating ? undefined : displayValue(col, before),
              after: displayValue(col, after),
            }))}
            reason={reason}
            onReason={setReason}
            reasonPlaceholder="Misalnya: status jalur mengikuti pengumuman TNGGP"
          />
        )}

        {step === 'delete' && (
          <>
            <p className="text-sm text-frost leading-relaxed">
              {softDelete
                ? 'Barisnya tidak lagi tampil di aplikasi, tetapi datanya tetap tersimpan.'
                : 'Barisnya dihapus permanen dan tidak bisa dikembalikan dari panel ini.'}
              {!softDelete && cascades === null && !error && ' Memeriksa data terkait...'}
              {!softDelete && cascades && cascades.length > 0 && ` Data terkait ikut terhapus: ${cascades.join(', ')}.`}
            </p>
            <ReasonField reason={reason} onReason={setReason} placeholder="Mengapa baris ini dihapus?" />
            {table.deleteMode === 'typed_confirm' && (
              <div className="space-y-1.5">
                <label htmlFor="delete-confirm" className="block text-sm font-semibold text-frost">
                  Ketik kalimat ini untuk melanjutkan
                </label>
                <p className="text-sm font-mono text-warningText break-all select-all">{deletePhrase}</p>
                <input
                  id="delete-confirm"
                  type="text"
                  value={confirmText}
                  onChange={(event) => setConfirmText(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  className={cn(inputClass, 'font-mono')}
                />
              </div>
            )}
          </>
        )}

        {step === 'form' && (creating || row) && (
          <>
            {creating && CREATE_NOTES[table.name] && (
              <p className="text-sm text-slateMuted leading-relaxed">{CREATE_NOTES[table.name]}</p>
            )}
            {subscriptionUserId && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slateMuted">
                  {dirty ? 'Simpan perubahan ini sebelum membuka langganan.' : 'Status Plus hanya berubah lewat sini.'}
                </p>
                <button
                  type="button"
                  disabled={dirty}
                  onClick={() => onManageSubscription(subscriptionUserId)}
                  className={secondaryButton}
                >
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                  Kelola langganan
                </button>
              </div>
            )}

            {fields.length > 0 && (
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  review();
                }}
                className="space-y-5"
              >
                {fields.map((col) => (
                  <DbFieldInput
                    key={col.name}
                    col={col}
                    draft={drafts[col.name]}
                    error={fieldErrors[col.name]}
                    creating={creating}
                    onChange={(draft) => setDraft(col.name, draft)}
                  />
                ))}
                {/* Enter di kolom isian membuka tinjauan, sama dengan tombol di bawah laci. */}
                <button type="submit" hidden />
              </form>
            )}

            {row && (
              <section>
                <h3 className="text-sm font-bold text-frost">Tidak bisa diubah di sini</h3>
                <dl className="mt-2 divide-y divide-white/10 text-sm">
                  {table.columns
                    .filter((col) => !fields.includes(col))
                    .map((col) => (
                      <div key={col.name} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-2.5">
                        <dt className="text-slateMuted">
                          {col.label}
                          <span className="block text-xs font-mono">{col.name}</span>
                        </dt>
                        <dd className="text-frost whitespace-pre-wrap break-words tabular-nums">
                          {displayValue(col, row[col.name])}
                        </dd>
                      </div>
                    ))}
                </dl>
              </section>
            )}

            {row && table.deleteMode !== 'none' && (
              <div className="border-t border-white/10 pt-5">
                <button type="button" onClick={openDelete} className={cn(secondaryButton, 'text-warningText')}>
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  {table.softDeleteLabel ?? 'Hapus baris'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AdminDrawer>
  );
}
