'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  TableProperties,
  X,
} from 'lucide-react';
import { fetchAdminDbRowsAction } from '@/app/admin/(dashboard)/actions';
import { inputClass, primaryButton, secondaryButton } from '@/components/admin/AdminDrawer';
import { DbRowDrawer } from '@/components/admin/DbRowDrawer';
import { DbSchemaDrawer } from '@/components/admin/DbSchemaDrawer';
import { SubscriptionDrawer } from '@/components/admin/SubscriptionDrawer';
import { fromWibInput } from '@/lib/admin/dbValues';
import {
  formatAdminTimestamp,
  type AdminDbColumnDescriptor,
  type AdminDbFilter,
  type AdminDbFilterOp,
  type AdminDbRowsResponse,
  type AdminDbTableDescriptor,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const CATEGORY_LABELS: Record<AdminDbTableDescriptor['category'], string> = {
  users: 'Pengguna dan langganan',
  catalog: 'Gunung dan wisata',
  moderation: 'Moderasi',
  community: 'Komunitas dan Jejak',
  activity: 'Aktivitas',
};

const OP_LABELS: Record<AdminDbFilterOp, string> = {
  eq: 'sama dengan',
  neq: 'bukan',
  gte: 'paling sedikit',
  lte: 'paling banyak',
  ilike: 'mengandung',
  is_null: 'NULL',
  not_null: 'terisi',
};
const DATE_OP_LABELS: Partial<Record<AdminDbFilterOp, string>> = { gte: 'sejak', lte: 'sampai' };
const MAX_FILTERS = 3;

interface Query {
  q: string;
  filters: AdminDbFilter[];
  sortCol: string;
  sortDir: 'ASC' | 'DESC';
  limit: number;
}

type Panel =
  | { kind: 'row'; id: string }
  | { kind: 'create' }
  | { kind: 'schema' }
  | { kind: 'subscription'; userId: string };

const defaultQuery = (table: AdminDbTableDescriptor, limit: number): Query => ({
  q: '',
  filters: [],
  sortCol: table.defaultSort.column,
  sortDir: table.defaultSort.direction,
  limit,
});

const isNumeric = (col: AdminDbColumnDescriptor) => col.type === 'integer' || col.type === 'number';

function operatorsFor(col: AdminDbColumnDescriptor): AdminDbFilterOp[] {
  const ops: AdminDbFilterOp[] =
    col.type === 'timestamptz'
      ? ['gte', 'lte']
      : isNumeric(col)
        ? ['eq', 'neq', 'gte', 'lte']
        : col.type === 'text'
          ? ['ilike', 'eq', 'neq']
          : ['eq', 'neq'];
  return col.nullable ? [...ops, 'is_null', 'not_null'] : ops;
}

const needsValue = (op: AdminDbFilterOp) => op !== 'is_null' && op !== 'not_null';
const newFilter = (col: AdminDbColumnDescriptor): AdminDbFilter => ({
  col: col.name,
  op: operatorsFor(col)[0],
  val: '',
});

export function DatabaseExplorer({
  tables,
  excludedTables,
  roleIsolation,
  initialTableName,
  initialData,
  initialError,
}: {
  tables: AdminDbTableDescriptor[];
  excludedTables: string[];
  roleIsolation: 'dedicated_pool' | 'shared_fallback';
  initialTableName: string;
  initialData: AdminDbRowsResponse | null;
  initialError: string | null;
}) {
  const [table, setTable] = useState(() => tables.find((t) => t.name === initialTableName) ?? tables[0]);
  // `draft` adalah isian yang sedang diketik, `query` yang terakhir dijalankan.
  const [query, setQuery] = useState<Query | null>(() => (table ? defaultQuery(table, 25) : null));
  const [draft, setDraft] = useState({ q: '', filters: [] as AdminDbFilter[] });
  const [page, setPage] = useState(initialData);
  const [cursors, setCursors] = useState<Array<string | null>>([null]);
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(
    async (target: AdminDbTableDescriptor, next: Query, stack: Array<string | null>) => {
      const request = ++latestRequest.current;
      setQuery(next);
      setCursors(stack);
      setLoading(true);
      setError(null);
      const result = await fetchAdminDbRowsAction({
        table: target.name,
        cursor: stack[stack.length - 1],
        q: next.q,
        filters: next.filters,
        sortCol: next.sortCol,
        sortDir: next.sortDir,
        limit: next.limit,
      });
      // Jawaban untuk tabel atau urutan yang sudah ditinggalkan tidak boleh menimpa yang baru.
      if (request !== latestRequest.current) return;
      setLoading(false);
      if (result.data) setPage(result.data);
      else setError(result.message ?? 'Gagal memuat baris tabel.');
    },
    [],
  );

  if (!table || !query) {
    return (
      <div role="alert" className="rounded-2xl bg-surface p-8 text-sm text-frost">
        {error ?? 'Daftar tabel tidak tersedia.'} Muat ulang halaman ini untuk mencoba lagi.
      </div>
    );
  }

  const selectTable = (name: string) => {
    const next = tables.find((t) => t.name === name);
    if (!next) return;
    setTable(next);
    setNotice(null);
    setDraft({ q: '', filters: [] });
    setPage(null);
    void load(next, defaultQuery(next, query.limit), [null]);
  };
  const reload = () => void load(table, query, cursors);
  const restart = (changes: Partial<Query>) => void load(table, { ...query, ...changes }, [null]);
  const open = (next: Panel) => {
    setNotice(null);
    setPanel(next);
  };

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    const filters = draft.filters
      .filter((filter) => !needsValue(filter.op) || filter.val?.trim())
      .map(({ col, op, val }): AdminDbFilter => {
        if (!needsValue(op)) return { col, op };
        const isDate = table.columns.find((c) => c.name === col)?.type === 'timestamptz';
        return { col, op, val: isDate ? (fromWibInput(val ?? '') ?? val) : val?.trim() };
      });
    restart({ q: draft.q.trim(), filters });
  };
  const resetFilters = () => {
    setDraft({ q: '', filters: [] });
    restart({ q: '', filters: [] });
  };
  const sortBy = (col: AdminDbColumnDescriptor) => {
    const flipped = query.sortDir === 'DESC' ? 'ASC' : 'DESC';
    const first = col.type === 'timestamptz' || isNumeric(col) ? 'DESC' : 'ASC';
    restart({ sortCol: col.name, sortDir: query.sortCol === col.name ? flipped : first });
  };
  const setFilter = (index: number, filter: AdminDbFilter) =>
    setDraft((prev) => ({ ...prev, filters: prev.filters.map((f, i) => (i === index ? filter : f)) }));

  const searchable = table.columns.filter((col) => col.searchable);
  const filterable = table.columns.filter((col) => col.filterable);
  const filtered = query.q !== '' || query.filters.length > 0;
  const rows = page?.rows ?? [];
  const manageable = table.name === 'profiles';
  const canOpenEditor = table.canUpdate || table.deleteMode !== 'none';
  const columns = [
    ...table.columns.filter((col) => col.name === table.primaryKey),
    ...table.columns.filter((col) => col.name !== table.primaryKey),
  ];

  return (
    <div className="space-y-5">
      {roleIsolation === 'shared_fallback' && (
        <p role="alert" className="rounded-xl bg-warning/10 px-4 py-3 text-sm text-frost">
          Panel ini memakai akun database utama. Setel <code className="font-mono">ADMIN_DATABASE_URL</code> di
          server supaya haknya dibatasi.
        </p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[228px_minmax(0,1fr)] gap-6 items-start">
        <nav aria-label="Tabel" className="hidden xl:block sticky top-6 space-y-5">
          {(Object.keys(CATEGORY_LABELS) as Array<keyof typeof CATEGORY_LABELS>).map((category) => (
            <div key={category}>
              <p className="px-3 pb-1 text-xs text-slateMuted">{CATEGORY_LABELS[category]}</p>
              {tables
                .filter((t) => t.category === category)
                .map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => selectTable(t.name)}
                    aria-current={t.name === table.name ? 'true' : undefined}
                    className={cn(
                      'w-full min-h-[44px] rounded-xl px-3 text-left text-sm transition-colors',
                      t.name === table.name
                        ? 'bg-alabaster/15 font-bold text-alabaster'
                        : 'text-frost hover:bg-white/5',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
            </div>
          ))}
        </nav>

        <section aria-labelledby="db-table-title" className="min-w-0 space-y-4">
          <div className="xl:hidden space-y-1.5">
            <label htmlFor="db-table" className="block text-sm font-semibold text-frost">
              Tabel
            </label>
            <select
              id="db-table"
              value={table.name}
              onChange={(event) => selectTable(event.target.value)}
              className={inputClass}
            >
              {(Object.keys(CATEGORY_LABELS) as Array<keyof typeof CATEGORY_LABELS>).map((category) => (
                <optgroup key={category} label={CATEGORY_LABELS[category]}>
                  {tables
                    .filter((t) => t.category === category)
                    .map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.label}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="min-w-0 max-w-2xl">
              <h2 id="db-table-title" className="text-xl font-extrabold text-frost">
                {table.label}
              </h2>
              <p className="mt-1 text-sm text-slateMuted leading-relaxed">
                {table.description}
                {table.sensitiveRead && ' Setiap pembacaan tabel ini tercatat di log audit.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button type="button" onClick={() => open({ kind: 'schema' })} className={secondaryButton}>
                <TableProperties className="w-4 h-4" aria-hidden="true" />
                Skema
              </button>
              <button type="button" onClick={reload} disabled={loading} className={secondaryButton}>
                <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} aria-hidden="true" />
                Muat ulang
              </button>
              {table.canCreate && (
                <button type="button" onClick={() => open({ kind: 'create' })} className={primaryButton}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {table.name === 'subscription_history' ? 'Tambah transaksi lama' : 'Tambah baris'}
                </button>
              )}
            </div>
          </div>

          <form onSubmit={applyFilters} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {searchable.length > 0 && (
                <div className="relative min-w-0 grow basis-60">
                  <Search
                    className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={draft.q}
                    onChange={(event) => setDraft((prev) => ({ ...prev, q: event.target.value }))}
                    aria-label={`Cari di ${searchable.map((col) => col.label).join(', ')}`}
                    placeholder={`Cari ${searchable
                      .slice(0, 3)
                      .map((col) => col.label.toLowerCase())
                      .join(', ')}`}
                    className={cn(inputClass, 'pl-9')}
                  />
                </div>
              )}
              {filterable.length > 0 && draft.filters.length < MAX_FILTERS && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, filters: [...prev.filters, newFilter(filterable[0])] }))
                  }
                  className={secondaryButton}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Filter
                </button>
              )}
              <button type="submit" disabled={loading} className={secondaryButton}>
                Terapkan
              </button>
              {filtered && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[44px] px-3 text-sm font-semibold text-slateMuted hover:text-frost"
                >
                  Hapus filter
                </button>
              )}
            </div>

            {draft.filters.map((filter, index) => {
              const col = filterable.find((c) => c.name === filter.col) ?? filterable[0];
              const options = col.type === 'boolean' ? ['true', 'false'] : col.enumValues;
              const position = `Filter ${index + 1}`;
              return (
                <div key={index} className="flex flex-wrap gap-2">
                  <select
                    aria-label={`${position}, kolom`}
                    value={col.name}
                    onChange={(event) => {
                      const next = filterable.find((c) => c.name === event.target.value);
                      if (next) setFilter(index, newFilter(next));
                    }}
                    className={cn(inputClass, 'grow basis-40 !w-auto min-w-0')}
                  >
                    {filterable.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${position}, perbandingan`}
                    value={filter.op}
                    onChange={(event) =>
                      setFilter(index, { ...filter, op: event.target.value as AdminDbFilterOp })
                    }
                    className={cn(inputClass, 'grow basis-32 !w-auto min-w-0')}
                  >
                    {operatorsFor(col).map((op) => (
                      <option key={op} value={op}>
                        {(col.type === 'timestamptz' && DATE_OP_LABELS[op]) || OP_LABELS[op]}
                      </option>
                    ))}
                  </select>
                  {needsValue(filter.op) &&
                    (options ? (
                      <select
                        aria-label={`${position}, nilai`}
                        value={filter.val}
                        onChange={(event) => setFilter(index, { ...filter, val: event.target.value })}
                        className={cn(inputClass, 'grow basis-40 !w-auto min-w-0')}
                      >
                        <option value="">Pilih nilai</option>
                        {options.map((option) => (
                          <option key={option} value={option}>
                            {col.type === 'boolean' ? (option === 'true' ? 'Ya' : 'Tidak') : option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        aria-label={`${position}, nilai`}
                        type={col.type === 'timestamptz' ? 'datetime-local' : 'text'}
                        inputMode={isNumeric(col) ? 'decimal' : undefined}
                        value={filter.val}
                        onChange={(event) => setFilter(index, { ...filter, val: event.target.value })}
                        className={cn(inputClass, 'grow basis-40 !w-auto min-w-0')}
                      />
                    ))}
                  <button
                    type="button"
                    aria-label={`Buang ${position.toLowerCase()}`}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, filters: prev.filters.filter((_, i) => i !== index) }))
                    }
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </form>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-warning/10 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-frost"
            >
              <span className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-warningText shrink-0 mt-0.5" aria-hidden="true" />
                {error}
              </span>
              <button type="button" onClick={reload} className={secondaryButton}>
                Coba lagi
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden" aria-busy={loading}>
            {rows.length === 0 ? (
              <div className="p-10 text-center" role="status">
                <p className="text-sm font-semibold text-frost">
                  {loading
                    ? `Memuat ${table.label}...`
                    : error
                      ? 'Baris belum bisa ditampilkan.'
                      : filtered
                        ? 'Tidak ada baris yang cocok.'
                        : 'Tabel ini masih kosong.'}
                </p>
                {!loading && !error && (
                  <p className="mt-1 text-sm text-slateMuted">
                    {filtered
                      ? 'Longgarkan pencarian atau hapus filternya.'
                      : table.canCreate
                        ? 'Baris pertama bisa ditambahkan dari tombol di atas.'
                        : 'Barisnya terisi sendiri saat pengguna memakai aplikasi.'}
                  </p>
                )}
              </div>
            ) : (
              <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-50')}>
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      {columns.map((col, index) => {
                        const active = query.sortCol === col.name;
                        const SortIcon = !active ? ArrowUpDown : query.sortDir === 'ASC' ? ArrowUp : ArrowDown;
                        return (
                          <React.Fragment key={col.name}>
                            <th
                              scope="col"
                              aria-sort={active ? (query.sortDir === 'ASC' ? 'ascending' : 'descending') : undefined}
                              className={cn(
                                'whitespace-nowrap px-4 text-xs font-semibold text-slateMuted',
                                index === 0 && 'sticky left-0 z-10 bg-surface',
                                isNumeric(col) && 'text-right',
                              )}
                            >
                              {col.sortable ? (
                                <button
                                  type="button"
                                  onClick={() => sortBy(col)}
                                  className={cn(
                                    'min-h-[44px] inline-flex items-center gap-1.5 hover:text-frost',
                                    active && 'text-frost',
                                  )}
                                >
                                  {col.label}
                                  <SortIcon className={cn('w-3.5 h-3.5', !active && 'opacity-50')} aria-hidden="true" />
                                </button>
                              ) : (
                                col.label
                              )}
                            </th>
                            {index === 0 && manageable && (
                              <th scope="col" className="px-4 text-xs font-semibold text-slateMuted">
                                Langganan
                              </th>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {rows.map((row) => {
                      const id = String(row[table.primaryKey]);
                      const name = typeof row.username === 'string' ? `@${row.username}` : id;
                      return (
                        <tr key={id} className="group hover:bg-white/[0.03]">
                          <th
                            scope="row"
                            className="sticky left-0 z-10 bg-surface p-0 font-normal border-r border-white/10"
                          >
                            <button
                              type="button"
                              title={id}
                              aria-label={`${canOpenEditor ? 'Ubah' : 'Lihat'} baris ${name}`}
                              onClick={() => open({ kind: 'row', id })}
                              className="min-h-[44px] w-32 sm:w-44 px-4 text-left font-mono text-xs text-alabaster underline-offset-4 hover:underline truncate focus-visible:-outline-offset-2"
                            >
                              {id}
                            </button>
                          </th>
                          {manageable && (
                            <td className="px-4 whitespace-nowrap">
                              <button
                                type="button"
                                aria-label={`Kelola langganan ${name}`}
                                onClick={() => open({ kind: 'subscription', userId: id })}
                                className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-frost hover:text-alabaster"
                              >
                                <CreditCard className="w-4 h-4" aria-hidden="true" />
                                Kelola
                              </button>
                            </td>
                          )}
                          {columns.slice(1).map((col) => (
                            <Cell key={col.name} col={col} value={row[col.name]} />
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slateMuted">
            <div className="flex items-center gap-3">
              <span className="tabular-nums">
                Halaman {cursors.length}, {rows.length} baris
              </span>
              <label className="inline-flex items-center gap-2">
                <span className="sr-only">Baris per halaman</span>
                <select
                  value={query.limit}
                  onChange={(event) => restart({ limit: Number(event.target.value) })}
                  className={cn(inputClass, '!w-auto')}
                >
                  {[25, 50, 100].map((limit) => (
                    <option key={limit} value={limit}>
                      {limit} per halaman
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void load(table, query, cursors.slice(0, -1))}
                disabled={cursors.length <= 1 || loading}
                className={secondaryButton}
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => page?.nextCursor && void load(table, query, [...cursors, page.nextCursor])}
                disabled={!page?.hasMore || !page.nextCursor || loading}
                className={secondaryButton}
              >
                Berikutnya
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <details className="text-sm text-slateMuted">
            <summary className="min-h-[44px] inline-flex items-center cursor-pointer font-semibold hover:text-frost">
              {excludedTables.length} tabel tidak bisa dibuka dari panel ini
            </summary>
            <p className="leading-relaxed">
              Isinya token, kode OTP, kunci, dokumen pelajar, dan log audit:{' '}
              <span className="font-mono text-xs break-words">{excludedTables.join(', ')}</span>.
            </p>
          </details>
        </section>
      </div>

      <div role="status" className="fixed inset-x-4 bottom-4 z-40 flex justify-center pointer-events-none">
        {notice && (
          <div className="pointer-events-auto flex max-w-xl items-center gap-3 rounded-xl bg-card border border-white/15 py-1 pl-4 pr-1 text-sm text-frost">
            {notice}
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slateMuted hover:text-frost"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {(panel?.kind === 'row' || panel?.kind === 'create') && (
        <DbRowDrawer
          key={panel.kind === 'row' ? panel.id : 'create'}
          table={table}
          rowId={panel.kind === 'row' ? panel.id : null}
          onClose={() => setPanel(null)}
          onSaved={(message) => {
            setPanel(null);
            setNotice(message);
            reload();
          }}
          onManageSubscription={(userId) => setPanel({ kind: 'subscription', userId })}
        />
      )}
      {panel?.kind === 'schema' && <DbSchemaDrawer table={table} onClose={() => setPanel(null)} />}
      {panel?.kind === 'subscription' && (
        <SubscriptionDrawer userId={panel.userId} onClose={() => setPanel(null)} onChanged={reload} />
      )}
    </div>
  );
}

function Cell({ col, value }: { col: AdminDbColumnDescriptor; value: unknown }) {
  const base = 'px-4 py-2.5 max-w-[260px] truncate whitespace-nowrap';
  if (value === null || value === undefined) {
    return <td className={cn(base, 'font-mono text-xs text-slateMuted')}>NULL</td>;
  }
  if (isNumeric(col)) {
    return <td className={cn(base, 'text-right tabular-nums text-frost')}>{Number(value).toLocaleString('id-ID')}</td>;
  }
  const text =
    col.type === 'boolean'
      ? value
        ? 'Ya'
        : 'Tidak'
      : col.type === 'timestamptz'
        ? formatAdminTimestamp(String(value))
        : Array.isArray(value)
          ? `${value.length} butir`
          : String(value);
  return (
    <td
      title={Array.isArray(value) ? value.join(', ') : text}
      className={cn(base, col.type === 'uuid' ? 'font-mono text-xs text-slateMuted' : 'text-frost')}
    >
      {text}
    </td>
  );
}
