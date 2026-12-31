import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Hiqeo Admin | Operational Control' },
  description: 'Panel operasional internal Hiqeo untuk moderasi, verifikasi mahasiswa, dan pemantauan SOS.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div id="main-content" className="min-h-screen bg-obsidian text-frost">
      {children}
    </div>
  );
}
