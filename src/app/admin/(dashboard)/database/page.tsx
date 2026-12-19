import { Suspense } from 'react';
import { ShieldAlert } from 'lucide-react';
import { requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
import type { AdminDbRowsResponse, AdminDbTablesResponse } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { DatabaseExplorer } from '@/components/admin/DatabaseExplorer';

async function DatabaseExplorerSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;

  if (session.profile.role !== 'admin') {
    return (
      <div
        role="alert"
        className="rounded-2xl bg-surface border border-sosCrimson/35 p-6 flex items-start gap-3"
      >
        <ShieldAlert className="w-5 h-5 text-sosCrimson shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-frost">Khusus Role Administrator</h2>
          <p className="text-sm text-slateMuted">
            Akses Database Explorer PostgreSQL dibatasi hanya untuk akun dengan role{' '}
            <code className="font-mono text-frost">admin</code>. Akun Anda saat ini berstatus{' '}
            <code className="font-mono text-alpineTeal">{session.profile.role}</code>.
          </p>
        </div>
      </div>
    );
  }

  const tablesRes = await serverApiFetch<AdminDbTablesResponse>('/v1/admin/db/tables');
  const tables = tablesRes.data?.tables ?? [];
  const firstTable = tables[0]?.name ?? 'profiles';

  const rowsRes =
    tables.length > 0
      ? await serverApiFetch<AdminDbRowsResponse>(
          `/v1/admin/db/tables/${encodeURIComponent(firstTable)}/rows?limit=25`,
        )
      : null;

  return (
    <DatabaseExplorer
      tables={tables}
      excludedTables={tablesRes.data?.excludedTables ?? []}
      roleIsolation={tablesRes.data?.roleIsolation ?? 'shared_fallback'}
      initialTableName={firstTable}
      initialData={rowsRes?.ok ? rowsRes.data : null}
      initialError={
        !tablesRes.ok
          ? (tablesRes.errorMessage ?? 'Gagal memuat daftar tabel allowlist.')
          : rowsRes && !rowsRes.ok
            ? (rowsRes.errorMessage ?? 'Gagal memuat baris awal.')
            : null
      }
    />
  );
}

export default function AdminDatabasePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-alpineTeal">
            PostgreSQL Safe CRUD
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
            Database Explorer
          </h1>
        </div>
        <div className="text-xs font-mono text-slateMuted">
          Allowlisted · Parameterized · Audited
        </div>
      </div>

      <Suspense fallback={<AdminTableContentSkeleton />}>
        <DatabaseExplorerSection />
      </Suspense>
    </div>
  );
}
