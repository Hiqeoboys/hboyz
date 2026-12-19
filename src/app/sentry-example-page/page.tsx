import { notFound } from 'next/navigation';

export default function SentryExamplePage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <main className="min-h-screen bg-obsidian text-frost flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-surface border border-white/10 p-6 space-y-2 text-sm">
        <h1 className="text-lg font-bold">Sentry Diagnostic Route (Development Only)</h1>
        <p className="text-slateMuted">
          Halaman diagnostik ini dinonaktifkan otomatis (404) di lingkungan produksi untuk mencegah
          penyalahgunaan kuota telemetri dan kebocoran metadata proyek.
        </p>
      </div>
    </main>
  );
}
