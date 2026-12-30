'use client';

import { useEffect, useState } from 'react';
import { fetchAdminDbSchemaAction } from '@/app/admin/(dashboard)/actions';
import { AdminDrawer, DrawerAlert, DrawerLoading, loadFailed } from '@/components/admin/AdminDrawer';
import type { AdminDbSchemaResponse, AdminDbTableDescriptor } from '@/lib/admin/types';

const CONSTRAINT_LABELS = { p: 'Primary key', u: 'Unik', f: 'Foreign key', c: 'Check' } as const;
const ON_DELETE_LABELS: Record<string, string> = {
  c: 'ikut terhapus',
  n: 'dikosongkan (NULL)',
  d: 'kembali ke nilai bawaan',
  a: 'menahan penghapusan',
  r: 'menahan penghapusan',
};

export function DbSchemaDrawer({ table, onClose }: { table: AdminDbTableDescriptor; onClose: () => void }) {
  const [schema, setSchema] = useState<AdminDbSchemaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    void fetchAdminDbSchemaAction(table.name).then((result) => {
      if (!current) return;
      if (result.schema) setSchema(result.schema);
      else setError(loadFailed(result.message));
    });
    return () => {
      current = false;
    };
  }, [table.name]);

  return (
    <AdminDrawer title={`Skema ${table.label}`} subtitle={table.name} onClose={onClose}>
      {error && <DrawerAlert>{error}</DrawerAlert>}
      {!schema && !error && <DrawerLoading>Memuat skema...</DrawerLoading>}
      {schema && (
        <div className="space-y-8 text-sm">
          <section>
            <h3 className="font-bold text-frost">Kolom</h3>
            <dl className="mt-2 divide-y divide-white/10">
              {schema.columns.map((column) => {
                const access = table.columns.find((col) => col.name === column.name);
                return (
                  <div key={column.name} className="grid sm:grid-cols-2 gap-x-4 gap-y-0.5 py-2.5">
                    <dt className="font-mono text-frost break-all">{column.name}</dt>
                    <dd className="text-slateMuted">
                      <span className="font-mono text-frost">{column.data_type}</span>
                      {column.nullable ? ', boleh NULL' : ', wajib'}
                      {column.default_value && (
                        <span className="block text-xs font-mono break-all">bawaan {column.default_value}</span>
                      )}
                      <span className="block text-xs">
                        {access?.editable
                          ? 'Bisa diubah'
                          : access?.creatable
                            ? 'Hanya diisi saat menambah baris'
                            : 'Hanya dibaca'}
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section>
            <h3 className="font-bold text-frost">Aturan database</h3>
            <dl className="mt-2 divide-y divide-white/10">
              {schema.constraints.map((constraint) => (
                <div key={constraint.name} className="py-2.5">
                  <dt className="text-frost">
                    {CONSTRAINT_LABELS[constraint.type]}{' '}
                    <span className="font-mono text-xs text-slateMuted break-all">{constraint.name}</span>
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-slateMuted break-words">{constraint.definition}</dd>
                </div>
              ))}
            </dl>
          </section>

          {schema.dependents.length > 0 && (
            <section>
              <h3 className="font-bold text-frost">Saat baris di tabel ini dihapus</h3>
              <dl className="mt-2 divide-y divide-white/10">
                {schema.dependents.map((dependent, index) => (
                  <div key={index} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                    <dt className="font-mono text-frost break-all">{dependent.table}</dt>
                    <dd className="text-slateMuted">{ON_DELETE_LABELS[dependent.on_delete]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}
    </AdminDrawer>
  );
}
