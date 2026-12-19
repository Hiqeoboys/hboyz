'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Eye,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  createAdminDbRowAction,
  deleteAdminDbRowAction,
  fetchAdminDbRowDetailAction,
  fetchAdminDbRowsAction,
  updateAdminDbRowAction,
} from '@/app/admin/(dashboard)/actions';
import {
  formatAdminTimestamp,
  type AdminDbColumnDescriptor,
  type AdminDbFilterOp,
  type AdminDbRowsResponse,
  type AdminDbTableDescriptor,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const CATEGORY_LABELS: Record<AdminDbTableDescriptor['category'], string> = {
  users: 'Pengguna & Langganan',
  catalog: 'Katalog Gunung & Wisata',
  moderation: 'Moderasi',
  community: 'Komunitas & Jejak',
  activity: 'Aktivitas & Leaderboard',
};

const FILTER_OP_LABELS: Record<AdminDbFilterOp, string> = {
  eq: 'Sama dengan (=)',
  neq: 'Tidak sama (!=)',
  ilike: 'Mengandung teks',
  is_null: 'Kosong (NULL)',
  not_null: 'Terisi (NOT NULL)',
};

function formatCellValue(col: AdminDbColumnDescriptor, raw: unknown): string {
  if (raw === null || raw === undefined) return '-';
  if (col.type === 'boolean') return raw ? 'Ya' : 'Tidak';
  if (col.type === 'timestamptz' && typeof raw === 'string') {
    return formatAdminTimestamp(raw);
  }
  const str = String(raw);
  return str.length > 72 ? `${str.slice(0, 69)}...` : str;
}

function toInputDraftValue(col: AdminDbColumnDescriptor, raw: unknown): string | boolean {
  if (col.type === 'boolean') {
    return Boolean(raw);
  }
  if (raw === null || raw === undefined) return '';
  return String(raw);
}

function serializeDraftForSubmit(
  col: AdminDbColumnDescriptor,
  draft: string | boolean | undefined,
): unknown {
  if (col.type === 'boolean') {
    return Boolean(draft);
  }
  const str = typeof draft === 'string' ? draft.trim() : '';
  if (str === '') {
    return col.nullable ? null : '';
  }
  if (col.type === 'integer') {
    return Number.parseInt(str, 10);
  }
  if (col.type === 'number') {
    return Number(str);
  }
  return str;
}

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
  const [selectedTableName, setSelectedTableName] = useState(initialTableName);
  const selectedTable = useMemo(
    () => tables.find((t) => t.name === selectedTableName) ?? tables[0] ?? null,
    [tables, selectedTableName],
  );

  const [rows, setRows] = useState<Record<string, unknown>[]>(initialData?.rows ?? []);
  const [hasMore, setHasMore] = useState(Boolean(initialData?.hasMore));
  const [nextCursor, setNextCursor] = useState<string | null>(initialData?.nextCursor ?? null);
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([null]);
  const [loadError, setLoadError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  // Query filter state
  const [searchInput, setSearchInput] = useState('');
  const [filterCol, setFilterCol] = useState('');
  const [filterOp, setFilterOp] = useState<AdminDbFilterOp>('eq');
  const [filterVal, setFilterVal] = useState('');
  const [sortCol, setSortCol] = useState(selectedTable?.defaultSort.column ?? '');
  const [sortDir, setSortDir] = useState<'ASC' | 'DESC'>(
    selectedTable?.defaultSort.direction ?? 'DESC',
  );
  const [limit, setLimit] = useState<number>(initialData?.limit ?? 25);

  const [showPolicyPanel, setShowPolicyPanel] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Row inspector / editor modal state
  const [activeRowId, setActiveRowId] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Record<string, string | boolean>>({});
  const [editReason, setEditReason] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState<Record<string, string | boolean>>({});
  const [createReason, setCreateReason] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const [isMutating, startMutation] = useTransition();
  const triggerFocusRef = useRef<HTMLButtonElement | null>(null);

  const groupedTables = useMemo(() => {
    const groups = new Map<AdminDbTableDescriptor['category'], AdminDbTableDescriptor[]>();
    for (const tbl of tables) {
      const list = groups.get(tbl.category) ?? [];
      list.push(tbl);
      groups.set(tbl.category, list);
    }
    return Array.from(groups.entries());
  }, [tables]);

  const loadRows = useCallback(
    async (opts: {
      tableName: string;
      cursor: string | null;
      nextStack: Array<string | null>;
      q: string;
      fCol: string;
      fOp: AdminDbFilterOp;
      fVal: string;
      sCol: string;
      sDir: 'ASC' | 'DESC';
      rowLimit: number;
    }) => {
      setIsLoading(true);
      setLoadError(null);
      const res = await fetchAdminDbRowsAction({
        table: opts.tableName,
        limit: opts.rowLimit,
        cursor: opts.cursor,
        q: opts.q,
        filterCol: opts.fCol || undefined,
        filterOp: opts.fCol ? opts.fOp : undefined,
        filterVal: opts.fCol && opts.fOp !== 'is_null' && opts.fOp !== 'not_null' ? opts.fVal : undefined,
        sortCol: opts.sCol || undefined,
        sortDir: opts.sDir,
      });
      setIsLoading(false);
      if (!res.ok || !res.data) {
        setLoadError(res.message || 'Gagal memuat data tabel.');
        return;
      }
      setRows(res.data.rows);
      setHasMore(res.data.hasMore);
      setNextCursor(res.data.nextCursor);
      setCursorStack(opts.nextStack);
    },
    [],
  );

  // Close open dialogs on Escape
  useEffect(() => {
    if (!activeRowId && !createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveRowId(null);
        setCreateOpen(false);
        setDeleteOpen(false);
        triggerFocusRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRowId, createOpen]);

  const handleSelectTable = (nextTableName: string) => {
    const nextDef = tables.find((t) => t.name === nextTableName);
    if (!nextDef) return;
    setSelectedTableName(nextTableName);
    setSearchInput('');
    setFilterCol('');
    setFilterOp('eq');
    setFilterVal('');
    setSortCol(nextDef.defaultSort.column);
    setSortDir(nextDef.defaultSort.direction);
    setActiveRowId(null);
    setCreateOpen(false);
    setToast(null);
    void loadRows({
      tableName: nextTableName,
      cursor: null,
      nextStack: [null],
      q: '',
      fCol: '',
      fOp: 'eq',
      fVal: '',
      sCol: nextDef.defaultSort.column,
      sDir: nextDef.defaultSort.direction,
      rowLimit: limit,
    });
  };

  const applyCurrentQuery = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedTable) return;
    void loadRows({
      tableName: selectedTable.name,
      cursor: null,
      nextStack: [null],
      q: searchInput,
      fCol: filterCol,
      fOp: filterOp,
      fVal: filterVal,
      sCol: sortCol,
      sDir: sortDir,
      rowLimit: limit,
    });
  };

  const resetFilters = () => {
    if (!selectedTable) return;
    setSearchInput('');
    setFilterCol('');
    setFilterOp('eq');
    setFilterVal('');
    setSortCol(selectedTable.defaultSort.column);
    setSortDir(selectedTable.defaultSort.direction);
    void loadRows({
      tableName: selectedTable.name,
      cursor: null,
      nextStack: [null],
      q: '',
      fCol: '',
      fOp: 'eq',
      fVal: '',
      sCol: selectedTable.defaultSort.column,
      sDir: selectedTable.defaultSort.direction,
      rowLimit: limit,
    });
  };

  const goNextPage = () => {
    if (!selectedTable || !nextCursor) return;
    const nextStack = [...cursorStack, nextCursor];
    void loadRows({
      tableName: selectedTable.name,
      cursor: nextCursor,
      nextStack,
      q: searchInput,
      fCol: filterCol,
      fOp: filterOp,
      fVal: filterVal,
      sCol: sortCol,
      sDir: sortDir,
      rowLimit: limit,
    });
  };

  const goPrevPage = () => {
    if (!selectedTable || cursorStack.length <= 1) return;
    const nextStack = cursorStack.slice(0, -1);
    const prevCursor = nextStack[nextStack.length - 1] ?? null;
    void loadRows({
      tableName: selectedTable.name,
      cursor: prevCursor,
      nextStack,
      q: searchInput,
      fCol: filterCol,
      fOp: filterOp,
      fVal: filterVal,
      sCol: sortCol,
      sDir: sortDir,
      rowLimit: limit,
    });
  };

  const openRowDetail = async (rowId: string, buttonEl?: HTMLButtonElement | null) => {
    if (!selectedTable) return;
    triggerFocusRef.current = buttonEl ?? null;
    setActiveRowId(rowId);
    setDetailRow(null);
    setDetailError(null);
    setDetailLoading(true);
    setEditReason('');
    setDeleteOpen(false);
    setDeleteReason('');
    setDeleteConfirmInput('');

    const res = await fetchAdminDbRowDetailAction({ table: selectedTable.name, id: rowId });
    setDetailLoading(false);
    if (!res.ok || !res.row) {
      setDetailError(res.message || 'Gagal memuat detail baris.');
      return;
    }
    setDetailRow(res.row);
    const draft: Record<string, string | boolean> = {};
    for (const col of selectedTable.columns) {
      if (col.editable) {
        draft[col.name] = toInputDraftValue(col, res.row[col.name]);
      }
    }
    setEditDraft(draft);
  };

  const openCreateModal = (buttonEl?: HTMLButtonElement | null) => {
    if (!selectedTable || !selectedTable.canCreate) return;
    triggerFocusRef.current = buttonEl ?? null;
    const draft: Record<string, string | boolean> = {};
    for (const col of selectedTable.columns) {
      if (!col.creatable) continue;
      if (col.type === 'boolean') {
        draft[col.name] = col.name === 'is_active';
      } else if (col.type === 'enum' && col.enumValues?.length && !col.nullable) {
        draft[col.name] = col.enumValues[0];
      } else {
        draft[col.name] = '';
      }
    }
    setCreateDraft(draft);
    setCreateReason('');
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable || !activeRowId || !detailRow) return;

    const changedValues: Record<string, unknown> = {};
    for (const col of selectedTable.columns) {
      if (!col.editable) continue;
      const nextVal = serializeDraftForSubmit(col, editDraft[col.name]);
      const prevVal = detailRow[col.name] ?? null;
      if (String(nextVal ?? '') !== String(prevVal ?? '')) {
        changedValues[col.name] = nextVal;
      }
    }
    if (Object.keys(changedValues).length === 0) {
      setDetailError('Belum ada nilai kolom yang berubah.');
      return;
    }

    setDetailError(null);
    startMutation(async () => {
      const res = await updateAdminDbRowAction({
        table: selectedTable.name,
        id: activeRowId,
        values: changedValues,
        reason: editReason,
      });
      if (!res.ok) {
        setDetailError(res.message || 'Gagal menyimpan perubahan.');
        return;
      }
      setToast({ kind: 'ok', text: res.message || 'Perubahan tersimpan.' });
      setActiveRowId(null);
      const currentCursor = cursorStack[cursorStack.length - 1] ?? null;
      void loadRows({
        tableName: selectedTable.name,
        cursor: currentCursor,
        nextStack: cursorStack,
        q: searchInput,
        fCol: filterCol,
        fOp: filterOp,
        fVal: filterVal,
        sCol: sortCol,
        sDir: sortDir,
        rowLimit: limit,
      });
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable) return;
    const payload: Record<string, unknown> = {};
    for (const col of selectedTable.columns) {
      if (!col.creatable) continue;
      const raw = createDraft[col.name];
      if (!col.requiredOnCreate && col.type !== 'boolean' && (raw === '' || raw === undefined)) {
        continue;
      }
      payload[col.name] = serializeDraftForSubmit(col, raw);
    }

    setCreateError(null);
    startMutation(async () => {
      const res = await createAdminDbRowAction({
        table: selectedTable.name,
        values: payload,
        reason: createReason,
      });
      if (!res.ok) {
        setCreateError(res.message || 'Gagal membuat baris baru.');
        return;
      }
      setCreateOpen(false);
      setToast({ kind: 'ok', text: res.message || 'Baris baru berhasil ditambahkan.' });
      void loadRows({
        tableName: selectedTable.name,
        cursor: null,
        nextStack: [null],
        q: searchInput,
        fCol: filterCol,
        fOp: filterOp,
        fVal: filterVal,
        sCol: sortCol,
        sDir: sortDir,
        rowLimit: limit,
      });
    });
  };

  const handleDeleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable || !activeRowId) return;
    setDetailError(null);
    startMutation(async () => {
      const res = await deleteAdminDbRowAction({
        table: selectedTable.name,
        id: activeRowId,
        reason: deleteReason,
        confirmText: selectedTable.deleteMode === 'typed_confirm' ? deleteConfirmInput : undefined,
      });
      if (!res.ok) {
        setDetailError(res.message || 'Gagal menghapus baris.');
        return;
      }
      setDeleteOpen(false);
      setActiveRowId(null);
      setToast({ kind: 'ok', text: res.message });
      const currentCursor = cursorStack[cursorStack.length - 1] ?? null;
      void loadRows({
        tableName: selectedTable.name,
        cursor: currentCursor,
        nextStack: cursorStack,
        q: searchInput,
        fCol: filterCol,
        fOp: filterOp,
        fVal: filterVal,
        sCol: sortCol,
        sDir: sortDir,
        rowLimit: limit,
      });
    });
  };

  const searchableCols = useMemo(
    () => selectedTable?.columns.filter((c) => c.searchable) ?? [],
    [selectedTable],
  );
  const filterableCols = useMemo(
    () => selectedTable?.columns.filter((c) => c.filterable) ?? [],
    [selectedTable],
  );
  const sortableCols = useMemo(
    () => selectedTable?.columns.filter((c) => c.sortable) ?? [],
    [selectedTable],
  );
  const activeFilterColDef = useMemo(
    () => filterableCols.find((c) => c.name === filterCol) ?? null,
    [filterableCols, filterCol],
  );

  // Display at most 7 high-signal columns in table grid; all columns appear in inspector drawer
  const visibleGridColumns = useMemo(() => {
    if (!selectedTable) return [];
    return selectedTable.columns.slice(0, 7);
  }, [selectedTable]);

  const expectedDeletePhrase =
    selectedTable && activeRowId ? `DELETE ${selectedTable.name}:${activeRowId}` : '';

  const hasActiveFilter = Boolean(searchInput.trim() || filterCol);

  if (!selectedTable) {
    return (
      <div className="rounded-2xl bg-surface border border-white/10 p-8 text-center text-sm text-slateMuted">
        Daftar tabel allowlist tidak tersedia. Periksa koneksi ke API backend.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Guardrail & Role Isolation Strip */}
      <div className="rounded-2xl bg-surface border border-white/10 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono',
                roleIsolation === 'dedicated_pool'
                  ? 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35'
                  : 'bg-amber-400/15 text-amber-300 border-amber-400/35',
              )}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {roleIsolation === 'dedicated_pool'
                ? 'Role Terisolasi: hiqeo_admin_panel'
                : 'Mode Fallback Pool (setel ADMIN_DATABASE_URL)'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-obsidian/70 text-xs font-mono text-slateMuted">
              <Lock className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
              Raw SQL Dinonaktifkan
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowPolicyPanel((prev) => !prev)}
            aria-expanded={showPolicyPanel}
            className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-obsidian/60 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center justify-between sm:justify-center gap-2"
          >
            <span>Lihat {excludedTables.length} Tabel Terproteksi</span>
            {showPolicyPanel ? (
              <ChevronUp className="w-4 h-4 text-slateMuted" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slateMuted" aria-hidden="true" />
            )}
          </button>
        </div>

        {showPolicyPanel && (
          <div className="pt-3 border-t border-white/10 text-xs text-slateMuted space-y-2">
            <p>
              Tabel di bawah ini dikecualikan secara permanen dari Database Explorer (termasuk hash sandi, token refresh/OTP, kunci enkripsi grup, dan log audit append-only):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {excludedTables.map((name) => (
                <span
                  key={name}
                  className="px-2 py-0.5 rounded bg-obsidian border border-white/10 font-mono text-[11px] text-frost/85"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div
          role={toast.kind === 'err' ? 'alert' : 'status'}
          className={cn(
            'rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm',
            toast.kind === 'ok'
              ? 'bg-emeraldCheck/10 border-emeraldCheck/35 text-frost'
              : 'bg-sosCrimson/10 border-sosCrimson/35 text-frost',
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emeraldCheck shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slateMuted hover:text-frost"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Mobile & Tablet Table Switcher */}
      <div className="xl:hidden rounded-2xl bg-surface border border-white/10 p-4 space-y-2">
        <label htmlFor="mobile-table-select" className="block text-xs font-mono uppercase text-slateMuted">
          Pilih Tabel Allowlist ({tables.length})
        </label>
        <select
          id="mobile-table-select"
          value={selectedTable.name}
          onChange={(e) => handleSelectTable(e.target.value)}
          className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm font-semibold text-frost"
        >
          {groupedTables.map(([cat, list]) => (
            <optgroup key={cat} label={CATEGORY_LABELS[cat]}>
              {list.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Main Two-Pane Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-[268px_minmax(0,1fr)] gap-5 items-start">
        {/* Desktop Table Registry Rail */}
        <aside
          aria-label="Daftar tabel PostgreSQL allowlisted"
          className="hidden xl:block rounded-2xl bg-surface border border-white/10 p-3 space-y-4 sticky top-6"
        >
          <div className="px-2 pt-1 flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-[0.08em] text-slateMuted">
              Allowlist Tabel
            </span>
            <span className="text-xs font-mono text-alpineTeal">{tables.length}</span>
          </div>

          <div className="space-y-4">
            {groupedTables.map(([cat, list]) => (
              <div key={cat} className="space-y-1">
                <div className="px-2 text-[11px] font-mono text-slateMuted">
                  {CATEGORY_LABELS[cat]}
                </div>
                {list.map((tbl) => {
                  const isActive = tbl.name === selectedTable.name;
                  return (
                    <button
                      key={tbl.name}
                      type="button"
                      onClick={() => handleSelectTable(tbl.name)}
                      aria-current={isActive ? 'true' : undefined}
                      className={cn(
                        'w-full min-h-[44px] px-3 py-2 rounded-xl text-left transition-colors border flex items-center justify-between gap-2',
                        isActive
                          ? 'bg-alpineTeal/15 border-alpineTeal/35 text-alpineTeal'
                          : 'bg-transparent border-transparent text-frost hover:bg-white/5',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{tbl.label}</div>
                        <div className="text-[11px] font-mono text-slateMuted truncate">
                          {tbl.name}
                        </div>
                      </div>
                      {tbl.sensitiveRead && (
                        <span
                          title="Akses baca dicatat ke admin_audit_logs"
                          className="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded bg-obsidian border border-white/10 text-amber-300"
                        >
                          Audit
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* Active Table Workspace */}
        <section className="min-w-0 space-y-4">
          {/* Table Header & Primary Action */}
          <div className="rounded-2xl bg-surface border border-white/10 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Database className="w-4 h-4 text-alpineTeal shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-frost">{selectedTable.label}</h2>
                <span className="px-2 py-0.5 rounded bg-obsidian border border-white/10 text-[11px] font-mono text-slateMuted">
                  PK: {selectedTable.primaryKey}
                </span>
                {selectedTable.sensitiveRead && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-[11px] font-mono text-amber-300">
                    Baca Sensitif Teraudit
                  </span>
                )}
              </div>
              <p className="text-xs text-slateMuted leading-relaxed">
                {selectedTable.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => applyCurrentQuery()}
                disabled={isLoading}
                className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-obsidian/70 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>
              {selectedTable.canCreate && (
                <button
                  type="button"
                  onClick={(e) => openCreateModal(e.currentTarget)}
                  className="min-h-[44px] px-4 rounded-xl bg-alpineTeal text-ctaInk hover:bg-alpineTeal/90 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Baris</span>
                </button>
              )}
            </div>
          </div>

          {/* Whitelisted Search, Column Filter & Sort Controls */}
          <form
            onSubmit={applyCurrentQuery}
            className="rounded-2xl bg-surface border border-white/10 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="lg:col-span-2 space-y-1">
                <label htmlFor="db-search-input" className="block text-[11px] font-mono text-slateMuted">
                  {searchableCols.length > 0
                    ? `Pencarian (${searchableCols.map((c) => c.name).slice(0, 3).join(', ')})`
                    : 'Pencarian Teks (tidak tersedia di tabel ini)'}
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="db-search-input"
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    disabled={searchableCols.length === 0}
                    placeholder={
                      searchableCols.length > 0 ? 'Ketik kata kunci...' : 'Gunakan filter kolom'
                    }
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="db-sort-select" className="block text-[11px] font-mono text-slateMuted">
                  Urutkan Berdasarkan
                </label>
                <div className="flex gap-2">
                  <select
                    id="db-sort-select"
                    value={sortCol}
                    onChange={(e) => setSortCol(e.target.value)}
                    className="flex-1 min-w-0 min-h-[44px] px-2.5 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                  >
                    {sortableCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortDir((d) => (d === 'DESC' ? 'ASC' : 'DESC'))}
                    aria-label={`Ubah urutan, saat ini ${sortDir}`}
                    className="min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs font-mono text-alpineTeal hover:border-alpineTeal/40"
                  >
                    {sortDir}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="db-limit-select" className="block text-[11px] font-mono text-slateMuted">
                  Batas Baris (maks. 100)
                </label>
                <select
                  id="db-limit-select"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs font-mono text-frost"
                >
                  <option value={25}>25 baris / halaman</option>
                  <option value={50}>50 baris / halaman</option>
                  <option value={100}>100 baris / halaman</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto] gap-3 items-end pt-2 border-t border-white/10">
              <div className="space-y-1">
                <label htmlFor="db-filter-col" className="block text-[11px] font-mono text-slateMuted">
                  Filter Kolom Allowlist
                </label>
                <select
                  id="db-filter-col"
                  value={filterCol}
                  onChange={(e) => {
                    setFilterCol(e.target.value);
                    setFilterVal('');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                >
                  <option value="">Tanpa filter kolom</option>
                  {filterableCols.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.label} ({c.name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="db-filter-op" className="block text-[11px] font-mono text-slateMuted">
                  Operator
                </label>
                <select
                  id="db-filter-op"
                  value={filterOp}
                  disabled={!filterCol}
                  onChange={(e) => setFilterOp(e.target.value as AdminDbFilterOp)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost disabled:opacity-50"
                >
                  {Object.entries(FILTER_OP_LABELS).map(([op, lbl]) => (
                    <option key={op} value={op}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="db-filter-val" className="block text-[11px] font-mono text-slateMuted">
                  Nilai Filter
                </label>
                {activeFilterColDef?.type === 'enum' &&
                activeFilterColDef.enumValues &&
                filterOp !== 'is_null' &&
                filterOp !== 'not_null' ? (
                  <select
                    id="db-filter-val"
                    value={filterVal}
                    onChange={(e) => setFilterVal(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                  >
                    <option value="">Pilih nilai...</option>
                    {activeFilterColDef.enumValues.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                ) : activeFilterColDef?.type === 'boolean' &&
                  filterOp !== 'is_null' &&
                  filterOp !== 'not_null' ? (
                  <select
                    id="db-filter-val"
                    value={filterVal}
                    onChange={(e) => setFilterVal(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                  >
                    <option value="">Pilih boolean...</option>
                    <option value="true">true (Ya)</option>
                    <option value="false">false (Tidak)</option>
                  </select>
                ) : (
                  <input
                    id="db-filter-val"
                    type="text"
                    value={filterVal}
                    disabled={!filterCol || filterOp === 'is_null' || filterOp === 'not_null'}
                    onChange={(e) => setFilterVal(e.target.value)}
                    placeholder={
                      filterOp === 'is_null' || filterOp === 'not_null'
                        ? 'Tidak memerlukan nilai'
                        : 'Masukkan nilai parameter...'
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost placeholder:text-slateMuted/60 disabled:opacity-50"
                  />
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="min-h-[44px] px-4 rounded-xl bg-alpineTeal/15 border border-alpineTeal/40 text-alpineTeal hover:bg-alpineTeal/20 text-xs font-bold disabled:opacity-50"
                >
                  Terapkan
                </button>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-3 rounded-xl border border-white/15 text-xs font-semibold text-slateMuted hover:text-frost"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Error State */}
          {loadError && (
            <div
              role="alert"
              className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-frost"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">Gagal memuat data {selectedTable.name}</div>
                  <div className="font-mono text-slateMuted mt-0.5">{loadError}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => applyCurrentQuery()}
                className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-obsidian text-xs font-semibold text-frost shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Data Grid */}
          <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
            {isLoading ? (
              <div className="p-10 text-center space-y-2" role="status" aria-live="polite">
                <RefreshCw className="w-5 h-5 text-alpineTeal animate-spin mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-frost">
                  Memuat baris dari {selectedTable.name}...
                </p>
                <p className="text-xs text-slateMuted">
                  Menjalankan query parameterized berbasis cursor.
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <p className="text-sm font-semibold text-frost">
                  {hasActiveFilter
                    ? 'Tidak ada baris yang cocok dengan pencarian atau filter aktif.'
                    : `Tabel ${selectedTable.name} belum memiliki data.`}
                </p>
                <p className="text-xs text-slateMuted">
                  {hasActiveFilter
                    ? 'Ubah nilai filter atau reset untuk melihat seluruh data allowlist.'
                    : selectedTable.canCreate
                      ? 'Tambahkan baris baru dengan tombol Tambah Baris di atas.'
                      : 'Data akan muncul otomatis saat pengguna beraktivitas di Hiqeo.'}
                </p>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-4 rounded-xl border border-alpineTeal/40 bg-alpineTeal/15 text-xs font-semibold text-alpineTeal"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="border-b border-white/10 bg-obsidian/50 text-[11px] font-mono uppercase tracking-[0.06em] text-slateMuted">
                      {visibleGridColumns.map((col) => (
                        <th key={col.name} className="py-3 px-4 whitespace-nowrap">
                          {col.label}
                        </th>
                      ))}
                      <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {rows.map((row, idx) => {
                      const pkRaw = row[selectedTable.primaryKey];
                      const pkStr = pkRaw !== null && pkRaw !== undefined ? String(pkRaw) : `row-${idx}`;
                      return (
                        <tr key={pkStr} className="hover:bg-white/[0.03] transition-colors">
                          {visibleGridColumns.map((col) => (
                            <td
                              key={col.name}
                              className={cn(
                                'py-3 px-4 max-w-[220px] truncate',
                                col.name === selectedTable.primaryKey ||
                                  col.type === 'uuid' ||
                                  col.type === 'timestamptz' ||
                                  col.type === 'integer' ||
                                  col.type === 'number'
                                  ? 'font-mono text-frost/90'
                                  : 'text-frost',
                              )}
                              title={row[col.name] !== null && row[col.name] !== undefined ? String(row[col.name]) : ''}
                            >
                              {formatCellValue(col, row[col.name])}
                            </td>
                          ))}
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => void openRowDetail(pkStr, e.currentTarget)}
                              className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-obsidian/70 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center gap-1.5"
                            >
                              {selectedTable.canUpdate ? (
                                <>
                                  <Pencil className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
                                  <span>Detail &amp; Edit</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
                                  <span>Detail</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Cursor Pagination Bar */}
          <div className="rounded-2xl bg-surface border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-slateMuted">
              Halaman {cursorStack.length} · Menampilkan {rows.length} baris (maks. {limit}/permintaan)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevPage}
                disabled={cursorStack.length <= 1 || isLoading}
                className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-obsidian/70 text-xs font-semibold text-frost hover:border-alpineTeal/40 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                onClick={goNextPage}
                disabled={!hasMore || !nextCursor || isLoading}
                className="min-h-[44px] px-3.5 rounded-xl border border-alpineTeal/35 bg-alpineTeal/15 text-xs font-semibold text-alpineTeal hover:bg-alpineTeal/20 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Row Inspector & Safe Editor Drawer */}
      {activeRowId && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="db-editor-title"
        >
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => {
              setActiveRowId(null);
              setDeleteOpen(false);
            }}
          />
          <div className="relative z-10 w-full max-w-xl bg-surface border-l border-white/10 h-full overflow-y-auto flex flex-col">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 sticky top-0 bg-surface z-10">
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase text-alpineTeal">
                  {selectedTable.name}
                </p>
                <h3 id="db-editor-title" className="text-base font-extrabold text-frost truncate">
                  Baris: {activeRowId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveRowId(null);
                  setDeleteOpen(false);
                }}
                aria-label="Tutup panel detail baris"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1">
              {detailLoading ? (
                <div className="py-12 text-center space-y-2" role="status">
                  <RefreshCw className="w-5 h-5 text-alpineTeal animate-spin mx-auto" aria-hidden="true" />
                  <p className="text-xs text-slateMuted">Memuat snapshot baris...</p>
                </div>
              ) : (
                <>
                  {detailError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-3.5 text-xs text-frost flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{detailError}</span>
                    </div>
                  )}

                  {detailRow && (
                    <>
                      {/* Read-only columns */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-mono uppercase text-slateMuted">
                          Kolom Read-Only (Teraudit)
                        </h4>
                        <dl className="rounded-xl bg-obsidian/70 border border-white/10 divide-y divide-white/10">
                          {selectedTable.columns
                            .filter((c) => !c.editable)
                            .map((col) => (
                              <div
                                key={col.name}
                                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                              >
                                <dt className="font-mono text-slateMuted">{col.name}</dt>
                                <dd className="font-mono text-frost break-all sm:text-right">
                                  {detailRow[col.name] !== null && detailRow[col.name] !== undefined
                                    ? String(detailRow[col.name])
                                    : '-'}
                                </dd>
                              </div>
                            ))}
                        </dl>
                      </div>

                      {/* Editable columns */}
                      {selectedTable.canUpdate && (
                        <form onSubmit={handleSaveEdit} className="space-y-4">
                          <h4 className="text-xs font-mono uppercase text-alpineTeal">
                            Kolom Allowlist Dapat Diedit
                          </h4>
                          <div className="space-y-3">
                            {selectedTable.columns
                              .filter((c) => c.editable)
                              .map((col) => {
                                const inputId = `edit-col-${col.name}`;
                                const val = editDraft[col.name];
                                return (
                                  <div key={col.name} className="space-y-1">
                                    <label
                                      htmlFor={inputId}
                                      className="flex items-center justify-between text-xs font-semibold text-frost"
                                    >
                                      <span>
                                        {col.label}{' '}
                                        <span className="font-mono text-[11px] text-slateMuted">
                                          ({col.name})
                                        </span>
                                      </span>
                                      <span className="font-mono text-[10px] text-slateMuted">
                                        {col.type}
                                        {col.nullable ? ' · nullable' : ''}
                                      </span>
                                    </label>

                                    {col.type === 'boolean' ? (
                                      <label className="min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 flex items-center gap-2.5 text-xs text-frost">
                                        <input
                                          id={inputId}
                                          type="checkbox"
                                          checked={Boolean(val)}
                                          onChange={(e) =>
                                            setEditDraft((prev) => ({
                                              ...prev,
                                              [col.name]: e.target.checked,
                                            }))
                                          }
                                          className="w-4 h-4 accent-alpineTeal"
                                        />
                                        <span>{Boolean(val) ? 'Aktif (true)' : 'Nonaktif (false)'}</span>
                                      </label>
                                    ) : col.type === 'enum' && col.enumValues ? (
                                      <select
                                        id={inputId}
                                        value={typeof val === 'string' ? val : ''}
                                        onChange={(e) =>
                                          setEditDraft((prev) => ({
                                            ...prev,
                                            [col.name]: e.target.value,
                                          }))
                                        }
                                        className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost"
                                      >
                                        {col.nullable && <option value="">(Kosong / NULL)</option>}
                                        {col.enumValues.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <input
                                        id={inputId}
                                        type={col.type === 'integer' || col.type === 'number' ? 'number' : 'text'}
                                        step={col.type === 'number' ? 'any' : col.type === 'integer' ? '1' : undefined}
                                        min={col.min ?? undefined}
                                        max={col.max ?? undefined}
                                        maxLength={col.maxLength ?? undefined}
                                        value={typeof val === 'string' ? val : ''}
                                        onChange={(e) =>
                                          setEditDraft((prev) => ({
                                            ...prev,
                                            [col.name]: e.target.value,
                                          }))
                                        }
                                        placeholder={
                                          col.type === 'timestamptz'
                                            ? 'YYYY-MM-DDTHH:mm:ssZ (kosongkan untuk NULL)'
                                            : col.httpsOnly
                                              ? 'https://...'
                                              : ''
                                        }
                                        className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost font-mono placeholder:text-slateMuted/60"
                                      />
                                    )}
                                  </div>
                                );
                              })}
                          </div>

                          <div className="space-y-1">
                            <label htmlFor="edit-audit-reason" className="block text-xs font-semibold text-frost">
                              Alasan Perubahan (dicatat ke admin_audit_logs)
                            </label>
                            <input
                              id="edit-audit-reason"
                              type="text"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              maxLength={500}
                              placeholder="Contoh: Koreksi tier langganan setelah verifikasi pembayaran"
                              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost placeholder:text-slateMuted/60"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={isMutating}
                            className="w-full min-h-[44px] px-4 rounded-xl bg-alpineTeal text-ctaInk hover:bg-alpineTeal/90 text-sm font-bold disabled:opacity-50"
                          >
                            {isMutating ? 'Menyimpan...' : 'Simpan Perubahan (Teraudit)'}
                          </button>
                        </form>
                      )}

                      {/* Destructive / Soft Delete Section */}
                      {selectedTable.deleteMode !== 'none' && (
                        <div className="pt-4 border-t border-white/10 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-mono uppercase text-sosCrimson">
                              {selectedTable.deleteMode === 'soft'
                                ? 'Hapus Lunak (Soft Delete)'
                                : 'Hapus Permanen (Konfirmasi Ganda)'}
                            </h4>
                            {!deleteOpen && (
                              <button
                                type="button"
                                onClick={() => setDeleteOpen(true)}
                                className="min-h-[44px] px-3 rounded-xl border border-sosCrimson/40 bg-sosCrimson/10 text-xs font-semibold text-sosCrimson hover:bg-sosCrimson/20 inline-flex items-center gap-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {selectedTable.softDeleteLabel ?? 'Hapus Baris'}
                                </span>
                              </button>
                            )}
                          </div>

                          {deleteOpen && (
                            <form
                              onSubmit={handleDeleteSubmit}
                              className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 space-y-3"
                            >
                              <div className="space-y-1">
                                <label htmlFor="delete-reason-input" className="block text-xs font-semibold text-frost">
                                  Alasan Penghapusan (wajib, min. 3 karakter)
                                </label>
                                <input
                                  id="delete-reason-input"
                                  type="text"
                                  required
                                  minLength={3}
                                  maxLength={500}
                                  value={deleteReason}
                                  onChange={(e) => setDeleteReason(e.target.value)}
                                  placeholder="Jelaskan alasan penghapusan untuk audit..."
                                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                                />
                              </div>

                              {selectedTable.deleteMode === 'typed_confirm' && (
                                <div className="space-y-1">
                                  <label
                                    htmlFor="delete-typed-confirm"
                                    className="block text-xs text-frost"
                                  >
                                    Ketik persis kalimat berikut untuk konfirmasi:{' '}
                                    <code className="font-mono text-sosCrimson font-bold select-all">
                                      {expectedDeletePhrase}
                                    </code>
                                  </label>
                                  <input
                                    id="delete-typed-confirm"
                                    type="text"
                                    required
                                    value={deleteConfirmInput}
                                    onChange={(e) => setDeleteConfirmInput(e.target.value)}
                                    placeholder={expectedDeletePhrase}
                                    className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-sosCrimson/40 text-xs font-mono text-frost"
                                  />
                                </div>
                              )}

                              <div className="flex items-center gap-2">
                                <button
                                  type="submit"
                                  disabled={
                                    isMutating ||
                                    deleteReason.trim().length < 3 ||
                                    (selectedTable.deleteMode === 'typed_confirm' &&
                                      deleteConfirmInput.trim() !== expectedDeletePhrase)
                                  }
                                  className="min-h-[44px] px-4 rounded-xl bg-sosCrimson text-ctaInk font-bold text-xs disabled:opacity-40"
                                >
                                  {isMutating
                                    ? 'Memproses...'
                                    : selectedTable.deleteMode === 'soft'
                                      ? 'Konfirmasi Soft-Delete'
                                      : 'Konfirmasi Hapus Permanen'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteOpen(false)}
                                  className="min-h-[44px] px-3 rounded-xl border border-white/15 text-xs font-semibold text-slateMuted hover:text-frost"
                                >
                                  Batal
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create New Row Modal */}
      {createOpen && selectedTable.canCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="db-create-title"
        >
          <div className="fixed inset-0 bg-black/75" onClick={() => setCreateOpen(false)} />
          <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-surface border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-alpineTeal">{selectedTable.name}</p>
                <h3 id="db-create-title" className="text-lg font-extrabold text-frost">
                  Tambah Baris Baru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Tutup dialog tambah baris"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slateMuted hover:text-frost"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {createError && (
              <div
                role="alert"
                className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-3 text-xs text-frost flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0 mt-0.5" aria-hidden="true" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3">
              {selectedTable.columns
                .filter((c) => c.creatable)
                .map((col) => {
                  const inputId = `create-col-${col.name}`;
                  const val = createDraft[col.name];
                  return (
                    <div key={col.name} className="space-y-1">
                      <label htmlFor={inputId} className="block text-xs font-semibold text-frost">
                        {col.label}
                        {col.requiredOnCreate && <span className="text-sosCrimson ml-1">*</span>}
                        <span className="font-mono text-[11px] text-slateMuted ml-1.5">
                          ({col.name} · {col.type})
                        </span>
                      </label>

                      {col.type === 'boolean' ? (
                        <label className="min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 flex items-center gap-2 text-xs text-frost">
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) =>
                              setCreateDraft((prev) => ({ ...prev, [col.name]: e.target.checked }))
                            }
                            className="w-4 h-4 accent-alpineTeal"
                          />
                          <span>{Boolean(val) ? 'Ya (true)' : 'Tidak (false)'}</span>
                        </label>
                      ) : col.type === 'enum' && col.enumValues ? (
                        <select
                          id={inputId}
                          required={col.requiredOnCreate}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            setCreateDraft((prev) => ({ ...prev, [col.name]: e.target.value }))
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost"
                        >
                          {col.nullable && <option value="">(Kosong)</option>}
                          {col.enumValues.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={inputId}
                          type={col.type === 'integer' || col.type === 'number' ? 'number' : 'text'}
                          required={col.requiredOnCreate}
                          step={col.type === 'number' ? 'any' : col.type === 'integer' ? '1' : undefined}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            setCreateDraft((prev) => ({ ...prev, [col.name]: e.target.value }))
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm font-mono text-frost"
                        />
                      )}
                    </div>
                  );
                })}

              <div className="space-y-1">
                <label htmlFor="create-audit-reason" className="block text-xs font-semibold text-frost">
                  Catatan Audit (opsional)
                </label>
                <input
                  id="create-audit-reason"
                  type="text"
                  maxLength={500}
                  value={createReason}
                  onChange={(e) => setCreateReason(e.target.value)}
                  placeholder="Alasan penambahan baris baru..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-white/15 text-xs font-semibold text-slateMuted hover:text-frost"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="min-h-[44px] px-5 rounded-xl bg-alpineTeal text-ctaInk font-bold text-xs disabled:opacity-50"
                >
                  {isMutating ? 'Menyimpan...' : 'Simpan Baris'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
